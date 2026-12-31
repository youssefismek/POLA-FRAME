import type { PolaroidCard } from '../types';
import { renderPolaroidToCanvas } from './canvasRenderer';

export const PAPERS = {
  '4x6': { label: '4 × 6 in', width: 101.6, height: 152.4 },
  a4: { label: 'A4', width: 210, height: 297 },
  a3: { label: 'A3', width: 297, height: 420 },
  a2: { label: 'A2', width: 420, height: 594 },
} as const;
export type Paper = keyof typeof PAPERS;
export type Orientation = 'portrait' | 'landscape';
const photoHeight = { '1:1':1, '4:5':1.25, '3:4':4/3, '16:9':9/16 };
export function printPixels(mm:number,dpi:number){return Math.round(mm/25.4*dpi);}
// Freeform sheet geometry is measured in millimetres, not display pixels.
export type SheetSettings = {paper:Paper;orientation:Orientation;guides:boolean};
export type PrintItem = { card: PolaroidCard; x: number; y: number; width: number; rotation: number };
export type PaperSize = { width: number; height: number };

export function getPaperSize(settings: SheetSettings): PaperSize {
  const paper = PAPERS[settings.paper];
  return settings.orientation === 'landscape' ? {width:paper.height,height:paper.width} : {width:paper.width,height:paper.height};
}
export function frameHeightRatio(card: PolaroidCard) { return .89 * photoHeight[card.frame.aspectRatio] + .275; }
export function normalizeAngle(degrees: number) { return ((degrees + 180) % 360 + 360) % 360 - 180; }
export function printBounds(item: PrintItem) {
  const radians=item.rotation*Math.PI/180;
  const height=item.width*frameHeightRatio(item.card);
  return {
    width:Math.abs(Math.cos(radians))*item.width+Math.abs(Math.sin(radians))*height,
    height:Math.abs(Math.sin(radians))*item.width+Math.abs(Math.cos(radians))*height
  };
}
export function maxPrintWidth(card:PolaroidCard,rotation:number,paper:PaperSize) {
  const b=printBounds({card,x:0,y:0,width:1,rotation});
  return Math.min(paper.width/b.width,paper.height/b.height);
}
export function clampPrintItem(item:PrintItem,paper:PaperSize): PrintItem {
  const angle=normalizeAngle(Number.isFinite(item.rotation)?item.rotation:0);
  const max=maxPrintWidth(item.card,angle,paper);
  const width=Math.min(max,Math.max(Math.min(8,max),Number.isFinite(item.width)?item.width:40));
  const next={...item,width,rotation:angle};
  const b=printBounds(next);
  // Keep the whole print inside the physical sheet; overlap between prints is allowed.
  const clamp=(value:number,half:number,max:number)=>Math.min(Math.max(half,max-half),Math.max(half,Number.isFinite(value)?value:max/2));
  return {...next,x:clamp(next.x,b.width/2,paper.width),y:clamp(next.y,b.height/2,paper.height)};
}
export function placePrint(card:PolaroidCard,paper:PaperSize,index=0):PrintItem {
  const width=Math.min(paper.width*.41,paper.height*.40/frameHeightRatio(card));
  const offset=(index%5)*Math.min(paper.width,paper.height)*.035;
  return clampPrintItem({card,width,x:paper.width*.42+offset,y:paper.height*.42+offset,rotation:0},paper);
}
export function arrangePrints(items:PrintItem[],paper:PaperSize):PrintItem[] {
  if(!items.length)return [];
  const ratio=Math.max(...items.map(i=>frameHeightRatio(i.card)));
  const margin=Math.min(paper.width,paper.height)*.045,gap=Math.min(paper.width,paper.height)*.025;
  // Grid is an optional starting arrangement only; every print remains independent.
  const grids=Array.from({length:items.length},(_,i)=>i+1).map(cols=>{
    const rows=Math.ceil(items.length/cols);
    const width=Math.min((paper.width-2*margin-(cols-1)*gap)/cols,(paper.height-2*margin-(rows-1)*gap)/rows/ratio);
    return {cols,rows,width};
  }).sort((a,b)=>b.width-a.width);
  const {cols,rows,width}=grids[0],height=width*ratio;
  return items.map((item,i)=>{
    const row=Math.floor(i/cols),inRow=Math.min(cols,items.length-row*cols);
    const left=(paper.width-inRow*width-(inRow-1)*gap)/2;
    const top=(paper.height-rows*height-(rows-1)*gap)/2;
    return clampPrintItem({...item,width,rotation:0,x:left+(i%cols)*(width+gap)+width/2,y:top+row*(height+gap)+height/2},paper);
  });
}
export function remapPrints(items:PrintItem[],oldPaper:PaperSize,newPaper:PaperSize):PrintItem[] {
  const scale=Math.min(newPaper.width/oldPaper.width,newPaper.height/oldPaper.height);
  return items.map(i=>clampPrintItem({...i,width:i.width*scale,x:newPaper.width/2+(i.x-oldPaper.width/2)*scale,y:newPaper.height/2+(i.y-oldPaper.height/2)*scale},newPaper));
}
export function resizePrintFromPointer(item:PrintItem,dx:number,dy:number,paper:PaperSize):PrintItem {
  const angle=item.rotation*Math.PI/180,halfW=item.width/2,halfH=item.width*frameHeightRatio(item.card)/2;
  const vx=halfW*Math.cos(angle)-halfH*Math.sin(angle),vy=halfW*Math.sin(angle)+halfH*Math.cos(angle);
  const scale=1+(dx*vx+dy*vy)/(vx*vx+vy*vy);
  return clampPrintItem({...item,width:item.width*scale},paper);
}
export async function renderFreeformPrintSheet(items:PrintItem[],settings:SheetSettings,dpi:number) {
  const paper=getPaperSize(settings),canvas=document.createElement('canvas');
  canvas.width=printPixels(paper.width,dpi);canvas.height=printPixels(paper.height,dpi);
  const ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('This device could not allocate a print sheet. Try 150 DPI.');
  const sx=canvas.width/paper.width,sy=canvas.height/paper.height;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  for(const item of items){
    const width=item.width,height=width*frameHeightRatio(item.card);
    const image=await renderPolaroidToCanvas(item.card,Math.max(12,Math.round(width*sx)));
    // The preview and export use the same centre, physical width, angle and stacking order.
    ctx.save();
    ctx.scale(sx,sy);ctx.translate(item.x,item.y);ctx.rotate(item.rotation*Math.PI/180);
    ctx.drawImage(image,-width/2,-height/2,width,height);
    if(settings.guides){ctx.strokeStyle='#8c8c8c';ctx.lineWidth=.12;ctx.strokeRect(-width/2,-height/2,width,height);}
    ctx.restore();image.width=1;image.height=1;
  }
  return canvas;
}

export function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob && blob.type === type ? resolve(blob) : reject(new Error('Could not encode this page. Try 150 DPI.')),type,quality));
}

// Store the selected print density in the PNG pHYs chunk (Canvas defaults to 96 DPI).
function crc32(bytes: Uint8Array) {
  let crc=0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for(let i=0;i<8;i++) crc=(crc>>>1) ^ (crc&1 ? 0xedb88320 : 0);
  }
  return (crc^0xffffffff)>>>0;
}
export async function pngWithDpi(png: Blob, dpi: number) {
  const first = new Uint8Array(await png.slice(0,33).arrayBuffer());
  if (first.length!==33 || first[0]!==137 || String.fromCharCode(...first.slice(12,16))!=='IHDR') throw new Error('Could not encode PNG.');
  const chunk = new Uint8Array(21), v = new DataView(chunk.buffer);
  v.setUint32(0,9);chunk.set([112,72,89,115],4);
  const ppm=Math.round(dpi / .0254);
  v.setUint32(8,ppm);v.setUint32(12,ppm);chunk[16]=1;
  v.setUint32(17,crc32(chunk.subarray(4,17)));
  const parts: BlobPart[] = [png.slice(0,33),chunk];
  let offset=33;
  while (offset+12<=png.size) {
    const header=new Uint8Array(await png.slice(offset,offset+8).arrayBuffer());
    const len=new DataView(header.buffer).getUint32(0), type=String.fromCharCode(...header.slice(4,8));
    const end=offset+12+len;
    if(end>png.size) throw new Error('Invalid PNG chunk.');
    if(type==='IDAT') {parts.push(png.slice(offset));return new Blob(parts,{type:'image/png'});}
    if(type!=='pHYs') parts.push(png.slice(offset,end));
    offset=end;
  }
  throw new Error('Invalid PNG.');
}

// A single-page losslessly positioned PDF with a high-quality RGB JPEG image.
// Physical paper dimensions are specified in PostScript points, independent of image DPI.
export function printPdf(jpeg: Blob, pxWidth: number, pxHeight: number, mmWidth: number, mmHeight: number) {
  const encoder=new TextEncoder();
  const parts: BlobPart[]=[];let length=0;const offsets=[0];
  function add(value: string | Blob) {
    const part=typeof value==='string'?encoder.encode(value):value;
    parts.push(part);length+=part instanceof Blob?part.size:part.byteLength;
  }
  function object(id:number, body:string) { offsets[id]=length;add(`${id} 0 obj\n${body}\nendobj\n`); }
  const width=(mmWidth*72/25.4).toFixed(5), height=(mmHeight*72/25.4).toFixed(5);
  add('%PDF-1.4\n');
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  object(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /Photo 4 0 R >> >> /Contents 5 0 R >>`);
  offsets[4]=length;
  add(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pxWidth} /Height ${pxHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream\n`);
  add(jpeg);add('\nendstream\nendobj\n');
  const commands=`q\n${width} 0 0 ${height} 0 0 cm\n/Photo Do\nQ\n`;
  object(5,`<< /Length ${encoder.encode(commands).byteLength} >>\nstream\n${commands}endstream`);
  const xref=length;add('xref\n0 6\n0000000000 65535 f \n');
  for(let i=1;i<=5;i++) add(`${String(offsets[i]).padStart(10,'0')} 00000 n \n`);
  add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts,{type:'application/pdf'});
}
