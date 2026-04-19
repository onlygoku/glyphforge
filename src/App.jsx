import { useState, useRef, useEffect, useCallback } from 'react';
import { CHAR_SETS } from './asciiUtils';

// ── char sets ──────────────────────────────────────────────────────────────
const CHAR_SET_MAP = {
  standard: ' .:-=+*#%@',
  blocks:   ' ░▒▓█',
  braille:  ' ⠄⠆⠇⠖⠶⠦⠿',
  minimal:  ' .:+#@',
  matrix:   ' .01',
};

const CHAR_SET_OPTIONS = [
  { key: 'standard', label: 'Standard', preview: '@ # % * + = - : .' },
  { key: 'blocks',   label: 'Blocks',   preview: '█ ▓ ▒ ░' },
  { key: 'braille',  label: 'Braille',  preview: '⠿ ⠶ ⠦ ⠖ ⠒ ⠄' },
  { key: 'minimal',  label: 'Minimal',  preview: '. : + # @' },
  { key: 'matrix',   label: 'Matrix',   preview: '0 1 . 0 1' },
];

const SIDE_TABS = [
  { id: 'characters', label: 'Characters', icon: 'font_download' },
  { id: 'density',    label: 'Density',    icon: 'grid_view' },
  { id: 'contrast',   label: 'Contrast',   icon: 'contrast' },
  { id: 'export',     label: 'Export',     icon: 'ios_share' },
];

// ── pure render function (no hooks, no closures) ───────────────────────────
function renderToAscii(rawImageData, opts) {
  const { width, charSetKey, inverted, density, brightness, contrast, edgeEnhance } = opts;

  // 1. Apply brightness + contrast to a copy of pixel data
  const src = rawImageData.data;
  const pixels = new Uint8ClampedArray(src.length);
  // contrast factor (standard formula)
  const cf = (259 * (contrast * 255 + 255)) / (255 * (259 - contrast * 255));
  for (let i = 0; i < src.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      let v = src[i + c];
      // brightness
      v = v * brightness;
      // contrast
      v = cf * (v - 128) + 128;
      pixels[i + c] = Math.min(255, Math.max(0, v));
    }
    pixels[i + 3] = src[i + 3]; // alpha unchanged
  }

  // 2. Build char ramp
  let chars = CHAR_SET_MAP[charSetKey] || CHAR_SET_MAP.standard;
  if (inverted) chars = [...chars].reverse().join('');

  // 3. Convert to ASCII
  const iw = rawImageData.width;
  const ih = rawImageData.height;
  const aspect = 0.48;
  const height = Math.max(1, Math.round((ih / iw) * width * aspect));
  const lines = [];

  for (let row = 0; row < height; row++) {
    let line = '';
    for (let col = 0; col < width; col++) {
      const srcX = Math.floor((col / width) * iw);
      const srcY = Math.floor((row / height) * ih);
      const idx = (srcY * iw + srcX) * 4;

      const r = pixels[idx], g = pixels[idx + 1], b = pixels[idx + 2], a = pixels[idx + 3];
      let lum = (0.299 * r + 0.587 * g + 0.114 * b) * (a / 255);

      // edge enhance: compare with neighbour pixel
      if (edgeEnhance) {
        const nx = Math.min(srcX + 1, iw - 1);
        const ny = Math.min(srcY + 1, ih - 1);
        const i2 = (ny * iw + nx) * 4;
        const lum2 = 0.299 * pixels[i2] + 0.587 * pixels[i2 + 1] + 0.114 * pixels[i2 + 2];
        lum = Math.min(255, lum + Math.abs(lum - lum2) * 0.5);
      }

      // density: scale luminance so denser = more chars used
      lum = Math.min(255, lum * density);

      const charIdx = Math.min(chars.length - 1, Math.floor((lum / 255) * chars.length));
      line += chars[charIdx];
    }
    lines.push(line);
  }

  return lines.join('\n');
}

// ── Toggle component ───────────────────────────────────────────────────────
function Toggle({ checked, onChange }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex-shrink-0 ${checked ? 'bg-[#97a9ff]' : 'bg-[#262626]'}`}
    >
      <span
        className={`absolute top-[2px] left-[2px] w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-5' : 'translate-x-0'}`}
      />
    </button>
  );
}

// ── Slider component ───────────────────────────────────────────────────────
function Slider({ label, value, min, max, step, display, onChange }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between items-center">
        <span className="text-[11px] font-[Space_Grotesk] uppercase tracking-wider text-[#adaaaa]">{label}</span>
        <span className="text-[11px] font-mono text-[#97a9ff] tabular-nums">{display}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-1 rounded-full appearance-none cursor-pointer outline-none"
        style={{
          background: `linear-gradient(to right, #97a9ff ${pct}%, #333 ${pct}%)`,
        }}
      />
    </div>
  );
}

// ── Default placeholder ASCII ──────────────────────────────────────────────
const DEFAULT_ASCII = `@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@&%#((((#%&@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@@@@@@@@&%(,,............./@@@@@@@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@@@@@%(.....................(@@@@@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@@@&.........................(@@@@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@@(...........................(@@@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@(.......*#&&@@@@@@@&&#*........&@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@......(&@@@@@@@@@@@@@@@&,......(@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@......%@@@@@@@@@@@@@@@@@%.......&@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@&......%@@@@@@@@@@@@@@@@@%.......&@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@......*&@@@@@@@@@@@@@@@&,.......&@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@......../(&&&@@@@@@@&&#*........*@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@(.............................(@@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@@@*.........................(@@@@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@@@@@#....................,#&@@@@@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@@@@@@@@@&%#(,,,,,,*(#%&@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@
@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@`;

// ── Main App ───────────────────────────────────────────────────────────────
export default function App() {
  // sidebar
  const [sideTab, setSideTab] = useState('density');
  const [sideOpen, setSideOpen] = useState(true);

  // settings — all control rendering
  const [charSetKey, setCharSetKey]   = useState('standard');
  const [density,    setDensity]      = useState(1.0);
  const [contrast,   setContrast]     = useState(0.3);
  const [brightness, setBrightness]   = useState(1.0);
  const [asciiWidth, setAsciiWidth]   = useState(120);
  const [inverted,   setInverted]     = useState(false);
  const [edgeEnhance,setEdgeEnhance]  = useState(true);

  // output state
  const [output,     setOutput]       = useState(DEFAULT_ASCII);
  const [charCount,  setCharCount]    = useState(0);
  const [resolution, setResolution]   = useState({ w: 0, h: 0 });
  const [rendering,  setRendering]    = useState(false);
  const [hasImage,   setHasImage]     = useState(false);
  const [dragOver,   setDragOver]     = useState(false);
  const [copied,     setCopied]       = useState(false);

  // refs
  const canvasRef   = useRef(null);
  const fileRef     = useRef(null);
  const imageDataRef = useRef(null); // stores raw ImageData so render can always access it

  // ── init stats from default ASCII ────────────────────────────────────────
  useEffect(() => {
    const lines = DEFAULT_ASCII.split('\n');
    setResolution({ w: lines[0].length, h: lines.length });
    setCharCount(DEFAULT_ASCII.replace(/\n/g, '').length);
  }, []);

  // ── THE KEY FIX: re-render whenever any setting changes ──────────────────
  useEffect(() => {
    if (!imageDataRef.current) return; // no image loaded yet
    setRendering(true);
    // use setTimeout so the "RENDERING..." state paints before the heavy work
    const timer = setTimeout(() => {
      const result = renderToAscii(imageDataRef.current, {
        width: asciiWidth,
        charSetKey,
        inverted,
        density,
        brightness,
        contrast,
        edgeEnhance,
      });
      setOutput(result);
      const lines = result.split('\n');
      setResolution({ w: lines[0]?.length || 0, h: lines.length });
      setCharCount(result.replace(/\n/g, '').length);
      setRendering(false);
    }, 20);
    return () => clearTimeout(timer);
  }, [charSetKey, density, contrast, brightness, asciiWidth, inverted, edgeEnhance]);

  // ── Load image file ───────────────────────────────────────────────────────
  const loadFile = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        canvas.width  = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, img.width, img.height);
        imageDataRef.current = imgData; // store in ref, not state (avoids stale closure)
        setHasImage(true);
        // trigger re-render by forcing the effect — we do it manually here for the first load
        setRendering(true);
        setTimeout(() => {
          const result = renderToAscii(imgData, {
            width: asciiWidth,
            charSetKey,
            inverted,
            density,
            brightness,
            contrast,
            edgeEnhance,
          });
          setOutput(result);
          const lines = result.split('\n');
          setResolution({ w: lines[0]?.length || 0, h: lines.length });
          setCharCount(result.replace(/\n/g, '').length);
          setRendering(false);
        }, 20);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }, [asciiWidth, charSetKey, inverted, density, brightness, contrast, edgeEnhance]);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    loadFile(e.dataTransfer.files[0]);
  };

  const handleExport = () => {
    const blob = new Blob([output], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'ascii_art.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(output).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <div className="bg-[#0e0e0e] text-white h-screen flex flex-col overflow-hidden" style={{ fontFamily: 'Inter, sans-serif' }}>
      <canvas ref={canvasRef} className="hidden" />
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => loadFile(e.target.files[0])} />

      {/* ── Top Nav ── */}
      <header className="bg-black/95 backdrop-blur border-b border-white/5 flex items-center justify-between px-4 lg:px-8 py-3 flex-shrink-0 z-50 gap-4">
        <div className="flex items-center gap-4 lg:gap-8 min-w-0">
          {/* hamburger for mobile */}
          <button onClick={() => setSideOpen(p => !p)} className="lg:hidden text-[#adaaaa] hover:text-[#97a9ff] transition-colors flex-shrink-0">
            <span className="material-symbols-outlined">menu</span>
          </button>
          <span className="text-base lg:text-2xl font-black text-[#97a9ff] tracking-tighter truncate" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            GLYPHFORGE
          </span>
          <nav className="hidden lg:flex items-center gap-6">
            {['Studio','Gallery','Archive'].map((n,i) => (
              <a key={n} href="#" className={`text-xs uppercase tracking-widest transition-colors ${i===1 ? 'text-[#97a9ff] font-bold border-b border-[#97a9ff] pb-1' : 'text-[#adaaaa] hover:text-[#97a9ff]'}`} style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{n}</a>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button onClick={handleCopy} className="flex items-center gap-1.5 px-3 py-2 text-[#97a9ff] border border-[#484847] hover:bg-[#20201f] transition-all rounded-lg text-xs uppercase tracking-widest" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>ios_share</span>
            <span className="hidden sm:inline">{copied ? 'Copied!' : 'Share'}</span>
          </button>
          <button onClick={handleExport} className="bg-[#97a9ff] text-[#002283] px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-[#859aff] transition-all active:scale-95" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
            Export
          </button>
          <button className="hidden sm:flex text-[#adaaaa] hover:text-[#97a9ff] transition-colors p-1">
            <span className="material-symbols-outlined">settings</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">

        {/* ── Left Sidebar ── */}
        <aside className={`bg-[#131313] flex-shrink-0 flex flex-col h-full transition-all duration-300 overflow-hidden
          ${sideOpen ? 'w-56 lg:w-64' : 'w-0 lg:w-14'} absolute lg:relative z-40`}>

          {/* header */}
          <div className="px-4 py-6 flex items-center justify-between flex-shrink-0">
            {sideOpen && (
              <div>
                <h2 className="text-base font-bold text-[#97a9ff]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>GLYPHFORGE</h2>
                <span className="text-[10px] text-[#adaaaa] tracking-widest uppercase">v1.0.4-alpha</span>
              </div>
            )}
            <button onClick={() => setSideOpen(p => !p)} className="text-[#adaaaa] hover:text-[#97a9ff] transition-colors ml-auto hidden lg:flex">
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{sideOpen ? 'chevron_left' : 'chevron_right'}</span>
            </button>
          </div>

          {/* nav tabs */}
          <nav className="flex flex-col flex-1 gap-0.5 overflow-hidden">
            {SIDE_TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => { setSideTab(tab.id); setSideOpen(true); }}
                title={tab.label}
                className={`flex items-center gap-3 px-4 py-3.5 text-sm font-medium transition-all duration-150 flex-shrink-0
                  ${sideTab === tab.id
                    ? 'bg-[#20201f] text-[#97a9ff] border-r-[3px] border-[#97a9ff]'
                    : 'text-[#adaaaa] hover:bg-[#20201f]/60 hover:text-white'}`}
                style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              >
                <span className="material-symbols-outlined flex-shrink-0" style={{ fontSize: 20, fontVariationSettings: sideTab === tab.id ? "'FILL' 1" : "'FILL' 0" }}>
                  {tab.icon}
                </span>
                {sideOpen && <span className="truncate">{tab.label}</span>}
              </button>
            ))}
          </nav>

          {/* render button */}
          {sideOpen && (
            <div className="px-4 pb-6 flex flex-col gap-3 flex-shrink-0">
              <button
                onClick={() => fileRef.current.click()}
                className="w-full bg-[#97a9ff]/10 border border-[#97a9ff]/30 text-[#97a9ff] py-3 rounded-lg text-xs tracking-widest uppercase hover:bg-[#97a9ff] hover:text-[#002283] transition-all active:scale-[0.98]"
                style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              >
                {hasImage ? '↑ New Image' : '↑ Load Image'}
              </button>
              <div className="flex gap-3">
                {[['help_outline','Help'],['description','Docs']].map(([icon, label]) => (
                  <button key={label} className="flex items-center gap-1.5 text-[#adaaaa] hover:text-white text-[10px] uppercase tracking-widest transition-colors" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 14 }}>{icon}</span>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* overlay close on mobile */}
        {sideOpen && (
          <div className="lg:hidden fixed inset-0 z-30 bg-black/40" onClick={() => setSideOpen(false)} />
        )}

        {/* ── Main Canvas ── */}
        <main
          className="flex-1 relative bg-black overflow-hidden"
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
        >
          {/* empty state */}
          {!hasImage && (
            <div
              className={`absolute inset-0 z-10 flex flex-col items-center justify-center cursor-pointer transition-all border-2 border-dashed
                ${dragOver ? 'border-[#97a9ff] bg-[#97a9ff]/5' : 'border-[#333]/80 hover:border-[#97a9ff]/50'}`}
              onClick={() => fileRef.current.click()}
            >
              <span className="material-symbols-outlined text-[#97a9ff] mb-4" style={{ fontSize: 56 }}>upload_file</span>
              <p className="text-[#adaaaa] uppercase tracking-widest text-sm mb-1" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Drop an image to begin</p>
              <p className="text-[#555] text-xs">or click to browse</p>
            </div>
          )}

          {/* rendering spinner */}
          {rendering && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60">
              <span className="text-[#97a9ff] text-sm tracking-widest animate-pulse" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>RENDERING...</span>
            </div>
          )}

          {/* ASCII output — fills entire area */}
          <div className="w-full h-full overflow-auto">
            <pre
              className="text-[#97a9ff] select-all"
              style={{
                fontFamily: "'Courier New', Courier, monospace",
                fontSize: 'clamp(5px, 0.7vw, 9px)',
                lineHeight: 1.1,
                letterSpacing: '0.08em',
                whiteSpace: 'pre',
                padding: '8px',
              }}
            >
              {output}
            </pre>
          </div>

          {/* HUD overlay — bottom right */}
          <div
            className="absolute bottom-4 right-4 p-4 rounded-xl border border-white/10 flex flex-col gap-3 z-10 text-left"
            style={{ background: 'rgba(20,20,20,0.85)', backdropFilter: 'blur(16px)', minWidth: 180 }}
          >
            <div className="flex justify-between items-start gap-3">
              <div>
                <p className="text-[9px] text-[#adaaaa] uppercase tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Active Buffer</p>
                <p className="text-xs font-bold text-[#97a9ff] mt-0.5" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>RENDER_01</p>
              </div>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold flex-shrink-0" style={{ background: 'rgba(151,169,255,0.2)', color: '#97a9ff' }}>
                {rendering ? 'BUSY' : hasImage ? 'LIVE' : 'IDLE'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[['Resolution', `${resolution.w}×${resolution.h}`],['Chars', charCount.toLocaleString()]].map(([k,v]) => (
                <div key={k}>
                  <p className="text-[9px] text-[#adaaaa] uppercase" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{k}</p>
                  <p className="text-[11px] font-mono text-white">{v}</p>
                </div>
              ))}
            </div>
            <div className="border-t border-white/10 pt-2 flex justify-between items-center">
              <span className="text-[9px] text-[#adaaaa] uppercase" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Encoding</span>
              <span className="text-[9px] font-mono text-[#9492ff]">UTF-8</span>
            </div>
          </div>
        </main>

        {/* ── Right Controls ── */}
        <aside className="w-72 xl:w-80 bg-[#131313] flex flex-col overflow-y-auto flex-shrink-0 border-l border-white/5 hidden md:flex">
          <div className="p-5 flex flex-col gap-6 flex-1">

            {/* Character Set — always visible */}
            <section className="flex flex-col gap-3">
              <header className="flex items-center justify-between">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#adaaaa]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Character Set</h3>
                <span className="material-symbols-outlined text-[#97a9ff]" style={{ fontSize: 16 }}>terminal</span>
              </header>
              <div className="flex flex-col gap-1.5">
                {CHAR_SET_OPTIONS.map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => setCharSetKey(opt.key)}
                    className={`flex items-center justify-between p-2.5 rounded-r-lg text-left transition-all border-l-2
                      ${charSetKey === opt.key
                        ? 'bg-[#1e1e1e] border-[#97a9ff] text-white'
                        : 'bg-[#181818] border-transparent text-[#888] hover:bg-[#1e1e1e] hover:text-[#ccc]'}`}
                  >
                    <div>
                      <p className="text-sm font-medium">{opt.label}</p>
                      <p className="text-[10px] text-[#666] mt-0.5">{opt.preview}</p>
                    </div>
                    {charSetKey === opt.key && <span className="material-symbols-outlined text-[#97a9ff]" style={{ fontSize: 16 }}>check</span>}
                  </button>
                ))}
              </div>
            </section>

            {/* Sliders — always visible, all tabs */}
            <section className="flex flex-col gap-3">
              <header className="flex items-center justify-between">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#adaaaa]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Refinement</h3>
                <span className="material-symbols-outlined text-[#97a9ff]" style={{ fontSize: 16 }}>tune</span>
              </header>
              <div className="flex flex-col gap-4">
                <Slider label="Density"    value={density}    min={0.3}  max={2.0}  step={0.05} display={density.toFixed(2)}                onChange={setDensity} />
                <Slider label="Contrast"   value={contrast}   min={0}    max={1}    step={0.01} display={`${(contrast*2+0.2).toFixed(1)}x`} onChange={setContrast} />
                <Slider label="Brightness" value={brightness} min={0.3}  max={2.0}  step={0.05} display={`${brightness.toFixed(1)}x`}       onChange={setBrightness} />
                <Slider label="Width"      value={asciiWidth} min={40}   max={180}  step={2}    display={`${asciiWidth} cols`}               onChange={setAsciiWidth} />
              </div>
            </section>

            {/* Toggles */}
            <section className="flex flex-col gap-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#adaaaa]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Processing</h3>
              <div className="flex flex-col gap-3">
                {[
                  ['Invert Values',   inverted,    setInverted],
                  ['Enhanced Edges',  edgeEnhance, setEdgeEnhance],
                ].map(([label, val, setter]) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-sm text-[#adaaaa]">{label}</span>
                    <Toggle checked={val} onChange={setter} />
                  </div>
                ))}
              </div>
            </section>

            {/* Export */}
            {sideTab === 'export' && (
              <section className="flex flex-col gap-3">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#adaaaa]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>Export</h3>
                <button onClick={handleExport} className="w-full bg-[#97a9ff]/10 border border-[#97a9ff]/25 text-[#97a9ff] py-2.5 rounded-lg text-xs tracking-widest uppercase hover:bg-[#97a9ff] hover:text-[#002283] transition-all active:scale-[0.98] flex items-center justify-center gap-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>download</span>
                  Download .txt
                </button>
                <button onClick={handleCopy} className="w-full bg-[#9492ff]/10 border border-[#9492ff]/25 text-[#9492ff] py-2.5 rounded-lg text-xs tracking-widest uppercase hover:bg-[#9492ff] hover:text-white transition-all active:scale-[0.98] flex items-center justify-center gap-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>content_copy</span>
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                <div className="p-3 rounded-xl border border-white/5 flex flex-col gap-2 mt-1" style={{ background: 'rgba(151,169,255,0.03)' }}>
                  {[['Lines', resolution.h],['Columns', resolution.w],['Total Chars', charCount.toLocaleString()],['Char Set', charSetKey]].map(([k,v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-[10px] text-[#adaaaa] uppercase" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>{k}</span>
                      <span className="text-[10px] font-mono text-white capitalize">{v}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Pro tip */}
            <div className="mt-auto">
              <div className="p-3 rounded-xl border border-white/5 flex gap-3" style={{ background: 'rgba(151,169,255,0.04)' }}>
                <span className="material-symbols-outlined text-[#ffa3e9] flex-shrink-0" style={{ fontSize: 16 }}>info</span>
                <p className="text-[10px] leading-relaxed text-[#666]">Higher density + Enhanced Edges gives the best results for portraits. Blocks charset works great for high-contrast subjects.</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
