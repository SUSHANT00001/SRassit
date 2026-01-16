
import React, { useState, useEffect } from 'react';
import { ImageIcon, Wand2, Download, RefreshCw, Loader2, History, Trash2, AlertCircle, X, ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react';
import { generateImage, handleApiError } from '../services/geminiService';
import { GeneratedImage } from '../types';

const ImageGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [history, setHistory] = useState<GeneratedImage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(true);
  const [showHeader, setShowHeader] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('omni-images');
    if (saved) try { setHistory(JSON.parse(saved)); } catch (e) {}
    
    const savedShowState = localStorage.getItem('omni-image-history-visible');
    if (savedShowState) setShowHistory(savedShowState === 'true');

    const savedHeaderState = localStorage.getItem('omni-image-header-visible');
    if (savedHeaderState) setShowHeader(savedHeaderState === 'true');
  }, []);

  useEffect(() => {
    localStorage.setItem('omni-images', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('omni-image-history-visible', String(showHistory));
  }, [showHistory]);

  useEffect(() => {
    localStorage.setItem('omni-image-header-visible', String(showHeader));
  }, [showHeader]);

  const handleGenerate = async (overridePrompt?: string) => {
    const activePrompt = overridePrompt || prompt;
    if (!activePrompt.trim() || isGenerating) return;
    
    setIsGenerating(true);
    setError(null);
    if (!overridePrompt) setPrompt(''); // Clear main input if not re-generating from history

    try {
      const url = await generateImage(activePrompt);
      if (url) {
        const newImg: GeneratedImage = { id: Date.now().toString(), url, prompt: activePrompt, timestamp: Date.now() };
        setHistory([newImg, ...history]);
        // Automatically show history when a new image is generated
        setShowHistory(true);
      } else {
        setError("Generation failed: The AI did not return a valid image.");
      }
    } catch (err: any) {
      const msg = handleApiError(err, "ImageGenerator.handleGenerate");
      setError(msg);
    } finally { setIsGenerating(false); }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-10 space-y-12 relative">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex items-start justify-between">
          {showHeader && (
            <div className="animate-in fade-in slide-in-from-left duration-500">
              <h2 className="text-4xl font-black text-white">Visual Studio</h2>
              <p className="text-slate-500 font-medium">Turn imagination into reality.</p>
            </div>
          )}
          <button 
            onClick={() => setShowHeader(!showHeader)}
            className={`p-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-500 hover:text-indigo-400 transition-all ${!showHeader ? 'ml-auto' : ''}`}
            title={showHeader ? "Hide Header" : "Show Header"}
          >
            {showHeader ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </header>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center justify-between animate-in slide-in-from-top-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <p className="text-sm font-medium text-red-400">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="p-1 hover:bg-red-500/10 rounded-lg text-red-500/60 hover:text-red-500 transition-all">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6">
          <textarea 
            value={prompt} onChange={(e) => setPrompt(e.target.value)}
            placeholder="A surreal landscape with floating islands and neon waterfalls..."
            className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 focus:ring-2 focus:ring-indigo-500/50 min-h-[120px] outline-none text-slate-200"
          />
          <button onClick={() => handleGenerate()} disabled={!prompt.trim() || isGenerating} className="w-full bg-indigo-600 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-600/20 disabled:opacity-50">
            {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
            {isGenerating ? 'Synthesizing...' : 'Generate Art'}
          </button>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-slate-400">
              <History className="w-5 h-5" /> 
              <h3 className="font-bold uppercase tracking-widest text-xs">Past Creations</h3>
            </div>
            {history.length > 0 && (
              <button 
                onClick={() => setShowHistory(!showHistory)}
                className="flex items-center gap-2 px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-[10px] font-black uppercase text-slate-400 hover:text-indigo-400 hover:border-indigo-500/30 transition-all"
              >
                {showHistory ? <><EyeOff className="w-3.5 h-3.5" /> Hide Gallery</> : <><Eye className="w-3.5 h-3.5" /> View Gallery ({history.length})</>}
              </button>
            )}
          </div>

          {showHistory && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-500">
              {history.map(img => (
                <div key={img.id} className="group relative bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden aspect-square shadow-lg">
                  <img src={img.url} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                  <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-between">
                    <div className="space-y-2">
                      <p className="text-[10px] font-black uppercase text-indigo-400 tracking-widest">Prompt</p>
                      <p className="text-[11px] text-slate-200 line-clamp-4 leading-relaxed font-medium">{img.prompt}</p>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => handleGenerate(img.prompt)} 
                        disabled={isGenerating}
                        className="p-2 bg-indigo-600/20 text-indigo-400 rounded-lg hover:bg-indigo-600/30 transition-all"
                        title="Re-generate this prompt"
                      >
                        <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                      </button>
                      <a href={img.url} download={`${img.id}.png`} className="p-2 bg-white/10 rounded-lg hover:bg-white/20 transition-all text-slate-200" title="Download Image">
                        <Download className="w-4 h-4" />
                      </a>
                      <button onClick={() => setHistory(history.filter(h => h.id !== img.id))} className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-all" title="Delete from history">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {history.length === 0 && !isGenerating && (
            <div className="py-20 flex flex-col items-center justify-center text-center space-y-4 opacity-30">
              <ImageIcon className="w-16 h-16 text-slate-600" />
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Gallery Empty</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImageGenerator;
