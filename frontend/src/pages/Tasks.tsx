import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Sparkles, Trash2, Calendar, AlertCircle, ArrowUpRight } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

interface Task {
  id: number;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  urgency: number;
  importance: number;
  due_date: string | null;
}

export const Tasks: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPrioritizing, setIsPrioritizing] = useState(false);
  
  // New Task form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDueDate, setNewDueDate] = useState('');

  const fetchTasks = async () => {
    try {
      const data = await api.get<Task[]>('/api/tasks');
      setTasks(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // HTML5 Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, id: number) => {
    e.dataTransfer.setData('text/plain', id.toString());
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    const taskIdStr = e.dataTransfer.getData('text/plain');
    if (!taskIdStr) return;
    const taskId = parseInt(taskIdStr, 10);
    
    // Optimistic update
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
    
    try {
      await api.put(`/api/tasks/${taskId}`, { status: newStatus });
      fetchTasks();
    } catch (err) {
      console.error(err);
      fetchTasks(); // roll back
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      await api.post('/api/tasks', {
        title: newTitle,
        description: newDesc || null,
        due_date: newDueDate ? new Date(newDueDate).toISOString() : null,
        status: 'todo'
      });
      setNewTitle('');
      setNewDesc('');
      setNewDueDate('');
      setShowAddForm(false);
      fetchTasks();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (id: number) => {
    try {
      await api.delete(`/api/tasks/${id}`);
      fetchTasks();
    } catch (err) {
      console.error(err);
    }
  };

  const triggerAIPrioritization = async () => {
    setIsPrioritizing(true);
    try {
      const updatedTasks = await api.post<Task[]>('/api/tasks/prioritize', {});
      setTasks(updatedTasks);
    } catch (err) {
      console.error(err);
    } finally {
      setIsPrioritizing(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'text-rose-400 bg-rose-500/10 border-rose-500/20';
      case 'high':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'medium':
        return 'text-sky-400 bg-sky-500/10 border-sky-500/20';
      default:
        return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  const columns = [
    { name: 'To Do', id: 'todo' },
    { name: 'In Progress', id: 'in_progress' },
    { name: 'Review', id: 'review' },
    { name: 'Completed', id: 'done' }
  ];

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brandViolet border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Smart Kanban Board</h2>
          <p className="text-xs text-slate-400 mt-1">drag items to update statuses; prioritized by AI scoring</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={triggerAIPrioritization}
            disabled={isPrioritizing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white font-semibold text-xs transition-colors shadow-lg shadow-violet-950/20"
          >
            <Sparkles className={`h-4 w-4 ${isPrioritizing ? 'animate-spin' : ''}`} />
            {isPrioritizing ? 'Running Priority Engine...' : 'Optimize Prioritization'}
          </button>
          
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/40 border border-slate-700 hover:bg-slate-800/80 text-slate-200 font-semibold text-xs transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Task
          </button>
        </div>
      </div>

      {/* Add Task Modal overlay */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md">
            <GlassCard className="p-6 border border-slate-800 shadow-2xl relative" hoverEffect={false}>
              <h3 className="text-lg font-bold text-white mb-4">Create New Task</h3>
              
              <form onSubmit={handleCreateTask} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Title</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Enter task title"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brandViolet text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Description (Optional)</label>
                  <textarea
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Enter details..."
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brandViolet text-sm resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Due Date (Optional)</label>
                  <input
                    type="datetime-local"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 focus:outline-none focus:border-brandViolet text-sm"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800/60 text-slate-300 hover:bg-slate-850 hover:text-slate-100 text-xs font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-brandViolet to-brandTeal text-white text-xs font-semibold hover:opacity-90 transition-opacity"
                  >
                    Save Task
                  </button>
                </div>
              </form>
            </GlassCard>
          </div>
        </div>
      )}

      {/* Kanban Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
        {columns.map(col => {
          const colTasks = tasks.filter(t => t.status === col.id);
          return (
            <div 
              key={col.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              className="space-y-4 min-h-[500px] p-3 rounded-2xl bg-slate-900/10 dark:bg-slate-900/10 light:bg-slate-200/40 border border-darkBorder dark:border-darkBorder light:border-lightBorder transition-colors"
            >
              <div className="flex items-center justify-between px-2">
                <span className="text-sm font-bold text-slate-200 dark:text-slate-200 light:text-slate-700">{col.name}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-semibold">{colTasks.length}</span>
              </div>

              <div className="space-y-3.5">
                {colTasks.map(task => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, task.id)}
                    className="cursor-grab active:cursor-grabbing group"
                  >
                    <GlassCard className="p-4.5 border border-slate-800/80 hover:border-slate-800 shadow-md transition-all duration-200 relative" hoverEffect>
                      {/* Priority Tag & Actions */}
                      <div className="flex items-center justify-between mb-3.5">
                        <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                        
                        <button
                          onClick={() => handleDeleteTask(task.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                          title="Delete Task"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <h4 className="text-xs font-bold text-slate-200 dark:text-slate-200 light:text-slate-800 line-clamp-1">{task.title}</h4>
                      {task.description && (
                        <p className="text-[11px] text-slate-400 dark:text-slate-400 light:text-slate-600 line-clamp-2 mt-1 leading-relaxed">{task.description}</p>
                      )}

                      {/* Urgent & Important Indicators */}
                      {(task.urgency > 0 || task.importance > 0) && (
                        <div className="flex items-center gap-3.5 mt-4 pt-3.5 border-t border-slate-800/60 text-[10px] text-slate-500">
                          <span className="flex items-center gap-1">
                            <AlertCircle className="h-3 w-3 text-brandViolet" />
                            Urgency: <strong className="text-slate-300">{task.urgency}</strong>
                          </span>
                          <span className="flex items-center gap-1">
                            <ArrowUpRight className="h-3 w-3 text-brandTeal" />
                            Importance: <strong className="text-slate-300">{task.importance}</strong>
                          </span>
                        </div>
                      )}

                      {/* Due Date Indicator */}
                      {task.due_date && (
                        <div className="flex items-center gap-1.5 mt-3 text-[10px] text-slate-500">
                          <Calendar className="h-3 w-3" />
                          <span>{new Date(task.due_date).toLocaleDateString(undefined, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}</span>
                        </div>
                      )}
                    </GlassCard>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Tasks;
