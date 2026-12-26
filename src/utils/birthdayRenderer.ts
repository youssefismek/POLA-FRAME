import { loadImage } from './canvasRenderer';

const FOIL_COLORS = {
  'rose-gold': {label:'Rose gold', rgb:[199,121,100]},
  gold: {label:'Gold', rgb:[210,161,57]},
  silver: {label:'Silver', rgb:[160,160,160]},
  champagne: {label:'Champagne', rgb:[206,182,139]},
  pink: {label:'Pink', rgb:[220,99,155]},
  red: {label:'Red', rgb:[192,39,54]},
  lavender: {label:'Lavender', rgb:[148,113,208]},
  blue: {label:'Blue', rgb:[45,104,200]},
  teal: {label:'Teal', rgb:[31,146,149]},
  green: {label:'Green', rgb:[48,135,77]},
  black: {label:'Black', rgb:[39,40,45]}
} as const;
export type BalloonColor = keyof typeof FOIL_COLORS;
export const BALLOON_COLORS=Object.entries(FOIL_COLORS).map(([value,{label}])=>({value:value as BalloonColor,label}));
export const WALL_COLORS=[
  {label:'Warm cream',value:'#ded3b2'},
  {label:'Ivory',value:'#ece9df'},
  {label:'Soft gray',value:'#c5c6c8'},
  {label:'Blush',value:'#dfb7bc'},
  {label:'Lilac',value:'#c9bddf'},
  {label:'Sky blue',value:'#b5cedf'},
  {label:'Sage',value:'#aebda0'},
  {label:'Terracotta',value:'#c68b76'},
  {label:'Deep navy',value:'#424f68'},
  {label:'Charcoal',value:'#555458'}
] as const;
export interface BirthdaySettings { age: number; color: BalloonColor; wallColor: string; blur: number }
export const DEFAULT_BIRTHDAY_SETTINGS:BirthdaySettings = {age:24,color:'rose-gold',wallColor:WALL_COLORS[0].value,blur:16};
export const BIRTHDAY_MIN_AGE=15;
export const BIRTHDAY_MAX_AGE=40;
export const BIRTHDAY_MAX_BLUR=32;

export interface BirthdayScene {
  wall: string;
  balloons: string;
  // x, y, width, height in the original sprite atlas; one isolated digit per region.
  digits: readonly (readonly [number,number,number,number])[];
  balloonTop?: number;
  balloonHeight?: number;
}

const images=new Map<string,Promise<HTMLImageElement>>();
function getImage(url:string){
  if(!images.has(url))images.set(url,loadImage(url).catch(error=>{images.delete(url);throw error}));
  return images.get(url)!;
}
function luminance(r:number,g:number,b:number){return .299*r+.587*g+.114*b;}
const palettes=new Map<string,Promise<HTMLCanvasElement>>();
function getPalette(url:string,color:BalloonColor){
  const key=url+':'+color;
  const existing=palettes.get(key);
  if(existing){palettes.delete(key);palettes.set(key,existing);return existing;}
  const result=(async()=>{
    const image=await getImage(url);
    const canvas=document.createElement('canvas');
    canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const ctx=canvas.getContext('2d')!;
    ctx.drawImage(image,0,0);
    if(color!=='rose-gold'){
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
      const target=FOIL_COLORS[color]?.rgb??FOIL_COLORS.silver.rgb;
      // Color the midtones but keep the reflected highlights neutral and the creases dark.
      for(let i=0;i<pixels.data.length;i+=4){
        if(!pixels.data[i+3])continue;
        const light=luminance(pixels.data[i],pixels.data[i+1],pixels.data[i+2])/255;
        for(let channel=0;channel<3;channel++){
          pixels.data[i+channel]=color==='silver'?light*255:light<=.58
            ?target[channel]*(light/.58)
            :target[channel]+(255-target[channel])*Math.pow((light-.58)/.42,1.35);
        }
      }
      ctx.putImageData(pixels,0,0);
    }
    return canvas;
  })().catch(error=>{palettes.delete(key);throw error});
  palettes.set(key,result);
  // Avoid retaining every full-resolution recolored atlas on mobile.
  while(palettes.size>4)palettes.delete(palettes.keys().next().value!);
  return result;
}

function tintWall(ctx:CanvasRenderingContext2D,color:string){
  const hex=/^#[0-9a-f]{6}$/i.test(color)?color:DEFAULT_BIRTHDAY_SETTINGS.wallColor;
  const target=[1,3,5].map(start=>parseInt(hex.slice(start,start+2),16));
  const image=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height);
  const data=image.data;
  let mean=0;
  for(let i=0;i<data.length;i+=4)mean+=luminance(data[i],data[i+1],data[i+2]);
  mean/=data.length/4;
  for(let i=0;i<data.length;i+=4){
    // Match the wall color while retaining its real lighting, falloff and plaster texture.
    const shade=luminance(data[i],data[i+1],data[i+2])/Math.max(1,mean);
    for(let c=0;c<3;c++)data[i+c]=target[c]*shade;
  }
  ctx.putImageData(image,0,0);
}

// The background is opaque. A three-pass separable box blur approximates Gaussian
// defocus with clamped edges, consistently even on browsers without canvas.filter.
function softenBackground(ctx:CanvasRenderingContext2D,radius:number){
  if(radius<1)return;
  const w=ctx.canvas.width,h=ctx.canvas.height;
  const image=ctx.getImageData(0,0,w,h), data=image.data;
  const temp=new Uint8ClampedArray(data.length);
  const r=Math.max(1,Math.round(radius)), diam=2*r+1;
  function pass(src:Uint8ClampedArray,dst:Uint8ClampedArray,horizontal:boolean){
    const rows=horizontal?h:w, length=horizontal?w:h,step=horizontal?4:w*4;
    for(let row=0;row<rows;row++){
      const start=horizontal?row*w*4:row*4;
      let red=0,green=0,blue=0;
      for(let j=-r;j<=r;j++){
        const i=start+Math.max(0,Math.min(length-1,j))*step;
        red+=src[i];green+=src[i+1];blue+=src[i+2];
      }
      for(let pos=0;pos<length;pos++){
        const i=start+pos*step;
        dst[i]=red/diam;dst[i+1]=green/diam;dst[i+2]=blue/diam;dst[i+3]=255;
        const leaving=start+Math.max(0,pos-r)*step;
        const entering=start+Math.min(length-1,pos+r+1)*step;
        red+=src[entering]-src[leaving];green+=src[entering+1]-src[leaving+1];blue+=src[entering+2]-src[leaving+2];
      }
    }
  }
  for(let i=0;i<3;i++){pass(data,temp,true);pass(temp,data,false);}
  ctx.putImageData(image,0,0);
}

export async function renderBirthdayBackground(ctx:CanvasRenderingContext2D,scene:BirthdayScene,foreground:HTMLImageElement,settings:BirthdaySettings=DEFAULT_BIRTHDAY_SETTINGS){
  const age=Math.min(BIRTHDAY_MAX_AGE,Math.max(BIRTHDAY_MIN_AGE,Math.round(Number.isFinite(settings.age)?settings.age:DEFAULT_BIRTHDAY_SETTINGS.age)));
  const blur=Math.max(0,Math.min(BIRTHDAY_MAX_BLUR,Number.isFinite(settings.blur)?settings.blur:DEFAULT_BIRTHDAY_SETTINGS.blur));
  const [wall,atlas]=await Promise.all([getImage(scene.wall),getPalette(scene.balloons,settings.color)]);
  const w=ctx.canvas.width,h=ctx.canvas.height;
  // Work at half resolution when substantially defocused; this keeps repeated mobile
  // edits responsive and leaves the foreground/print at the full output resolution.
  const scale=blur>=6?.5:1;
  const layer=document.createElement('canvas');
  layer.width=Math.max(1,Math.round(w*scale));layer.height=Math.max(1,Math.round(h*scale));
  const rear=layer.getContext('2d')!,rw=layer.width,rh=layer.height;
  rear.drawImage(wall,0,0,rw,rh);
  tintWall(rear,settings.wallColor??DEFAULT_BIRTHDAY_SETTINGS.wallColor);
  const digits=String(age).split('').map(d=>scene.digits[Number(d)]);
  const maxRatio=Math.max(...digits.map(([, ,sw,sh])=>sw/sh));
  const balloonHeight=Math.min(rh*(scene.balloonHeight??.52),rw*.48/maxRatio);
  const top=rh*(scene.balloonTop??.12);
  rear.save();
  rear.shadowColor='rgba(58, 38, 22, .30)';
  rear.shadowBlur=rw*.022;rear.shadowOffsetX=rw*.009;rear.shadowOffsetY=rw*.015;
  digits.forEach(([sx,sy,sw,sh],i)=>{
    const dw=balloonHeight*sw/sh;
    const cx=rw*(i===0?.25:.75);
    rear.drawImage(atlas,sx,sy,sw,sh,cx-dw/2,top+(i===0?0:rh*.012),dw,balloonHeight);
  });
  rear.restore();
  softenBackground(rear,blur*rw/1068);
  ctx.drawImage(layer,0,0,w,h);
  // Composite only after defocusing: the hand and user's print remain perfectly sharp.
  ctx.drawImage(foreground,0,0,w,h);
}
