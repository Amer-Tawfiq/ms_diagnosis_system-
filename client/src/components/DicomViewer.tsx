import { useEffect, useRef, useState } from 'react';
import { Button } from "@/components/ui/button";
import { 
  ZoomIn, 
  ZoomOut, 
  Move, 
  Sun, 
  RotateCw, 
  FlipHorizontal,
  Maximize,
  Layers,
  Eye,
  EyeOff,
  Grid
} from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Toggle } from "@/components/ui/toggle";

interface DicomViewerProps {
  file: File | null;
  onLoad?: () => void;
}

export function DicomViewer({ file, onLoad }: DicomViewerProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(100);
  const [windowLevel, setWindowLevel] = useState(50);
  const [activeTool, setActiveTool] = useState<'pan' | 'zoom' | 'wwwc'>('wwwc');
  const [showMask, setShowMask] = useState(true);
  const [viewMode, setViewMode] = useState<'axial' | 'sagittal' | 'coronal'>('axial');
  const [sliceIndex, setSliceIndex] = useState(14);

  useEffect(() => {
    if (file && onLoad) {
      setTimeout(onLoad, 1000);
    }
  }, [file, onLoad]);

  return (
    <div className="flex flex-col h-full bg-black border border-slate-800 rounded-sm overflow-hidden">
      {/* Toolbar */}
      <div className="h-12 bg-slate-900 border-b border-slate-800 flex items-center px-2 gap-1">
        <Button 
          variant={activeTool === 'wwwc' ? "secondary" : "ghost"} 
          size="icon" 
          className="h-8 w-8 text-slate-300 hover:text-white"
          onClick={() => setActiveTool('wwwc')}
          title="Window/Level"
        >
          <Sun className="h-4 w-4" />
        </Button>
        <Button 
          variant={activeTool === 'pan' ? "secondary" : "ghost"} 
          size="icon" 
          className="h-8 w-8 text-slate-300 hover:text-white"
          onClick={() => setActiveTool('pan')}
          title="Pan"
        >
          <Move className="h-4 w-4" />
        </Button>
        <Button 
          variant={activeTool === 'zoom' ? "secondary" : "ghost"} 
          size="icon" 
          className="h-8 w-8 text-slate-300 hover:text-white"
          onClick={() => setActiveTool('zoom')}
          title="Zoom"
        >
          <ZoomIn className="h-4 w-4" />
        </Button>
        
        <div className="w-px h-6 bg-slate-700 mx-2" />
        
        <Toggle 
          pressed={showMask} 
          onPressedChange={setShowMask}
          className="h-8 w-8 data-[state=on]:bg-red-900/50 data-[state=on]:text-red-400"
          title="Toggle Lesion Mask"
        >
          {showMask ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </Toggle>

        <div className="w-px h-6 bg-slate-700 mx-2" />

        <div className="flex bg-slate-800 rounded-sm p-0.5">
          <Button 
            variant={viewMode === 'axial' ? "secondary" : "ghost"} 
            size="sm" 
            className="h-7 text-xs px-2"
            onClick={() => setViewMode('axial')}
          >
            AX
          </Button>
          <Button 
            variant={viewMode === 'sagittal' ? "secondary" : "ghost"} 
            size="sm" 
            className="h-7 text-xs px-2"
            onClick={() => setViewMode('sagittal')}
          >
            SAG
          </Button>
          <Button 
            variant={viewMode === 'coronal' ? "secondary" : "ghost"} 
            size="sm" 
            className="h-7 text-xs px-2"
            onClick={() => setViewMode('coronal')}
          >
            COR
          </Button>
        </div>
        
        <div className="flex-1" />
        
        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-white">
          <Maximize className="h-4 w-4" />
        </Button>
      </div>

      {/* Main Viewport */}
      <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden" ref={canvasRef}>
        {file ? (
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Simulated DICOM Image */}
            <div 
              className="relative"
              style={{ 
                transform: `scale(${zoom / 100})`,
                transition: 'transform 0.1s ease-out'
              }}
            >
              <img 
                src="/images/mri-scan-sample.jpg" 
                alt="DICOM View" 
                className="max-w-full max-h-full object-contain"
                style={{ 
                  filter: `brightness(${windowLevel + 50}%) contrast(${windowLevel + 50}%)`
                }}
              />
              
              {/* Lesion Mask Overlay */}
              {showMask && (
                <div className="absolute inset-0 opacity-60 mix-blend-screen pointer-events-none">
                  {/* Simulated Mask: Red highlights on specific areas */}
                  <div className="absolute top-[40%] left-[45%] w-4 h-6 bg-red-600 blur-sm rounded-full animate-pulse" />
                  <div className="absolute top-[35%] left-[55%] w-3 h-3 bg-red-600 blur-sm rounded-full animate-pulse" />
                  <div className="absolute top-[50%] left-[40%] w-2 h-2 bg-red-600 blur-sm rounded-full" />
                </div>
              )}
            </div>
            
            {/* DICOM Overlays */}
            <div className="absolute top-4 left-4 text-xs font-mono text-yellow-500 space-y-1 pointer-events-none">
              <p>PATIENT: AHMED ALI</p>
              <p>ID: MS-2024-101</p>
              <p>DOB: 1990-05-12</p>
              <p>SEX: M</p>
            </div>
            
            <div className="absolute top-4 right-4 text-xs font-mono text-white space-y-1 pointer-events-none text-right">
              <p>STUDY: BRAIN MRI</p>
              <p>SERIES: {viewMode.toUpperCase()}_T2_FLAIR</p>
              <p>DATE: 2026-01-15</p>
              <p>TIME: 09:30:45</p>
            </div>

            <div className="absolute bottom-4 left-4 text-xs font-mono text-white space-y-1 pointer-events-none">
              <p>ZOOM: {zoom}%</p>
              <p>WW/WL: {windowLevel * 2} / {windowLevel}</p>
              <p className="text-red-400 font-bold">{showMask ? 'MASK: ON' : 'MASK: OFF'}</p>
            </div>
            
            <div className="absolute bottom-4 right-4 text-xs font-mono text-white space-y-1 pointer-events-none text-right">
              <p>IMG: {sliceIndex} / 176</p>
              <p>THICKNESS: 1.0mm</p>
            </div>
            
            {/* Orientation Markers */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-500">A</div>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-500">P</div>
            <div className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">R</div>
            <div className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">L</div>
          </div>
        ) : (
          <div className="text-slate-500 flex flex-col items-center">
            <Layers className="h-16 w-16 mb-4 opacity-20" />
            <p>No Image Loaded</p>
            <p className="text-xs mt-2">Select a patient and series to begin</p>
          </div>
        )}
      </div>

      {/* Scrollbar / Slice Navigation */}
      <div className="h-8 bg-slate-900 border-t border-slate-800 flex items-center px-4 gap-4">
        <span className="text-xs text-slate-400 font-mono w-12">SLICE</span>
        <Slider 
          value={[sliceIndex]}
          onValueChange={(vals) => setSliceIndex(vals[0])}
          max={176} 
          step={1} 
          className="flex-1"
        />
        <span className="text-xs text-slate-400 font-mono w-12 text-right">{sliceIndex}/176</span>
      </div>
    </div>
  );
}
