import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Sun, 
  CloudSun, 
  Calendar, 
  ListTodo, 
  MailWarning, 
  Newspaper, 
  Play, 
  Square, 
  Download, 
  RefreshCw,
  Clock,
  Volume2
} from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

interface MorningBriefData {
  id: number;
  date: string;
  weather: {
    temp?: string;
    condition?: string;
  };
  events_summary: string;
  tasks_summary: string;
  emails_summary: string;
  news_summary: string;
  suggested_schedule: Array<{
    time: string;
    activity: string;
    type: string;
  }>;
  motivational_message: string;
}

export const MorningBrief: React.FC = () => {
  const [brief, setBrief] = useState<MorningBriefData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [synth, setSynth] = useState<SpeechSynthesis | null>(null);
  const [utterance, setUtterance] = useState<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setSynth(window.speechSynthesis);
    }
  }, []);

  const fetchBrief = async (force: boolean = false) => {
    if (force) setIsRegenerating(true);
    try {
      const endpoint = force ? '/api/morning-brief/generate' : '/api/morning-brief';
      const data = await api.request<MorningBriefData>(endpoint, { method: force ? 'POST' : 'GET' });
      setBrief(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setIsRegenerating(false);
    }
  };

  useEffect(() => {
    fetchBrief();
    return () => {
      if (synth) {
        synth.cancel();
      }
    };
  }, [synth]);

  const handleSpeak = () => {
    if (!synth || !brief) return;

    if (isSpeaking) {
      synth.cancel();
      setIsSpeaking(false);
      return;
    }

    const textToSpeak = `
      Good morning. Here is your AI Morning Executive Briefing for today.
      Weather forecast: Current temperature is ${brief.weather.temp || '72 degrees'} and conditions are ${brief.weather.condition || 'clear'}. ${brief.events_summary}.
      Regarding your action items: ${brief.tasks_summary}.
      Inbox summary: ${brief.emails_summary}.
      In the news: ${brief.news_summary}.
      Motivational thought for today: ${brief.motivational_message}.
      Have a highly productive day.
    `;

    const newUtterance = new SpeechSynthesisUtterance(textToSpeak);
    newUtterance.onend = () => setIsSpeaking(false);
    newUtterance.onerror = () => setIsSpeaking(false);
    
    setUtterance(newUtterance);
    setIsSpeaking(true);
    synth.speak(newUtterance);
  };

  const handleDownloadPDF = () => {
    window.open('/api/morning-brief/export-pdf', '_blank');
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brandViolet border-t-transparent" />
      </div>
    );
  }

  // Animation configuration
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

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8 max-w-5xl mx-auto"
    >
      {/* Page header controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Daily Morning Briefing</h2>
          <p className="text-xs text-slate-400 mt-1">proactive analysis compiled daily at 6:00 AM</p>
        </div>
        
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={handleSpeak}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
              isSpeaking 
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20' 
                : 'bg-slate-800/40 border-slate-700 text-slate-200 hover:bg-slate-800/80'
            }`}
          >
            {isSpeaking ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
            {isSpeaking ? 'Stop Voice Narration' : 'Narrate Brief'}
          </button>
          
          <button
            onClick={handleDownloadPDF}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/40 border border-slate-700 text-slate-200 hover:bg-slate-800/80 text-xs font-semibold transition-colors"
          >
            <Download className="h-4 w-4" />
            Export PDF
          </button>
          
          <button
            onClick={() => fetchBrief(true)}
            disabled={isRegenerating}
            className="p-2.5 rounded-xl bg-slate-800/40 border border-slate-700 text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 disabled:opacity-50 transition-colors"
            title="Force Recompile Brief"
          >
            <RefreshCw className={`h-4 w-4 ${isRegenerating ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {brief && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Main Digest details */}
          <div className="md:col-span-2 space-y-6">
            <motion.div variants={itemVariants}>
              <GlassCard className="bg-gradient-to-r from-violet-950/10 to-teal-950/5 border-violet-900/10 p-6 flex items-start gap-4">
                <div className="p-3 rounded-2xl bg-teal-500/10 text-teal-400 border border-teal-500/25 shrink-0">
                  <CloudSun className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Weather Intelligence</span>
                  <div className="text-lg font-bold text-white">{brief.weather.temp} - {brief.weather.condition}</div>
                  <p className="text-xs text-slate-400 leading-relaxed mt-1">The weather conditions remain steady for scheduled meetings today.</p>
                </div>
              </GlassCard>
            </motion.div>

            <motion.div variants={itemVariants}>
              <GlassCard className="space-y-4">
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-violet-400" />
                  Calendar Schedule
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">{brief.events_summary}</p>
              </GlassCard>
            </motion.div>

            <motion.div variants={itemVariants}>
              <GlassCard className="space-y-4">
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <ListTodo className="h-4 w-4 text-violet-400" />
                  Priority Tasks Overview
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">{brief.tasks_summary}</p>
              </GlassCard>
            </motion.div>

            <motion.div variants={itemVariants}>
              <GlassCard className="space-y-4">
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <MailWarning className="h-4 w-4 text-violet-400" />
                  Inbox Updates Summary
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">{brief.emails_summary}</p>
              </GlassCard>
            </motion.div>

            <motion.div variants={itemVariants}>
              <GlassCard className="space-y-4">
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <Newspaper className="h-4 w-4 text-violet-400" />
                  Morning Global Headlines
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">{brief.news_summary}</p>
              </GlassCard>
            </motion.div>
          </div>

          {/* Schedule sidebar + Motivation */}
          <div className="space-y-6">
            {/* Motivational message card */}
            <motion.div variants={itemVariants}>
              <GlassCard className="bg-gradient-to-tr from-brandViolet/20 to-brandTeal/5 border-brandViolet/20 p-6 relative overflow-hidden" hoverEffect={false}>
                <Volume2 className="absolute right-4 bottom-4 h-16 w-16 text-violet-500/10" />
                <span className="text-[10px] font-bold text-violet-400 uppercase tracking-widest">Morning Focus</span>
                <p className="text-sm text-slate-200 italic font-semibold mt-3 leading-relaxed">
                  "{brief.motivational_message}"
                </p>
              </GlassCard>
            </motion.div>

            {/* Daily Schedule Timeline */}
            <motion.div variants={itemVariants} className="space-y-4">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 pl-2">
                <Clock className="h-4.5 w-4.5 text-brandTeal" />
                Suggested Schedule
              </h3>
              
              <GlassCard className="p-5" hoverEffect={false}>
                <div className="space-y-5 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[1px] before:bg-slate-800">
                  {brief.suggested_schedule.map((item, idx) => (
                    <div key={idx} className="flex gap-4 relative">
                      {/* Timeline dot */}
                      <div className={`h-2.5 w-2.5 rounded-full shrink-0 mt-1.5 border border-slate-900 ${
                        item.type === 'meeting' ? 'bg-teal-400' :
                        item.type === 'task' ? 'bg-violet-400' :
                        item.type === 'break' ? 'bg-emerald-400' : 'bg-slate-400'
                      }`} />
                      
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-500">{item.time}</span>
                        <div className="text-xs font-semibold text-slate-200">{item.activity}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </motion.div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default MorningBrief;
