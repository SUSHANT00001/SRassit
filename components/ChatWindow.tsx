
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Send, Globe, Sparkles, Loader2, Zap, Plus, History, MessageCircle, Trash2, Search, X, ExternalLink, Menu, Calendar, AlertCircle, PanelLeftClose, PanelLeftOpen, Eye, EyeOff } from 'lucide-react';
import { ChatMessage, GroundingChunk, Conversation, UserProfile } from '../types';
import { chatWithGeminiStream, summarizeChatTitle, handleApiError } from '../services/geminiService';

const ChatWindow: React.FC = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const [isTurbo, setIsTurbo] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load state from localStorage
  useEffect(() => {
    const savedConvs = localStorage.getItem('omni-conversations');
    const savedActiveId = localStorage.getItem('omni-active-conv-id');
    const savedSidebarState = localStorage.getItem('omni-sidebar-collapsed');
    const savedIntroState = localStorage.getItem('omni-chat-intro-visible');
    const savedProfile = localStorage.getItem('omni-profile');
    const savedDefaultModel = localStorage.getItem('omni-default-chat-model');

    if (savedSidebarState) setIsSidebarCollapsed(savedSidebarState === 'true');
    if (savedIntroState) setShowIntro(savedIntroState === 'true');
    if (savedDefaultModel) setIsTurbo(savedDefaultModel === 'flash');
    
    if (savedProfile) {
      try {
        const profile = JSON.parse(savedProfile) as UserProfile;
        if (profile.language) setPreferredLanguage(profile.language);
      } catch (e) {}
    }

    if (savedConvs) {
      try {
        const parsed = JSON.parse(savedConvs);
        setConversations(parsed);
        if (savedActiveId && parsed.some((c: Conversation) => c.id === savedActiveId)) {
          setActiveConvId(savedActiveId);
        } else if (parsed.length > 0) {
          setActiveConvId(parsed[0].id);
        }
      } catch (e) {
        console.error("History recovery failed:", e);
      }
    }
  }, []);

  // Sync profile language changes
  useEffect(() => {
    const interval = setInterval(() => {
      const savedProfile = localStorage.getItem('omni-profile');
      if (savedProfile) {
        try {
          const profile = JSON.parse(savedProfile) as UserProfile;
          if (profile.language !== preferredLanguage) setPreferredLanguage(profile.language);
        } catch (e) {}
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [preferredLanguage]);

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem('omni-conversations', JSON.stringify(conversations));
  }, [conversations]);

  useEffect(() => {
    if (activeConvId) {
      localStorage.setItem('omni-active-conv-id', activeConvId);
    }
  }, [activeConvId]);

  useEffect(() => {
    localStorage.setItem('omni-sidebar-collapsed', String(isSidebarCollapsed));
  }, [isSidebarCollapsed]);

  useEffect(() => {
    localStorage.setItem('omni-chat-intro-visible', String(showIntro));
  }, [showIntro]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversations, activeConvId, isLoading]);

  const activeConv = conversations.find(c => c.id === activeConvId);

  // Group conversations by date
  const groupedConversations = useMemo(() => {
    const filtered = searchQuery.trim() 
      ? conversations.filter(c => 
          c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.messages.some(m => m.parts.some(p => p.text?.toLowerCase().includes(searchQuery.toLowerCase())))
        )
      : conversations;

    const groups: Record<string, Conversation[]> = {
      'Today': [],
      'Yesterday': [],
      'Previous': []
    };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterday = today - 86400000;

    filtered.forEach(c => {
      const date = new Date(c.lastUpdated).getTime();
      if (date >= today) groups['Today'].push(c);
      else if (date >= yesterday) groups['Yesterday'].push(c);
      else groups['Previous'].push(c);
    });

    return Object.entries(groups).filter(([_, items]) => items.length > 0);
  }, [conversations, searchQuery]);

  const startNewChat = () => {
    const newId = Date.now().toString();
    const newConv: Conversation = {
      id: newId,
      title: "New Chat",
      messages: [],
      lastUpdated: Date.now()
    };
    setConversations([newConv, ...conversations]);
    setActiveConvId(newId);
    setShowHistory(false);
    setInput('');
    setError(null);

    // Apply default model for new chat
    const savedDefaultModel = localStorage.getItem('omni-default-chat-model');
    if (savedDefaultModel) setIsTurbo(savedDefaultModel === 'flash');
  };

  const deleteConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = conversations.filter(c => c.id !== id);
    setConversations(filtered);
    if (activeConvId === id) {
      const nextId = filtered.length > 0 ? filtered[0].id : null;
      setActiveConvId(nextId);
      if (!nextId) localStorage.removeItem('omni-active-conv-id');
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    setError(null);

    let currentConvId = activeConvId;
    if (!currentConvId || !activeConv) {
      const newId = Date.now().toString();
      const newConv: Conversation = {
        id: newId,
        title: "Thinking...",
        messages: [],
        lastUpdated: Date.now()
      };
      setConversations(prev => [newConv, ...prev]);
      setActiveConvId(newId);
      currentConvId = newId;
    }

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      parts: [{ text: input }],
      timestamp: Date.now()
    };

    const assistantMsgId = (Date.now() + 1).toString();
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      parts: [{ text: "" }],
      timestamp: Date.now(),
      groundingUrls: []
    };

    // Update state with user message
    setConversations(prev => prev.map(c => 
      c.id === currentConvId 
        ? { ...c, messages: [...c.messages, userMsg, assistantPlaceholder], lastUpdated: Date.now() } 
        : c
    ));

    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      const history = (conversations.find(c => c.id === currentConvId)?.messages || [])
        .slice(-10)
        .filter(m => m.role !== 'system')
        .map(m => ({
          role: m.role,
          parts: m.parts[0]?.text || ""
        }));

      const streamResponse = await chatWithGeminiStream(currentInput, history, useSearch, isTurbo, preferredLanguage);
      setIsLoading(false);

      let fullText = "";
      let groundingMetadata: GroundingChunk[] = [];

      for await (const chunk of streamResponse) {
        fullText += chunk.text || "";
        const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (chunks) groundingMetadata = chunks as GroundingChunk[];

        setConversations(prev => prev.map(c => 
          c.id === currentConvId 
            ? { 
                ...c, 
                messages: c.messages.map(m => 
                  m.id === assistantMsgId ? { ...m, parts: [{ text: fullText }], groundingUrls: groundingMetadata } : m
                ) 
              } 
            : c
        ));
      }

      // Generate title if it's the first exchange
      const updatedConv = conversations.find(c => c.id === currentConvId);
      if (updatedConv && (updatedConv.title === "New Chat" || updatedConv.title === "Thinking...")) {
        const newTitle = await summarizeChatTitle(currentInput);
        setConversations(prev => prev.map(c => c.id === currentConvId ? { ...c, title: newTitle } : c));
      }

    } catch (err: any) {
      const userFriendlyMsg = handleApiError(err, "ChatWindow.handleSend");
      setError(userFriendlyMsg);
      setIsLoading(false);
      // Remove the empty assistant placeholder if failed
      setConversations(prev => prev.map(c => 
        c.id === currentConvId 
          ? { ...c, messages: c.messages.filter(m => m.id !== assistantMsgId) } 
          : c
      ));
    }
  };

  return (
    <div className="flex-1 flex overflow-hidden relative">
      {/* Sidebar Toggle Button (Desktop & Mobile) */}
      <div className="absolute top-4 left-4 z-50 flex items-center gap-2">
        <button 
          onClick={() => {
            if (window.innerWidth < 768) setShowHistory(!showHistory);
            else setIsSidebarCollapsed(!isSidebarCollapsed);
          }}
          className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl text-slate-400 hover:text-indigo-400 hover:border-indigo-500/30 transition-all"
          title={isSidebarCollapsed ? "Show History" : "Hide History"}
        >
          {isSidebarCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5 md:hidden" />}
          <Menu className="w-5 h-5 hidden md:block" />
        </button>
      </div>

      {/* History Sidebar */}
      <div className={`
        ${showHistory ? 'translate-x-0' : '-translate-x-full'} 
        md:translate-x-0 
        ${isSidebarCollapsed ? 'md:w-0 md:opacity-0 md:pointer-events-none' : 'md:w-72 md:opacity-100'}
        absolute md:relative z-40 h-full bg-slate-900 border-r border-slate-800 flex flex-col transition-all duration-300 ease-out shadow-2xl
      `}>
        <div className="p-4 pt-16 md:pt-4 flex flex-col gap-4">
          <button 
            onClick={startNewChat}
            className="flex items-center gap-3 px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-600/20"
          >
            <Plus className="w-5 h-5" /> New Conversation
          </button>
          
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chat history..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs focus:ring-2 focus:ring-indigo-500/30 outline-none text-slate-300"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-4 scroll-smooth">
          {groupedConversations.map(([label, items]) => (
            <div key={label} className="mt-4 first:mt-0">
              <h4 className="px-4 py-2 text-[10px] font-black text-slate-600 uppercase tracking-widest flex items-center gap-2">
                <Calendar className="w-3 h-3" /> {label}
              </h4>
              <div className="space-y-1">
                {items.map(c => (
                  <div 
                    key={c.id}
                    onClick={() => { setActiveConvId(c.id); setShowHistory(false); }}
                    className={`group relative flex items-center p-3 rounded-xl cursor-pointer transition-all border ${activeConvId === c.id ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-400' : 'hover:bg-slate-800/50 border-transparent text-slate-400'}`}
                  >
                    <MessageCircle className="w-4 h-4 mr-3 flex-shrink-0" />
                    <span className="text-xs font-bold truncate pr-6">{c.title}</span>
                    <button 
                      onClick={(e) => deleteConversation(c.id, e)}
                      className="absolute right-2 opacity-0 group-hover:opacity-100 p-1.5 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {conversations.length === 0 && (
            <div className="px-6 py-12 text-center opacity-20">
              <History className="w-12 h-12 mx-auto mb-2" />
              <p className="text-[10px] font-black uppercase tracking-widest">No history</p>
            </div>
          )}
        </div>
      </div>

      {/* Overlay for mobile sidebar */}
      {showHistory && (
        <div 
          onClick={() => setShowHistory(false)}
          className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-30 animate-in fade-in"
        />
      )}

      {/* Chat Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-950 relative">
        {/* Floating Sidebar Toggle when collapsed */}
        {(isSidebarCollapsed || !showIntro) && (
          <div className="absolute top-4 right-4 z-50">
             <button 
              onClick={() => setShowIntro(!showIntro)}
              className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl text-slate-400 hover:text-indigo-400 transition-all"
              title={showIntro ? "Hide Intro" : "Show Intro"}
            >
              {showIntro ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        )}

        {/* Error Bar */}
        {error && (
          <div className="bg-red-500/10 border-b border-red-500/20 p-3 px-6 flex items-center justify-between animate-in slide-in-from-top duration-300">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <p className="text-xs font-medium text-red-400">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="text-red-500/60 hover:text-red-500 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-10 space-y-8 scroll-smooth">
          {(!activeConv || activeConv.messages.length === 0) && showIntro ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto space-y-8 animate-in fade-in duration-700">
              <div className="w-20 h-20 bg-indigo-600/10 border border-indigo-500/20 rounded-3xl flex items-center justify-center shadow-2xl animate-bounce">
                <Sparkles className="w-10 h-10 text-indigo-400" />
              </div>
              <div className="space-y-4">
                <h3 className="text-4xl font-black tracking-tight text-white leading-tight">Master your workflow.</h3>
                <p className="text-slate-400 font-medium leading-relaxed">I'm your assistant, speaking in <span className="text-indigo-400 font-bold underline">{preferredLanguage}</span>. Every conversation is stored locally for your security.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                {[
                  { label: 'Summarize news', icon: '📰' },
                  { label: 'Write Python code', icon: '🐍' },
                  { label: 'Plan a vacation', icon: '✈️' },
                  { label: 'Solve math problem', icon: '🧮' }
                ].map(s => (
                  <button 
                    key={s.label} 
                    onClick={() => setInput(s.label)} 
                    className="flex items-center gap-3 px-4 py-3 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs font-bold text-slate-300 hover:bg-slate-800 hover:border-indigo-500/30 transition-all text-left"
                  >
                    <span className="text-lg">{s.icon}</span>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto w-full space-y-8">
              {activeConv?.messages.map((msg) => (
                <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                  <div className={`group relative max-w-[90%] md:max-w-[80%] rounded-3xl p-6 shadow-xl ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none'}`}>
                    <div className="whitespace-pre-wrap leading-relaxed text-[15px] font-medium prose prose-invert">
                      {msg.parts[0]?.text || (isLoading && <Loader2 className="w-4 h-4 animate-spin opacity-50" />)}
                    </div>
                    
                    {msg.groundingUrls && msg.groundingUrls.length > 0 && (
                      <div className="mt-6 pt-6 border-t border-slate-800 space-y-3">
                        <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest flex items-center gap-2">
                          <Globe className="w-3.5 h-3.5 text-indigo-400" /> Grounding References
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {msg.groundingUrls.map((chunk, idx) => chunk.web && (
                            <a 
                              key={idx} 
                              href={chunk.web.uri} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 px-3 py-2 bg-slate-950/50 hover:bg-slate-800 rounded-xl text-[11px] text-indigo-400 transition-all border border-slate-800 truncate"
                            >
                              <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                              <span className="truncate">{chunk.web.title || "Reference Source"}</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="mt-2 px-2 flex items-center gap-2">
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-600">{msg.role}</span>
                    <span className="text-[9px] font-medium text-slate-700">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Floating Input Area */}
        <div className="p-4 md:p-8 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent">
          <div className="max-w-4xl mx-auto flex flex-col gap-4">
             <div className="flex items-center gap-2 px-2">
                <button 
                  onClick={() => setIsTurbo(!isTurbo)} 
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all border ${isTurbo ? 'bg-amber-500/10 border-amber-500/30 text-amber-500' : 'bg-slate-900 border-slate-800 text-slate-500'}`}
                >
                  <Zap className="w-3 h-3 inline mr-1" /> {isTurbo ? 'Turbo' : 'Pro'}
                </button>
                <button 
                  onClick={() => setUseSearch(!useSearch)} 
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all border ${useSearch ? 'bg-indigo-600/10 border-indigo-500/30 text-indigo-400' : 'bg-slate-900 border-slate-800 text-slate-500'}`}
                >
                  <Globe className="w-3 h-3 inline mr-1" /> Search Grounding
                </button>
                <div className="flex-1" />
                {isLoading && (
                  <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 uppercase tracking-widest animate-pulse">
                    Generating Response...
                  </div>
                )}
             </div>
             <div className="relative group">
               <textarea 
                 value={input}
                 onChange={(e) => setInput(e.target.value)}
                 onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
                 placeholder="Message OmniAssist..."
                 className="w-full bg-slate-900 border border-slate-800 rounded-3xl px-8 py-5 pr-16 focus:ring-4 focus:ring-indigo-500/10 transition-all resize-none text-slate-200 shadow-2xl outline-none min-h-[64px] max-h-48"
                 rows={1}
               />
               <button 
                 onClick={handleSend} 
                 disabled={!input.trim() || isLoading} 
                 className={`absolute right-3 top-1/2 -translate-y-1/2 p-3.5 rounded-2xl transition-all shadow-xl ${input.trim() ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-indigo-600/20' : 'bg-slate-800 text-slate-600 cursor-not-allowed'}`}
               >
                 {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
               </button>
             </div>
             <p className="text-[9px] text-center text-slate-600 font-medium uppercase tracking-widest">
                OmniAssist responds in <span className="text-indigo-400 font-bold">{preferredLanguage}</span>.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;
