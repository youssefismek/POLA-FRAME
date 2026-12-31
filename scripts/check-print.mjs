// Run after bundling src/utils/printSheet.ts with esbuild to a temporary .mjs file.
// Uses a real JPEG/PNG test fixture and validates dimensions and metadata.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
const [bundle, dir] = process.argv.slice(2);
const { PAPERS, getPaperSize, placePrint, arrangePrints, clampPrintItem, printBounds, frameHeightRatio, remapPrints, resizePrintFromPointer, printPixels, pngWithDpi, printPdf } = await import(bundle);
let cases=0;
function inside(item,paper) {
  const {width,height}=printBounds(item);
  assert.ok(item.x-width/2>=-1e-6 && item.x+width/2<=paper.width+1e-6);
  assert.ok(item.y-height/2>=-1e-6 && item.y+height/2<=paper.height+1e-6);
  assert.ok(item.width>0);
}
for(const paperKey of Object.keys(PAPERS)){
  for(const orientation of ['portrait','landscape']){
    const paper=getPaperSize({paper:paperKey,orientation,guides:false});
    for(const count of [1,2,3,4,5,6,7,8,9,10,11,12]){
      const items=Array.from({length:count},(_,i)=>placePrint({id:String(i),frame:{aspectRatio:['1:1','4:5','3:4','16:9'][i%4]}},paper,i));
      for(const item of items) {
        inside(item,paper);
        for(const angle of [-175,-90,-45,0,30,90,179,360]) {
          const rotated=clampPrintItem({...item,rotation:angle,width:10000,x:-50,y:9999},paper);
          inside(rotated,paper);
          inside(resizePrintFromPointer(rotated,500,500,paper),paper);
          inside(resizePrintFromPointer(rotated,-500,-500,paper),paper);
        }
        // A diagonal handle movement scales the print uniformly about its centre.
        const initial={...item,x:paper.width/2,y:paper.height/2,width:10,rotation:30};
        const h=10*frameHeightRatio(initial.card)/2,theta=Math.PI/6;
        const resized=resizePrintFromPointer(initial,5*Math.cos(theta)-h*Math.sin(theta),5*Math.sin(theta)+h*Math.cos(theta),paper);
        assert.ok(Math.abs(resized.width-20)<1e-8);
        assert.equal(resized.rotation,30);
        assert.equal(resized.x,paper.width/2);
        assert.equal(resized.y,paper.height/2);
        cases++;
      }
      const arranged=arrangePrints(items,paper);
      assert.equal(arranged.length,count);
      for(const item of arranged)inside(item,paper);
      for(let i=0;i<count;i++)for(let j=i+1;j<count;j++){
        const a=arranged[i],b=arranged[j],ab=printBounds(a),bb=printBounds(b);
        assert.ok(Math.abs(a.x-b.x)>=(ab.width+bb.width)/2-1e-6||Math.abs(a.y-b.y)>=(ab.height+bb.height)/2-1e-6);
      }
      for(const item of remapPrints(arranged,paper,{width:paper.height,height:paper.width}))inside(item,{width:paper.height,height:paper.width});
    }
  }
}
assert.equal(printPixels(101.6,300),1200);
assert.equal(printPixels(152.4,300),1800);
assert.equal(printPixels(420,300),4961);
assert.equal(printPixels(594,300),7016);
const jpg=new Blob([await readFile(dir+'/fixture.jpg')],{type:'image/jpeg'});
const png=new Blob([await readFile(dir+'/fixture.png')],{type:'image/png'});
for(const [paper,{width,height}] of Object.entries(PAPERS)){
  for(const orientation of ['portrait','landscape']){
    const [w,h]=orientation==='portrait'?[width,height]:[height,width];
    const pdf=printPdf(jpg,160,100,w,h);
    const bytes=new Uint8Array(await pdf.arrayBuffer());
    await writeFile(dir+'/'+paper+'-'+orientation+'.pdf',bytes);
    const str=new TextDecoder('latin1').decode(bytes);
    const xref=Number(str.match(/startxref\n(\d+)/)[1]);
    assert.equal(str.slice(xref,xref+4),'xref');
    const entries=str.slice(xref).split('\n').slice(3,8);
    for(let i=0;i<5;i++) assert.equal(str.slice(Number(entries[i].slice(0,10)),Number(entries[i].slice(0,10))+7),`${i+1} 0 obj`);
  }
}
for(const dpi of [150,300]){
  const data=new Uint8Array(await (await pngWithDpi(png,dpi)).arrayBuffer());
  const v=new DataView(data.buffer);
  assert.equal(String.fromCharCode(...data.slice(37,41)),'pHYs');
  assert.equal(v.getUint32(41),Math.round(dpi/.0254));
  assert.equal(v.getUint32(45),Math.round(dpi/.0254));
  await writeFile(dir+'/'+dpi+'.png',data);
}
console.log('PASS',cases,'freeform print placements plus angle/resize, auto arrange and orientation checks; eight PDF sizes and PNG density at 150/300 DPI');
