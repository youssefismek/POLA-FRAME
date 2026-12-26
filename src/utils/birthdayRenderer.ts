import { loadImage } from './canvasRenderer';

export type BalloonColor = 'rose-gold' | 'gold' | 'silver';
export interface BirthdaySettings { age: number; color: BalloonColor }
export const DEFAULT_BIRTHDAY_SETTINGS:BirthdaySettings = {age:24,color:'rose-gold'};
export const BIRTHDAY_MIN_AGE=15;
export const BIRTHDAY_MAX_AGE=40;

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
const palettes=new Map<string,Promise<HTMLCanvasElement>>();
function getPalette(url:string,color:BalloonColor){
  const key=url+':'+color;
  if(!palettes.has(key))palettes.set(key,(async()=>{
    const image=await getImage(url);
    const canvas=document.createElement('canvas');
    canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const ctx=canvas.getContext('2d')!;
    ctx.drawImage(image,0,0);
    if(color!=='rose-gold'){
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
      for(let i=0;i<pixels.data.length;i+=4){
        if(!pixels.data[i+3])continue;
        const r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2];
        if(color==='silver'){
          const light=.299*r+.587*g+.114*b;
          pixels.data[i]=light;pixels.data[i+1]=light;pixels.data[i+2]=light;
        }else{
          // Preserve the original foil's highlights and folds while shifting the metal tone.
          pixels.data[i]=r;
          pixels.data[i+1]=g+Math.max(0,r-g)*.75;
          pixels.data[i+2]=b-Math.max(0,r-b)*.45;
        }
      }
      ctx.putImageData(pixels,0,0);
    }
    return canvas;
  })().catch(error=>{palettes.delete(key);throw error}));
  return palettes.get(key)!;
}

export async function renderBirthdayBackground(ctx:CanvasRenderingContext2D,scene:BirthdayScene,foreground:HTMLImageElement,settings:BirthdaySettings=DEFAULT_BIRTHDAY_SETTINGS){
  const age=Math.min(BIRTHDAY_MAX_AGE,Math.max(BIRTHDAY_MIN_AGE,Math.round(Number.isFinite(settings.age)?settings.age:DEFAULT_BIRTHDAY_SETTINGS.age)));
  const [wall,atlas]=await Promise.all([getImage(scene.wall),getPalette(scene.balloons,settings.color)]);
  const w=ctx.canvas.width,h=ctx.canvas.height;
  ctx.drawImage(wall,0,0,w,h);
  const digits=String(age).split('').map(d=>scene.digits[Number(d)]);
  const maxRatio=Math.max(...digits.map(([, ,sw,sh])=>sw/sh));
  const balloonHeight=Math.min(h*(scene.balloonHeight??.52),w*.48/maxRatio);
  const top=h*(scene.balloonTop??.12);
  // Each digit has a dedicated position, including narrower numbers such as 1.
  ctx.save();
  ctx.shadowColor='rgba(58, 38, 22, .30)';
  ctx.shadowBlur=w*.022;ctx.shadowOffsetX=w*.009;ctx.shadowOffsetY=w*.015;
  ctx.filter='blur('+Math.max(.7,w*.0013)+'px)';
  digits.forEach(([sx,sy,sw,sh],i)=>{
    const dw=balloonHeight*sw/sh;
    const cx=w*(i===0?.25:.75);
    ctx.drawImage(atlas,sx,sy,sw,sh,cx-dw/2,top+(i===0?0:h*.012),dw,balloonHeight);
  });
  ctx.restore();
  // The original hand and print naturally occlude the rear balloons.
  ctx.drawImage(foreground,0,0,w,h);
}
