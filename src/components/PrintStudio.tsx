import { forwardRef, memo, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowDown, ArrowUp, Copy, Download, FileImage, ImagePlus, LayoutGrid, RotateCw, Trash2 } from 'lucide-react';
import { DEFAULT_FILTER_SETTINGS, DEFAULT_FRAME_SETTINGS, FILTER_PRESETS, FRAME_STYLES } from '../data/filters';
import type { FrameStyle, PolaroidCard, PolaroidAspectRatio } from '../types';
import { loadLocalImage } from '../utils/localImage';
import { renderPolaroidToCanvas } from '../utils/canvasRenderer';
import { arrangePrints, canvasBlob, clampPrintItem, frameHeightRatio, getPaperSize, maxPrintWidth, normalizeAngle, PAPERS, placePrint, pngWithDpi, printPdf, printPixels, remapPrints, renderFreeformPrintSheet, resizePrintFromPointer, type Paper, type SheetSettings, type PrintItem, type Orientation } from '../utils/printSheet';
import './printStudio.css';

let idCounter=0;
const nextId=()=>`print-${Date.now()}-${++idCounter}`;
function newCard(url:string,width:number,height:number):PolaroidCard{
  return {id:nextId(),imageUrl:url,originalWidth:width,originalHeight:height,filter:{...DEFAULT_FILTER_SETTINGS},frame:{...DEFAULT_FRAME_SETTINGS,caption:'',showDate:false}};
}
const sampleCards=()=>Array.from({length:4},(_,i)=>newCard(`/samples/photo-${i}.webp`,627,627));
const selectedPaper=():Paper=>{
  const p=new URLSearchParams(window.location.search).get('paper');
  return p&&Object.prototype.hasOwnProperty.call(PAPERS,p)?p as Paper:'a4';
};
export type PrintStudioHandle={exportSheet:(format:'pdf'|'png')=>void;reset:()=>void;importCard:(card:PolaroidCard)=>void};
export type PrintStudioStatus={hasCards:boolean;busy:boolean;canExport:boolean;exporting:boolean};
type Props={active?:boolean;onStatus?:(status:PrintStudioStatus)=>void};
type Gesture={id:string;kind:'move'|'size'|'rotate';item:PrintItem;clientX:number;clientY:number;rect:DOMRect;angle:number;pointerId:number};

function NumberField({label,value,min,max,step=1,onCommit}:{label:string;value:number;min:number;max:number;step?:number;onCommit:(n:number)=>void}){
  const [draft,setDraft]=useState(String(Math.round(value*10)/10));
  useEffect(()=>setDraft(String(Math.round(value*10)/10)),[value]);
  function commit(){
    const n=Number(draft);
    if(draft.trim()&&Number.isFinite(n))onCommit(Math.min(max,Math.max(min,n)));
    setDraft(String(Math.round(value*10)/10));
  }
  return <label>{label}<input type="number" min={min} max={max} step={step} value={draft} onChange={e=>setDraft(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>;
}

// A rendered print is cached by its card, not the placement. Dragging stays responsive.
const CardPreview=memo(function CardPreview({card,active,onError}:{card:PolaroidCard;active:boolean;onError:()=>void}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    if(!active)return;
    let canceled=false;
    const timer=window.setTimeout(async()=>{
      let canvas:HTMLCanvasElement|undefined;
      try{canvas=await renderPolaroidToCanvas(card,720);
        if(canceled||!ref.current)return;
        const target=ref.current;target.width=canvas.width;target.height=canvas.height;
        const ctx=target.getContext('2d');if(!ctx)throw new Error('Preview unavailable');ctx.drawImage(canvas,0,0);
      }catch{if(!canceled)onError();}
      finally{if(canvas){canvas.width=1;canvas.height=1;}}
    },70);
    return()=>{canceled=true;window.clearTimeout(timer);};
  },[card,active,onError]);
  return <canvas ref={ref} aria-hidden="true" />;
});

export const PrintStudio=forwardRef<PrintStudioHandle,Props>(function PrintStudio({active=true,onStatus},ref){
  const [settings,setSettings]=useState<SheetSettings>(()=>({paper:selectedPaper(),orientation:'portrait',guides:false}));
  const [items,setItems]=useState<PrintItem[]>([]);
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [sampleMode,setSampleMode]=useState(false);
  const [dpi,setDpi]=useState(300);
  const [uploading,setUploading]=useState(false);
  const [exporting,setExporting]=useState<'pdf'|'png'|null>(null);
  const [error,setError]=useState('');
  const [dragging,setDragging]=useState(false);
  const input=useRef<HTMLInputElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const gesture=useRef<Gesture|null>(null);
  const urls=useRef(new Set<string>());
  const alive=useRef(true);
  const paper=getPaperSize(settings);
  const selected=items.find(i=>i.card.id===selectedId);
  const selectedIndex=items.findIndex(i=>i.card.id===selectedId);
  const busy=!!exporting||uploading;
  const previewError=useRef(()=>setError('A photo preview could not be rendered. Try replacing that photo.')).current;
  useEffect(()=>{onStatus?.({hasCards:!!items.length,busy,canExport:!!items.length&&!busy,exporting:!!exporting});},[items.length,busy,exporting,onStatus]);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;for(const url of urls.current)URL.revokeObjectURL(url);urls.current.clear();};},[]);
  // Revoking a removed, locally owned file is safe after its preview effects are canceled.
  useEffect(()=>{
    if(busy)return;
    const used=new Set(items.flatMap(i=>[i.card.imageUrl,i.card.imageUrl2]));
    for(const u of urls.current)if(!used.has(u)){URL.revokeObjectURL(u);urls.current.delete(u);}
  },[items,busy]);
  useEffect(()=>{if(!active){gesture.current=null;setDragging(false);}},[active]);

  function updatePaper(patch:Partial<SheetSettings>){
    const next={...settings,...patch};
    setItems(prev=>remapPrints(prev,paper,getPaperSize(next)));
    setSettings(next);
  }
  function updateItem(id:string,patch:Partial<Omit<PrintItem,'card'>>){
    setItems(prev=>prev.map(item=>item.card.id===id?clampPrintItem({...item,...patch},paper):item));
  }
  function updateCard(id:string,edit:(card:PolaroidCard)=>PolaroidCard){
    setItems(prev=>prev.map(i=>i.card.id===id?clampPrintItem({...i,card:edit(i.card)},paper):i));
  }
  function addCards(cards:PolaroidCard[],replaceSamples:boolean){
    if(!cards.length)return;
    setItems(prev=>{
      const existing=replaceSamples?[]:prev;
      if(!existing.length) return cards.map((c,i)=>placePrint(c,paper,i));
      return [...existing,...cards.map((c,i)=>placePrint(c,paper,existing.length+i))].slice(0,12);
    });
    setSelectedId(cards[0].id);setSampleMode(false);
  }
  async function addFiles(files:FileList|null){
    if(!files?.length||busy)return;
    setUploading(true);setError('');
    const room=12-(sampleMode?0:items.length),accepted=Array.from(files).slice(0,room),cards:PolaroidCard[]=[];
    let failed=0;
    try{
      for(const file of accepted){
        try{const {url,width,height}=await loadLocalImage(file);if(!alive.current){URL.revokeObjectURL(url);return;}urls.current.add(url);cards.push(newCard(url,width,height));}
        catch{failed++;}
      }
      if(!alive.current)return;
      addCards(cards,sampleMode);
      if(failed||files.length>room)setError([failed?`${failed} photo(s) could not be opened. Use JPG, PNG or WebP.`:'',files.length>room?'A sheet supports up to 12 prints.':''].filter(Boolean).join(' '));
    }finally{if(alive.current)setUploading(false);}
  }
  async function importCard(card:PolaroidCard){
    if(busy)return;
    if(!sampleMode&&items.length>=12){setError('Remove a print before importing another photo.');return;}
    setUploading(true);setError('');
    const owned:string[]=[];
    try{
      const cloneUrl=async(u:string|undefined)=>{
        if(!u?.startsWith('blob:'))return u;
        const response=await fetch(u);if(!response.ok)throw new Error('Cannot copy photo.');
        const url=URL.createObjectURL(await response.blob());owned.push(url);return url;
      };
      const imageUrl=await cloneUrl(card.imageUrl),imageUrl2=await cloneUrl(card.imageUrl2);
      if(!alive.current){owned.forEach(u=>URL.revokeObjectURL(u));return;}
      owned.forEach(u=>urls.current.add(u));
      addCards([{...card,id:nextId(),imageUrl:imageUrl!,imageUrl2,filter:{...card.filter},frame:{...card.frame}}],sampleMode);
    }catch{owned.forEach(u=>{urls.current.delete(u);URL.revokeObjectURL(u);});if(alive.current)setError('Could not copy the edited photo. Try uploading again.');}
    finally{if(alive.current)setUploading(false);}
  }
  function trySamples(){
    if(items.length&&!sampleMode&&!confirm('Replace the current sheet with sample photos?'))return;
    const next=arrangePrints(sampleCards().map((c,i)=>placePrint(c,paper,i)),paper)
      .map((item,i)=>clampPrintItem({...item,width:item.width*.88,rotation:[-7,6,4,-5][i]},paper));
    setItems(next);setSelectedId(next[0].card.id);setSampleMode(true);setError('');
  }
  function reset(){
    if(busy||!items.length)return;
    if(!confirm('Clear all prints from this sheet?'))return;
    setItems([]);setSelectedId(null);setSampleMode(false);setError('');
  }
  function removeSelected(){
    if(!selected)return;
    setItems(prev=>prev.filter(i=>i.card.id!==selectedId));setSelectedId(null);
  }
  function duplicate(){
    if(!selected||items.length>=12)return;
    const card={...selected.card,id:nextId(),frame:{...selected.card.frame},filter:{...selected.card.filter}};
    setItems(prev=>[...prev,clampPrintItem({...selected,card,x:selected.x+5,y:selected.y+5},paper)]);setSelectedId(card.id);
  }
  function layer(front:boolean){
    if(!selected)return;
    setItems(prev=>front?[...prev.filter(i=>i.card.id!==selectedId),selected]:[selected,...prev.filter(i=>i.card.id!==selectedId)]);
  }
  async function exportSheet(format:'pdf'|'png'){
    if(busy||!items.length)return;
    setError('');setExporting(format);
    let canvas:HTMLCanvasElement|undefined;
    try{
      await new Promise(resolve=>setTimeout(resolve,50));
      canvas=await renderFreeformPrintSheet(items,settings,dpi);
      const blob=format==='pdf'?printPdf(await canvasBlob(canvas,'image/jpeg',.97),canvas.width,canvas.height,paper.width,paper.height):await pngWithDpi(await canvasBlob(canvas,'image/png'),dpi);
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download=`stilltape-${settings.paper}-${settings.orientation}-${dpi}dpi.${format}`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
    }catch(e){console.error(e);setError('Could not export this sheet. Try 150 DPI, fewer photos or another browser.');}
    finally{if(canvas){canvas.width=1;canvas.height=1;}if(alive.current)setExporting(null);}
  }
  useImperativeHandle(ref,()=>({exportSheet:format=>void exportSheet(format),reset,importCard:card=>void importCard(card)}));

  function begin(e:ReactPointerEvent<HTMLElement>,item:PrintItem,kind:Gesture['kind']){
    if(busy||e.button!==0||!stage.current)return;
    e.preventDefault();e.stopPropagation();
    const rect=stage.current.getBoundingClientRect(); if(!rect.width||!rect.height)return;
    const px=(e.clientX-rect.left)*paper.width/rect.width,py=(e.clientY-rect.top)*paper.height/rect.height;
    gesture.current={id:item.card.id,kind,item,clientX:e.clientX,clientY:e.clientY,rect,angle:Math.atan2(py-item.y,px-item.x),pointerId:e.pointerId};
    setSelectedId(item.card.id);setDragging(true);
    // Capture on the stable artboard, not a transform handle that may move.
    stage.current.setPointerCapture(e.pointerId);
    stage.current.focus({preventScroll:true});
  }
  function move(e:ReactPointerEvent<HTMLDivElement>){
    const g=gesture.current;if(!g||e.pointerId!==g.pointerId)return;
    const dx=(e.clientX-g.clientX)*paper.width/g.rect.width,dy=(e.clientY-g.clientY)*paper.height/g.rect.height;
    let next:PrintItem;
    if(g.kind==='size')next=resizePrintFromPointer(g.item,dx,dy,paper);
    else if(g.kind==='rotate'){
      const px=(e.clientX-g.rect.left)*paper.width/g.rect.width,py=(e.clientY-g.rect.top)*paper.height/g.rect.height;
      let rotation=normalizeAngle(g.item.rotation+(Math.atan2(py-g.item.y,px-g.item.x)-g.angle)*180/Math.PI);
      if(e.shiftKey)rotation=Math.round(rotation/15)*15;
      next=clampPrintItem({...g.item,rotation},paper);
    }else next=clampPrintItem({...g.item,x:g.item.x+dx,y:g.item.y+dy},paper);
    setItems(prev=>prev.map(i=>i.card.id===g.id?next:i));
  }
  function end(e:ReactPointerEvent<HTMLDivElement>){
    if(gesture.current?.pointerId!==e.pointerId)return;
    gesture.current=null;setDragging(false);
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function itemStyle(i:PrintItem):CSSProperties{
    return {left:`${i.x/paper.width*100}%`,top:`${i.y/paper.height*100}%`,width:`${i.width/paper.width*100}%`,height:`${i.width*frameHeightRatio(i.card)/paper.height*100}%`,transform:`translate(-50%,-50%) rotate(${i.rotation}deg)`};
  }
  return <div className="print-studio">
    <div className="print-preview-area">
      <div className="print-preview-heading"><strong>Print artboard</strong><span>{PAPERS[settings.paper].label} · {paper.width} × {paper.height} mm</span></div>
      <div className="print-paper-stage">
        <div ref={stage} role="group" aria-label="Print artboard. Select a print then use arrow keys to move it." tabIndex={0}
          className={`print-artboard ${dragging?'is-dragging':''}`} style={{aspectRatio:`${paper.width} / ${paper.height}`,width:`min(100%, calc(${paper.width/paper.height} * 100cqh))`}}
          onPointerDown={e=>{if(e.target===e.currentTarget)setSelectedId(null);}}
          onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
          onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';}} onDrop={e=>{e.preventDefault();void addFiles(e.dataTransfer.files);}}
          onKeyDown={e=>{if(!selected||busy||e.target!==e.currentTarget)return;const n=e.shiftKey?5:1;const delta:Record<string,[number,number]>={ArrowLeft:[-n,0],ArrowRight:[n,0],ArrowUp:[0,-n],ArrowDown:[0,n]};if(delta[e.key]){e.preventDefault();updateItem(selected.card.id,{x:selected.x+delta[e.key][0],y:selected.y+delta[e.key][1]});}else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeSelected();}else if(e.key==='Escape'){setSelectedId(null);}}}>
          <div className="print-paper-content">
            {items.map((item,i)=><div key={item.card.id} role="button" tabIndex={-1} aria-label={`Select print ${i+1}`} aria-pressed={item.card.id===selectedId} className={`print-art-item ${settings.guides?'print-cut-guide':''}`} style={itemStyle(item)} onPointerDown={e=>begin(e,item,'move')} onClick={()=>setSelectedId(item.card.id)}>
              <CardPreview card={item.card} active={active} onError={previewError}/>
            </div>)}
          </div>
          {!items.length&&<div className="print-empty"><ImagePlus size={30}/><strong>Start your print sheet</strong><button className="print-primary" type="button" onClick={()=>input.current?.click()} disabled={busy}>Add photos</button><button className="print-text-button" type="button" onClick={trySamples} disabled={busy}>Try samples</button></div>}
          {selected&&<div className="print-selection" style={itemStyle(selected)}>
            <button className="print-rotate-handle" aria-label="Drag to rotate selected print" title="Rotate" type="button" onPointerDown={e=>begin(e,selected,'rotate')}><RotateCw size={13}/></button>
            <button className="print-resize-handle" aria-label="Drag to resize selected print" title="Resize" type="button" onPointerDown={e=>begin(e,selected,'size')}/>
          </div>}
        </div>
      </div>
      <div className="print-preview-meta"><span>{items.length}/12 prints</span>{selected?<span>{selected.width.toFixed(1)} × {(selected.width*frameHeightRatio(selected.card)).toFixed(1)} mm · {Math.round(selected.rotation)}°</span>:<span>Select any print to edit</span>}</div>
      <p className="print-small">Drag to move. Use the corner to resize and the top handle to rotate.</p>
    </div>
    <div className="print-controls">
      <fieldset disabled={busy}><legend>Paper</legend>
        <div className="print-paper-options">{(Object.keys(PAPERS) as Paper[]).map(p=><button key={p} type="button" aria-pressed={settings.paper===p} onClick={()=>updatePaper({paper:p})}><b>{PAPERS[p].label}</b><small>{PAPERS[p].width} × {PAPERS[p].height} mm</small></button>)}</div>
        <label>Orientation<select value={settings.orientation} onChange={e=>updatePaper({orientation:e.target.value as Orientation})}><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>
        <label className="print-check"><input type="checkbox" checked={settings.guides} onChange={e=>setSettings(prev=>({...prev,guides:e.target.checked}))}/> Thin cut guides</label>
      </fieldset>
      <fieldset disabled={busy}><legend>Photos <span className="print-count">{items.length}/12</span></legend>
        <div className="print-actions-row"><button type="button" className="print-primary" onClick={()=>input.current?.click()} disabled={!sampleMode&&items.length>=12}><ImagePlus size={17}/>{uploading?'Loading…':sampleMode?'Upload photos':'Add photos'}</button><button type="button" className="print-secondary" onClick={trySamples}>Try samples</button></div>
        <input type="file" ref={input} accept="image/jpeg,image/png,image/webp" multiple hidden onChange={e=>{void addFiles(e.target.files);e.target.value='';}}/>
        {sampleMode&&items.length>0&&<p className="print-small">Upload your photos to replace the examples.</p>}
        <div className="print-photo-list">{items.map((item,i)=><button type="button" aria-pressed={item.card.id===selectedId} className="print-photo" key={item.card.id} onClick={()=>setSelectedId(item.card.id)}>
          <img src={item.card.imageUrl} alt="" width="44" height="44"/><span><b>Photo {i+1}</b><small>{item.card.frame.caption||`${item.width.toFixed(1)} mm wide`}</small></span></button>)}</div>
        <div className="print-actions-row"><button type="button" className="print-secondary" disabled={!items.length} onClick={()=>setItems(prev=>arrangePrints(prev,paper))}><LayoutGrid size={15}/> Auto arrange</button><button type="button" className="print-text-button" disabled={!items.length} onClick={reset}>Clear sheet</button></div>
      </fieldset>
      <fieldset disabled={busy||!selected}><legend>Selected print {selected?selectedIndex+1:''}</legend>
        {!selected?<p className="print-small">Click a print on the artboard or in the photo list.</p>:<>
          <div className="print-two"><NumberField label="X · centre (mm)" value={selected.x} min={0} max={paper.width} step={.1} onCommit={x=>updateItem(selected.card.id,{x})}/><NumberField label="Y · centre (mm)" value={selected.y} min={0} max={paper.height} step={.1} onCommit={y=>updateItem(selected.card.id,{y})}/></div>
          <div className="print-two"><NumberField label="Width (mm)" value={selected.width} min={8} max={maxPrintWidth(selected.card,selected.rotation,paper)} step={.1} onCommit={width=>updateItem(selected.card.id,{width})}/><NumberField label="Rotation (°)" value={selected.rotation} min={-180} max={180} onCommit={rotation=>updateItem(selected.card.id,{rotation})}/></div>
          <label>Scale / width<input aria-label="Scale selected print" type="range" min={8} max={maxPrintWidth(selected.card,selected.rotation,paper)} step={.1} value={selected.width} onChange={e=>updateItem(selected.card.id,{width:Number(e.target.value)})}/></label>
          <label>Rotate<input aria-label="Rotate selected print" type="range" min={-180} max={180} step={1} value={selected.rotation} onChange={e=>updateItem(selected.card.id,{rotation:Number(e.target.value)})}/></label>
          <div className="print-actions-row print-layer-actions"><button type="button" className="print-secondary" disabled={items.length>=12} onClick={duplicate}><Copy size={15}/> Duplicate</button><button type="button" className="print-secondary" disabled={selectedIndex===items.length-1} onClick={()=>layer(true)}><ArrowUp size={15}/> Front</button><button type="button" className="print-secondary" disabled={selectedIndex===0} onClick={()=>layer(false)}><ArrowDown size={15}/> Back</button><button type="button" className="print-icon" aria-label="Remove selected print" title="Remove" onClick={removeSelected}><Trash2 size={16}/></button></div>
          <div className="print-two"><label>Frame style<select value={selected.card.frame.style} onChange={e=>{const style=e.target.value as FrameStyle;updateCard(selected.card.id,c=>({...c,frame:{...c.frame,style}}));}}>{FRAME_STYLES.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>Photo crop<select value={selected.card.frame.aspectRatio} onChange={e=>{const aspectRatio=e.target.value as PolaroidAspectRatio;updateCard(selected.card.id,c=>({...c,frame:{...c.frame,aspectRatio}}));}}>{['1:1','4:5','3:4','16:9'].map(r=><option key={r}>{r}</option>)}</select></label></div>
          <label>Film filter<select value={FILTER_PRESETS.some(p=>p.id===selected.card.filter.presetName)?selected.card.filter.presetName:'custom'} onChange={e=>{const preset=FILTER_PRESETS.find(p=>p.id===e.target.value);if(preset)updateCard(selected.card.id,c=>({...c,filter:{...DEFAULT_FILTER_SETTINGS,...preset.settings}}));}}>{!FILTER_PRESETS.some(p=>p.id===selected.card.filter.presetName)&&<option value="custom">Current edit</option>}{FILTER_PRESETS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label className="print-caption-label">Caption<input value={selected.card.frame.caption} maxLength={60} placeholder="Optional caption" onChange={e=>{const caption=e.target.value;updateCard(selected.card.id,c=>({...c,frame:{...c.frame,caption}}));}}/></label>
        </>}
      </fieldset>
      <fieldset disabled={busy}><legend>Download</legend>
        <label>Resolution<select value={dpi} onChange={e=>setDpi(Number(e.target.value))}><option value={300}>300 DPI — high resolution</option><option value={150}>150 DPI — smaller file</option></select></label>
        <p className="print-small">{printPixels(paper.width,dpi).toLocaleString()} × {printPixels(paper.height,dpi).toLocaleString()} px. {settings.paper==='a2'&&dpi===300?'A2 at 300 DPI may take longer on mobile.':''}</p>
        <div className="print-actions-row"><button type="button" className="print-primary" disabled={!items.length} onClick={()=>void exportSheet('pdf')}><Download size={17}/>{exporting==='pdf'?'Preparing PDF…':'Download PDF'}</button><button type="button" className="print-secondary" disabled={!items.length} onClick={()=>void exportSheet('png')}><FileImage size={17}/>{exporting==='png'?'Preparing PNG…':'Download PNG'}</button></div>
        <p className="print-small">Print the PDF at 100% / Actual Size.</p>
      </fieldset>
      {error&&<p className="print-error" role="alert">{error}</p>}
    </div>
  </div>;
});
