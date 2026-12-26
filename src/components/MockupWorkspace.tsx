import { LegalLinks } from './LegalLinks';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Upload, ImagePlus, Pencil, LayoutGrid, X } from 'lucide-react';
import { MOCKUP_GROUPS } from '../data/photoMockups';
import type { PolaroidCard } from '../types';
import { pointInPolygon, type PhotoMockup } from '../utils/mockupRenderer';
import { BIRTHDAY_MIN_AGE, BIRTHDAY_MAX_AGE, BIRTHDAY_MAX_BLUR, BALLOON_COLORS, WALL_COLORS, type BirthdaySettings, type BalloonColor } from '../utils/birthdayRenderer';


export type EditedPhoto = { card: PolaroidCard; label: string };

export function MockupWorkspace({template,templates,onSelectTemplate,birthdaySettings,onBirthdaySettings,slots,editedPhotos,canvas,busy,error,onUpload,onChoose,onImport,onRetry,selectedSlot,onSelectSlot,editor}:{template:PhotoMockup,templates:readonly PhotoMockup[],onSelectTemplate:(template:PhotoMockup)=>void,birthdaySettings?:BirthdaySettings,onBirthdaySettings:(settings:BirthdaySettings)=>void,slots:PolaroidCard[],editedPhotos:EditedPhoto[],canvas:HTMLCanvasElement|null,busy:boolean,error:string,onUpload:(index:number,file:File)=>void,onChoose:(index:number,card:PolaroidCard)=>void,onImport:()=>void,onRetry:()=>void,selectedSlot:number,onSelectSlot:(index:number)=>void,editor:ReactNode}) {
  const [galleryOpen,setGalleryOpen]=useState(false);
  const NAMES=template.slots.map((slot,i)=>slot.label??'Photo '+(i+1));
  useEffect(()=>{
    if(!galleryOpen)return;
    const listener=(event:KeyboardEvent)=>{if(event.key==='Escape')setGalleryOpen(false)};
    window.addEventListener('keydown',listener);
    return ()=>window.removeEventListener('keydown',listener);
  },[galleryOpen]);
  const collection=<div className="mockup-collection">{MOCKUP_GROUPS.map(group=><section className="mockup-collection-group" key={group}>
    <h3>{group}</h3>
    <div className="mockup-collection-items">{templates.filter(scene=>scene.group===group).map(scene=><button key={scene.id} className="mockup-template" aria-pressed={template.id===scene.id} onClick={()=>{setGalleryOpen(false);onSelectTemplate(scene)}}>
      <img src={scene.preview} alt="" loading="lazy"/>
      <div><strong>{scene.name}</strong><small>{scene.birthday?'Customizable age':scene.slots.length+' '+(scene.slots.length===1?'photo':'photos')}</small></div>
    </button>)}</div>
  </section>)}</div>;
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
      {collection}
    </aside>
    <section className={'mockup-stage retro-grid'+(birthdaySettings?' birthday-stage':'')} aria-label="Mockup workspace">
      <div className="mockup-stage-heading"><h1>{template.name}</h1><span>{template.width} × {template.height} · PNG</span><button className="mockup-collection-trigger" onClick={()=>setGalleryOpen(true)}><LayoutGrid size={15}/> Change mockup</button></div>
      {birthdaySettings&&<div className="birthday-controls" aria-label="Birthday backdrop settings">
        <label className="birthday-age"><span>Age</span><select value={birthdaySettings.age} onChange={e=>onBirthdaySettings({...birthdaySettings,age:Number(e.target.value)})} aria-label="Birthday age">
          {Array.from({length:BIRTHDAY_MAX_AGE-BIRTHDAY_MIN_AGE+1},(_,i)=>i+BIRTHDAY_MIN_AGE).map(age=><option key={age} value={age}>{age}</option>)}
        </select></label>
        <label className="birthday-material"><span>Balloon color</span><select aria-label="Balloon color" value={birthdaySettings.color} onChange={e=>onBirthdaySettings({...birthdaySettings,color:e.target.value as BalloonColor})}>
          {BALLOON_COLORS.map(color=><option key={color.value} value={color.value}>{color.label}</option>)}
        </select></label>
        <div className="birthday-wall">
          <label htmlFor="birthday-wall-select">Wall color</label>
          <div className="birthday-wall-inputs">
            <select id="birthday-wall-select" value={birthdaySettings.wallColor} onChange={e=>onBirthdaySettings({...birthdaySettings,wallColor:e.target.value})}>
              {WALL_COLORS.map(color=><option key={color.value} value={color.value}>{color.label}</option>)}
              {!WALL_COLORS.some(color=>color.value===birthdaySettings.wallColor)&&<option value={birthdaySettings.wallColor}>Custom</option>}
            </select>
            <input type="color" aria-label="Custom wall color" title="Choose a custom wall color" value={birthdaySettings.wallColor} onChange={e=>onBirthdaySettings({...birthdaySettings,wallColor:e.target.value})}/>
          </div>
        </div>
        <label className="birthday-blur"><span>Backdrop blur</span><input type="range" aria-label="Backdrop blur" min={0} max={BIRTHDAY_MAX_BLUR} step={1} value={birthdaySettings.blur} onChange={e=>onBirthdaySettings({...birthdaySettings,blur:Number(e.target.value)})}/><output>{birthdaySettings.blur}</output></label>
      </div>}
      <div className="mockup-preview" style={{aspectRatio: template.width+'/'+template.height,'--scene-ratio':template.width/template.height} as CSSProperties}>
        {!canvas && <img src={template.preview} alt={template.name+" example"} />}
        <canvas ref={canvasRef} hidden={!canvas} aria-label={template.name+" mockup preview. Select a print to edit it."} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*template.width,y=(e.clientY-r.top)/r.height*template.height;const hit=template.slots.map((slot,i)=>({slot,i})).sort((a,b)=>(b.slot.zIndex??0)-(a.slot.zIndex??0)).find(({slot})=>pointInPolygon(x,y,slot.paper??slot.visible??slot.corners));if(hit)onSelectSlot(hit.i)}} />
        {canvas && <svg className="mockup-selection-outline" viewBox={'0 0 '+template.width+' '+template.height} aria-hidden="true"><polygon points={(template.slots[selectedSlot].visible??template.slots[selectedSlot].corners).map(p=>p.join(',')).join(' ')} /></svg>}
        {busy&&<div role="status" className={canvas?'mockup-updating':'mockup-loading'}>{canvas?'Updating…':'Preparing preview…'}</div>}
        {error&&<div role="alert" className="mockup-loading mockup-error"><span>{error}</span><button onClick={onRetry}>Try again</button></div>}
      </div>
      <div className="mockup-mobile-controls" aria-label="Select and replace a mockup photo">
        <div className="mockup-mobile-selection">
          <span>Tap a print to edit it</span>
          <strong>{NAMES[selectedSlot]} selected</strong>
        </div>
        <div className="mockup-mobile-slots" style={{gridTemplateColumns:"repeat("+Math.min(4,slots.length)+",minmax(0,1fr))",maxWidth:Math.min(4,slots.length)*110}}>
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
      <LegalLinks />
    </section>
    <aside className="mockup-panel" aria-label="Mockup photo controls">
      <h2>Your photos</h2>
      <p>Select a print here or in the preview to edit it individually.</p>
      {editedPhotos.length>0&&<button className="mockup-import" onClick={onImport}><ImagePlus size={17}/> Use edited photos</button>}
      <div className="mockup-slots">
        {slots.map((card,i)=><div key={i} className={'mockup-slot'+(selectedSlot===i?' selected':'')}>
          <button className="mockup-slot-select" onClick={()=>onSelectSlot(i)} aria-pressed={selectedSlot===i} aria-label={'Edit '+NAMES[i]+' photo'}><img src={card.imageUrl} alt="" /><span><strong>{NAMES[i]}</strong><small>{selectedSlot===i?'Editing':'Edit photo'}</small></span><Pencil size={12}/></button>
          <div>
            <label><Upload size={13}/> Replace photo<input type="file" aria-label={'Replace '+NAMES[i].toLowerCase()+' photo'} accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.currentTarget.files?.[0];if(file)onUpload(i,file);e.currentTarget.value='';}} /></label>
            {editedPhotos.length>0&&<select aria-label={'Choose edited photo for '+NAMES[i].toLowerCase()} value={editedPhotos.findIndex(p=>p.card.imageUrl===card.imageUrl)} onChange={e=>{const index=Number(e.target.value);if(index>=0)onChoose(i,editedPhotos[index].card)}}>
              <option value={-1} disabled>Choose edited photo</option>{editedPhotos.map((p,n)=><option key={n} value={n}>{p.label}</option>)}
            </select>}
          </div>
        </div>)}
      </div>
      <div className="mockup-photo-editor">{editor}</div>
      <small className="mockup-note">Photos stay in your browser. Use Download HD when you're ready.</small>
    </aside>
    {galleryOpen&&<div className="mockup-gallery-overlay" onClick={()=>setGalleryOpen(false)}>
      <section role="dialog" aria-modal="true" aria-label="Choose a mockup" className="mockup-gallery-dialog" onClick={e=>e.stopPropagation()}>
        <header><h2>Mockup collection</h2><button aria-label="Close mockup collection" onClick={()=>setGalleryOpen(false)}><X size={20}/></button></header>
        {collection}
      </section>
    </div>}
  </main>;
}
