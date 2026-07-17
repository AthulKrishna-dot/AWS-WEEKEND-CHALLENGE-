import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, Play, Power, Trash2, Plus, Sparkles, AlertCircle } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

interface AutomationRule {
  id: number;
  name: string;
  trigger_type: string;
  trigger_config: Record<string, any>;
  action_type: string;
  action_config: Record<string, any>;
  is_active: boolean;
}

export const Automation: React.FC = () => {
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [triggerType, setTriggerType] = useState('new_email');
  const [actionType, setActionType] = useState('auto_reply_email');

  const fetchRules = async () => {
    try {
      const data = await api.get<AutomationRule[]>('/api/automation');
      setRules(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleToggleActive = async (rule: AutomationRule) => {
    // Optimistic toggle
    setRules(prev => prev.map(r => r.id === rule.id ? { ...r, is_active: !r.is_active } : r));
    
    try {
      await api.put(`/api/automation/${rule.id}`, { is_active: !rule.is_active });
      fetchRules();
    } catch (err) {
      console.error(err);
      fetchRules();
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      await api.post('/api/automation', {
        name,
        trigger_type: triggerType,
        trigger_config: {},
        action_type: actionType,
        action_config: {},
        is_active: true
      });
      setName('');
      setTriggerType('new_email');
      setActionType('auto_reply_email');
      setShowAddForm(false);
      fetchRules();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteRule = async (id: number) => {
    try {
      await api.delete(`/api/automation/${id}`);
      fetchRules();
    } catch (err) {
      console.error(err);
    }
  };

  const handleTriggerTest = async (id: number) => {
    setTestResult(null);
    try {
      const res = await api.post<{ status: string; message: string }>(`/api/automation/trigger/${id}`, {});
      setTestResult(res.message);
      setTimeout(() => setTestResult(null), 4000);
    } catch (e) {
      console.error(e);
      setTestResult('Test run failed to execute.');
    }
  };

  const formatType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  };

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
          <h2 className="text-2xl font-extrabold text-white">Automation Engine</h2>
          <p className="text-xs text-slate-400 mt-1">proactive event-triggered and scheduled task workflows running in the background</p>
        </div>

        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-brandViolet to-brandTeal hover:opacity-90 active:scale-[0.98] text-white font-semibold text-xs transition-all shadow-md shadow-violet-950/20"
        >
          <Plus className="h-4 w-4" />
          Create Custom Rule
        </button>
      </div>

      {testResult && (
        <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/25 text-xs text-violet-300 flex items-center gap-2">
          <Sparkles className="h-4 w-4 shrink-0 text-violet-400 animate-pulse" />
          <span>{testResult}</span>
        </div>
      )}

      {/* Add Rule Modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md">
            <GlassCard className="p-6 border border-slate-800 shadow-2xl relative" hoverEffect={false}>
              <h3 className="text-lg font-bold text-white mb-4">Create Automation Rule</h3>
              
              <form onSubmit={handleCreateRule} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Rule Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. 'Daily Review Compilation'"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brandViolet text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Event Trigger</label>
                    <select
                      value={triggerType}
                      onChange={(e) => setTriggerType(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 text-sm focus:outline-none"
                    >
                      <option value="new_email">On New Email</option>
                      <option value="time">Scheduled Cron</option>
                      <option value="upcoming_deadline">Approaching Deadline</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Action Execution</label>
                    <select
                      value={actionType}
                      onChange={(e) => setActionType(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 text-sm focus:outline-none"
                    >
                      <option value="auto_reply_email">Auto Draft Reply</option>
                      <option value="send_digest">Generate Briefing</option>
                      <option value="send_alert">Sound Alert Bell</option>
                    </select>
                  </div>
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
                    Save Rule
                  </button>
                </div>
              </form>
            </GlassCard>
          </div>
        </div>
      )}

      {/* Rules list */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rules.length === 0 ? (
          <div className="md:col-span-3 p-8 border border-dashed border-slate-800 rounded-2xl text-center">
            <p className="text-slate-500 text-xs">No active automation workflows configured.</p>
          </div>
        ) : (
          rules.map(rule => (
            <GlassCard key={rule.id} className="p-5 flex flex-col justify-between gap-6 hover:border-violet-500/20" hoverEffect>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-200">{rule.name}</span>
                  <button
                    onClick={() => handleToggleActive(rule)}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      rule.is_active 
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20' 
                        : 'bg-slate-800 border-slate-700 text-slate-500 hover:text-slate-300'
                    }`}
                    title={rule.is_active ? 'Disable workflow' : 'Activate workflow'}
                  >
                    <Power className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-2 text-xs text-slate-400">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Trigger:</span>
                    <span>{formatType(rule.trigger_type)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Action:</span>
                    <span>{formatType(rule.action_type)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800/80">
                <button
                  onClick={() => handleTriggerTest(rule.id)}
                  disabled={!rule.is_active}
                  className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-brandViolet hover:text-violet-400 disabled:opacity-50 transition-colors"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Run Test
                </button>
                
                <button
                  onClick={() => handleDeleteRule(rule.id)}
                  className="p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                  title="Delete Workflow"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
};

export default Automation;
