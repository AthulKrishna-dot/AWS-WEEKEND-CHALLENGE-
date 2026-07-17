import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, Trash2, Calendar, AlertCircle, RefreshCw, CheckCircle2, ShieldAlert } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export const Notifications: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);

  const fetchNotifications = async () => {
    try {
      const data = await api.get<Notification[]>('/api/notifications');
      setNotifications(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id: number) => {
    // Optimistic read
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    try {
      await api.put(`/api/notifications/${id}/read`, {});
      fetchNotifications();
    } catch (err) {
      console.error(err);
      fetchNotifications();
    }
  };

  const handleDeleteNotif = async (id: number) => {
    try {
      await api.delete(`/api/notifications/${id}`);
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    setClearing(true);
    try {
      await api.put('/api/notifications/read-all', {});
      fetchNotifications();
    } catch (e) {
      console.error(e);
    } finally {
      setClearing(false);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'deadline':
        return <ShieldAlert className="h-5 w-5 text-rose-400" />;
      case 'meeting':
        return <Calendar className="h-5 w-5 text-teal-400" />;
      case 'weather':
        return <AlertCircle className="h-5 w-5 text-amber-400" />;
      default:
        return <Bell className="h-5 w-5 text-violet-400" />;
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brandViolet border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header controls */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-white">System Notifications</h2>
          <p className="text-xs text-slate-400 mt-1">log of autonomous events, inbox alerts, and deadline warnings</p>
        </div>

        {notifications.some(n => !n.is_read) && (
          <button
            onClick={handleMarkAllRead}
            disabled={clearing}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/40 border border-slate-700 hover:bg-slate-800/80 text-slate-200 font-semibold text-xs transition-colors"
          >
            Mark All Read
          </button>
        )}
      </div>

      {/* Notifications list feed */}
      <div className="space-y-4">
        {notifications.length === 0 ? (
          <div className="p-8 border border-dashed border-slate-800 rounded-2xl text-center">
            <p className="text-slate-500 text-xs">No notifications recorded.</p>
          </div>
        ) : (
          notifications.map(n => (
            <GlassCard 
              key={n.id} 
              className={`p-5 flex items-start justify-between gap-4 border transition-all ${
                n.is_read ? 'opacity-65 border-slate-800/60 bg-transparent' : 'border-slate-800 bg-slate-900/10'
              }`}
              hoverEffect={!n.is_read}
            >
              <div className="flex items-start gap-4">
                <div className={`p-2.5 rounded-xl border border-slate-800 bg-slate-950/40`}>
                  {getNotificationIcon(n.type)}
                </div>
                
                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-200">{n.title}</span>
                    {!n.is_read && (
                      <span className="h-2 w-2 rounded-full bg-brandViolet" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{n.message}</p>
                  <span className="text-[10px] text-slate-600 block pt-1">
                    {new Date(n.created_at).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!n.is_read && (
                  <button
                    onClick={() => handleMarkRead(n.id)}
                    className="p-1 rounded-md text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10 transition-all text-[11px] font-semibold px-2 py-1 bg-slate-800/20 border border-slate-800"
                  >
                    Read
                  </button>
                )}
                
                <button
                  onClick={() => handleDeleteNotif(n.id)}
                  className="p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                  title="Clear Notification"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
};

export default Notifications;
