import React from 'react';
import { Download, Layers, Image as ImageIcon, RefreshCcw } from 'lucide-react';

interface HeaderProps {
  mode: 'single' | 'collage';
  setMode: (mode: 'single' | 'collage') => void;
  onExport: () => void;
  isExporting: boolean;
  onReset: () => void;
  hasCards: boolean;
}

export const Header: React.FC<HeaderProps> = ({ mode, setMode, onExport, isExporting, onReset, hasCards }) => (
  <header id="app-header" className="studio-header">
    <a href="/" aria-label="Stilltape home" className="studio-brand"><i aria-hidden="true" />stilltape<span>.</span></a>
    <div className="studio-modes" aria-label="Editing mode">
      <button type="button" aria-pressed={mode === 'single'} onClick={() => setMode('single')}><ImageIcon size={16} /> <span>Single photo</span></button>
      <button type="button" aria-pressed={mode === 'collage'} onClick={() => setMode('collage')}><Layers size={16} /> <span>Collage</span></button>
    </div>
    <div className="studio-actions">
      {hasCards && <button type="button" className="reset-button" onClick={onReset} title="Reset" aria-label="Reset"><RefreshCcw size={17} /></button>}
      <button type="button" className="export-button" onClick={onExport} disabled={!hasCards || isExporting}>
        <Download size={16} /> <span>{isExporting ? 'Exporting…' : 'Download HD'}</span>
      </button>
    </div>
  </header>
);
