import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { TrendingUp, CheckSquare, Calendar, Mail } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

interface AnalyticsData {
  completed_tasks: number;
  pending_tasks: number;
  productivity_score: number;
  weekly_completion: Array<{
    day: string;
    completed: number;
    created: number;
  }>;
  email_stats: Array<{
    category: string;
    count: number;
  }>;
  email_ratio: {
    read: number;
    unread: number;
  };
  time_spent: Array<{
    name: string;
    hours: number;
    color: string;
  }>;
  calendar_stats: {
    total_meetings: number;
    total_hours: number;
  };
}

export const Analytics: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await api.get<AnalyticsData>('/api/analytics');
        setData(res);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading || !data) {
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

  // Pie chart customizations
  const emailRatioData = [
    { name: 'Read', value: data.email_ratio.read || 1, color: '#10b981' },
    { name: 'Unread', value: data.email_ratio.unread || 2, color: '#ef4444' }
  ];

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8"
    >
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-white">Productivity & Assistant Analytics</h2>
        <p className="text-xs text-slate-400 mt-1">proactive analytics compiled from your inbox, schedule blocks, and task completions</p>
      </div>

      {/* Dynamic Summary Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <GlassCard className="flex items-center gap-4.5" hoverEffect={false}>
          <div className="p-3 rounded-xl bg-violet-500/15 text-violet-400 border border-violet-500/10">
            <CheckSquare className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Completion Ratio</span>
            <div className="text-2xl font-bold mt-0.5 text-white">
              {data.completed_tasks} / {data.completed_tasks + data.pending_tasks}
            </div>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4.5" hoverEffect={false}>
          <div className="p-3 rounded-xl bg-teal-500/15 text-teal-400 border border-teal-500/10">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Meeting Hours</span>
            <div className="text-2xl font-bold mt-0.5 text-white">
              {data.calendar_stats.total_hours.toFixed(1)} hrs
            </div>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4.5" hoverEffect={false}>
          <div className="p-3 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/10">
            <Mail className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Unread Email Ratio</span>
            <div className="text-2xl font-bold mt-0.5 text-white">
              {data.email_ratio.unread} unread
            </div>
          </div>
        </GlassCard>

        <GlassCard className="flex items-center gap-4.5" hoverEffect={false}>
          <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/10">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Overall Health</span>
            <div className="text-2xl font-bold mt-0.5 text-emerald-400">
              {data.productivity_score}%
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Chart Rows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Weekly Task Completion Trend */}
        <motion.div variants={itemVariants}>
          <GlassCard className="space-y-4 p-5" hoverEffect={false}>
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Weekly Activity Trend</h3>
            <div className="h-72 w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.weekly_completion} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
                  <XAxis dataKey="day" stroke="#6b7280" />
                  <YAxis stroke="#6b7280" />
                  <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151' }} />
                  <Legend />
                  <Line type="monotone" dataKey="completed" stroke="#8b5cf6" strokeWidth={2.5} name="Completed" activeDot={{ r: 6 }} />
                  <Line type="monotone" dataKey="created" stroke="#14b8a6" strokeWidth={2} name="Created" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </motion.div>

        {/* Time Allocation Breakdown */}
        <motion.div variants={itemVariants}>
          <GlassCard className="space-y-4 p-5" hoverEffect={false}>
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Time Allocation (Hours)</h3>
            <div className="h-72 w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.time_spent} layout="vertical" margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
                  <XAxis type="number" stroke="#6b7280" />
                  <YAxis dataKey="name" type="category" stroke="#6b7280" width={100} />
                  <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151' }} />
                  <Bar dataKey="hours" radius={[0, 6, 6, 0]}>
                    {data.time_spent.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </motion.div>

        {/* Email Inbox Categorizations */}
        <motion.div variants={itemVariants}>
          <GlassCard className="space-y-4 p-5" hoverEffect={false}>
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Email Category Volumes</h3>
            <div className="h-72 w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.email_stats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
                  <XAxis dataKey="category" stroke="#6b7280" />
                  <YAxis stroke="#6b7280" />
                  <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151' }} />
                  <Bar dataKey="count" fill="#14b8a6" radius={[6, 6, 0, 0]} name="Email Count" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </motion.div>

        {/* Read vs Unread Ratio */}
        <motion.div variants={itemVariants}>
          <GlassCard className="space-y-4 p-5 flex flex-col justify-between h-[368px]" hoverEffect={false}>
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Unread Email Ratio</h3>
            <div className="flex-1 h-56 w-full text-xs flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={emailRatioData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {emailRatioData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#374151' }} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Analytics;
