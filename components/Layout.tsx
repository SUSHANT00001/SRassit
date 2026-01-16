
import React, { useState, useEffect } from 'react';
import { AppMode, UserProfile } from '../types';
import { 
  MessageSquare, 
  Mic, 
  Image as ImageIcon, 
  Settings, 
  Zap, 
  Layers,
  CheckSquare,
  UserCircle
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activeMode: AppMode;
  setMode: (mode: AppMode) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeMode, setMode }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('omni-profile');
    if (saved) setProfile(JSON.parse(saved));
    
    // Simple way to keep avatar updated if changed in Account tab
    const interval = setInterval(() => {
      const current = localStorage.getItem('omni-profile');
      if (current) setProfile(JSON.parse(current));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { id: AppMode.CHAT, icon: MessageSquare, label: 'Chat' },
    { id: AppMode.VOICE, icon: Mic, label: 'Voice' },
    { id: AppMode.IMAGE, icon: ImageIcon, label: 'Vision' },
    { id: AppMode.TASKS, icon: CheckSquare, label: 'Tasks' },
    { id: AppMode.ACCOUNT, icon: UserCircle, label: 'Account' },
    { id: AppMode.SETTINGS, icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden text-slate-100 font-sans">
      <aside className="w-20 md:w-64 flex flex-col border-r border-slate-800 bg-slate-900/80 backdrop-blur-xl z-30">
        <div className="p-6 flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-500/20">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <h1 className="hidden md:block text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            OmniAssist
          </h1>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setMode(item.id)}
              className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 group ${
                activeMode === item.id 
                ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 shadow-inner' 
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
              }`}
            >
              <item.icon className={`w-5 h-5 ${activeMode === item.id ? 'animate-pulse' : ''}`} />
              <span className="hidden md:block font-medium text-sm">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800/50">
          <div className="hidden md:block p-3 rounded-xl bg-slate-800/30 border border-slate-700/30">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Global Engine</span>
            </div>
            <p className="text-xs text-slate-300 font-medium truncate">Gemini AI Studio v3</p>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative overflow-hidden bg-slate-950">
        <header className="h-16 flex items-center justify-between px-8 border-b border-slate-800/50 glass z-20">
          <div className="flex items-center gap-4">
            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">{activeMode}</h2>
            <div className="h-4 w-px bg-slate-800" />
            <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-[9px] font-black text-indigo-400 border border-indigo-500/20 uppercase">Omni Interface</span>
          </div>
          <div className="flex items-center gap-3">
             <button className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400">
               <Layers className="w-4 h-4" />
             </button>
             {profile?.avatar ? (
               <div className="w-8 h-8 rounded-full border border-white/10 overflow-hidden shadow-lg">
                 <img src={profile.avatar} alt="User" className="w-full h-full object-cover" />
               </div>
             ) : (
               <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 border border-white/10 shadow-lg flex items-center justify-center text-[10px] font-bold">
                 {profile?.name?.charAt(0) || 'U'}
               </div>
             )}
          </div>
        </header>

        <section className="flex-1 flex flex-col min-h-0 relative z-10">
          {children}
        </section>
      </main>
    </div>
  );
};

export default Layout;
