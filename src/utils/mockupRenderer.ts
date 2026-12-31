import { loadImage, renderPolaroidToCanvas } from './canvasRenderer';
import type { PolaroidCard } from '../types';
import { renderBirthdayBackground, type BirthdayScene, type BirthdaySettings } from './birthdayRenderer';

export type Point = readonly [number, number];
export type Quad = readonly [Point, Point, Point, Point];
export interface MockupSlot {
  // Clockwise from top left, in original background image pixels.
  corners: Quad;
  label?: string;
  photoRatio?: number;
  // A fully visible image window can accept the whole photograph without chroma-keying.
  opaqueAperture?: boolean;
  occluders?: readonly (readonly Point[])[];
  // Visible part of the image window (e.g. clipped by a pocket or another print).
  visible?: readonly Point[];
  zIndex?: number;
  paper?: readonly Point[];
  caption?: Quad;
}
export interface PhotoMockup {
  id: string;
  group: 'Tabletop' | 'Cameras' | 'In Hand' | 'Birthday & Celebrations' | "Valentine's Day";
  birthday?: BirthdayScene;
  preview: string;
  name: string;
  image: string;
  width: number;
  height: number;
  slots: readonly MockupSlot[];
}

// Solve a projective transform from a destination quadrilateral to the unit square.
function inverseHomography(quad: Quad): number[] {
  const uv = [[0,0], [1,0], [1,1], [0,1]];
  const matrix = quad.flatMap(([x,y], i) => {
    const [u,v] = uv[i];
    return [[x,y,1,0,0,0,-u*x,-u*y,u], [0,0,0,x,y,1,-v*x,-v*y,v]];
  });
  for (let k=0; k<8; k++) {
    let best=k;
    for (let j=k+1;j<8;j++) if (Math.abs(matrix[j][k])>Math.abs(matrix[best][k])) best=j;
    [matrix[k],matrix[best]]=[matrix[best],matrix[k]];
    const pivot=matrix[k][k];
    if(Math.abs(pivot)<1e-10) throw new Error('Invalid mockup perspective');
    matrix[k]=matrix[k].map(v=>v/pivot);
    for(let j=0;j<8;j++) if(j!==k) {
      const factor=matrix[j][k];
      matrix[j]=matrix[j].map((v,i)=>v-factor*matrix[k][i]);
    }
  }
  return matrix.map(row=>row[8]);
}

export function pointInPolygon(x:number,y:number,polygon:readonly Point[]) {
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [xi,yi]=polygon[i], [xj,yj]=polygon[j];
    if((yi>y)!==(yj>y) && x<(xj-xi)*(y-yi)/(yj-yi)+xi) inside=!inside;
  }
  return inside;
}

function project(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, quad: Quad, visible: readonly Point[], background: ImageData, ink=false, occluders:readonly (readonly Point[])[] = [], opaqueAperture=false) {
  const h=inverseHomography(quad);
  const minX=Math.max(0, Math.floor(Math.min(...quad.map(p=>p[0]))));
  const minY=Math.max(0, Math.floor(Math.min(...quad.map(p=>p[1]))));
  const maxX=Math.min(ctx.canvas.width, Math.ceil(Math.max(...quad.map(p=>p[0]))));
  const maxY=Math.min(ctx.canvas.height, Math.ceil(Math.max(...quad.map(p=>p[1]))));
  const w=maxX-minX, height=maxY-minY;
  if(w<=0 || height<=0) return;
  const sw=source.width, sh=source.height;
  const src=source.getContext('2d')!.getImageData(0,0,sw,sh).data;
  const layer=document.createElement('canvas');
  layer.width=w; layer.height=height;
  const lctx=layer.getContext('2d')!;
  const data=lctx.createImageData(w,height);
  // Bilinear sampling yields a seamless warp instead of affine triangle seams.
  for(let y=0;y<height;y++) for(let x=0;x<w;x++) {
    const dx=x+minX+0.5, dy=y+minY+0.5;
    const denom=h[6]*dx+h[7]*dy+1;
    const u=(h[0]*dx+h[1]*dy+h[2])/denom;
    const v=(h[3]*dx+h[4]*dy+h[5])/denom;
    if(u<0 || u>1 || v<0 || v>1) continue;
    const sx=u*(sw-1), sy=v*(sh-1), x0=Math.floor(sx), y0=Math.floor(sy);
    const x1=Math.min(sw-1,x0+1),y1=Math.min(sh-1,y0+1), tx=sx-x0,ty=sy-y0;
    const i=(y*w+x)*4;
    const bi=((y+minY)*background.width+x+minX)*4;
    const r=background.data[bi], g=background.data[bi+1], b=background.data[bi+2];
    const key=Math.min(r,b)-g;
    // The backdrop itself contains the occlusion and contact shadows.
    // Only the magenta photo area is replaced; the physical paper and denim are untouched.
    if(ink ? occluders.some(p=>pointInPolygon(dx,dy,p)) : (!opaqueAperture && (key<24 || r<b*0.78))) continue;
    const coverage=ink||opaqueAperture?1:Math.min(1,Math.max(0,(key-24)/45));
    const shade=ink||opaqueAperture?1:Math.min(1,r/253);

    for(let c=0;c<4;c++) {
      data.data[i+c]=(src[(y0*sw+x0)*4+c]*(1-tx)+src[(y0*sw+x1)*4+c]*tx)*(1-ty)
        +(src[(y1*sw+x0)*4+c]*(1-tx)+src[(y1*sw+x1)*4+c]*tx)*ty;
    }
    for(let c=0;c<3;c++) data.data[i+c]*=shade;
    data.data[i+3]*=coverage;
  }
  lctx.putImageData(data,0,0);
  ctx.save();
  ctx.beginPath();
  visible.forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(layer,minX,minY);
  ctx.restore();
}

const paperColors: Record<string,number[]> = {
  vintage:[244,235,208], cream:[253,250,242], charcoal:[34,37,42],
  'kraft-paper':[210,180,140], 'pastel-pink':[252,231,243], 'pastel-blue':[224,242,254]
};
function tintPaper(ctx:CanvasRenderingContext2D, original:ImageData, polygon:readonly Point[], photo:Quad, style:string, occluders:readonly (readonly Point[])[]) {
  const target=paperColors[style];
  if(!target) return;
  const x0=Math.max(0,Math.floor(Math.min(...polygon.map(p=>p[0])))), y0=Math.max(0,Math.floor(Math.min(...polygon.map(p=>p[1]))));
  const x1=Math.min(ctx.canvas.width,Math.ceil(Math.max(...polygon.map(p=>p[0])))), y1=Math.min(ctx.canvas.height,Math.ceil(Math.max(...polygon.map(p=>p[1]))));
  const pixels=ctx.getImageData(x0,y0,x1-x0,y1-y0);
  for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++){
    if(!pointInPolygon(x+.5,y+.5,polygon)||pointInPolygon(x+.5,y+.5,photo)||occluders.some(p=>pointInPolygon(x+.5,y+.5,p))) continue;
    const i=(y*original.width+x)*4, j=((y-y0)*pixels.width+x-x0)*4;
    const [r,g,b]=[original.data[i],original.data[i+1],original.data[i+2]];
    // Restrict color changes to the original pale fiber paper, not denim or photo placeholders.
    if(r<80 || r<g-8 || g<b-8 || Math.max(r,g,b)-Math.min(r,g,b)>80) continue;
    const blend=Math.min(1,Math.max(0,(r-80)/55));
    const shade=Math.min(1.15, (r*.30+g*.59+b*.11)/232);
    for(let c=0;c<3;c++) pixels.data[j+c]=original.data[i+c]*(1-blend)+target[c]*shade*blend;
  }
  ctx.putImageData(pixels,x0,y0);
}

async function captionLayer(card:PolaroidCard){
  const f=card.frame;
  const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=240;
  const ctx=canvas.getContext('2d')!;
  try {
    if (f.caption.trim()) await document.fonts.load(`80px "${f.fontFamily}"`,f.caption);
    if (f.showDate && f.dateText.trim()) await document.fonts.load(`22px "${f.dateFontFamily}"`,f.dateText);
  } catch {}
  if(f.caption.trim()){
    const size=Math.min(1000*f.fontSize/400,850/Math.max(1,f.caption.length)/.65);
    ctx.font=`${size}px "${f.fontFamily}", cursive, sans-serif`;
    ctx.fillStyle=f.markerColor;ctx.textBaseline='middle';ctx.textAlign=f.textAlignment;
    ctx.save();ctx.translate(f.textAlignment==='left'?100:f.textAlignment==='right'?900:500,105);
    ctx.rotate(f.textAngle*Math.PI/180);ctx.fillText(f.caption,0,0,800);ctx.restore();
  }
  if(f.showDate && f.dateText.trim()){
    ctx.font=`22px "${f.dateFontFamily}", monospace`;ctx.fillStyle=f.style==='charcoal'?'rgba(255,255,255,.55)':'rgba(0,0,0,.55)';ctx.textAlign='right';ctx.textBaseline='bottom';ctx.fillText(f.dateText,930,228,850);
  }
  return canvas;
}
// Photo pixels depend on the immutable filter and exposure settings, not paper or captions.
const cache=new WeakMap<PolaroidCard['filter'],Map<string,Promise<HTMLCanvasElement>>>();
const backgrounds=new Map<string,Promise<HTMLImageElement>>();
function loadBackground(url:string){
  const cached=backgrounds.get(url);
  if(cached) return cached;
  const result=loadImage(url).catch(error=>{if(backgrounds.get(url)===result) backgrounds.delete(url);throw error});
  backgrounds.set(url,result);
  if(backgrounds.size>3) backgrounds.delete(backgrounds.keys().next().value!);
  return result;
}

export async function renderPhotoMockup(template: PhotoMockup, cards: readonly PolaroidCard[], width=template.width, birthdaySettings?:BirthdaySettings) {
  if(cards.length!==template.slots.length) throw new Error('Each mockup slot needs a photo');
  const background=await loadBackground(template.image);
  const canvas=document.createElement('canvas');
  canvas.width=width; canvas.height=Math.round(width*template.height/template.width);
  const ctx=canvas.getContext('2d')!;
  if(template.birthday) await renderBirthdayBackground(ctx,template.birthday,background,birthdaySettings);
  else ctx.drawImage(background,0,0,canvas.width,canvas.height);
  const original=ctx.getImageData(0,0,canvas.width,canvas.height);
  const scale=width/template.width;
  const scaled=(p:Point):Point=>[p[0]*scale,p[1]*scale];
  const ordered=template.slots.map((_,i)=>i).sort((a,b)=>(template.slots[a].zIndex??0)-(template.slots[b].zIndex??0));
  for(const i of ordered){
    const card=cards[i], slot=template.slots[i];
    const quad=slot.corners.map(scaled) as unknown as Quad;
    const occluders=[...(slot.occluders??[]),...ordered.slice(ordered.indexOf(i)+1).map(j=>template.slots[j].paper).filter((p):p is readonly Point[]=>!!p)].map(p=>p.map(scaled));
    if(slot.paper) tintPaper(ctx,original,slot.paper.map(scaled),quad,card.frame.style,occluders);
    const ratio=slot.photoRatio??0.8;
    if(!cache.has(card.filter)) cache.set(card.filter,new Map());
    const crops=cache.get(card.filter)!;
    const key=JSON.stringify([ratio,card.imageUrl,card.imageUrl2,card.doubleExposureEnabled,card.image1Opacity,card.image2Opacity,card.image1Gamma,card.image2Gamma]);
    if(!crops.has(key)){
      const pending=(async()=>{
        const print=await renderPolaroidToCanvas({...card,frame:{...card.frame,aspectRatio:'4:5',caption:'',showDate:false,style:'classic'}},1200,ratio);
        // Extract the edited photograph, not its digital paper border.
        const border=Math.round(print.width*.055);
        const crop=document.createElement('canvas');
        crop.width=print.width-2*border;
        crop.height=print.height-border-Math.round(print.width*.22);
        crop.getContext('2d')!.drawImage(print,border,border,crop.width,crop.height,0,0,crop.width,crop.height);
        return crop;
      })().catch(error=>{if(crops.get(key)===pending)crops.delete(key);throw error});
      crops.set(key,pending);
      if(crops.size>4) crops.delete(crops.keys().next().value!);
    }
    const source=await crops.get(key)!;
    project(ctx,source,quad,(slot.visible??slot.corners).map(scaled),original,false,[],slot.opaqueAperture);
    if(slot.caption && (card.frame.caption.trim() || (card.frame.showDate && card.frame.dateText.trim()))){
      const caption=slot.caption.map(scaled) as unknown as Quad;
      project(ctx,await captionLayer(card),caption,caption,original,true,occluders);
    }
  }
  return canvas;
}
