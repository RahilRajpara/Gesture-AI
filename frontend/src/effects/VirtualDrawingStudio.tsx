import React, { useEffect, useRef, useState } from 'react';
import { Download, Eraser, Paintbrush } from 'lucide-react';
import { TrackingSnapshot, VisualActionState } from '../types';

interface VirtualDrawingStudioProps {
  trackingRef: React.MutableRefObject<TrackingSnapshot>;
  actionStateRef: React.MutableRefObject<VisualActionState>;
  intensity: number;
}

const BRUSH_COLORS = [
  '#00D9FF',
  '#168BFF',
  '#865BFF',
  '#F5F7FF',
  '#22D3EE',
  '#E879F9',
];

export const VirtualDrawingStudio: React.FC<VirtualDrawingStudioProps> = ({
  trackingRef,
  actionStateRef,
  intensity,
}) => {
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cursorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [brushSize, setBrushSize] = useState(6);

  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const lastClearPulseRef = useRef(0);
  const lastColorIdxFromActionRef = useRef(0);
  const isMouseDrawingRef = useRef(false);

  const selectedColor = BRUSH_COLORS[selectedColorIdx % BRUSH_COLORS.length];
  const colorRef = useRef(selectedColor);
  colorRef.current = selectedColor;
  const sizeRef = useRef(brushSize);
  sizeRef.current = brushSize;

  const clearCanvas = () => {
    const c = drawCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx?.clearRect(0, 0, c.width, c.height);
    lastPtRef.current = null;
  };

  const savePng = () => {
    const c = drawCanvasRef.current;
    if (!c) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = c.width;
    exportCanvas.height = c.height;
    const eCtx = exportCanvas.getContext('2d');
    if (!eCtx) return;

    eCtx.fillStyle = '#070A12';
    eCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    eCtx.drawImage(c, 0, 0);

    const link = document.createElement('a');
    link.download = `gestureflow-drawing-${Date.now()}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  };

  // Resize canvases cleanly to match container
  useEffect(() => {
    const resize = () => {
      const box = containerRef.current;
      const dc = drawCanvasRef.current;
      const cc = cursorCanvasRef.current;
      if (!box || !dc || !cc) return;
      const w = Math.max(300, box.clientWidth);
      const h = Math.max(300, box.clientHeight);
      if (dc.width === w && dc.height === h) return;

      // Preserve existing drawing on resize
      const snapshot = document.createElement('canvas');
      snapshot.width = dc.width;
      snapshot.height = dc.height;
      snapshot.getContext('2d')?.drawImage(dc, 0, 0);

      dc.width = w;
      dc.height = h;
      cc.width = w;
      cc.height = h;
      dc.getContext('2d')?.drawImage(snapshot, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // 60 FPS air-drawing loop reading from trackingRef & actionStateRef
  useEffect(() => {
    let rafId = 0;

    const loop = () => {
      const dc = drawCanvasRef.current;
      const cc = cursorCanvasRef.current;
      const action = actionStateRef.current;
      const snap = trackingRef.current;

      if (dc && cc) {
        const dCtx = dc.getContext('2d');
        const cCtx = cc.getContext('2d');

        // Handle fist-hold clear pulse
        if (action.clearDrawingPulse !== lastClearPulseRef.current) {
          lastClearPulseRef.current = action.clearDrawingPulse;
          dCtx?.clearRect(0, 0, dc.width, dc.height);
          lastPtRef.current = null;
        }

        // Sync pinch tool selection color/size changes
        if (action.colorShiftIndex !== lastColorIdxFromActionRef.current) {
          lastColorIdxFromActionRef.current = action.colorShiftIndex;
          setSelectedColorIdx(action.colorShiftIndex % BRUSH_COLORS.length);
          setBrushSize(action.brushSize);
        }

        if (cCtx) {
          cCtx.clearRect(0, 0, cc.width, cc.height);
        }

        if (snap.hands.length > 0 && dCtx && cCtx) {
          const cx = ((action.pointerNdc.x + 1) * 0.5) * dc.width;
          const cy = ((1 - action.pointerNdc.y) * 0.5) * dc.height;

          // Draw hover cursor reticle
          cCtx.beginPath();
          cCtx.arc(cx, cy, sizeRef.current + 5, 0, Math.PI * 2);
          cCtx.strokeStyle = action.pointerActive ? colorRef.current : '#8996AA';
          cCtx.lineWidth = action.pointerActive ? 2 : 1.25;
          cCtx.stroke();

          if (action.pointerActive) {
            cCtx.beginPath();
            cCtx.arc(cx, cy, sizeRef.current * 0.5, 0, Math.PI * 2);
            cCtx.fillStyle = colorRef.current;
            cCtx.fill();

            if (lastPtRef.current) {
              dCtx.save();
              dCtx.strokeStyle = colorRef.current;
              dCtx.lineWidth = sizeRef.current;
              dCtx.lineCap = 'round';
              dCtx.lineJoin = 'round';
              dCtx.shadowColor = colorRef.current;
              dCtx.shadowBlur = 12 * intensity;
              dCtx.beginPath();
              dCtx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
              dCtx.lineTo(cx, cy);
              dCtx.stroke();
              dCtx.restore();
            }
            lastPtRef.current = { x: cx, y: cy };
          } else {
            lastPtRef.current = null;
          }
        } else if (!isMouseDrawingRef.current) {
          lastPtRef.current = null;
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [actionStateRef, trackingRef, intensity]);

  // Mouse/touch fallback drawing so users can also sketch manually
  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isMouseDrawingRef.current = true;
    lastPtRef.current = getLocalCoords(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isMouseDrawingRef.current || !drawCanvasRef.current) return;
    const dCtx = drawCanvasRef.current.getContext('2d');
    if (!dCtx || !lastPtRef.current) return;
    const pt = getLocalCoords(e);
    dCtx.save();
    dCtx.strokeStyle = selectedColor;
    dCtx.lineWidth = brushSize;
    dCtx.lineCap = 'round';
    dCtx.shadowColor = selectedColor;
    dCtx.shadowBlur = 12 * intensity;
    dCtx.beginPath();
    dCtx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    dCtx.lineTo(pt.x, pt.y);
    dCtx.stroke();
    dCtx.restore();
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    isMouseDrawingRef.current = false;
    lastPtRef.current = null;
  };

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-[#070A12]">
      {/* Subtle blueprint grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(0,217,255,0.28) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

      <canvas
        ref={drawCanvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
      />

      <canvas
        ref={cursorCanvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Drawing Toolbar */}
      <div className="glass-panel absolute top-4 left-1/2 -translate-x-1/2 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-2.5 z-10">
        <div className="flex items-center gap-1.5">
          <Paintbrush className="h-3.5 w-3.5 text-[#00D9FF]" />
          <span className="text-[11px] font-medium text-[#8996AA] mr-1">Ink</span>
          {BRUSH_COLORS.map((col, idx) => (
            <button
              key={col}
              onClick={() => setSelectedColorIdx(idx)}
              className={`h-5 w-5 rounded-full transition cursor-pointer ${
                selectedColorIdx === idx
                  ? 'ring-2 ring-white scale-110'
                  : 'opacity-70 hover:opacity-100'
              }`}
              style={{ backgroundColor: col }}
              title={`Select color ${col}`}
            />
          ))}
        </div>

        <div className="h-4 w-px bg-white/10" />

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#8996AA]">Size</span>
          <input
            type="range"
            min={2}
            max={20}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="gf-slider w-20"
          />
          <span className="font-mono text-[11px] text-[#00D9FF] w-6">{brushSize}</span>
        </div>

        <div className="h-4 w-px bg-white/10" />

        <button
          onClick={clearCanvas}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-[#F5F7FF] hover:bg-rose-500/20 hover:border-rose-400/40 transition cursor-pointer"
        >
          <Eraser className="h-3 w-3" />
          Clear
        </button>

        <button
          onClick={savePng}
          className="inline-flex items-center gap-1 rounded-lg bg-[#168BFF] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#00D9FF] hover:text-[#070A12] transition cursor-pointer"
        >
          <Download className="h-3 w-3" />
          Save PNG
        </button>
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 rounded-xl border border-white/10 bg-[#070A12]/75 px-3 py-1.5 text-[11px] text-[#8996AA] backdrop-blur-md">
        Point index finger to draw • Open palm to lift brush • Pinch to cycle color/size • Hold fist to clear
      </div>
    </div>
  );
};
