import { LegalLinks } from './LegalLinks';
import React, { useRef, useState } from 'react';
import { PolaroidCard as PolaroidCardType } from '../types';
import { PolaroidCard } from './PolaroidCard';
import { Upload } from 'lucide-react';

interface WorkspaceProps {
  card: PolaroidCardType | null;
  onUploadSingleImage: (file: File) => void;
}

export const Workspace: React.FC<WorkspaceProps> = ({ card, onUploadSingleImage }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };
  const handleDragLeave = () => setIsDraggingOver(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files[0];
    if (file) onUploadSingleImage(file);
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUploadSingleImage(file);
    e.target.value = '';
  };
  const triggerFileInput = () => fileInputRef.current?.click();

  return (
    <div 
      id="workspace-container"
      className="flex-1 flex flex-col items-center p-3 md:p-6 bg-[#e0e5d9] retro-grid relative overflow-y-auto min-h-0"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
      />

      {/* Drag & Drop Overlay */}
      {isDraggingOver && (
        <div className="absolute inset-0 bg-[#ead3a0]/90 border-[6px] border-double border-black z-50 flex flex-col items-center justify-center pointer-events-none transition-all brutal-shadow">
          <Upload className="w-16 h-16 text-black  mb-4" />
          <p className="text-black text-xl font-pixel uppercase tracking-widest font-bold">Drop your photo here!</p>
          <p className="text-black text-sm font-mono mt-1">Supports PNG, JPG, JPEG, WEBP</p>
        </div>
      )}

        <div className="w-full max-w-2xl flex flex-col items-center justify-center py-6 my-auto shrink-0">
          {!card ? (
            /* Upload Placeholder - 90s brutalist retro */
            <button
              onClick={triggerFileInput}
              className="upload-card p-8 border-4 border-black rounded-none bg-[#efede5] flex flex-col items-center justify-center gap-4 group cursor-pointer hover:bg-[#f3ead9] transition-all duration-100 w-full max-w-md aspect-[4/3] text-center brutal-shadow"
            >
              <div className="w-16 h-16 bg-white border-2 border-black rounded-none flex items-center justify-center group-hover:bg-[#ead3a0] group-hover:text-black text-black transition-all duration-100 shadow-sm">
                <Upload className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h2 className="font-pixel text-[18px] uppercase tracking-wider text-black font-bold">Choose a photo</h2>
                <p className="text-xs font-mono text-black/85 max-w-xs mx-auto leading-relaxed">
                  Drop an image here, or browse files.<br/>
                  JPG, PNG or WebP
                </p>
              </div>
            </button>
          ) : (
            /* Active Polaroid Render */
            <div className="w-full flex flex-col items-center gap-6">
              <div className="relative w-full max-w-[412px] p-4">
                <PolaroidCard card={card} />
              </div>
              <button onClick={triggerFileInput} className="replace-photo-button">
                <Upload className="w-4 h-4" />
                Replace photo
              </button>
            </div>
          )}
        </div>
      <LegalLinks />
    </div>
  );
};
