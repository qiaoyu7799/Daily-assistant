import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Calendar, CheckCircle2, ArrowRightCircle, AlertCircle, Trash2, Save, X, CheckSquare, Square, Percent, StickyNote, MinusCircle } from 'lucide-react';
import { WorkEntry, PlanTask } from './types';

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

export default function App() {
  const [entries, setEntries] = useState<WorkEntry[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Form State
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [completedWork, setCompletedWork] = useState('');
  const [planTasks, setPlanTasks] = useState<PlanTask[]>([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [blockers, setBlockers] = useState('');

  useEffect(() => {
    fetchEntries();
  }, []);

  const fetchEntries = async () => {
    try {
      const res = await fetch('/api/entries');
      const data = await res.json();
      setEntries(data);
    } catch (error) {
      console.error('Failed to fetch entries', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // If user typed something in the new task input but didn't add it, add it now
      let finalTasks = [...planTasks];
      if (newTaskText.trim()) {
        finalTasks.push({
          id: generateId(),
          text: newTaskText.trim(),
          completed: false,
          progress: 0,
          note: ''
        });
      }

      const res = await fetch('/api/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          completed_work: completedWork,
          next_day_plan: JSON.stringify(finalTasks),
          blockers
        }),
      });
      
      if (res.ok) {
        setIsAdding(false);
        resetForm();
        fetchEntries();
      }
    } catch (error) {
      console.error('Failed to create entry', error);
    }
  };

  const handleUpdateEntry = async (id: number, updates: Partial<WorkEntry>) => {
    try {
      await fetch(`/api/entries/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      // Optimistic update or refetch
      setEntries(entries.map(e => e.id === id ? { ...e, ...updates } : e));
    } catch (error) {
      console.error('Failed to update entry', error);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这条日志吗？')) return;
    try {
      await fetch(`/api/entries/${id}`, { method: 'DELETE' });
      fetchEntries();
    } catch (error) {
      console.error('Failed to delete entry', error);
    }
  };

  const resetForm = () => {
    setDate(new Date().toISOString().split('T')[0]);
    setCompletedWork('');
    setPlanTasks([]);
    setNewTaskText('');
    setBlockers('');
  };

  const addPlanTask = () => {
    if (!newTaskText.trim()) return;
    setPlanTasks([...planTasks, {
      id: generateId(),
      text: newTaskText.trim(),
      completed: false,
      progress: 0,
      note: ''
    }]);
    setNewTaskText('');
  };

  const removePlanTask = (id: string) => {
    setPlanTasks(planTasks.filter(t => t.id !== id));
  };

  const todaysFocusEntry = entries.find(e => new Date(e.date) < new Date(new Date().toISOString().split('T')[0]));

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans selection:bg-stone-200">
      <div className="max-w-3xl mx-auto px-4 py-12">
        
        {/* Header */}
        <header className="mb-12 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-stone-900">每日工作日志</h1>
            <p className="text-stone-500 mt-1">记录进度，规划未来。</p>
          </div>
          <button
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 bg-stone-900 text-white px-4 py-2 rounded-lg hover:bg-stone-800 transition-colors shadow-sm font-medium"
          >
            <Plus size={18} />
            <span>新建日志</span>
          </button>
        </header>

        {/* Today's Focus Section (Derived from latest previous entry) */}
        {todaysFocusEntry && (
          <div className="mb-12">
            <h2 className="text-sm font-bold uppercase tracking-wider text-stone-400 mb-4 flex items-center gap-2">
              <CheckSquare size={16} /> 今日待办 <span className="font-normal text-stone-300 normal-case">(来自 {new Date(todaysFocusEntry.date).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })} 的计划)</span>
            </h2>
            <EntryCard 
              entry={todaysFocusEntry} 
              onDelete={handleDelete} 
              onUpdate={handleUpdateEntry}
              isFocusMode={true}
            />
          </div>
        )}

        {/* Add Entry Form Modal/Overlay */}
        <AnimatePresence>
          {isAdding && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/20 backdrop-blur-sm"
            >
              <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-stone-100 flex justify-between items-center bg-stone-50/50 flex-shrink-0">
                  <h2 className="text-lg font-semibold text-stone-800">新建每日日志</h2>
                  <button onClick={() => setIsAdding(false)} className="text-stone-400 hover:text-stone-600">
                    <X size={20} />
                  </button>
                </div>
                
                <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-grow">
                  <div>
                    <label className="block text-sm font-medium text-stone-600 mb-2 flex items-center gap-2">
                      <Calendar size={16} /> 日期
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-400 transition-all font-mono text-sm"
                    />
                  </div>

                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-emerald-700 mb-2 flex items-center gap-2">
                        <CheckCircle2 size={16} /> 今日完成
                      </label>
                      <textarea
                        required
                        value={completedWork}
                        onChange={(e) => setCompletedWork(e.target.value)}
                        placeholder="- 完成了功能 X&#10;- 修复了 Bug Y"
                        className="w-full h-32 px-3 py-2 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all resize-none text-sm leading-relaxed"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-indigo-700 mb-2 flex items-center gap-2">
                        <ArrowRightCircle size={16} /> 明日计划
                      </label>
                      <div className="space-y-3 mb-3">
                        {planTasks.map((task) => (
                          <div key={task.id} className="flex items-center gap-2 bg-stone-50 p-2 rounded-lg border border-stone-100">
                            <span className="flex-grow text-sm text-stone-700">{task.text}</span>
                            <button
                              type="button"
                              onClick={() => removePlanTask(task.id)}
                              className="text-stone-400 hover:text-red-500 p-1"
                            >
                              <MinusCircle size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newTaskText}
                          onChange={(e) => setNewTaskText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addPlanTask();
                            }
                          }}
                          placeholder="输入计划项，按回车添加..."
                          className="flex-grow px-3 py-2 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-sm"
                        />
                        <button
                          type="button"
                          onClick={addPlanTask}
                          className="px-3 py-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                      {planTasks.length === 0 && !newTaskText && (
                        <p className="text-xs text-stone-400 mt-2">请至少添加一项计划</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-amber-700 mb-2 flex items-center gap-2">
                      <AlertCircle size={16} /> 阻碍 / 备注 <span className="text-stone-400 font-normal">（可选）</span>
                    </label>
                    <textarea
                      value={blockers}
                      onChange={(e) => setBlockers(e.target.value)}
                      placeholder="等待 API 文档..."
                      className="w-full h-20 px-3 py-2 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/10 focus:border-amber-500 transition-all resize-none text-sm leading-relaxed"
                    />
                  </div>
                </form>

                <div className="p-6 border-t border-stone-100 bg-stone-50/50 flex justify-end gap-3 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsAdding(false)}
                    className="px-4 py-2 text-stone-600 hover:bg-stone-100 rounded-lg text-sm font-medium transition-colors"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleSubmit}
                    className="px-4 py-2 bg-stone-900 text-white rounded-lg text-sm font-medium hover:bg-stone-800 transition-colors flex items-center gap-2 shadow-sm"
                  >
                    <Save size={16} /> 保存日志
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Entries List */}
        <div className="space-y-8">
          {isLoading ? (
            <div className="text-center py-12 text-stone-400">正在加载日志...</div>
          ) : entries.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-stone-200 rounded-xl">
              <p className="text-stone-500 mb-4">暂无日志。</p>
              <button
                onClick={() => setIsAdding(true)}
                className="text-stone-900 font-medium hover:underline"
              >
                创建第一篇日志
              </button>
            </div>
          ) : (
            entries.map((entry) => (
              <EntryCard 
                key={entry.id} 
                entry={entry} 
                onDelete={handleDelete} 
                onUpdate={handleUpdateEntry} 
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

interface EntryCardProps {
  entry: WorkEntry;
  onDelete: (id: number) => void;
  onUpdate: (id: number, updates: Partial<WorkEntry>) => void;
  isFocusMode?: boolean;
}

const EntryCard: React.FC<EntryCardProps> = ({ entry, onDelete, onUpdate, isFocusMode = false }) => {
  const [parsedPlan, setParsedPlan] = useState<PlanTask[] | string>([]);

  useEffect(() => {
    try {
      if (entry.next_day_plan.trim().startsWith('[')) {
        setParsedPlan(JSON.parse(entry.next_day_plan));
      } else {
        setParsedPlan(entry.next_day_plan);
      }
    } catch (e) {
      setParsedPlan(entry.next_day_plan);
    }
  }, [entry.next_day_plan]);

  const handleTaskUpdate = (taskId: string, updates: Partial<PlanTask>) => {
    if (typeof parsedPlan === 'string') return;
    
    const newPlan = parsedPlan.map(t => t.id === taskId ? { ...t, ...updates } : t);
    setParsedPlan(newPlan); // Optimistic local update
    onUpdate(entry.id, { next_day_plan: JSON.stringify(newPlan) });
  };

  const handleTaskDelete = (taskId: string) => {
    if (typeof parsedPlan === 'string') return;
    if (!confirm('确定要删除这个计划项吗？')) return;
    
    const newPlan = parsedPlan.filter(t => t.id !== taskId);
    setParsedPlan(newPlan); // Optimistic local update
    onUpdate(entry.id, { next_day_plan: JSON.stringify(newPlan) });
  };

  const calculateProgress = () => {
    if (typeof parsedPlan === 'string' || parsedPlan.length === 0) return 0;
    const total = parsedPlan.length;
    const score = parsedPlan.reduce((acc, task) => {
      if (task.completed) return acc + 100;
      return acc + (task.progress || 0);
    }, 0);
    return Math.round(score / total);
  };

  const progress = calculateProgress();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden group"
    >
      <div className="bg-stone-50/50 px-6 py-3 border-b border-stone-100 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-medium text-stone-500">
            {new Date(entry.date).toLocaleDateString('zh-CN', { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
          {new Date(entry.date).toDateString() === new Date().toDateString() && (
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] uppercase tracking-wider font-bold rounded-full">
              今天
            </span>
          )}
        </div>
        <button
          onClick={() => onDelete(entry.id)}
          className="text-stone-400 hover:text-red-500 transition-colors"
          title="删除日志"
        >
          <Trash2 size={16} />
        </button>
      </div>
      
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
        {!isFocusMode && (
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-600 mb-3 flex items-center gap-2">
              <CheckCircle2 size={14} /> 今日完成
            </h3>
            <div className="prose prose-sm prose-stone max-w-none text-stone-700 whitespace-pre-wrap leading-relaxed">
              {entry.completed_work}
            </div>
          </div>
        )}
        
        <div className={isFocusMode ? "col-span-2" : ""}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-2">
              <ArrowRightCircle size={14} /> {isFocusMode ? "今日任务清单" : "明日计划"}
            </h3>
            {Array.isArray(parsedPlan) && parsedPlan.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="w-24 h-2 bg-stone-100 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      progress === 100 ? 'bg-emerald-500' : 
                      progress > 50 ? 'bg-indigo-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-stone-400">{progress}%</span>
              </div>
            )}
          </div>
          
          {typeof parsedPlan === 'string' ? (
            <div className="prose prose-sm prose-stone max-w-none text-stone-700 whitespace-pre-wrap leading-relaxed">
              {parsedPlan}
            </div>
          ) : (
            <div className="space-y-3">
              {parsedPlan.map((task) => (
                <div key={task.id} className={`rounded-lg p-3 border transition-all group/task ${
                  task.completed 
                    ? 'bg-stone-50/50 border-stone-100' 
                    : 'bg-white border-stone-200 shadow-sm hover:border-indigo-200'
                }`}>
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => handleTaskUpdate(task.id, { completed: !task.completed })}
                      className={`mt-0.5 flex-shrink-0 transition-colors ${
                        task.completed ? 'text-emerald-500' : 'text-stone-300 hover:text-indigo-500'
                      }`}
                    >
                      {task.completed ? <CheckSquare size={20} /> : <Square size={20} />}
                    </button>
                    <div className="flex-grow min-w-0">
                      <p className={`text-sm leading-relaxed transition-all ${
                        task.completed ? 'text-stone-400 line-through' : 'text-stone-800 font-medium'
                      }`}>
                        {task.text}
                      </p>
                      
                      {!task.completed && (
                        <div className="mt-4 space-y-3">
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 w-8">进度</span>
                            <div className="flex-grow flex items-center gap-3">
                              <input
                                type="range"
                                min="0"
                                max="100"
                                step="10"
                                value={task.progress}
                                onChange={(e) => handleTaskUpdate(task.id, { progress: parseInt(e.target.value) })}
                                className="flex-grow h-1.5 bg-stone-100 rounded-lg appearance-none cursor-pointer accent-indigo-500 hover:accent-indigo-600"
                              />
                              <span className={`text-[10px] font-mono w-8 text-right ${
                                task.progress > 0 ? 'text-indigo-600 font-bold' : 'text-stone-300'
                              }`}>{task.progress}%</span>
                            </div>
                          </div>
                          
                          <div className="flex items-start gap-3">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 w-8 mt-1.5">备注</span>
                            <div className="flex-grow relative">
                              <StickyNote size={12} className="absolute top-2 left-2 text-stone-400" />
                              <textarea
                                value={task.note}
                                onChange={(e) => handleTaskUpdate(task.id, { note: e.target.value })}
                                placeholder="记录当前进展、遇到的问题..."
                                className="w-full bg-stone-50 border border-stone-200 rounded-md text-xs py-1.5 pl-7 pr-2 focus:outline-none focus:border-indigo-300 focus:bg-white text-stone-600 placeholder:text-stone-300 resize-none h-16 transition-all"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {task.completed && task.note && (
                        <div className="mt-2 flex items-start gap-2 text-xs text-stone-500 bg-stone-100/50 p-2 rounded">
                          <StickyNote size={12} className="mt-0.5 text-stone-400" />
                          <span>{task.note}</span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => handleTaskDelete(task.id)}
                      className="text-stone-300 hover:text-red-500 opacity-0 group-hover/task:opacity-100 transition-opacity"
                      title="删除任务"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {entry.blockers && (
        <div className="px-6 py-4 bg-amber-50/50 border-t border-amber-100/50">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-600 mb-2 flex items-center gap-2">
            <AlertCircle size={14} /> 阻碍 / 备注
          </h3>
          <p className="text-sm text-stone-600 whitespace-pre-wrap">
            {entry.blockers}
          </p>
        </div>
      )}
    </motion.div>
  );
}
