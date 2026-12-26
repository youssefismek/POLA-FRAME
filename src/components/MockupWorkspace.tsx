import { useEffect, useRef, type ReactNode } from 'react';
import { Upload, ImagePlus, Pencil } from 'lucide-react';
import { DENIM_MOCKUP } from '../data/photoMockups';
import type { PolaroidCard } from '../types';
import { pointInPolygon } from '../utils/mockupRenderer';
const NAMES=['Pocket','Left','Center','Right'];

export type EditedPhoto = { card: PolaroidCard; label: string };

export function MockupWorkspace({slots,editedPhotos,canvas,busy,error,onUpload,onChoose,onImport,onRetry,selectedSlot,onSelectSlot,editor}:{slots:PolaroidCard[],editedPhotos:EditedPhoto[],canvas:HTMLCanvasElement|null,busy:boolean,error:string,onUpload:(index:number,file:File)=>void,onChoose:(index:number,card:PolaroidCard)=>void,onImport:()=>void,onRetry:()=>void,selectedSlot:number,onSelectSlot:(index:number)=>void,editor:ReactNode}) {
  const canvasRef=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    if(!canvas || !canvasRef.current) return;
    canvasRef.current.width=canvas.width;
    canvasRef.current.height=canvas.height;
    canvasRef.current.getContext('2d')!.drawImage(canvas,0,0);
  },[canvas]);
  return <main className="mockup-workspace">
    <aside className="mockup-gallery" aria-label="Available mockups">
      <h2>Mockup collection</h2>
      <div className="mockup-template" aria-current="true">
        <img src="/mockups/denim-pocket-preview.webp" alt="Four instant prints around a denim pocket"/>
        <div><strong>{DENIM_MOCKUP.name}</strong><small>4 photos · Portrait</small></div>
      </div>
    </aside>
    <section className="mockup-stage retro-grid" aria-label="Mockup workspace">
      <div className="mockup-stage-heading"><h1>{DENIM_MOCKUP.name}</h1><span>{DENIM_MOCKUP.width} × {DENIM_MOCKUP.height} · PNG</span></div>
      <div className="mockup-preview" style={{aspectRatio: DENIM_MOCKUP.width+'/'+DENIM_MOCKUP.height}}>
        {!canvas && <img src="/mockups/denim-pocket-preview.webp" alt="Example of the Denim Pocket mockup" />}
        <canvas ref={canvasRef} hidden={!canvas} aria-label="Denim Pocket mockup preview. Select a print to edit it." onClick={e=>{const r=e.currentTarget.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*DENIM_MOCKUP.width,y=(e.clientY-r.top)/r.height*DENIM_MOCKUP.height;const hit=DENIM_MOCKUP.slots.map((slot,i)=>({slot,i})).sort((a,b)=>(b.slot.zIndex??0)-(a.slot.zIndex??0)).find(({slot})=>pointInPolygon(x,y,slot.paper??slot.visible??slot.corners));if(hit)onSelectSlot(hit.i)}} />
        {canvas && <svg className="mockup-selection-outline" viewBox={'0 0 '+DENIM_MOCKUP.width+' '+DENIM_MOCKUP.height} aria-hidden="true"><polygon points={(DENIM_MOCKUP.slots[selectedSlot].visible??DENIM_MOCKUP.slots[selectedSlot].corners).map(p=>p.join(',')).join(' ')} /></svg>}
        {busy&&<div role="status" className={canvas?'mockup-updating':'mockup-loading'}>{canvas?'Updating…':'Preparing preview…'}</div>}
        {error&&<div role="alert" className="mockup-loading mockup-error"><span>{error}</span><button onClick={onRetry}>Try again</button></div>}
      </div>
      <div className="mockup-mobile-controls" aria-label="Select and replace a mockup photo">
        <div className="mockup-mobile-selection">
          <span>Tap a print to edit it</span>
          <strong>{NAMES[selectedSlot]} selected</strong>
        </div>
        <div className="mockup-mobile-slots">
          {slots.map((card,i)=><button key={i} type="button" aria-label={'Select '+NAMES[i]+' photo'} aria-pressed={selectedSlot===i} onClick={()=>onSelectSlot(i)}>
            <img src={card.imageUrl} alt=""/><span>{NAMES[i]}</span>
          </button>)}
        </div>
        <label className="mockup-mobile-replace"><Upload size={17}/> Replace {NAMES[selectedSlot].toLowerCase()} photo
          <input type="file" aria-label={'Replace selected '+NAMES[selectedSlot].toLowerCase()+' photo'} accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.currentTarget.files?.[0];if(file)onUpload(selectedSlot,file);e.currentTarget.value=''}}/>
        </label>
        {editedPhotos.length>0&&<div className="mockup-mobile-import">
          <select aria-label="Choose an edited photo for the selected print" value={editedPhotos.findIndex(p=>p.card.imageUrl===slots[selectedSlot].imageUrl)} onChange={e=>{const index=Number(e.target.value);if(index>=0)onChoose(selectedSlot,editedPhotos[index].card)}}>
            <option value={-1} disabled>Choose edited photo</option>{editedPhotos.map((p,n)=><option key={n} value={n}>{p.label}</option>)}
          </select>
          <button onClick={onImport}><ImagePlus size={14}/> Fill all</button>
        </div>}
      </div>
    </section>
    <aside className="mockup-panel" aria-label="Mockup photo controls">
      <h2>Your photos</h2>
      <p>Select a print here or in the preview to edit it individually.</p>
      {editedPhotos.length>0&&<button className="mockup-import" onClick={onImport}><ImagePlus size={17}/> Use edited photos</button>}
      <div className="mockup-slots">
        {slots.map((card,i)=><div key={i} className={'mockup-slot'+(selectedSlot===i?' selected':'')}>
          <button className="mockup-slot-select" onClick={()=>onSelectSlot(i)} aria-pressed={selectedSlot===i} aria-label={'Edit '+NAMES[i]+' photo'}><img src={card.imageUrl} alt="" /><span><strong>{NAMES[i]}</strong><small>{selectedSlot===i?'Editing':'Edit photo'}</small></span><Pencil size={12}/></button>
          <div>
            <label><Upload size={13}/> Replace photo<input type="file" aria-label={'Replace '+['pocket','left','center','right'][i]+' photo'} accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.currentTarget.files?.[0];if(file)onUpload(i,file);e.currentTarget.value='';}} /></label>
            {editedPhotos.length>0&&<select aria-label={'Choose edited photo for '+['pocket','left','center','right'][i]} value={editedPhotos.findIndex(p=>p.card.imageUrl===card.imageUrl)} onChange={e=>{const index=Number(e.target.value);if(index>=0)onChoose(i,editedPhotos[index].card)}}>
              <option value={-1} disabled>Choose edited photo</option>{editedPhotos.map((p,n)=><option key={n} value={n}>{p.label}</option>)}
            </select>}
          </div>
        </div>)}
      </div>
      <div className="mockup-photo-editor">{editor}</div>
      <small className="mockup-note">Photos stay in your browser. Use Download HD when you're ready.</small>
    </aside>
  </main>;
}
