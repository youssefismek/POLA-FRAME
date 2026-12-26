import { loadImage, renderPolaroidToCanvas } from './canvasRenderer';
import type { PolaroidCard } from '../types';

export type Point = readonly [number, number];
export type Quad = readonly [Point, Point, Point, Point];
export interface MockupSlot {
  // Clockwise from top left, in original background image pixels.
  corners: Quad;
  // Visible part of the image window (e.g. clipped by a pocket or another print).
  visible?: readonly Point[];
  zIndex?: number;
}
export interface PhotoMockup {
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

function project(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, quad: Quad, visible: readonly Point[], background: ImageData) {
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
    if(key<24 || r<b*0.78) continue;
    const coverage=Math.min(1,Math.max(0,(key-24)/45));
    const shade=Math.min(1,r/253);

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

export async function renderPhotoMockup(template: PhotoMockup, cards: readonly PolaroidCard[], width=template.width) {
  if(cards.length!==template.slots.length) throw new Error('Each mockup slot needs a photo');
  const background=await loadImage(template.image);
  const canvas=document.createElement('canvas');
  canvas.width=width; canvas.height=Math.round(width*template.height/template.width);
  const ctx=canvas.getContext('2d')!;
  ctx.drawImage(background,0,0,canvas.width,canvas.height);
  const original=ctx.getImageData(0,0,canvas.width,canvas.height);
  const scale=width/template.width;
  const cache=new Map<PolaroidCard,Promise<HTMLCanvasElement>>();
  const scaled=(p:Point):Point=>[p[0]*scale,p[1]*scale];
  for(const i of template.slots.map((_,i)=>i).sort((a,b)=>(template.slots[a].zIndex??0)-(template.slots[b].zIndex??0))){
    const card=cards[i], slot=template.slots[i];
    if(!cache.has(card)) cache.set(card,(async()=>{
      const print=await renderPolaroidToCanvas({...card,frame:{...card.frame,aspectRatio:'4:5'}},1200);
      // Extract the edited photograph, not its digital paper border.
      const border=Math.round(print.width*.055);
      const crop=document.createElement('canvas');
      crop.width=print.width-2*border;
      crop.height=print.height-border-Math.round(print.width*.22);
      crop.getContext('2d')!.drawImage(print,border,border,crop.width,crop.height,0,0,crop.width,crop.height);
      return crop;
    })());
    const source=await cache.get(card)!;
    const quad=slot.corners.map(scaled) as unknown as Quad;
    project(ctx,source,quad,(slot.visible??slot.corners).map(scaled),original);
  }
  return canvas;
}
