import React from 'react';
import { Download, Image as ImageIcon, RefreshCcw, LayoutTemplate, ChevronDown, Printer } from 'lucide-react';

interface HeaderProps {
  mode: 'single' | 'mockups' | 'print';
  setMode: (mode: 'single' | 'mockups' | 'print') => void;
  onExport: () => void;
  onExportPhoto: () => void;
  onPrintPhoto: () => void;
  isExporting: boolean;
  modeBusy?: boolean;
  onReset: () => void;
  hasCards: boolean;
  canExport?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ mode, setMode, onExport, onExportPhoto, onPrintPhoto, isExporting, modeBusy = false, onReset, hasCards, canExport = hasCards }) => (
  <header id="app-header" className="studio-header">
    <a href="/" aria-label="Stilltape home" className="studio-brand"><b>still</b><span>tape</span></a>
    <div className="studio-modes" aria-label="Editing mode">
      <button type="button" aria-pressed={mode === 'single'} disabled={modeBusy} onClick={() => setMode('single')}><ImageIcon size={16} /> <span>Single photo</span></button>
      <button type="button" aria-pressed={mode === 'mockups'} disabled={modeBusy} onClick={() => setMode('mockups')}><LayoutTemplate size={16} /> <span>Mockups</span></button>
      <button type="button" aria-pressed={mode === 'print'} disabled={modeBusy} onClick={() => setMode('print')}><Printer size={16} /> <span>Print sheets</span></button>
    </div>
    <div className="studio-actions">
      {hasCards && <button type="button" className="reset-button" onClick={onReset} disabled={modeBusy||isExporting} title="Reset" aria-label="Reset"><RefreshCcw size={17} /></button>}
      <button type="button" className="export-button" onClick={onExport} disabled={!canExport || isExporting}>
        <Download size={16} /> <span>{isExporting ? 'Exporting…' : mode === 'print' ? 'Download PDF' : 'Download HD'}</span>
      </button>
      {mode !== 'mockups' && canExport && !isExporting && (
        <details className="export-options">
          <summary title="More download options" aria-label="More download options"><ChevronDown size={16} /></summary>
          <div className="export-options-menu">
          <button type="button" onClick={(event) => {
            event.currentTarget.closest('details')?.removeAttribute('open');
            onExportPhoto();
          }}>{mode==='print'?'Download PNG':'Download photo only'}</button>
          {mode==='single'&&<button type="button" onClick={(event) => {
            event.currentTarget.closest('details')?.removeAttribute('open');
            onPrintPhoto();
          }}>Print this photo</button>}
          </div>
        </details>
      )}
    </div>
  </header>
);
