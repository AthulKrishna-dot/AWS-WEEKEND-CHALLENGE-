import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Sparkles, Shield, Bell, CheckCircle2, User } from 'lucide-react';
import GlassCard from '../components/GlassCard';

export const Settings: React.FC = () => {
  const { user, updateSettings } = useAuth();
  
  // Settings Form State
  const [fullName, setFullName] = useState(user?.full_name || 'Sarah Jenkins');
  const [geminiKey, setGeminiKey] = useState(user?.settings?.gemini_api_key || '');
  const [briefTime, setBriefTime] = useState(user?.settings?.daily_brief_time || '06:00');
  
  const [notifications, setNotifications] = useState({
    email_alerts: user?.settings?.notifications?.email_alerts ?? true,
    weather_warnings: user?.settings?.notifications?.weather_warnings ?? true,
    deadline_reminders: user?.settings?.notifications?.deadline_reminders ?? true,
    sound_enabled: user?.settings?.notifications?.sound_enabled ?? true,
  });

  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const handleCheckboxChange = (key: keyof typeof notifications) => {
    setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveStatus(null);

    const updatedConfig = {
      ...user?.settings,
      daily_brief_time: briefTime,
      gemini_api_key: geminiKey,
      notifications
    };

    try {
      await updateSettings(updatedConfig);
      setSaveStatus('Preferences saved successfully.');
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (err) {
      console.error(err);
      setSaveStatus('Failed to update credentials.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-white">System Settings</h2>
        <p className="text-xs text-slate-400 mt-1">configure user credentials, notifications preference, and Gemini API keys</p>
      </div>

      {saveStatus && (
        <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/25 text-xs text-violet-300 flex items-center gap-2">
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-violet-400" />
          <span>{saveStatus}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* User Profile Config */}
        <GlassCard className="p-6 space-y-4" hoverEffect={false}>
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <User className="h-4 w-4 text-violet-400" />
            User Settings Node
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Full Profile Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled // Profile editing disabled for demo security
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-slate-800 text-slate-400 text-sm focus:outline-none cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Default Email Address</label>
              <input
                type="email"
                value={user?.email || 'executive@assistant.ai'}
                disabled
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/40 border border-slate-800 text-slate-400 text-sm focus:outline-none cursor-not-allowed"
              />
            </div>
          </div>
        </GlassCard>

        {/* API Credentials */}
        <GlassCard className="p-6 space-y-4" hoverEffect={false}>
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Shield className="h-4 w-4 text-violet-400" />
            API Keys & Security
          </h3>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-400">Google Gemini API Key</label>
              <span className="text-[9px] text-slate-500 font-medium">Leave empty to run simulated mock AI</span>
            </div>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-brandViolet text-sm"
            />
          </div>
        </GlassCard>

        {/* Proactive automation alerts settings */}
        <GlassCard className="p-6 space-y-4" hoverEffect={false}>
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
            <Bell className="h-4 w-4 text-violet-400" />
            Notification Preferences
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Morning Digest Routine Time</label>
              <input
                type="time"
                value={briefTime}
                onChange={(e) => setBriefTime(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-100 text-sm focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={notifications.email_alerts}
                onChange={() => handleCheckboxChange('email_alerts')}
                className="rounded border-slate-800 bg-slate-950 text-brandViolet focus:ring-brandViolet"
              />
              <span className="text-xs text-slate-300">Deliver email briefing copy automatically</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={notifications.weather_warnings}
                onChange={() => handleCheckboxChange('weather_warnings')}
                className="rounded border-slate-800 bg-slate-950 text-brandViolet focus:ring-brandViolet"
              />
              <span className="text-xs text-slate-300">Alert for morning severe weather warnings</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={notifications.deadline_reminders}
                onChange={() => handleCheckboxChange('deadline_reminders')}
                className="rounded border-slate-800 bg-slate-950 text-brandViolet focus:ring-brandViolet"
              />
              <span className="text-xs text-slate-300">Generate warnings for task deadlines within 12 hours</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={notifications.sound_enabled}
                onChange={() => handleCheckboxChange('sound_enabled')}
                className="rounded border-slate-800 bg-slate-950 text-brandViolet focus:ring-brandViolet"
              />
              <span className="text-xs text-slate-300">Play system chime for critical alerts</span>
            </label>
          </div>
        </GlassCard>

        {/* Form Action buttons */}
        <div className="flex items-center justify-end">
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-brandViolet to-brandTeal text-white font-semibold text-xs hover:opacity-90 active:scale-[0.98] transition-all shadow-md shadow-violet-950/20"
          >
            Save preferences
          </button>
        </div>
      </form>
    </div>
  );
};

export default Settings;
