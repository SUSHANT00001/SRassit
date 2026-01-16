
import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, CheckCircle2, Circle, Wand2, Loader2, AlertCircle, CheckSquare, Square, Filter, ArrowUpDown, Calendar, Clock, X, Eye, EyeOff, History } from 'lucide-react';
import { Task } from '../types';
import { chatWithGeminiStream, handleApiError } from '../services/geminiService';

type FilterStatus = 'all' | 'pending' | 'completed';
type SortOption = 'newest' | 'oldest' | 'priority-desc' | 'priority-asc' | 'deadline';

const TaskManager: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [input, setInput] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDate, setDueDate] = useState<string>('');
  
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [sort, setSort] = useState<SortOption>('newest');
  const [showCompletedHistory, setShowCompletedHistory] = useState(false);
  const [showHeader, setShowHeader] = useState(true);

  const [isBreakingDown, setIsBreakingDown] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('omni-tasks');
    if (saved) {
      try { setTasks(JSON.parse(saved)); } catch (e) { console.error(e); }
    }
    const savedHistoryVisible = localStorage.getItem('omni-tasks-history-visible');
    if (savedHistoryVisible) setShowCompletedHistory(savedHistoryVisible === 'true');

    const savedHeaderState = localStorage.getItem('omni-tasks-header-visible');
    if (savedHeaderState) setShowHeader(savedHeaderState === 'true');
  }, []);

  useEffect(() => {
    localStorage.setItem('omni-tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('omni-tasks-history-visible', String(showCompletedHistory));
  }, [showCompletedHistory]);

  useEffect(() => {
    localStorage.setItem('omni-tasks-header-visible', String(showHeader));
  }, [showHeader]);

  const addTask = () => {
    if (!input.trim()) return;
    setError(null);
    const newTask: Task = {
      id: Date.now().toString(),
      text: input,
      completed: false,
      priority,
      createdAt: Date.now(),
      dueDate: dueDate ? new Date(dueDate).getTime() : undefined
    };
    setTasks([newTask, ...tasks]);
    setInput('');
    setDueDate('');
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const bulkDelete = () => {
    setTasks(tasks.filter(t => !selectedIds.has(t.id)));
    setSelectedIds(new Set());
  };

  const bulkComplete = () => {
    setTasks(tasks.map(t => selectedIds.has(t.id) ? { ...t, completed: true } : t));
    setSelectedIds(new Set());
  };

  const breakDownTask = async (task: Task) => {
    setIsBreakingDown(task.id);
    setSuggestion(null);
    setError(null);
    try {
      const stream = await chatWithGeminiStream(`Break down this task into 3-5 quick actionable steps: "${task.text}"`, [], false, true);
      let res = "";
      for await (const chunk of stream) {
        res += chunk.text || "";
        setSuggestion(res);
      }
    } catch (err: any) {
      const msg = handleApiError(err, "TaskManager.breakDownTask");
      setError(msg);
    } finally { setIsBreakingDown(null); }
  };

  const priorityValue = (p: string) => {
    if (p === 'high') return 3;
    if (p === 'medium') return 2;
    return 1;
  };

  const activeTasks = useMemo(() => {
    return tasks.filter(t => !t.completed).sort((a, b) => b.createdAt - a.createdAt);
  }, [tasks]);

  const completedTasks = useMemo(() => {
    return tasks.filter(t => t.completed).sort((a, b) => b.createdAt - a.createdAt);
  }, [tasks]);

  const formatDeadline = (ts?: number) => {
    if (!ts) return null;
    const date = new Date(ts);
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const isOverdue = (ts?: number) => {
    if (!ts) return false;
    return ts < Date.now() && (Date.now() - ts > 86400000);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-10">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex-1 flex justify-between items-start">
            {showHeader && (
              <div className="animate-in fade-in slide-in-from-left duration-500">
                <h2 className="text-4xl font-black tracking-tight text-white">Tasks</h2>
                <p className="text-slate-500 font-medium">Streamline your workflow with AI-assisted tasking.</p>
              </div>
            )}
            <button 
              onClick={() => setShowHeader(!showHeader)}
              className={`p-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-500 hover:text-indigo-400 transition-all ${!showHeader ? 'ml-auto' : ''}`}
              title={showHeader ? "Hide Header" : "Show Header"}
            >
              {showHeader ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          {selectedIds.size > 0 && (
            <div className="flex gap-2 animate-in slide-in-from-right">
              <button onClick={bulkComplete} className="bg-indigo-600/10 text-indigo-400 px-4 py-2 rounded-xl text-[10px] font-black uppercase border border-indigo-500/20 hover:bg-indigo-600/20 transition-all">Mark Complete</button>
              <button onClick={bulkDelete} className="bg-red-500/10 text-red-400 px-4 py-2 rounded-xl text-[10px] font-black uppercase border border-red-500/20 hover:bg-red-500/20 transition-all">Delete Selected</button>
            </div>
          )}
        </header>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center justify-between animate-in slide-in-from-top-4">
            <div className="flex items-center gap-3 text-red-400">
              <AlertCircle className="w-5 h-5" />
              <p className="text-sm font-medium">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="p-1 hover:bg-red-500/10 rounded-lg text-red-500/60 transition-all">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Input Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col md:flex-row gap-4">
              <input 
                value={input} onChange={(e) => setInput(e.target.value)} 
                onKeyDown={(e) => e.key === 'Enter' && addTask()}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 focus:ring-2 focus:ring-indigo-500/50 outline-none text-slate-200"
                placeholder="What needs to be done?" 
              />
              <button onClick={addTask} disabled={!input.trim()} className="bg-indigo-600 px-8 py-4 rounded-2xl hover:bg-indigo-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-600/20 flex items-center justify-center">
                <Plus className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 bg-slate-950 px-4 py-2 rounded-xl border border-slate-800">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Priority</span>
                <select value={priority} onChange={(e) => setPriority(e.target.value as any)} className="bg-transparent text-xs font-bold text-slate-300 focus:outline-none cursor-pointer">
                  <option value="low" className="bg-slate-900">Low</option>
                  <option value="medium" className="bg-slate-900">Medium</option>
                  <option value="high" className="bg-slate-900">High</option>
                </select>
              </div>

              <div className="flex items-center gap-2 bg-slate-950 px-4 py-2 rounded-xl border border-slate-800">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mr-1">Due</span>
                <input 
                  type="date" 
                  value={dueDate} 
                  onChange={(e) => setDueDate(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-300 focus:outline-none cursor-pointer [color-scheme:dark]"
                />
              </div>
            </div>
          </div>
        </div>

        {suggestion && (
          <div className="p-6 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl space-y-2 relative animate-in fade-in slide-in-from-top-4">
            <div className="flex items-center gap-2 text-indigo-400 mb-2">
              <Wand2 className="w-4 h-4" /> <span className="text-[10px] font-black uppercase tracking-widest">AI Action Plan</span>
            </div>
            <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">{suggestion}</p>
            <button onClick={() => setSuggestion(null)} className="absolute top-4 right-4 text-slate-600 hover:text-slate-400 transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-600 px-2 flex items-center gap-2">
              <CheckSquare className="w-3 h-3" /> Active Tasks
            </h3>
            {activeTasks.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center space-y-4 opacity-20 border border-dashed border-slate-800 rounded-2xl">
                <CheckCircle2 className="w-12 h-12 text-slate-600" />
                <p className="text-[10px] font-black uppercase tracking-widest">No active tasks</p>
              </div>
            ) : (
              activeTasks.map(t => (
                <div key={t.id} className="group flex items-center gap-4 p-5 bg-slate-900 border border-slate-800 rounded-2xl transition-all hover:border-indigo-500/30 hover:bg-slate-800/80 shadow-sm">
                  <button onClick={() => toggleSelect(t.id)} className={`transition-colors ${selectedIds.has(t.id) ? 'text-indigo-400' : 'text-slate-700 hover:text-indigo-400'}`}>
                    {selectedIds.has(t.id) ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                  </button>
                  <div className="flex-1 min-w-0" onClick={() => setTasks(tasks.map(item => item.id === t.id ? {...item, completed: true} : item))}>
                    <div className="flex items-center gap-3">
                      <p className="text-sm font-bold truncate text-slate-200 cursor-pointer">{t.text}</p>
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded border uppercase tracking-widest flex-shrink-0 ${
                        t.priority === 'high' ? 'text-red-400 border-red-400/20 bg-red-400/5' : 
                        t.priority === 'medium' ? 'text-amber-400 border-amber-400/20 bg-amber-400/5' : 
                        'text-blue-400 border-blue-400/20 bg-blue-400/5'
                      }`}>
                        {t.priority}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 mt-1.5">
                      <span className="text-[9px] font-black text-slate-600 uppercase tracking-tighter flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Created {new Date(t.createdAt).toLocaleDateString()}
                      </span>
                      {t.dueDate && (
                        <span className={`text-[9px] font-black uppercase tracking-tighter flex items-center gap-1 ${isOverdue(t.dueDate) ? 'text-red-500 animate-pulse' : 'text-slate-500'}`}>
                          <Calendar className="w-3 h-3" /> {isOverdue(t.dueDate) ? 'Overdue: ' : 'Due: '} {formatDeadline(t.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="opacity-0 group-hover:opacity-100 flex gap-1 transition-opacity">
                    <button onClick={() => breakDownTask(t)} className="p-2 hover:bg-indigo-500/10 text-indigo-400 rounded-lg transition-colors">
                      {isBreakingDown === t.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                    </button>
                    <button onClick={() => setTasks(tasks.filter(x => x.id !== t.id))} className="p-2 hover:bg-red-500/10 text-red-400 rounded-lg transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-4 pt-8">
            <div className="flex items-center justify-between border-t border-slate-800 pt-6">
               <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-600 px-2 flex items-center gap-2">
                <History className="w-3 h-3" /> Task History
              </h3>
              {completedTasks.length > 0 && (
                <button 
                  onClick={() => setShowCompletedHistory(!showCompletedHistory)}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-[10px] font-black uppercase text-slate-400 hover:text-indigo-400 hover:border-indigo-500/30 transition-all"
                >
                  {showCompletedHistory ? <><EyeOff className="w-3.5 h-3.5" /> Hide Completed</> : <><Eye className="w-3.5 h-3.5" /> Show Completed ({completedTasks.length})</>}
                </button>
              )}
            </div>

            {showCompletedHistory && (
              <div className="space-y-3 animate-in slide-in-from-bottom-2 duration-500">
                {completedTasks.map(t => (
                  <div key={t.id} className="group flex items-center gap-4 p-4 bg-slate-900/50 border border-slate-800/50 rounded-2xl opacity-50 hover:opacity-100 transition-all">
                    <button onClick={() => setTasks(tasks.map(item => item.id === t.id ? {...item, completed: false} : item))} className="text-indigo-400">
                      <CheckSquare className="w-5 h-5" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate text-slate-400 line-through">{t.text}</p>
                    </div>
                    <button onClick={() => setTasks(tasks.filter(x => x.id !== t.id))} className="p-2 hover:bg-red-500/10 text-red-400 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskManager;
