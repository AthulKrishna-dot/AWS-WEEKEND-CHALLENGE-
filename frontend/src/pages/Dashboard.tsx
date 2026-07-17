import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  Calendar as CalIcon, 
  Mail, 
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  TrendingDown
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

interface Recommendation {
  id: number;
  content: string;
  type: string;
  status: string;
}

interface Analytics {
  completed_tasks: number;
  pending_tasks: number;
  productivity_score: number;
  calendar_stats: {
    total_meetings: number;
    total_hours: number;
  };
}

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [anData, recData] = await Promise.all([
        api.get<Analytics>('/api/analytics'),
        api.get<Recommendation[]>('/api/ai-assistant/recommendations')
      ]);
      setAnalytics(anData);
      setRecommendations(recData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApplyRec = async (id: number) => {
    try {
      await api.post(`/api/ai-assistant/recommendations/${id}/apply`, {});
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDismissRec = async (id: number) => {
    try {
      await api.post(`/api/ai-assistant/recommendations/${id}/dismiss`, {});
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brandViolet border-t-transparent" />
      </div>
    );
  }

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 100 } }
  };

  const statusAlert = recommendations.find(r => r.content.includes("conflict"));

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8"
    >
      {/* Top Banner with greeting and quick morning brief access */}
      <motion.div variants={itemVariants}>
        <GlassCard className="relative overflow-hidden bg-gradient-to-tr from-violet-950/20 via-slate-900/40 to-teal-950/10 border-violet-900/30 p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-violet-400 font-semibold text-sm">
              <Sparkles className="h-4 w-4 animate-float" />
              <span>PROACTIVE EXECUTIVE CO-PILOT</span>
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-white">
              Welcome back, Sarah
            </h2>
            <p className="text-slate-400 text-sm max-w-xl">
              I'm actively managing your inbox, parsing calendars for conflicts, and prioritizing task deadlines. Your briefing for today is updated.
            </p>
          </div>
          <button
            onClick={() => navigate('/morning-brief')}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-brandViolet to-brandTeal hover:opacity-90 active:scale-[0.98] text-white font-semibold text-sm transition-all shadow-lg shadow-violet-950/30 self-stretch md:self-auto justify-center"
          >
            Review Morning Brief
            <ArrowRight className="h-4 w-4" />
          </button>
        </GlassCard>
      </motion.div>

      {/* Conflicts Widget if found */}
      {statusAlert && (
        <motion.div variants={itemVariants}>
          <div className="flex items-start gap-4 p-5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-300">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <span className="font-semibold text-sm">Scheduling Conflict Detected</span>
              <p className="text-xs text-amber-400/80">{statusAlert.content}</p>
            </div>
            <button 
              onClick={() => navigate('/calendar')}
              className="text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 px-3 py-1.5 rounded-lg border border-amber-500/30 transition-all"
            >
              Resolve
            </button>
          </div>
        </motion.div>
      )}

      {/* Grid Stats */}
      <motion.div 
        variants={itemVariants} 
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        <GlassCard className="flex items-center gap-4.5" hoverEffect>
          <div className="p-3 rounded-xl bg-violet-500/15 text-violet-400 border border-violet-500/10">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Completed Tasks</span>
            <div className="text-2xl font-bold mt-0.5 text-white">{analytics?.completed_tasks || 0}</div>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4.5" hoverEffect>
          <div className="p-3 rounded-xl bg-teal-500/15 text-teal-400 border border-teal-500/10">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Pending Work</span>
            <div className="text-2xl font-bold mt-0.5 text-white">{analytics?.pending_tasks || 0}</div>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4.5" hoverEffect>
          <div className="p-3 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/10">
            <CalIcon className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Meetings</span>
            <div className="text-2xl font-bold mt-0.5 text-white">{analytics?.calendar_stats.total_meetings || 0}</div>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4.5" hoverEffect>
          <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/10">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Productivity Score</span>
            <div className="text-2xl font-bold mt-0.5 text-emerald-400">{analytics?.productivity_score}%</div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Main split: Recommendations & Quick Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Proactive Recommendations */}
        <motion.div variants={itemVariants} className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Sparkles className="h-4.5 w-4.5 text-violet-400" />
              Proactive AI Recommendations
            </h3>
            <span className="text-[10px] bg-violet-500/10 border border-violet-500/25 text-violet-300 px-2 py-0.5 rounded-full font-medium">Autonomous</span>
          </div>

          <div className="space-y-4">
            {recommendations.length === 0 ? (
              <div className="p-8 border border-dashed border-slate-800 rounded-2xl text-center">
                <p className="text-slate-500 text-xs">All caught up! No recommendations currently generated.</p>
              </div>
            ) : (
              recommendations.map(r => (
                <GlassCard key={r.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 hover:border-violet-500/20" hoverEffect>
                  <p className="text-sm text-slate-300 leading-relaxed">{r.content}</p>
                  <div className="flex items-center gap-2 shrink-0 self-stretch sm:self-auto justify-end">
                    <button 
                      onClick={() => handleDismissRec(r.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800/40 text-slate-400 hover:text-slate-200 border border-slate-800 text-xs transition-colors"
                    >
                      Dismiss
                    </button>
                    <button 
                      onClick={() => handleApplyRec(r.id)}
                      className="px-3 py-1.5 rounded-lg bg-violet-600/80 hover:bg-violet-600 text-white font-semibold text-xs transition-all"
                    >
                      Apply Action
                    </button>
                  </div>
                </GlassCard>
              ))
            )}
          </div>
        </motion.div>

        {/* Quick Actions / Shortcuts Panel */}
        <motion.div variants={itemVariants} className="space-y-4">
          <h3 className="text-lg font-bold text-slate-100">
            Assistant Shortcuts
          </h3>
          <GlassCard className="space-y-3 p-5" hoverEffect={false}>
            <button 
              onClick={() => navigate('/ai-assistant')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-slate-800/20 hover:bg-slate-800/50 text-slate-300 hover:text-white transition-all text-xs text-left"
            >
              <span>Upload Document to Summarize</span>
              <ArrowRight className="h-4 w-4 text-slate-500" />
            </button>
            <button 
              onClick={() => navigate('/tasks')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-slate-800/20 hover:bg-slate-800/50 text-slate-300 hover:text-white transition-all text-xs text-left"
            >
              <span>Optimize Task List Prioritization</span>
              <ArrowRight className="h-4 w-4 text-slate-500" />
            </button>
            <button 
              onClick={() => navigate('/emails')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-slate-800/20 hover:bg-slate-800/50 text-slate-300 hover:text-white transition-all text-xs text-left"
            >
              <span>Check Smart Email Categorizations</span>
              <ArrowRight className="h-4 w-4 text-slate-500" />
            </button>
            <button 
              onClick={() => navigate('/automation')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-slate-800/20 hover:bg-slate-800/50 text-slate-300 hover:text-white transition-all text-xs text-left"
            >
              <span>Configure Workflow Triggers</span>
              <ArrowRight className="h-4 w-4 text-slate-500" />
            </button>
          </GlassCard>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Dashboard;
