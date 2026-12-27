import { useState, useEffect, useRef } from 'react';
import { 
  FilterSettings, 
  FrameSettings, 
  CollageSettings, 
  PolaroidCard as PolaroidCardType 
} from './types';
import { 
  DEFAULT_FILTER_SETTINGS, 
  DEFAULT_FRAME_SETTINGS,
  FILTER_PRESETS
} from './data/filters';
import { MOCKUP_PRESETS } from './data/mockups';
import { Header } from './components/Header';
import { MockupWorkspace } from './components/MockupWorkspace';
import { renderPhotoMockup, type PhotoMockup } from './utils/mockupRenderer';
import { DEFAULT_BIRTHDAY_SETTINGS, type BirthdaySettings } from './utils/birthdayRenderer';
import { DENIM_MOCKUP, PHOTO_MOCKUPS } from './data/photoMockups';
import { Sidebar } from './components/Sidebar';
import { Workspace } from './components/Workspace';
import { renderPolaroidToCanvas, renderCollageToCanvas, loadImage } from './utils/canvasRenderer';
import { loadLocalImage, reportImageError } from './utils/localImage';
import { Camera, Image as ImageIcon, Sparkles, Upload, Sliders, Compass, Type, Layout, X } from 'lucide-react';

let cardCounter = 0;
const nextCardId = () => `card-${Date.now()}-${++cardCounter}`;

// Pre-formated date helper
function getFormattedCurrentDate() {
  const date = new Date();
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

// Local sample images
const SAMPLE_PHOTOS = [
  {
    name: 'Summer Friends',
    url: '/samples/photo-0.webp',
    caption: 'Friends Forever 🌸',
  },
  {
    name: 'Golden Retro',
    url: '/samples/photo-1.webp',
    caption: 'Analog Captured 📸',
  },
  {
    name: 'Sunset Coast',
    url: '/samples/photo-2.webp',
    caption: 'Chasing Sunsets 🌅',
  },
  {
    name: 'Cozy Cafe',
    url: '/samples/photo-3.webp',
    caption: 'Warm Coffee Days ☕',
  }
];

function sampleMockupCards(template:PhotoMockup): PolaroidCardType[] {
  return template.slots.map((_,i)=>{ const sample=SAMPLE_PHOTOS[i%SAMPLE_PHOTOS.length]; return ({
    id:nextCardId(), imageUrl:sample.url, originalWidth:627, originalHeight:627,
    filter:{...DEFAULT_FILTER_SETTINGS},frame:{...DEFAULT_FRAME_SETTINGS,caption:'',showDate:false,dateText:getFormattedCurrentDate(),aspectRatio:'4:5'},
    x:50,y:50,rotation:0,scale:1,zIndex:i
  }); });
}

export default function App() {
  const [mode, setMode] = useState<'single' | 'collage'>('single');
  const [singleCard, setSingleCard] = useState<PolaroidCardType | null>(null);
  const [collageCards, setCollageCards] = useState<PolaroidCardType[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isMockup, setIsMockup] = useState(()=>['mockups','collage'].includes(new URLSearchParams(window.location.search).get('mode')??''));
  const [mockupId,setMockupId]=useState(()=> {
    const id = new URLSearchParams(window.location.search).get('template');
    return PHOTO_MOCKUPS.find(template=>template.id===id)?.id ?? DENIM_MOCKUP.id;
  });
  const activeMockup=PHOTO_MOCKUPS.find(template=>template.id===mockupId)??DENIM_MOCKUP;
  const [mockupDrafts,setMockupDrafts]=useState<Record<string,PolaroidCardType[]>>(()=>({[activeMockup.id]:sampleMockupCards(activeMockup)}));
  const mockupSlots=mockupDrafts[activeMockup.id];
  const setMockupSlots=(update:PolaroidCardType[]|((cards:PolaroidCardType[])=>PolaroidCardType[]))=>{
    setMockupDrafts(prev=>({...prev,[activeMockup.id]:typeof update==='function'?update(prev[activeMockup.id]):update}));
  };
  const [birthdaySettings,setBirthdaySettings]=useState<BirthdaySettings>(DEFAULT_BIRTHDAY_SETTINGS);
  const sceneSettings=activeMockup.birthday?birthdaySettings:undefined;
  const [selectedMockupSlot,setSelectedMockupSlot] = useState(0);
  const mockupVisited = useRef(isMockup);
  const [mockupResult, setMockupResult] = useState<{slots:PolaroidCardType[]; settings?:BirthdaySettings; canvas:HTMLCanvasElement|null; error:string}|null>(null);
  const [mockupRetry,setMockupRetry] = useState(0);
  const [mockupUploads,setMockupUploads] = useState(0);
  const mockupCurrent = mockupResult?.slots===mockupSlots && mockupResult?.settings===sceneSettings;
  const mockupReady = mockupCurrent && !!mockupResult?.canvas;
  const mockupError = mockupCurrent ? mockupResult?.error??'' : '';
  const mockupBusy = isMockup && (mockupUploads>0 || (!mockupReady && !mockupError));

  useEffect(()=>{
    if(!isMockup || mockupCurrent) return;
    let canceled=false;
    const timer=window.setTimeout(()=>renderPhotoMockup(activeMockup,mockupSlots,activeMockup.width,sceneSettings).then(canvas=>{
      if(!canceled) setMockupResult({slots:mockupSlots,settings:sceneSettings,canvas,error:''});
    }).catch(()=>{
      if(!canceled) setMockupResult({slots:mockupSlots,settings:sceneSettings,canvas:null,error:'Could not create the mockup. Please try again.'});
    }),100);
    return ()=>{canceled=true;window.clearTimeout(timer)};
  },[isMockup,activeMockup,mockupSlots,mockupRetry,mockupResult,sceneSettings,mockupCurrent]);

  useEffect(()=>{
    const url=new URL(window.location.href);
    if(url.searchParams.get('mode')==='collage'){
      url.searchParams.set('mode','mockups');
      window.history.replaceState(window.history.state,'',url);
    }
  },[]);

  // Mobile Floating Menu States
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeMobileSection, setActiveMobileSection] = useState<string | null>(null);
  const [isMobileAdjusting, setIsMobileAdjusting] = useState(false);

  // Collage canvas default settings
  const [collageSettings, setCollageSettings] = useState<CollageSettings>({
    backgroundType: 'texture',
    backgroundColor: '#121316',
    backgroundTexture: 'concrete',
    backgroundImageUrl: null,
    aspectRatio: '16:9',
  });

  // Keep track of the active card list based on current view mode
  const activeCards = mode === 'single' 
    ? (singleCard ? [singleCard] : []) 
    : collageCards;

  // Keep selection valid when switching modes or removing a card.
  useEffect(() => {
    const next = mode === 'single' ? singleCard?.id ?? null
      : collageCards.some(card => card.id === selectedCardId) ? selectedCardId : collageCards[0]?.id ?? null;
    if (next !== selectedCardId) setSelectedCardId(next);
  }, [mode, singleCard, collageCards, selectedCardId]);

  // Release replaced/deleted uploads, but keep URLs alive until an export finishes.
  const previousUrls = useRef(new Set<string>());
  useEffect(() => {
    if (isExporting) return;
    const current = new Set<string>();
    for (const card of [singleCard, ...collageCards, ...Object.values(mockupDrafts).flat()]) {
      for (const url of [card?.imageUrl, card?.imageUrl2]) {
        if (url?.startsWith('blob:')) current.add(url);
      }
    }
    if (collageSettings.backgroundImageUrl?.startsWith('blob:')) current.add(collageSettings.backgroundImageUrl);
    for (const url of previousUrls.current) if (!current.has(url)) URL.revokeObjectURL(url);
    previousUrls.current = current;
  }, [singleCard, collageCards, mockupDrafts, collageSettings.backgroundImageUrl, isExporting]);

  const landingFilter = FILTER_PRESETS.find(preset=>preset.id===new URLSearchParams(window.location.search).get('filter'));
  const makeCard = (id: string, imageUrl: string, width: number, height: number, captionText?: string): PolaroidCardType => ({
    id, imageUrl, originalWidth: width, originalHeight: height,
    filter: { ...DEFAULT_FILTER_SETTINGS, ...(mode==='single' ? landingFilter?.settings : undefined) },
    frame: { ...DEFAULT_FRAME_SETTINGS, caption: captionText ?? DEFAULT_FRAME_SETTINGS.caption, dateText: getFormattedCurrentDate() },
    x: 50, y: 50, rotation: -4 + Math.random() * 8, scale: 1, zIndex: 1,
  });

  const addCollageCard = (card: PolaroidCardType) => {
    card.x = 25 + Math.random() * 50;
    card.y = 25 + Math.random() * 50;
    setCollageCards(prev => [...prev, { ...card, zIndex: Math.max(0, ...prev.map(c => c.zIndex)) + 1 }]);
    setSelectedCardId(card.id);
  };

  const handleUploadSingleImage = async (file: File) => {
    try {
      const { url, width, height } = await loadLocalImage(file);
      setSingleCard(previous => previous
        ? { ...previous, imageUrl: url, originalWidth: width, originalHeight: height }
        : makeCard('single-polaroid', url, width, height));
    } catch (error) { reportImageError(error); }
  };

  const handleAddCollageCard = async (file: File) => {
    try {
      const { url, width, height } = await loadLocalImage(file);
      addCollageCard(makeCard(nextCardId(), url, width, height));
    } catch (error) { reportImageError(error); }
  };

  const handleLoadSample = async (sampleIndex: number) => {
    const sample = SAMPLE_PHOTOS[sampleIndex];
    try {
      const img = await loadImage(sample.url);
      const card = makeCard(mode === 'single' ? 'single-polaroid' : nextCardId(), sample.url, img.naturalWidth, img.naturalHeight, sample.caption);
      if (mode === 'single') setSingleCard(card); else addCollageCard(card);
    } catch { reportImageError(new Error('The sample could not load. Try uploading a photo instead.')); }
  };

  // 3. Card Modification Triggers
  const handleLoadMockup = async (presetId: string) => {
    const mockup = MOCKUP_PRESETS.find(m => m.id === presetId);
    if (!mockup) return;

    if (collageCards.length && !confirm('Replace the current collage with this template?')) return;
    setIsExporting(true);

    try {
      const loadedCards = await Promise.all(
        mockup.cards.map(async (cardTemplate, index) => {
          const cardId = nextCardId();
          const image = await loadImage(cardTemplate.defaultImageUrl);
          
          const filterSettings = {
            ...DEFAULT_FILTER_SETTINGS,
            ...(cardTemplate.presetName ? FILTER_PRESETS.find(p => p.id === cardTemplate.presetName)?.settings : {})
          };

          return {
            id: cardId,
            imageUrl: cardTemplate.defaultImageUrl,
            originalWidth: image.naturalWidth,
            originalHeight: image.naturalHeight,
            filter: filterSettings,
            frame: {
              ...DEFAULT_FRAME_SETTINGS,
              caption: cardTemplate.caption,
              style: cardTemplate.style,
              dateText: getFormattedCurrentDate(),
            },
            x: cardTemplate.x,
            y: cardTemplate.y,
            rotation: cardTemplate.rotation,
            scale: cardTemplate.scale,
            zIndex: cardTemplate.zIndex,
          };
        })
      );

      if (mockup.backgroundImageUrl) await loadImage(mockup.backgroundImageUrl);
      setMode('collage');
      setCollageCards(loadedCards);
      setCollageSettings({
        backgroundType: mockup.backgroundType,
        backgroundColor: mockup.backgroundColor,
        backgroundTexture: mockup.backgroundTexture,
        backgroundImageUrl: mockup.backgroundImageUrl,
        aspectRatio: mockup.aspectRatio,
        mockupId: mockup.id,
      });

      if (loadedCards.length > 0) {
        setSelectedCardId(loadedCards[loadedCards.length - 1].id);
      }
    } catch (err) {
      console.error('Failed to load mockup templates:', err);
      reportImageError(new Error('The collage template could not load. Your existing work has not been changed.'));
    } finally {
      setIsExporting(false);
    }
  };

  const handleReplaceCardImage = async (id: string, file: File) => {
    try {
      const { url, width, height } = await loadLocalImage(file);
      const update = { imageUrl: url, originalWidth: width, originalHeight: height };
      if (id === 'single-polaroid') setSingleCard(prev => prev ? { ...prev, ...update } : prev);
      else setCollageCards(prev => prev.map(c => c.id === id ? { ...c, ...update } : c));
    } catch (error) { reportImageError(error); }
  };

  const handleUpdateCardFilter = (id: string, filterUpdate: Partial<FilterSettings>) => {
    if (mode === 'single' && singleCard) {
      setSingleCard({
        ...singleCard,
        filter: { ...singleCard.filter, ...filterUpdate }
      });
    } else {
      setCollageCards(prev => prev.map(c => c.id === id ? { ...c, filter: { ...c.filter, ...filterUpdate } } : c));
    }
  };

  const handleUpdateCardFrame = (id: string, frameUpdate: Partial<FrameSettings>) => {
    if (mode === 'single' && singleCard) {
      setSingleCard({
        ...singleCard,
        frame: { ...singleCard.frame, ...frameUpdate }
      });
    } else {
      setCollageCards(prev => prev.map(c => c.id === id ? { ...c, frame: { ...c.frame, ...frameUpdate } } : c));
    }
  };

  const handleUpdateCardLayout = (id: string, layoutUpdate: { x?: number; y?: number; rotation?: number; scale?: number }) => {
    if (mode === 'single' && singleCard) {
      setSingleCard({ ...singleCard, ...layoutUpdate });
    } else {
      setCollageCards(prev => prev.map(c => c.id === id ? { ...c, ...layoutUpdate } : c));
    }
  };

  const handleUpdateCardDoubleExposure = (
    id: string, 
    update: { 
      doubleExposureEnabled?: boolean; 
      imageUrl2?: string; 
      image1Opacity?: number; 
      image2Opacity?: number; 
      image1Gamma?: number; 
      image2Gamma?: number; 
    }
  ) => {
    if (mode === 'single' && singleCard) {
      setSingleCard({
        ...singleCard,
        ...update
      });
    } else {
      setCollageCards(prev => prev.map(c => c.id === id ? { ...c, ...update } : c));
    }
  };

  const handleUpdateCardLayers = (id: string, action: 'front' | 'back' | 'up' | 'down') => {
    setCollageCards(prev => {
      const sorted = [...prev].sort((a, b) => a.zIndex - b.zIndex);
      const index = sorted.findIndex(c => c.id === id);
      if (index < 0) return prev;
      const destination = action === 'front' ? sorted.length - 1 : action === 'back' ? 0
        : Math.max(0, Math.min(sorted.length - 1, index + (action === 'up' ? 1 : -1)));
      const [card] = sorted.splice(index, 1);
      sorted.splice(destination, 0, card);
      return sorted.map((c, i) => ({ ...c, zIndex: i + 1 }));
    });
  };

  const handleDeleteCard = (id: string) => {
    if (mode === 'single') {
      setSingleCard(null);
      setSelectedCardId(null);
    } else {
      setCollageCards(prev => prev.filter(c => c.id !== id));
      if (selectedCardId === id) {
        setSelectedCardId(null);
      }
    }
  };

  const editedPhotos = [
    ...(singleCard ? [{card:singleCard,label:'Single photo'}] : []),
    ...collageCards.map((card,i)=>({card,label:'Collage photo '+(i+1)}))
  ];
  const copyMockupCard = (card:PolaroidCardType):PolaroidCardType => ({...card,id:nextCardId(),filter:{...card.filter},frame:{...card.frame,aspectRatio:'4:5'}});
  const selectMockup=(template:PhotoMockup)=>{
    if(template.id===activeMockup.id) return;
    const photos=mockupSlots.some(card=>!card.imageUrl.startsWith('/samples/'))?mockupSlots:editedPhotos.map(p=>p.card);
    setMockupDrafts(prev=>prev[template.id]?prev:{...prev,[template.id]:photos.length?template.slots.map((_,i)=>copyMockupCard(photos[i%photos.length])):sampleMockupCards(template)});
    setMockupId(template.id);
    setSelectedMockupSlot(0);
    setMockupResult(null);
    setIsMobileMenuOpen(false);setActiveMobileSection(null);setIsMobileAdjusting(false);
  };
  const updateMockupCard = (id:string,update:(card:PolaroidCardType)=>PolaroidCardType) => {
    setMockupSlots(prev=>prev.map(card=>card.id===id?update(card):card));
  };
  const fillMockup = (cards:PolaroidCardType[]) => {
    if(cards.length) setMockupSlots(Array.from({length:activeMockup.slots.length},(_,i)=>copyMockupCard(cards[i%cards.length])));
  };
  const chooseMockupPhoto = (index:number,card:PolaroidCardType) => {
    setMockupSlots(prev=>prev.map((c,i)=>i===index?copyMockupCard(card):c));
  };
  const handleMockupUpload = async (index:number,file:File) => {
    setSelectedMockupSlot(index);
    setMockupUploads(n=>n+1);
    try {
      const {url,width,height}=await loadLocalImage(file);
      setMockupSlots(prev=>prev.map((card,i)=>i===index?{...card,imageUrl:url,originalWidth:width,originalHeight:height,imageUrl2:undefined,doubleExposureEnabled:false}:card));
    } catch(error){reportImageError(error);} finally {setMockupUploads(n=>Math.max(0,n-1));}
  };

  // 4. Board Reset action
  const handleReset = () => {
    if (!confirm(isMockup ? 'Reset this mockup to its example photos?' : 'Clear the current work? This cannot be undone.')) return;
    if (isMockup) { setMockupSlots(sampleMockupCards(activeMockup)); if(activeMockup.birthday)setBirthdaySettings(DEFAULT_BIRTHDAY_SETTINGS); setSelectedMockupSlot(0); return; }
    if (mode === 'single') {
      setSingleCard(null);
    } else {
      setCollageCards([]);
      setSelectedCardId(null);
    }
  };

  // 5. HD Canvas Download Export action
  const handleExport = async () => {
    if (isExporting || (isMockup ? (!mockupReady || mockupUploads>0) : activeCards.length === 0)) return;
    setIsExporting(true);

    try {
      // Small simulated delay for loading visual feedback
      await new Promise(resolve => setTimeout(resolve, 600));

      let canvas: HTMLCanvasElement;
      let filename = '';

      if (isMockup && mockupResult?.canvas) {
        canvas = mockupResult.canvas;
        filename = `stilltape-${activeMockup.id}${sceneSettings?'-'+sceneSettings.age:''}-${Date.now()}.png`;
      } else if (mode === 'single' && singleCard) {
        canvas = await renderPolaroidToCanvas(singleCard, 1600); // Super crisp 1600px print width
        filename = `stilltape-print-${Date.now()}.png`;
      } else {
        canvas = await renderCollageToCanvas(collageCards, collageSettings, 2400); // 2400px ultra high-res tabletop
        filename = `stilltape-collage-${Date.now()}.png`;
      }

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) {
        throw new Error('Failed to create canvas blob');
      }

      const blobUrl = URL.createObjectURL(blob);

      // Trigger download click with body appending for maximum browser compatibility
      const link = document.createElement('a');
      link.download = filename;
      link.href = blobUrl;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();

      // Clean up after a delay
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
      }, 1000);
    } catch (e) {
      console.error('HD Render failed:', e);
      alert('An error occurred during high-definition photo rendering. Please try again with a different image.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div id="app-root-container" className="flex flex-col h-dvh bg-[#e0e5d9] retro-grid font-sans text-slate-900 overflow-hidden">
      
      {/* App Header */}
      <Header
        mode={isMockup ? 'mockups' : 'single'}
        setMode={(newMode) => {
          setIsMobileMenuOpen(false); setActiveMobileSection(null); setIsMobileAdjusting(false);
          if (newMode==='mockups') {
            if(!mockupVisited.current) {
              fillMockup(activeCards);
              mockupVisited.current=true;
            }
            setIsMockup(true);
            return;
          }
          setIsMockup(false);
          setMode('single');
        }}
        onExport={handleExport}
        isExporting={isExporting}
        onReset={handleReset}
        hasCards={isMockup || activeCards.length > 0}
        canExport={isMockup ? mockupReady && mockupUploads===0 : activeCards.length > 0}
      />

      {isMockup ? <MockupWorkspace
        template={activeMockup} templates={PHOTO_MOCKUPS} onSelectTemplate={selectMockup}
        birthdaySettings={sceneSettings} onBirthdaySettings={setBirthdaySettings}
        slots={mockupSlots} editedPhotos={editedPhotos}
        canvas={mockupResult?.canvas ?? null}
        busy={mockupBusy} error={mockupError}
        selectedSlot={selectedMockupSlot} onSelectSlot={setSelectedMockupSlot}
        onUpload={handleMockupUpload} onChoose={(index,card)=>{chooseMockupPhoto(index,card);setSelectedMockupSlot(index)}}
        editor={<Sidebar mode="single" cards={mockupSlots} selectedCardId={mockupSlots[selectedMockupSlot]?.id ?? null}
          collageSettings={collageSettings} mockupSlotName={(activeMockup.slots[selectedMockupSlot]?.label??'Photo')} mockupCaptionHidden={!activeMockup.slots[selectedMockupSlot]?.caption}
          onUpdateCardFilter={(id,filter)=>updateMockupCard(id,card=>({...card,filter:{...card.filter,...filter}}))}
          onUpdateCardFrame={(id,frame)=>updateMockupCard(id,card=>({...card,frame:{...card.frame,...frame}}))}
          onUpdateCardDoubleExposure={(id,update)=>updateMockupCard(id,card=>({...card,...update}))}
          onUpdateCardLayout={()=>{}} onUpdateCollageSettings={()=>{}} onDeleteCard={()=>{}} />}
        onImport={()=>fillMockup(editedPhotos.map(p=>p.card))}
        onRetry={()=>{setMockupResult(null);setMockupRetry(n=>n+1)}}
      /> : <>

      {/* Main Studio Body */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        
        {/* Studio tabletop board */}
        <div className="flex-1 lg:flex-1 h-full flex flex-col min-h-0 lg:border-r border-[#d9d5ca]">
          
          {/* Quick aesthetic header guide - 90s style */}
          {activeCards.length === 0 && (
            <>
              {/* Mobile Header Guide - Dropdown selection */}
              <div className="lg:hidden p-3 bg-[#efede5] border-b-[3px] border-black text-center animate-fade-in shadow-md flex items-center justify-center gap-2.5">
                <span className="text-[11px] text-black font-pixel uppercase tracking-widest font-bold">
                  Try a sample:
                </span>
                <select
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    if (val.startsWith('sample-')) {
                      const idx = parseInt(val.split('-')[1]);
                      handleLoadSample(idx);
                    } else if (val.startsWith('mockup-')) {
                      const id = val.split('mockup-')[1];
                      handleLoadMockup(id);
                    }
                    e.target.value = ""; // Reset after selection
                  }}
                  className="bg-[#ead3a0] hover:bg-[#dfe6d5] text-[11px] font-black text-black px-3 py-1.5 border-2 border-black brutal-shadow cursor-pointer font-retro outline-none"
                  defaultValue=""
                >
                  <option value="" disabled>Choose a sample</option>
                  <optgroup label="Sample Camera Photos">
                    {SAMPLE_PHOTOS.map((sample, idx) => (
                      <option key={idx} value={`sample-${idx}`}>
                        {sample.name}
                      </option>
                    ))}
                  </optgroup>
                  {mode === 'collage' && (
                    <optgroup label="Mockup Template Scenes">
                      {MOCKUP_PRESETS.map((mockup) => (
                        <option key={mockup.id} value={`mockup-${mockup.id}`}>
                          {mockup.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              {/* Desktop Header Guide - Full layout with retro buttons */}
              <div className="hidden lg:flex flex-col gap-3 p-4 bg-[#efede5] border-b-[3px] border-black text-center animate-fade-in shadow-md">
                <div>
                  <p className="text-xs text-black font-pixel uppercase tracking-widest text-[14px] font-bold">
                    Try an example photo
                  </p>
                  <div className="flex items-center justify-center gap-2.5 mt-1.5 flex-wrap">
                    {SAMPLE_PHOTOS.map((sample, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleLoadSample(idx)}
                        className="px-4 py-1.5 bg-[#ead3a0] hover:bg-[#dfe6d5] text-xs font-black text-black transition-all cursor-pointer flex items-center gap-1.5 border-2 border-black brutal-shadow"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-black" />
                        {sample.name}
                      </button>
                    ))}
                  </div>
                </div>
                
                {mode === 'collage' && (
                  <div className="pt-2.5 border-t border-black/10">
                    <p className="text-xs text-black font-pixel uppercase tracking-widest text-[14px] font-bold">
                      Or start with a collage template
                    </p>
                    <div className="flex items-center justify-center gap-2.5 mt-1.5 flex-wrap">
                      {MOCKUP_PRESETS.map((mockup) => (
                        <button
                          key={mockup.id}
                          onClick={() => handleLoadMockup(mockup.id)}
                          className="px-3 py-1.5 bg-[#d7dfd0] hover:bg-[#e0e7d9] text-[11px] font-black text-black transition-all cursor-pointer flex items-center gap-1.5 border-2 border-black brutal-shadow"
                        >
                          <ImageIcon className="w-3.5 h-3.5 text-black" />
                          {mockup.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Interactive Workspace */}
          <Workspace
            mode={mode}
            cards={activeCards}
            selectedCardId={selectedCardId}
            collageSettings={collageSettings}
            onSelectCard={setSelectedCardId}
            onAddCard={handleAddCollageCard}
            onDeleteCard={handleDeleteCard}
            onUpdateCardLayout={handleUpdateCardLayout}
            onUpdateCardLayers={handleUpdateCardLayers}
            onUploadSingleImage={handleUploadSingleImage}
            onReplaceCardImage={handleReplaceCardImage}
          />
        </div>

        {/* Settings panel sidebar (Desktop only) */}
        <div className="hidden lg:block h-full w-[380px] shrink-0 min-h-0">
          <Sidebar
            mode={mode}
            cards={activeCards}
            selectedCardId={selectedCardId}
            collageSettings={collageSettings}
            onUpdateCardFilter={handleUpdateCardFilter}
            onUpdateCardFrame={handleUpdateCardFrame}
            onUpdateCardLayout={handleUpdateCardLayout}
            onUpdateCardDoubleExposure={handleUpdateCardDoubleExposure}
            onUpdateCollageSettings={(updated) => setCollageSettings(prev => ({ ...prev, ...updated }))}
            onDeleteCard={handleDeleteCard}
            onLoadMockup={handleLoadMockup}
            onReplaceCardImage={handleReplaceCardImage}
          />
        </div>
      </div>

      </>}

      {/* Floating settings panel for mobile view (all editor modes) */}
      {(isMockup || activeCards.length > 0) && (
        <Sidebar
          mode={isMockup ? 'single' : mode}
          cards={isMockup ? mockupSlots : activeCards}
          selectedCardId={isMockup ? mockupSlots[selectedMockupSlot]?.id ?? null : selectedCardId}
          mockupSlotName={isMockup ? (activeMockup.slots[selectedMockupSlot]?.label??'Photo') : undefined}
          mockupCaptionHidden={isMockup && !activeMockup.slots[selectedMockupSlot]?.caption}
          collageSettings={collageSettings}
          onUpdateCardFilter={isMockup ? (id,filter)=>updateMockupCard(id,card=>({...card,filter:{...card.filter,...filter}})) : handleUpdateCardFilter}
          onUpdateCardFrame={isMockup ? (id,frame)=>updateMockupCard(id,card=>({...card,frame:{...card.frame,...frame}})) : handleUpdateCardFrame}
          onUpdateCardLayout={handleUpdateCardLayout}
          onUpdateCardDoubleExposure={isMockup ? (id,update)=>updateMockupCard(id,card=>({...card,...update})) : handleUpdateCardDoubleExposure}
          onUpdateCollageSettings={(updated) => setCollageSettings(prev => ({ ...prev, ...updated }))}
          onDeleteCard={handleDeleteCard}
          onLoadMockup={handleLoadMockup}
          onReplaceCardImage={handleReplaceCardImage}
          isMobileView={true}
          activeMobileSection={activeMobileSection}
          onCloseMobileSection={() => {
            setActiveMobileSection(null);
            setIsMobileMenuOpen(false);
            setIsMobileAdjusting(false);
          }}
          onBackToMenu={() => {
            setActiveMobileSection(null);
            setIsMobileMenuOpen(true);
            setIsMobileAdjusting(false);
          }}
          isAdjusting={isMobileAdjusting}
          setIsAdjusting={setIsMobileAdjusting}
        />
      )}

      {/* Mobile Floating Trigger & Options Stack */}
      {(isMockup || activeCards.length > 0) && (
        <div className="lg:hidden">
          {/* Main Floating Trigger Button at bottom center */}
          {!isMobileMenuOpen && !activeMobileSection && (
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="fixed bottom-6 left-1/2 -translate-x-1/2 w-14 h-14 bg-black border-3 border-white rounded-full flex items-center justify-center shadow-md active:scale-95 transition-all z-40 cursor-pointer "
              title="Edit Controls" aria-label="Edit Controls"
            >
              <Sliders className="w-6 h-6 text-[#ead3a0]" />
            </button>
          )}

          {/* Overlay when menu is expanded */}
          {isMobileMenuOpen && (
            <div 
              onClick={() => {
                setIsMobileMenuOpen(false);
                setActiveMobileSection(null);
              }}
              className="fixed inset-0 bg-black/50 z-40 transition-opacity animate-fade-in"
            />
          )}

          {/* Vertical options stack on the right side of the screen */}
          {isMobileMenuOpen && (
            <div className="fixed bottom-6 right-6 flex flex-col items-end gap-3.5 z-50 animate-fade-in max-h-[calc(100dvh-48px)] overflow-y-auto">
              {isMockup && <span className="bg-[#294d39] text-white border border-white px-3 py-1.5 text-xs font-bold">Editing {(activeMockup.slots[selectedMockupSlot]?.label??'Photo')} photo</span>}
              {/* Category selection buttons */}
              {[
                { id: 'presets', label: 'Retro Filters', icon: <Sparkles className="w-5 h-5 text-white" /> },
                { id: 'filters', label: 'Fine-Tune Sliders', icon: <Sliders className="w-5 h-5 text-white" /> },
                { id: 'frame', label: 'Borders & Paper', icon: <Compass className="w-5 h-5 text-white" /> },
                { id: 'caption', label: 'Caption', icon: <Type className="w-5 h-5 text-white" /> },
                { id: 'doubleExposure', label: 'Double exposure', icon: <ImageIcon className="w-5 h-5 text-[#eab6a0]" /> },
                ...(!isMockup && mode === 'collage' ? [{ id: 'collage', label: 'Canvas Background', icon: <Layout className="w-5 h-5 text-white" /> }] : []),
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setActiveMobileSection(cat.id);
                    setIsMobileMenuOpen(false); // Close menu to focus on the settings panel
                  }}
                  className="flex items-center gap-3 active:scale-95 transition-transform cursor-pointer group"
                >
                  <span className="bg-[#ead3a0] text-black border-2 border-black font-pixel text-[10px] font-extrabold px-2.5 py-1 uppercase tracking-wider shadow-sm">
                    {cat.label}
                  </span>
                  <div className="w-12 h-12 bg-black border-2 border-white rounded-full flex items-center justify-center shadow-lg group-hover:bg-slate-900">
                    {cat.icon}
                  </div>
                </button>
              ))}

              {/* Bottom-most close button in the stack (just like reference image) */}
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 active:scale-95 transition-transform cursor-pointer group"
              >
                <span className="bg-red-500 text-white border-2 border-black font-pixel text-[10px] font-extrabold px-2.5 py-1 uppercase tracking-wider shadow-sm">
                  Close
                </span>
                <div className="w-12 h-12 bg-red-600 border-2 border-white rounded-full flex items-center justify-center shadow-lg group-hover:bg-red-500">
                  <X className="w-5 h-5 text-white" />
                </div>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
