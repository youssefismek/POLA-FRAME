import { useEffect, useRef, useState } from 'react';
import { Download, X, Image, Layers, ArrowLeft } from 'lucide-react';
import { renderPhotoMockup } from '../utils/mockupRenderer';
import { DENIM_MOCKUP } from '../data/photoMockups';
import type { PolaroidCard } from '../types';
import { loadLocalImage, reportImageError } from '../utils/localImage';

export function MockupDownload({cards,mode,onClose,onOriginal}:{cards:PolaroidCard[],mode:'single'|'collage',onClose:()=>void,onOriginal:()=>void}) {
  const [stage,setStage]=useState<'choice'|'mockup'>('choice');
  const [slots,setSlots]=useState<PolaroidCard[]>(()=>Array.from({length:4},(_,i)=>cards[i%cards.length]));
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const dialogRef=useRef<HTMLDialogElement>(null);
  const localUrls=useRef(new Set<string>());
  useEffect(()=>{
    dialogRef.current?.showModal();
    return ()=>{ for(const url of localUrls.current) URL.revokeObjectURL(url); };
  },[]);
  useEffect(()=>{
    if(stage!=='mockup') return;
    let canceled=false;
    setBusy(true);setError('');
    renderPhotoMockup(DENIM_MOCKUP,slots).then(canvas=>{
      if(canceled || !canvasRef.current) return;
      const target=canvasRef.current;target.width=canvas.width; target.height=canvas.height;
      target.getContext('2d')!.drawImage(canvas,0,0);
    }).catch(()=>{if(!canceled)setError('Could not create the mockup. Please try a different photo.')})
      .finally(()=>{if(!canceled)setBusy(false)});
    return ()=>{canceled=true};
  },[stage,slots]);
  async function upload(index:number,file:File) {
    try {
      const {url,width,height}=await loadLocalImage(file);
      localUrls.current.add(url);
      setSlots(previous=>previous.map((card,i)=>i===index?{...card,imageUrl:url,originalWidth:width,originalHeight:height,imageUrl2:undefined,doubleExposureEnabled:false}:card));
    } catch(e){reportImageError(e);}
  }
  function download(){
    if(busy||error||!canvasRef.current) return;
    canvasRef.current.toBlob(blob=>{
      if(!blob){setError('Could not create the download.');return;}
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=url;a.download='stilltape-denim-pocket.png';document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1500);
    },'image/png');
  }
  return <dialog ref={dialogRef} className="download-dialog" aria-labelledby="download-title" onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div className="download-dialog-inner">
      <header className="download-dialog-header">
        {stage==='mockup'&&<button aria-label="Back to download options" onClick={()=>setStage('choice')}><ArrowLeft size={20}/></button>}
        <h2 id="download-title">{stage==='choice'?'Save your creation':'Denim Pocket'}</h2>
        <button className="download-close" onClick={onClose} aria-label="Close download"><X size={22}/></button>
      </header>
      {stage==='choice'?<div className="download-options">
        <button onClick={()=>{onClose();onOriginal()}}><Image size={24}/><span><strong>{mode==='single'?'Standalone print':'Standalone collage'}</strong><small>Download your original creation in HD.</small></span><Download size={18}/></button>
        <button onClick={()=>setStage('mockup')}><Layers size={24}/><span><strong>Use a photo mockup</strong><small>Place your prints in a realistic scene.</small></span></button>
      </div>:<div className="mockup-editor">
        <div className="mockup-preview">
          <canvas ref={canvasRef} aria-label="Denim Pocket mockup preview" />
          {busy&&<div role="status" className="mockup-loading">Preparing preview…</div>}
        </div>
        <div className="mockup-panel">
          <p>Choose photos for the four print positions. Your photo edits are preserved. This scene has its own paper frames and portrait crop.</p>
          <div className="mockup-slots">
            {slots.map((card,i)=><div key={i} className="mockup-slot">
              <img src={card.imageUrl} alt="" />
              <div><strong>{['Pocket','Left','Center','Right'][i]}</strong>
              <label>Replace photo<input type="file" aria-label={'Replace '+['pocket','left','center','right'][i]+' photo'} accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.currentTarget.files?.[0];if(file)void upload(i,file);e.currentTarget.value='';}} /></label>
              {cards.length>1&&<select aria-label={'Choose existing photo '+(i+1)} value={cards.indexOf(card)} onChange={e=>{const index=Number(e.target.value);if(index>=0)setSlots(prev=>prev.map((c,j)=>j===i?cards[index]:c))}}>
                <option value={-1}>Custom photo</option>{cards.map((_,n)=><option key={n} value={n}>Edited photo {n+1}</option>)}
              </select>}</div>
            </div>)}
          </div>
          {error&&<p role="alert">{error}</p>}
          <button className="mockup-download-button" disabled={busy||!!error} onClick={download}><Download size={18}/> Download mockup PNG</button>
          <small className="mockup-note">All processing stays in your browser.</small>
        </div>
      </div>}
    </div>
  </dialog>;
}
