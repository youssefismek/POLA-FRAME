import { useEffect, useRef } from 'react';
import { Upload, ImagePlus } from 'lucide-react';
import { DENIM_MOCKUP } from '../data/photoMockups';
import type { PolaroidCard } from '../types';

export type EditedPhoto = { card: PolaroidCard; label: string };

export function MockupWorkspace({slots,editedPhotos,canvas,busy,error,onUpload,onChoose,onImport,onRetry}:{slots:PolaroidCard[],editedPhotos:EditedPhoto[],canvas:HTMLCanvasElement|null,busy:boolean,error:string,onUpload:(index:number,file:File)=>void,onChoose:(index:number,card:PolaroidCard)=>void,onImport:()=>void,onRetry:()=>void}) {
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
        <canvas ref={canvasRef} hidden={!canvas} aria-label="Denim Pocket mockup preview" />
        {busy&&<div role="status" className="mockup-loading">Preparing preview…</div>}
        {error&&<div role="alert" className="mockup-loading mockup-error"><span>{error}</span><button onClick={onRetry}>Try again</button></div>}
      </div>
    </section>
    <aside className="mockup-panel" aria-label="Mockup photo controls">
      <h2>Your photos</h2>
      <p>Replace any photo below, or use your edited photos. The template keeps its original paper frames and portrait crop.</p>
      {editedPhotos.length>0&&<button className="mockup-import" onClick={onImport}><ImagePlus size={17}/> Use edited photos</button>}
      <div className="mockup-slots">
        {slots.map((card,i)=><div key={i} className="mockup-slot">
          <img src={card.imageUrl} alt="" />
          <div><strong>{['Pocket','Left','Center','Right'][i]}</strong>
            <label><Upload size={13}/> Replace photo<input type="file" aria-label={'Replace '+['pocket','left','center','right'][i]+' photo'} accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.currentTarget.files?.[0];if(file)onUpload(i,file);e.currentTarget.value='';}} /></label>
            {editedPhotos.length>0&&<select aria-label={'Choose edited photo for '+['pocket','left','center','right'][i]} value={editedPhotos.findIndex(p=>p.card===card)} onChange={e=>{const index=Number(e.target.value);if(index>=0)onChoose(i,editedPhotos[index].card)}}>
              <option value={-1} disabled>Choose edited photo</option>{editedPhotos.map((p,n)=><option key={n} value={n}>{p.label}</option>)}
            </select>}
          </div>
        </div>)}
      </div>
      <small className="mockup-note">Photos stay in your browser. Use Download HD when you're ready.</small>
    </aside>
  </main>;
}
