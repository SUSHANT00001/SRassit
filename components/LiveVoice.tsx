
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Info, Loader2, CircleSlash, Globe, Clock, MessageSquare, Trash2, User, Search, Play, Pause, List, ListX, X, Eye, EyeOff } from 'lucide-react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { encode, decode, decodeAudioData, textToSpeech } from '../services/geminiService';
import { VoiceHistoryItem } from '../types';

const LiveVoice: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTranscription, setCurrentTranscription] = useState('');
  const [voiceHistory, setVoiceHistory] = useState<VoiceHistoryItem[]>([]);
  const [language, setLanguage] = useState('English');
  const [error, setError] = useState<string | null>(null);
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [audioOutputEnabled, setAudioOutputEnabled] = useState(true);
  const [isPlayingHistory, setIsPlayingHistory] = useState<string | null>(null);
  const [showHistoryPane, setShowHistoryPane] = useState(true);
  const [showTitleHeader, setShowTitleHeader] = useState(true);

  const sessionRef = useRef<any>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef(0);
  
  const accumulatedInputRef = useRef('');
  const accumulatedOutputRef = useRef('');
  const historyScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedProfile = localStorage.getItem('omni-profile');
    if (savedProfile) {
      const profile = JSON.parse(savedProfile);
      if (profile.language) setLanguage(profile.language);
    }

    const savedHistory = localStorage.getItem('omni-voice-history');
    if (savedHistory) {
      try {
        setVoiceHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to load voice history", e);
      }
    }

    const savedPaneState = localStorage.getItem('omni-voice-history-visible');
    if (savedPaneState) setShowHistoryPane(savedPaneState === 'true');

    const savedHeaderState = localStorage.getItem('omni-voice-header-visible');
    if (savedHeaderState) setShowTitleHeader(savedHeaderState === 'true');

    // Cleanup on unmount
    return () => {
      stopSession();
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('omni-voice-history', JSON.stringify(voiceHistory));
  }, [voiceHistory]);

  useEffect(() => {
    localStorage.setItem('omni-voice-history-visible', String(showHistoryPane));
  }, [showHistoryPane]);

  useEffect(() => {
    localStorage.setItem('omni-voice-header-visible', String(showTitleHeader));
  }, [showTitleHeader]);

  useEffect(() => {
    if (historyScrollRef.current) {
      historyScrollRef.current.scrollTop = historyScrollRef.current.scrollHeight;
    }
  }, [voiceHistory, showHistoryPane]);

  const filteredHistory = useMemo(() => {
    if (!historySearchQuery.trim()) return voiceHistory;
    const q = historySearchQuery.toLowerCase();
    return voiceHistory.filter(item => 
      item.userText.toLowerCase().includes(q) || 
      item.modelText.toLowerCase().includes(q) || 
      item.language.toLowerCase().includes(q)
    );
  }, [voiceHistory, historySearchQuery]);

  const clearHistory = () => {
    if (window.confirm("Clear all voice interaction history?")) {
      setVoiceHistory([]);
    }
  };

  const stopSession = () => {
    if (sessionRef.current) {
      try {
        sessionRef.current.close();
      } catch (e) {}
      sessionRef.current = null;
    }
    
    // Safely close input context
    if (inputAudioCtxRef.current) {
      if (inputAudioCtxRef.current.state !== 'closed') {
        try {
          inputAudioCtxRef.current.close();
        } catch (e) {}
      }
      inputAudioCtxRef.current = null;
    }
    
    // Safely close output context
    if (outputAudioCtxRef.current) {
      if (outputAudioCtxRef.current.state !== 'closed') {
        try {
          outputAudioCtxRef.current.close();
        } catch (e) {}
      }
      outputAudioCtxRef.current = null;
    }

    setIsActive(false);
    setIsLoading(false);
    setCurrentTranscription('');
    accumulatedInputRef.current = '';
    accumulatedOutputRef.current = '';
  };

  const playHistoryAudio = async (item: VoiceHistoryItem) => {
    if (isPlayingHistory) return;
    setIsPlayingHistory(item.id);
    
    try {
      const audioData = await textToSpeech(item.modelText);
      if (audioData) {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.onended = () => {
          setIsPlayingHistory(null);
          if (ctx.state !== 'closed') ctx.close();
        };
        source.start(0);
      } else {
        setIsPlayingHistory(null);
      }
    } catch (e) {
      console.error(e);
      setIsPlayingHistory(null);
    }
  };

  const startSession = async () => {
    setIsLoading(true);
    setError(null);
    accumulatedInputRef.current = '';
    accumulatedOutputRef.current = '';

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      inputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setIsLoading(false);
            if (!inputAudioCtxRef.current) return;
            const source = inputAudioCtxRef.current.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioCtxRef.current.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
              sessionPromise.then(s => {
                if (s) s.sendRealtimeInput({ media: { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' } });
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioCtxRef.current.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            if (msg.serverContent?.inputTranscription) {
              accumulatedInputRef.current += msg.serverContent.inputTranscription.text;
              setCurrentTranscription(accumulatedInputRef.current);
            }
            if (msg.serverContent?.outputTranscription) {
              accumulatedOutputRef.current += msg.serverContent.outputTranscription.text;
              setCurrentTranscription(accumulatedOutputRef.current);
            }

            if (msg.serverContent?.turnComplete) {
              const userTxt = accumulatedInputRef.current.trim();
              const modelTxt = accumulatedOutputRef.current.trim();
              if (userTxt || modelTxt) {
                setVoiceHistory(prev => [...prev, {
                  id: Date.now().toString(),
                  userText: userTxt || "(Audio Input)",
                  modelText: modelTxt || "(Audio Response)",
                  timestamp: Date.now(),
                  language: language
                }]);
              }
              accumulatedInputRef.current = '';
              accumulatedOutputRef.current = '';
              setCurrentTranscription('');
            }

            const audioData = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData && audioOutputEnabled && outputAudioCtxRef.current) {
              const ctx = outputAudioCtxRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              const buffer = await decodeAudioData(decode(audioData), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = buffer;
              source.connect(ctx.destination);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }

            if (msg.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => {
                try {
                  s.stop();
                } catch (e) {}
              });
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => { 
            console.error(e); 
            stopSession(); 
          },
          onclose: () => {
            stopSession();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: `You are Omni, a helpful personal assistant. Speak fluently in ${language}. Keep responses natural and concise.`
        }
      });
      sessionRef.current = await sessionPromise;
    } catch (err) { 
      setError("Microphone access denied."); 
      setIsLoading(false); 
    }
  };

  const formatTime = (ts: number) => {
    return new Intl.DateTimeFormat('default', { hour: 'numeric', minute: 'numeric' }).format(ts);
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden relative">
      <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-12 border-b md:border-b-0 md:border-r border-slate-800/50 bg-slate-950/30 relative">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 p-2 px-3 rounded-2xl shadow-xl">
            <Globe className="w-4 h-4 text-indigo-400" />
            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value)} 
              disabled={isActive}
              className="bg-transparent text-sm font-bold text-slate-300 focus:outline-none cursor-pointer disabled:opacity-50"
            >
              {['English', 'Hindi', 'Marathi', 'Spanish', 'French', 'German', 'Japanese', 'Chinese'].map(l => (
                <option key={l} value={l} className="bg-slate-900">{l}</option>
              ))}
            </select>
          </div>
          
          <button 
            onClick={() => setAudioOutputEnabled(!audioOutputEnabled)}
            className={`p-3 rounded-2xl border transition-all ${audioOutputEnabled ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-400' : 'bg-red-600/10 border-red-500/20 text-red-400'}`}
            title={audioOutputEnabled ? "Audio Output ON" : "Audio Output OFF"}
          >
            {audioOutputEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>

          <button 
            onClick={() => setShowHistoryPane(!showHistoryPane)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl border transition-all ${showHistoryPane ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-400 font-bold' : 'bg-slate-900 border-slate-800 text-slate-500'}`}
            title={showHistoryPane ? "Hide Interaction Logs" : "Show Interaction Logs"}
          >
            {showHistoryPane ? <><EyeOff className="w-4 h-4" /> <span className="text-xs">Hide History</span></> : <><Eye className="w-4 h-4" /> <span className="text-xs">Show History</span></>}
          </button>

          <button 
            onClick={() => setShowTitleHeader(!showTitleHeader)}
            className={`p-3 rounded-2xl border transition-all ${showTitleHeader ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-400' : 'bg-slate-900 border-slate-800 text-slate-500'}`}
            title={showTitleHeader ? "Hide Header" : "Show Header"}
          >
            {showTitleHeader ? <EyeOff className="w-5 h-5" /> : <Info className="w-5 h-5" />}
          </button>
        </div>

        <div className="relative group">
          <div className={`absolute -inset-16 bg-indigo-600/10 rounded-full blur-3xl transition-all duration-700 ${isActive ? 'scale-150 opacity-100 animate-pulse' : 'scale-0 opacity-0'}`} />
          <button 
            onClick={isActive ? stopSession : startSession} 
            disabled={isLoading}
            className={`relative z-10 w-48 h-48 rounded-full flex flex-col items-center justify-center transition-all duration-500 transform hover:scale-105 ${isActive ? 'bg-red-600 text-white shadow-red-600/30 ring-4 ring-red-600/20' : 'bg-indigo-600 text-white shadow-indigo-600/30 hover:shadow-indigo-500/40'} shadow-2xl`}
          >
            {isLoading ? <Loader2 className="w-12 h-12 animate-spin" /> : isActive ? <MicOff className="w-12 h-12" /> : <Mic className="w-12 h-12" />}
            <span className="text-[10px] font-black mt-2 uppercase tracking-widest">{isActive ? 'Stop Session' : 'Start Session'}</span>
          </button>
        </div>

        <div className="text-center space-y-4 max-w-lg min-h-[6rem] flex flex-col justify-center">
          {isActive ? (
            <p className="text-xl md:text-2xl font-medium text-slate-100 leading-relaxed italic animate-in fade-in slide-in-from-bottom-2">
              {currentTranscription || "Listening..."}
            </p>
          ) : (
            showTitleHeader && (
              <div className="space-y-2 animate-in fade-in duration-500">
                <h3 className="text-2xl font-bold text-slate-300">Voice Assistant</h3>
                <p className="text-sm text-slate-500 font-medium leading-relaxed">Engage in seamless voice conversations. Your logs are kept local for your eyes only.</p>
              </div>
            )
          )}
          {error && <p className="text-red-400 text-sm font-bold bg-red-400/10 py-2 px-4 rounded-lg">{error}</p>}
        </div>
      </div>

      <div className={`
        ${showHistoryPane ? 'translate-x-0' : 'translate-x-full md:w-0 md:hidden'} 
        md:w-96 flex flex-col bg-slate-900/40 backdrop-blur-sm min-h-0 transition-all duration-300 border-l border-slate-800/50
      `}>
        <div className="p-4 border-b border-slate-800/50 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-400" />
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Interaction History</h3>
            </div>
            <div className="flex items-center gap-1">
              {voiceHistory.length > 0 && (
                <button onClick={clearHistory} className="p-2 hover:bg-red-500/10 text-slate-600 hover:text-red-400 rounded-lg transition-colors" title="Clear History">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button onClick={() => setShowHistoryPane(false)} className="p-2 text-slate-500 hover:text-slate-300" title="Hide Pane">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input 
              type="text"
              value={historySearchQuery}
              onChange={(e) => setHistorySearchQuery(e.target.value)}
              placeholder="Search history or languages..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs focus:ring-2 focus:ring-indigo-500/30 outline-none text-slate-300"
            />
          </div>
        </div>

        <div ref={historyScrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth">
          {filteredHistory.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-30">
              <MessageSquare className="w-12 h-12 text-slate-600" />
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">No logs found</p>
            </div>
          ) : (
            filteredHistory.map((item) => (
              <div key={item.id} className="space-y-3 group animate-in fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-600 uppercase tracking-tighter">
                    {formatTime(item.timestamp)} • {item.language}
                  </span>
                  <button 
                    onClick={() => playHistoryAudio(item)}
                    className={`p-1.5 rounded-lg transition-all ${isPlayingHistory === item.id ? 'bg-indigo-600 text-white' : 'hover:bg-indigo-600/20 text-indigo-400'}`}
                    title="Play Response Audio"
                  >
                    {isPlayingHistory === item.id ? <Pause className="w-3.5 h-3.5 animate-pulse" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 w-5 h-5 rounded bg-slate-800 flex items-center justify-center flex-shrink-0">
                      <User className="w-3 h-3 text-slate-500" />
                    </div>
                    <p className="text-sm text-slate-300 font-medium leading-relaxed">{item.userText}</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="mt-1 w-5 h-5 rounded bg-indigo-600/20 flex items-center justify-center flex-shrink-0">
                      <Volume2 className="w-3 h-3 text-indigo-400" />
                    </div>
                    <p className="text-sm text-indigo-400/80 font-medium leading-relaxed italic">{item.modelText}</p>
                  </div>
                </div>
                <div className="border-b border-slate-800/30 pt-4" />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveVoice;
