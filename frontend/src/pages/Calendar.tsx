import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Calendar as CalIcon, 
  Clock, 
  MapPin, 
  RefreshCw, 
  Sparkles, 
  AlertTriangle,
  Plus,
  CheckCircle2
} from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

interface CalendarEvent {
  id: number;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  location: string | null;
  category: string;
  external_event_id: string | null;
}

interface SuggestedScheduleItem {
  time: string;
  duration: string;
  title: string;
  type: string;
}

export const Calendar: React.FC = () => {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [suggestedSchedule, setSuggestedSchedule] = useState<SuggestedScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [generatingSchedule, setGeneratingSchedule] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  // New Event Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('work');

  const fetchData = async () => {
    try {
      const evData = await api.get<CalendarEvent[]>('/api/calendar');
      setEvents(evData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSyncGCal = async () => {
    setSyncing(true);
    setSyncStatus(null);
    try {
      const res = await api.post<{ status: string; message: string }>('/api/calendar/sync', {});
      setSyncStatus(res.message);
      fetchData();
    } catch (e) {
      console.error(e);
      setSyncStatus('Synchronization failed. Check developer logs.');
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startTime || !endTime) return;

    try {
      await api.post('/api/calendar', {
        title,
        description: description || null,
        start_time: new Date(startTime).toISOString(),
        end_time: new Date(endTime).toISOString(),
        location: location || null,
        category
      });
      setTitle('');
      setDescription('');
      setStartTime('');
      setEndTime('');
      setLocation('');
      setCategory('work');
      setShowAddForm(false);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateAISchedule = async () => {
    setGeneratingSchedule(true);
    try {
      const res = await api.post<{ schedule: SuggestedScheduleItem[] }>('/api/calendar/suggest-schedule', {});
      setSuggestedSchedule(res.schedule);
    } catch (e) {
      console.error(e);
    } finally {
      setGeneratingSchedule(false);
    }
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'meeting':
        return 'bg-teal-500/10 border-teal-500/30 text-teal-300';
      case 'break':
        return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300';
      case 'personal':
        return 'bg-amber-500/10 border-amber-500/30 text-amber-300';
      default:
        return 'bg-violet-500/10 border-violet-500/30 text-violet-300';
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brandViolet border-t-transparent" />
      </div>
    );
  }

  // Detect calendar overlap (basic checks)
  const sortedEvents = [...events].sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  const conflicts: string[] = [];
  for (let i = 0; i < sortedEvents.length - 1; i++) {
    const e1 = sortedEvents[i];
    const e2 = sortedEvents[i + 1];
    const s1 = new Date(e1.start_time).getTime();
    const e_end1 = new Date(e1.end_time).getTime();
    const s2 = new Date(e2.start_time).getTime();
    if (s2 < e_end1) {
      conflicts.push(`'${e1.title}' overlaps with '${e2.title}'`);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Intelligent Calendar</h2>
          <p className="text-xs text-slate-400 mt-1">view schedules, check overlaps, and simulate external synchronizations</p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={handleSyncGCal}
            disabled={syncing}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/40 border border-slate-700 hover:bg-slate-800/80 text-slate-200 font-semibold text-xs transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync Google Calendar'}
          </button>
          
          <button
            onClick={() => setShowAddForm(true)}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-brandViolet to-brandTeal hover:opacity-90 active:scale-[0.98] text-white font-semibold text-xs transition-all shadow-md shadow-violet-950/20"
          >
            <Plus className="h-4 w-4" />
            New Appointment
          </button>
        </div>
      </div>

      {/* Sync Status Banner */}
      {syncStatus && (
        <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/25 text-xs text-violet-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-400" />
          <span>{syncStatus}</span>
        </div>
      )}

      {/* Conflict warnings */}
      {conflicts.length > 0 && (
        <div className="space-y-2">
          {conflicts.map((conf, index) => (
            <div key={index} className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-300 flex items-center gap-3">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              <span><strong>Conflict Warn:</strong> {conf}</span>
            </div>
          ))}
        </div>
      )}

      {/* Add Appointment Modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md">
            <GlassCard className="p-6 border border-slate-800 shadow-2xl relative" hoverEffect={false}>
              <h3 className="text-lg font-bold text-white mb-4">Create New Appointment</h3>
              
              <form onSubmit={handleCreateEvent} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Event Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter event title"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brandViolet text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Details or meeting links..."
                    rows={2}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-brandViolet text-sm resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Start Time</label>
                    <input
                      type="datetime-local"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 text-sm focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">End Time</label>
                    <input
                      type="datetime-local"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 text-sm focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Location / URL</label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Google Meet / Room"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 text-sm focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 text-sm focus:outline-none"
                    >
                      <option value="work">Work Block</option>
                      <option value="meeting">Sync Meeting</option>
                      <option value="break">Recup Break</option>
                      <option value="personal">Personal</option>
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
                    Add Event
                  </button>
                </div>
              </form>
            </GlassCard>
          </div>
        </div>
      )}

      {/* Grid Layout: Agenda vs AI Schedule Generator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Agenda column */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-bold text-slate-100 pl-2">Agenda Timeline</h3>
          
          <div className="space-y-4">
            {events.length === 0 ? (
              <div className="p-8 border border-dashed border-slate-800 rounded-2xl text-center">
                <p className="text-slate-500 text-xs">Calendar is empty. Sync with Google Calendar above to populate.</p>
              </div>
            ) : (
              sortedEvents.map(e => (
                <GlassCard key={e.id} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 border ${getCategoryColor(e.category)}`} hoverEffect>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-200">{e.title}</span>
                      {e.external_event_id && (
                        <span className="text-[8px] bg-sky-500/10 border border-sky-500/25 text-sky-300 px-1.5 py-0.5 rounded-full font-bold">Synced</span>
                      )}
                    </div>
                    {e.description && (
                      <p className="text-xs text-slate-400">{e.description}</p>
                    )}
                    <div className="flex items-center gap-4 text-[10px] text-slate-500">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(e.start_time).toLocaleTimeString(undefined, {hour: '2-digit', minute: '2-digit'})} - {new Date(e.end_time).toLocaleTimeString(undefined, {hour: '2-digit', minute: '2-digit'})}
                      </span>
                      {e.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {e.location}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-widest self-start sm:self-auto opacity-70">
                    {e.category}
                  </span>
                </GlassCard>
              ))
            )}
          </div>
        </div>

        {/* AI optimized scheduler tool */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-100">AI Daily Planner</h3>
            <button
              onClick={handleGenerateAISchedule}
              disabled={generatingSchedule}
              className="text-xs text-brandViolet hover:text-violet-400 font-semibold flex items-center gap-1"
            >
              <Sparkles className={`h-3 w-3 ${generatingSchedule ? 'animate-spin' : ''}`} />
              {generatingSchedule ? 'Planning...' : 'Generate Plan'}
            </button>
          </div>

          <GlassCard className="p-5" hoverEffect={false}>
            {suggestedSchedule.length === 0 ? (
              <div className="text-center py-8">
                <CalIcon className="h-8 w-8 text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-500 leading-relaxed">Let AI create a custom schedule balancing tasks, breaks, and meetings.</p>
              </div>
            ) : (
              <div className="space-y-4 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[1px] before:bg-slate-800">
                {suggestedSchedule.map((item, idx) => (
                  <div key={idx} className="flex gap-4 relative">
                    <div className={`h-2.5 w-2.5 rounded-full shrink-0 mt-1.5 border border-slate-900 ${
                      item.type === 'meeting' ? 'bg-teal-400' :
                      item.type === 'task' ? 'bg-brandViolet' :
                      item.type === 'break' ? 'bg-emerald-400' : 'bg-slate-400'
                    }`} />
                    
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-500">{item.time} ({item.duration})</span>
                      <div className="text-xs font-semibold text-slate-200">{item.title}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

export default Calendar;
