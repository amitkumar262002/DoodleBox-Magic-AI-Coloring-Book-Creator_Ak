
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Download, PlusCircle, Wand2, Loader2, 
  Image as ImageIcon, CheckCircle2, AlertCircle, 
  RefreshCw, Trash2, Rocket, Heart, Zap, 
  Brush, Palette as PaletteIcon, 
  Stars, Sliders, Sparkles, Mic, MicOff, Save,
  ExternalLink, ChevronRight
} from 'lucide-react';
import Header from './components/Header';
import ChatBot from './components/ChatBot';
import { generateColoringPage, transcribeVoiceToTheme, enhancePrompt } from './services/geminiService';
import { createColoringBookPDF } from './services/pdfService';
import { ImageSize, ColoringPage, GeneratorConfig, Complexity, ArtStyle } from './types';

const PAGE_COUNT = 4;

const STYLES: { id: ArtStyle; label: string; desc: string }[] = [
  { id: 'classic', label: 'Classic', desc: 'Standard book style' },
  { id: 'cartoon', label: 'Cartoon', desc: 'Bold & cute' },
  { id: 'mandala', label: 'Mandala', desc: 'Intricate patterns' },
  { id: 'thick-lines', label: 'Preschool', desc: 'Easiest to color' },
];

const App: React.FC = () => {
  const [config, setConfig] = useState<GeneratorConfig>({
    theme: '',
    childName: '',
    size: '1K',
    complexity: 'toddler',
    coverColor: '#fef08a',
    style: 'classic'
  });
  
  const [pages, setPages] = useState<ColoringPage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);
  
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);

  useEffect(() => {
    const checkKey = async () => {
      const has = await (window as any).aistudio.hasSelectedApiKey();
      setHasApiKey(has);
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    await (window as any).aistudio.openSelectKey();
    // Assume success after opening dialog to prevent race condition
    setHasApiKey(true);
    setError(null);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];
      mediaRecorder.current.ondataavailable = (e) => audioChunks.current.push(e.data);
      mediaRecorder.current.onstop = async () => {
        const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
        setIsRecording(false);
        try {
          const themeText = await transcribeVoiceToTheme(audioBlob);
          setConfig(prev => ({ ...prev, theme: themeText }));
        } catch (err) { setError("I missed that! Try again or type it."); }
      };
      mediaRecorder.current.start();
      setIsRecording(true);
    } catch (err) { setError("Microphone access is needed."); }
  };

  const stopRecording = () => mediaRecorder.current?.stop();

  const handleStartGeneration = async () => {
    if (!config.theme || !config.childName) {
      setError("We need a Name and a Theme!");
      return;
    }
    if (!hasApiKey) {
      setError("Please 'Activate Magic Key' at the top first.");
      return;
    }

    setError(null);
    setIsGenerating(true);
    
    // Step 1: Enhance the prompt
    let finalTheme = config.theme;
    try {
      finalTheme = await enhancePrompt(config.theme, config.style);
    } catch (e) { /* fallback to original theme */ }

    const initialPages: ColoringPage[] = Array.from({ length: PAGE_COUNT }, (_, i) => ({
      id: `page-${Date.now()}-${i}`,
      url: '',
      status: 'idle'
    }));
    setPages(initialPages);

    // Step 2: Generate all in parallel
    await Promise.all(initialPages.map((_, i) => generateSinglePage(i, finalTheme)));
    setIsGenerating(false);
  };

  const generateSinglePage = async (index: number, theme: string) => {
    setPages(prev => prev.map((p, idx) => idx === index ? { ...p, status: 'generating' } : p));
    try {
      const url = await generateColoringPage(theme, config.size, config.complexity, config.style);
      setPages(prev => prev.map((p, idx) => idx === index ? { ...p, url, status: 'completed' } : p));
    } catch (err: any) {
      setPages(prev => prev.map((p, idx) => idx === index ? { ...p, status: 'error' } : p));
      setError(err.message);
      
      // Handle the case where the API key selection needs resetting
      if (err.message?.includes("API_KEY_INVALID") || err.message?.includes("Requested entity was not found")) {
        setHasApiKey(false);
        handleSelectKey();
      }
    }
  };

  const regeneratePage = async (id: string) => {
    const index = pages.findIndex(p => p.id === id);
    if (index === -1) return;
    await generateSinglePage(index, config.theme);
  };

  // Add the missing removePage function
  const removePage = (id: string) => {
    setPages(prev => prev.filter(p => p.id !== id));
  };

  const downloadPDF = async () => {
    const imgs = pages.filter(p => p.status === 'completed').map(p => p.url);
    if (imgs.length === 0) return;
    await createColoringBookPDF(config.childName, config.theme, imgs, config.coverColor);
  };

  const completedCount = pages.filter(p => p.status === 'completed').length;
  const progressPercent = pages.length > 0 ? (completedCount / pages.length) * 100 : 0;

  return (
    <div className="min-h-screen pb-20 selection:bg-indigo-100 selection:text-indigo-900">
      <Header onSelectKey={handleSelectKey} hasKey={hasApiKey} />

      <main className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex flex-col lg:flex-row gap-12">
          
          {/* CONTROL PANEL */}
          <motion.aside 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            className="w-full lg:w-[400px] space-y-8"
          >
            <div className="bg-white rounded-[3rem] p-10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.08)] border border-slate-100 sticky top-32">
              <div className="flex items-center justify-between mb-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-100">
                    <Sliders className="w-6 h-6 text-white" />
                  </div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Studio</h2>
                </div>
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                  <div className="w-2 h-2 rounded-full bg-indigo-300"></div>
                  <div className="w-2 h-2 rounded-full bg-indigo-100"></div>
                </div>
              </div>
              
              <div className="space-y-8">
                <div className="group">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block px-1 group-focus-within:text-indigo-500 transition-colors">Little Artist Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Ankit Kumar"
                    className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent focus:bg-white focus:border-indigo-100 rounded-[1.5rem] transition-all font-bold text-slate-700 outline-none placeholder:text-slate-300 text-lg shadow-inner"
                    value={config.childName}
                    onChange={e => setConfig({ ...config, childName: e.target.value })}
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-3 px-1">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Magical Theme</label>
                    <button 
                      onClick={isRecording ? stopRecording : startRecording}
                      className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all shadow-sm ${
                        isRecording ? 'bg-rose-500 text-white animate-pulse' : 'bg-white text-indigo-600 border border-indigo-100 hover:bg-indigo-50'
                      }`}
                    >
                      {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      {isRecording ? 'Listening' : 'Talk'}
                    </button>
                  </div>
                  <textarea
                    placeholder="What should we draw? (e.g. Robot cats in the jungle)"
                    className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent focus:bg-white focus:border-indigo-100 rounded-[1.5rem] transition-all h-32 resize-none font-bold text-slate-600 outline-none text-md placeholder:text-slate-300 shadow-inner"
                    value={config.theme}
                    onChange={e => setConfig({ ...config, theme: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block px-1">Visual Style</label>
                  <div className="grid grid-cols-2 gap-3">
                    {STYLES.map(s => (
                      <button
                        key={s.id}
                        onClick={() => setConfig({ ...config, style: s.id })}
                        className={`flex flex-col items-center gap-1 p-4 rounded-2xl border-2 transition-all ${
                          config.style === s.id 
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xl shadow-indigo-100 scale-[1.02]' 
                            : 'bg-white text-slate-500 border-slate-50 hover:border-indigo-100 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-[10px] font-black uppercase tracking-widest">{s.label}</span>
                        <span className={`text-[8px] font-bold opacity-60 ${config.style === s.id ? 'text-white' : 'text-slate-400'}`}>{s.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block px-1">Cover</label>
                    <div className="flex gap-2">
                      {['#fef08a', '#bfdbfe', '#fbcfe8', '#ddd6fe'].map(c => (
                        <button 
                          key={c}
                          onClick={() => setConfig({...config, coverColor: c})}
                          className={`w-8 h-8 rounded-full border-4 shadow-sm transition-transform ${config.coverColor === c ? 'border-white scale-125' : 'border-transparent opacity-50'}`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex-1">
                    <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 block px-1">Age</label>
                    <div className="flex bg-slate-100 p-1.5 rounded-xl">
                      {(['toddler', 'big-kid'] as Complexity[]).map(c => (
                        <button
                          key={c}
                          onClick={() => setConfig({ ...config, complexity: c })}
                          className={`flex-1 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
                            config.complexity === c ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'
                          }`}
                        >
                          {c === 'toddler' ? 'Baby' : 'Pro'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {error && (
                  <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="p-5 bg-rose-50 border border-rose-100 rounded-[2rem] space-y-3">
                    <div className="flex items-start gap-4 text-rose-600">
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      <div>
                        <p className="text-xs font-black uppercase tracking-widest mb-1">Magic Interrupted</p>
                        <p className="text-xs font-bold opacity-80 leading-relaxed">{error}</p>
                      </div>
                    </div>
                    {error.includes("ACCESS_DENIED") && (
                      <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="flex items-center gap-2 text-[10px] text-indigo-600 font-black uppercase tracking-widest hover:underline px-9">
                        Go to Billing <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </motion.div>
                )}

                <button
                  onClick={handleStartGeneration}
                  disabled={isGenerating}
                  className={`w-full py-6 rounded-[2rem] font-fredoka text-2xl text-white shadow-2xl transition-all relative overflow-hidden group active:scale-95 ${
                    isGenerating ? 'bg-slate-300 cursor-not-allowed grayscale' : 'bg-indigo-600 hover:bg-indigo-700 hover:-translate-y-1'
                  }`}
                >
                  <div className="relative z-10 flex items-center justify-center gap-4">
                    {isGenerating ? <Loader2 className="animate-spin w-7 h-7" /> : <Wand2 className="w-7 h-7" />}
                    <span>{isGenerating ? 'Creating...' : 'Start Magic'}</span>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              </div>
            </div>
          </motion.aside>

          {/* CANVAS AREA */}
          <div className="flex-1 space-y-10">
            <AnimatePresence>
              {pages.length > 0 && (
                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-[2.5rem] p-8 shadow-2xl flex flex-col md:flex-row items-center gap-10">
                  <div className="flex-1 w-full">
                    <div className="flex justify-between items-end mb-4">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className={`w-5 h-5 transition-colors ${progressPercent === 100 ? 'text-emerald-500' : 'text-slate-300'}`} />
                        <span className="text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Master Anthology</span>
                      </div>
                      <span className="text-lg font-black text-indigo-600">{Math.round(progressPercent)}%</span>
                    </div>
                    <div className="h-4 bg-slate-100/50 rounded-full overflow-hidden p-1">
                      <motion.div animate={{ width: `${progressPercent}%` }} className="h-full bg-gradient-to-r from-indigo-500 to-indigo-700 rounded-full" />
                    </div>
                  </div>
                  <button 
                    disabled={completedCount === 0}
                    onClick={downloadPDF} 
                    className="w-full md:w-auto bg-emerald-500 text-white px-10 py-5 rounded-2xl font-black text-sm shadow-xl hover:bg-emerald-600 hover:-translate-y-1 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:bg-slate-200 disabled:shadow-none disabled:translate-y-0"
                  >
                    <Download className="w-5 h-5" />
                    Final PDF
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {pages.map((page, idx) => (
                <motion.div key={page.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="group relative bg-white rounded-[3rem] shadow-[0_20px_80px_-20px_rgba(0,0,0,0.1)] border border-slate-100/50 overflow-hidden transition-all hover:shadow-indigo-100/40">
                  <div className="aspect-square relative p-10">
                    <div className="w-full h-full bg-slate-50/30 rounded-[2.5rem] flex items-center justify-center overflow-hidden border border-slate-100/30 relative">
                      {page.status === 'completed' && (
                        <motion.img initial={{ opacity: 0 }} animate={{ opacity: 1 }} src={page.url} className="w-full h-full object-contain p-4" alt={`Page ${idx + 1}`} />
                      )}
                      {page.status === 'generating' && (
                        <div className="flex flex-col items-center gap-6">
                          <div className="relative">
                            <Loader2 className="w-16 h-16 text-indigo-400 animate-spin" />
                            <Sparkles className="absolute top-0 right-0 w-6 h-6 text-indigo-600 animate-bounce" />
                          </div>
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em] animate-pulse">Inking...</span>
                        </div>
                      )}
                      {page.status === 'error' && (
                        <div className="text-center p-10">
                          <AlertCircle className="w-12 h-12 text-rose-200 mx-auto mb-6" />
                          <h4 className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-8">Ink Spilled!</h4>
                          <button onClick={() => regeneratePage(page.id)} className="group flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-white bg-rose-500 px-8 py-4 rounded-full hover:bg-rose-600 transition-all shadow-lg active:scale-95 mx-auto">
                            <RefreshCw className="w-3.5 h-3.5 group-hover:rotate-180 transition-transform duration-500" />
                            Try Magic Again
                          </button>
                        </div>
                      )}
                      {page.status === 'idle' && <ImageIcon className="w-24 h-24 text-slate-100" />}
                    </div>

                    {page.status === 'completed' && (
                      <div className="absolute inset-10 bg-indigo-900/60 opacity-0 group-hover:opacity-100 transition-all rounded-[2.5rem] flex items-center justify-center gap-6 backdrop-blur-[4px]">
                        <button onClick={() => regeneratePage(page.id)} className="p-4 bg-white text-indigo-600 rounded-2xl hover:scale-110 transition-all shadow-2xl" title="Redraw Plate">
                          <RefreshCw className="w-6 h-6" />
                        </button>
                        <button onClick={() => removePage(page.id)} className="p-4 bg-rose-500 text-white rounded-2xl hover:scale-110 transition-all shadow-2xl" title="Delete Plate">
                          <Trash2 className="w-6 h-6" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="px-10 py-6 bg-slate-50/50 flex justify-between items-center border-t border-slate-100/50">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-indigo-400"></div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Plate #{idx + 1}</span>
                    </div>
                    {page.status === 'completed' && (
                      <div className="flex items-center gap-2 bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full border border-emerald-100">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span className="text-[9px] font-black uppercase tracking-widest">Ready</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
              {pages.length > 0 && pages.length < 12 && (
                <button onClick={() => setPages(prev => [...prev, { id: `page-${Date.now()}`, url: '', status: 'idle' }])} className="aspect-square bg-slate-50/30 border-4 border-dashed border-slate-200 rounded-[3rem] flex flex-col items-center justify-center gap-6 text-slate-300 hover:border-indigo-200 hover:text-indigo-400 hover:bg-white transition-all group">
                  <PlusCircle className="w-14 h-14 group-hover:scale-110 transition-transform duration-300" />
                  <span className="text-[10px] font-black uppercase tracking-[0.4em]">New Canvas</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      <ChatBot />
    </div>
  );
};

export default App;
