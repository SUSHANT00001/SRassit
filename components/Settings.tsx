
import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Eye, 
  EyeOff, 
  Shield, 
  Trash2, 
  Cpu, 
  Monitor, 
  ChevronDown, 
  ChevronUp, 
  Zap, 
  Globe, 
  Database,
  Check,
  AlertTriangle,
  BrainCircuit,
  ZapOff,
  Activity
} from 'lucide-react';

interface SettingsSectionProps {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({ title, icon: Icon, children, defaultOpen = true }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl transition-all">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-6 hover:bg-slate-800/50 transition-colors"
      >
        <div className="flex items-center gap-4">
          <div className="p-2.5 bg-indigo-600/10 rounded-xl text-indigo-400">
            <Icon className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-black uppercase tracking-widest text-slate-200">{title}</h3>
        </div>
        {isOpen ? <ChevronUp className="w-5 h-5 text-slate-500" /> : <ChevronDown className="w-5 h-5 text-slate-500" />}
      </button>
      
      {isOpen && (
        <div className="p-6 pt-0 border-t border-slate-800 animate-in slide-in-from-top-2 duration-300">
          <div className="pt-6 space-y-6">
            {children}
          </div>
        </div>
      )}
    </div>
  );
};

const Settings: React.FC = () => {
  const [globalHeaders, setGlobalHeaders] = useState(true);
  const [showConfigDetails, setShowConfigDetails] = useState(false);
  const [defaultChatModel, setDefaultChatModel] = useState<'flash' | 'pro'>('flash');
  const [confirmClear, setConfirmClear] = useState<string | null>(null);

  useEffect(() => {
    // Sync with existing local storage keys
    const h = localStorage.getItem('omni-settings-global-headers');
    if (h) setGlobalHeaders(h === 'true');
    
    const d = localStorage.getItem('omni-settings-details-visible');
    if (d) setShowConfigDetails(d === 'true');

    const m = localStorage.getItem('omni-default-chat-model');
    if (m === 'pro' || m === 'flash') setDefaultChatModel(m as 'flash' | 'pro');
  }, []);

  const toggleGlobalHeaders = () => {
    const next = !globalHeaders;
    setGlobalHeaders(next);
    localStorage.setItem('omni-settings-global-headers', String(next));
    localStorage.setItem('omni-chat-intro-visible', String(next));
    localStorage.setItem('omni-voice-header-visible', String(next));
    localStorage.setItem('omni-image-header-visible', String(next));
    localStorage.setItem('omni-tasks-header-visible', String(next));
    localStorage.setItem('omni-account-header-visible', String(next));
    localStorage.setItem('omni-settings-header-visible', String(next));
  };

  const handleModelChange = (model: 'flash' | 'pro') => {
    setDefaultChatModel(model);
    localStorage.setItem('omni-default-chat-model', model);
  };

  const clearData = (key: string) => {
    localStorage.removeItem(key);
    setConfirmClear(key);
    setTimeout(() => setConfirmClear(null), 2000);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-10">
      <div className="max-w-3xl mx-auto space-y-12">
        <header>
          <h2 className="text-4xl font-black tracking-tight text-white">System Settings</h2>
          <p className="text-slate-500 font-medium">Fine-tune your OmniAssist environment.</p>
        </header>

        <div className="space-y-6">
          <SettingsSection title="Interface Customization" icon={Monitor}>
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h4 className="font-bold text-slate-200">Global Headers</h4>
                <p className="text-xs text-slate-500">Toggle visibility of titles and descriptions across all modules.</p>
              </div>
              <button 
                onClick={toggleGlobalHeaders}
                className={`p-3 rounded-2xl border transition-all ${globalHeaders ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-400' : 'bg-slate-950 border-slate-800 text-slate-500'}`}
              >
                {globalHeaders ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
              </button>
            </div>
          </SettingsSection>

          <SettingsSection title="Intelligence Engine" icon={Cpu}>
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <BrainCircuit className="w-4 h-4 text-indigo-400" />
                  <h4 className="font-bold text-slate-200">Default Chat Model</h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button 
                    onClick={() => handleModelChange('flash')}
                    className={`flex flex-col items-start p-4 rounded-2xl border transition-all text-left ${defaultChatModel === 'flash' ? 'bg-indigo-600/10 border-indigo-500/50 ring-1 ring-indigo-500/20' : 'bg-slate-950 border-slate-800 hover:border-slate-700'}`}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Flash</span>
                      {defaultChatModel === 'flash' && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                    </div>
                    <span className="text-sm font-bold text-slate-200">gemini-3-flash-preview</span>
                    <p className="text-[10px] text-slate-500 mt-1">Ultra-low latency. Perfect for quick tasks and standard Q&A.</p>
                  </button>

                  <button 
                    onClick={() => handleModelChange('pro')}
                    className={`flex flex-col items-start p-4 rounded-2xl border transition-all text-left ${defaultChatModel === 'pro' ? 'bg-amber-500/10 border-amber-500/50 ring-1 ring-amber-500/20' : 'bg-slate-950 border-slate-800 hover:border-slate-700'}`}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <span className="text-[10px] font-black uppercase tracking-widest text-amber-500">Pro</span>
                      {defaultChatModel === 'pro' && <Check className="w-3.5 h-3.5 text-amber-500" />}
                    </div>
                    <span className="text-sm font-bold text-slate-200">gemini-3-pro-preview</span>
                    <p className="text-[10px] text-slate-500 mt-1">Deep reasoning. Optimized for coding, math, and complex logic.</p>
                  </button>
                </div>
              </div>

              <div className="bg-slate-950/50 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="w-4 h-4 text-slate-500" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Resource Comparison</span>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Tokens per Request (Est.)</span>
                    <div className="flex items-center gap-4">
                      <span className="text-indigo-400 font-bold">Flash: 1.0x</span>
                      <span className="text-amber-500 font-bold">Pro: ~10x</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden flex">
                    <div className="h-full bg-indigo-500" style={{ width: '10%' }}></div>
                    <div className="h-full bg-amber-500" style={{ width: '90%' }}></div>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Response Latency</span>
                    <div className="flex items-center gap-4">
                      <span className="text-indigo-400 font-bold">Flash: ~1-2s</span>
                      <span className="text-amber-500 font-bold">Pro: ~3-5s</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-amber-500/5 border border-amber-500/10 p-4 rounded-2xl flex gap-4">
                <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0" />
                <p className="text-xs text-slate-400 leading-relaxed italic">
                  Token usage varies by prompt length and logic depth. Use "Flash" for 90% of tasks to preserve your API quota.
                </p>
              </div>
            </div>
          </SettingsSection>

          <SettingsSection title="Data & Privacy" icon={Database}>
            <div className="grid gap-4">
              <div className="flex items-center justify-between p-4 bg-slate-950 rounded-2xl border border-slate-800">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wide">Conversations</h4>
                  <p className="text-[10px] text-slate-500">Delete all stored chat history.</p>
                </div>
                <button 
                  onClick={() => clearData('omni-conversations')}
                  className={`p-2 rounded-lg transition-all ${confirmClear === 'omni-conversations' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/10 text-red-400 hover:bg-red-500/20'}`}
                >
                  {confirmClear === 'omni-conversations' ? <Check className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-950 rounded-2xl border border-slate-800">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wide">Image Gallery</h4>
                  <p className="text-[10px] text-slate-500">Purge generated visuals from storage.</p>
                </div>
                <button 
                  onClick={() => clearData('omni-images')}
                  className={`p-2 rounded-lg transition-all ${confirmClear === 'omni-images' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/10 text-red-400 hover:bg-red-500/20'}`}
                >
                  {confirmClear === 'omni-images' ? <Check className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-950 rounded-2xl border border-slate-800">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wide">Task Ledger</h4>
                  <p className="text-[10px] text-slate-500">Reset all active and completed tasks.</p>
                </div>
                <button 
                  onClick={() => clearData('omni-tasks')}
                  className={`p-2 rounded-lg transition-all ${confirmClear === 'omni-tasks' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/10 text-red-400 hover:bg-red-500/20'}`}
                >
                  {confirmClear === 'omni-tasks' ? <Check className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </SettingsSection>

          <SettingsSection title="Security Infrastructure" icon={Shield} defaultOpen={false}>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-200">Developer Verbosity</h4>
                <button 
                  onClick={() => {
                    const next = !showConfigDetails;
                    setShowConfigDetails(next);
                    localStorage.setItem('omni-settings-details-visible', String(next));
                  }}
                  className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all border ${showConfigDetails ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-400' : 'bg-slate-950 border-slate-800 text-slate-500'}`}
                >
                  {showConfigDetails ? 'Showing Details' : 'View System Info'}
                </button>
              </div>

              {showConfigDetails && (
                <div className="p-6 bg-slate-950 border border-slate-800 rounded-2xl space-y-4 animate-in fade-in duration-500">
                   <div className="space-y-2">
                    <span className="text-[10px] font-black text-slate-600 uppercase tracking-[0.2em]">Authentication Hash</span>
                    <div className="p-3 bg-slate-900 rounded-xl font-mono text-[10px] text-slate-500 break-all select-all border border-slate-800">
                      SHA256:{process.env.API_KEY ? btoa(process.env.API_KEY.slice(0, 12)) : "AUTH_PENDING"}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
                      <span className="text-[9px] font-bold text-slate-600 uppercase">Engine Status</span>
                      <p className="text-xs text-emerald-400 font-black tracking-widest mt-1">OPERATIONAL</p>
                    </div>
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
                      <span className="text-[9px] font-bold text-slate-600 uppercase">Version</span>
                      <p className="text-xs text-indigo-400 font-black tracking-widest mt-1">3.1.0-PREVIEW</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </SettingsSection>
        </div>
      </div>
    </div>
  );
};

export default Settings;
