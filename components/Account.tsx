
import React, { useState, useEffect, useRef } from 'react';
import { User, Globe, Shield, CreditCard, Save, LogOut, Lock, Key, RefreshCw, EyeOff, AlertCircle, Camera, Upload, Trash2, Check, X, Copy, Eye, ChevronDown, ChevronUp } from 'lucide-react';
import { UserProfile } from '../types';

const Account: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile>({
    name: 'Omni User',
    language: 'English',
    avatar: ''
  });
  
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error', msg: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [showSecurityProtocols, setShowSecurityProtocols] = useState(true);
  const [showHeader, setShowHeader] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const apiKey = process.env.API_KEY || '';

  useEffect(() => {
    const saved = localStorage.getItem('omni-profile');
    if (saved) setProfile(JSON.parse(saved));
    const savedSecurityVisible = localStorage.getItem('omni-account-security-visible');
    if (savedSecurityVisible) setShowSecurityProtocols(savedSecurityVisible === 'true');
    const savedHeaderVisible = localStorage.getItem('omni-account-header-visible');
    if (savedHeaderVisible) setShowHeader(savedHeaderVisible === 'true');
  }, []);

  const save = () => {
    try {
      localStorage.setItem('omni-profile', JSON.stringify(profile));
      setFeedback({ type: 'success', msg: 'Profile updated successfully.' });
    } catch (e) {
      setFeedback({ type: 'error', msg: 'Failed to save settings locally.' });
    }
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleCopyKey = () => {
    if (!apiKey) return;
    navigator.clipboard.writeText(apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    localStorage.setItem('omni-account-security-visible', String(showSecurityProtocols));
  }, [showSecurityProtocols]);

  useEffect(() => {
    localStorage.setItem('omni-account-header-visible', String(showHeader));
  }, [showHeader]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) { // 1MB limit
        setFeedback({ type: 'error', msg: 'Image too large. Please select an image under 1MB.' });
        setTimeout(() => setFeedback(null), 4000);
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => {
        setFeedback({ type: 'error', msg: 'Could not read the selected file.' });
        setTimeout(() => setFeedback(null), 4000);
      };
      reader.onloadend = () => {
        setProfile({ ...profile, avatar: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeAvatar = () => {
    setProfile({ ...profile, avatar: '' });
  };

  const presetGradients = [
    'from-indigo-500 to-purple-600',
    'from-emerald-400 to-cyan-500',
    'from-orange-400 to-rose-500',
    'from-blue-600 to-indigo-700',
    'from-amber-400 to-orange-500',
    'from-pink-500 to-rose-600'
  ];

  const languages = [
    'English', 'Spanish', 'French', 'German', 'Chinese', 'Japanese', 
    'Korean', 'Hindi', 'Marathi', 'Arabic', 'Portuguese', 'Russian', 
    'Italian', 'Dutch', 'Turkish', 'Vietnamese'
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-10">
      <div className="max-w-3xl mx-auto space-y-12 relative">
        <header className="flex justify-between items-start">
          {showHeader && (
            <div className="animate-in fade-in slide-in-from-left duration-500">
              <h2 className="text-4xl font-black tracking-tight text-white">Account</h2>
              <p className="text-slate-500 font-medium">Personalize and secure your AI experience.</p>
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

        {feedback && (
          <div className={`p-4 rounded-2xl flex items-center justify-between animate-in slide-in-from-top-4 ${feedback.type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border border-red-500/20 text-red-400'}`}>
            <div className="flex items-center gap-3">
              {feedback.type === 'success' ? <Check className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
              <p className="text-sm font-medium">{feedback.msg}</p>
            </div>
            <button onClick={() => setFeedback(null)} className="p-1 hover:opacity-70 transition-opacity">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid gap-8">
          {/* Profile Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-8">
            <div className="flex flex-col md:flex-row items-center gap-8">
              {/* Avatar Section */}
              <div className="relative group">
                <div 
                  className={`w-32 h-32 rounded-full flex items-center justify-center text-5xl shadow-2xl border-4 border-slate-800 overflow-hidden bg-gradient-to-br ${profile.avatar ? '' : presetGradients[0]}`}
                >
                  {profile.avatar ? (
                    <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white font-bold">{profile.name.charAt(0)}</span>
                  )}
                </div>
                
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 rounded-full transition-opacity cursor-pointer">
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="p-3 bg-white/20 hover:bg-white/30 rounded-full text-white backdrop-blur-sm transition-all"
                    title="Upload New Photo"
                  >
                    <Camera className="w-6 h-6" />
                  </button>
                </div>
                
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  className="hidden" 
                  accept="image/*" 
                />
              </div>

              <div className="flex-1 space-y-4 text-center md:text-left">
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-white">{profile.name}</h3>
                  <div className="flex items-center justify-center md:justify-start gap-2">
                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">Omni Pro Agent</span>
                    <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">Verified Identity</span>
                  </div>
                </div>
                
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 rounded-lg transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload Image
                  </button>
                  {profile.avatar && (
                    <button 
                      onClick={removeAvatar}
                      className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-6 pt-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                  <User className="w-3 h-3" /> Display Name
                </label>
                <input 
                  value={profile.name} 
                  onChange={e => setProfile({...profile, name: e.target.value})} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500/50 transition-all outline-none text-slate-200 font-medium" 
                  placeholder="Enter your name"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                  <Globe className="w-3 h-3" /> Preferred Language
                </label>
                <select 
                  value={profile.language} 
                  onChange={e => setProfile({...profile, language: e.target.value})} 
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500/50 transition-all outline-none text-slate-200 font-medium appearance-none cursor-pointer"
                >
                  {languages.map(l => (
                    <option key={l} value={l} className="bg-slate-900">{l}</option>
                  ))}
                </select>
              </div>
            </div>

            <button 
              onClick={save} 
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 py-4 rounded-2xl font-bold text-white hover:bg-indigo-500 transition-all shadow-xl shadow-indigo-600/20"
            >
              <Save className="w-5 h-5" /> Save Profile Changes
            </button>
          </div>

          {/* API Credentials Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] flex items-center gap-2">
                  <Key className="w-3 h-3" /> API Credentials
                </label>
                <h3 className="text-lg font-bold text-white">Gemini API Key</h3>
              </div>
              <div className="flex items-center gap-2">
                 <button 
                  onClick={() => setShowKey(!showKey)}
                  className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 transition-colors"
                  title={showKey ? "Hide Key" : "Show Key"}
                >
                  {showKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
                <button 
                  onClick={handleCopyKey}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${copied ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20'}`}
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied' : 'Copy Key'}
                </button>
              </div>
            </div>
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl font-mono text-sm overflow-hidden flex items-center">
              <div className={`flex-1 truncate ${showKey ? 'text-slate-200' : 'text-slate-600 blur-sm select-none'}`}>
                {apiKey || "No API Key Detected"}
              </div>
              {!apiKey && (
                 <AlertCircle className="w-4 h-4 text-red-500 ml-2" />
              )}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              This key is required to power OmniAssist's intelligence modules. Keep it confidential and never expose it in client-side code repositories.
            </p>
          </div>

          {/* Security Best Practices Section */}
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-2 px-2">
              <div className="flex items-center gap-2 text-slate-400">
                <Lock className="w-5 h-5" />
                <h3 className="text-xs font-black uppercase tracking-widest">Security & Safety Protocols</h3>
              </div>
              <button 
                onClick={() => setShowSecurityProtocols(!showSecurityProtocols)}
                className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-[10px] font-black uppercase text-slate-500 hover:text-indigo-400 transition-all"
              >
                {showSecurityProtocols ? <><EyeOff className="w-3.5 h-3.5" /> Hide</> : <><Eye className="w-3.5 h-3.5" /> Show Protocols</>}
              </button>
            </div>
            
            {showSecurityProtocols && (
              <div className="grid md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-500">
                <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-indigo-500/30 transition-all">
                  <div className="bg-indigo-500/10 p-2 w-fit rounded-lg">
                    <Key className="w-5 h-5 text-indigo-400" />
                  </div>
                  <h4 className="font-bold text-sm text-slate-200">Protect Your API Keys</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Never share your Gemini API keys in public forums, repositories, or via unsecured messaging. These keys grant access to your billing account and AI usage.
                  </p>
                </div>

                <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-indigo-500/30 transition-all">
                  <div className="bg-amber-500/10 p-2 w-fit rounded-lg">
                    <RefreshCw className="w-5 h-5 text-amber-500" />
                  </div>
                  <h4 className="font-bold text-sm text-slate-200">Rotate Keys Periodically</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Generate new API keys every 3-6 months via Google AI Studio. This limits potential exposure if a key is accidentally leaked or compromised.
                  </p>
                </div>

                <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-indigo-500/30 transition-all">
                  <div className="bg-emerald-500/10 p-2 w-fit rounded-lg">
                    <EyeOff className="w-5 h-5 text-emerald-500" />
                  </div>
                  <h4 className="font-bold text-sm text-slate-200">Browser Privacy</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    OmniAssist stores chat logs and tasks in your browser's local storage. Use "Incognito" or clear your history if using a shared or public computer.
                  </p>
                </div>

                <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-indigo-500/30 transition-all">
                  <div className="bg-blue-500/10 p-2 w-fit rounded-lg">
                    <AlertCircle className="w-5 h-5 text-blue-500" />
                  </div>
                  <h4 className="font-bold text-sm text-slate-200">Verified Environments</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Only use your API keys on trusted domains and applications. Verify the source code of AI wrappers before inputting sensitive credentials.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Account;
