import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, AlertCircle, RefreshCw, Send, CheckCircle2, ChevronRight, MessageSquare, Sparkles } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

interface Email {
  id: number;
  sender: string;
  recipient: string;
  subject: string;
  body: string;
  received_at: string;
  is_read: boolean;
  is_urgent: boolean;
  category: string;
  summary: string | null;
  draft_reply: string | null;
}

export const Emails: React.FC = () => {
  const [emails, setEmails] = useState<Email[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [customReplyText, setCustomReplyText] = useState('');
  const [replySent, setReplySent] = useState(false);

  const fetchEmails = async () => {
    try {
      const data = await api.get<Email[]>('/api/emails');
      setEmails(data);
      if (data.length > 0 && !selectedEmail) {
        setSelectedEmail(data[0]);
      } else if (selectedEmail) {
        const updated = data.find(e => e.id === selectedEmail.id);
        if (updated) setSelectedEmail(updated);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmails();
  }, []);

  const handleSelectEmail = async (email: Email) => {
    setSelectedEmail(email);
    setReplySent(false);
    setCustomReplyText('');
    
    if (!email.is_read) {
      // Optimistic mark read
      setEmails(prev => prev.map(e => e.id === email.id ? { ...e, is_read: true } : e));
      try {
        await api.put(`/api/emails/${email.id}/read`, {});
        fetchEmails();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleSimulateSync = async () => {
    setFetching(true);
    try {
      await api.post('/api/emails/fetch', {});
      fetchEmails();
    } catch (e) {
      console.error(e);
    } finally {
      setFetching(false);
    }
  };

  const handleRegenerateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmail) return;

    setDrafting(true);
    try {
      const res = await api.post<{ draft_reply: string }>(`/api/emails/${selectedEmail.id}/reply`, {
        additional_context: customReplyText
      });
      setSelectedEmail(prev => prev ? { ...prev, draft_reply: res.draft_reply } : null);
      fetchEmails();
    } catch (err) {
      console.error(err);
    } finally {
      setDrafting(false);
    }
  };

  const handleSendReply = () => {
    setReplySent(true);
    // Simulate email dispatch
    setTimeout(() => {
      setReplySent(false);
      setCustomReplyText('');
    }, 3000);
  };

  const getCategoryTag = (cat: string) => {
    switch (cat) {
      case 'work':
        return 'text-teal-400 bg-teal-500/10 border-teal-500/20';
      case 'finance':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'promotions':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      default:
        return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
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
    <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col">
      {/* Header controls */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-2xl font-extrabold text-white">AI Email Assistant</h2>
          <p className="text-xs text-slate-400 mt-1">AI-driven summarization, category classifications, and draft reply suggestions</p>
        </div>

        <button
          onClick={handleSimulateSync}
          disabled={fetching}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/40 border border-slate-700 hover:bg-slate-800/80 text-slate-200 font-semibold text-xs transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${fetching ? 'animate-spin' : ''}`} />
          Fetch New Mail
        </button>
      </div>

      {/* Main Mail Grid split */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Email list pane */}
        <div className="lg:col-span-1 flex flex-col overflow-y-auto pr-2 space-y-3.5">
          {emails.length === 0 ? (
            <div className="p-8 border border-dashed border-slate-800 rounded-2xl text-center">
              <p className="text-slate-500 text-xs">Inbox empty. Click 'Fetch New Mail' above to simulate.</p>
            </div>
          ) : (
            emails.map(email => (
              <div
                key={email.id}
                onClick={() => handleSelectEmail(email)}
                className="cursor-pointer"
              >
                <GlassCard 
                  className={`p-4 border text-left transition-all ${
                    selectedEmail?.id === email.id 
                      ? 'border-brandViolet bg-violet-950/10' 
                      : 'border-slate-800/60'
                  }`} 
                  hoverEffect={selectedEmail?.id !== email.id}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-xs text-slate-300 truncate max-w-[150px]">{email.sender}</span>
                    <span className="text-[9px] text-slate-500">{new Date(email.received_at).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
                  </div>

                  <h4 className={`text-xs font-bold mt-1 line-clamp-1 ${email.is_read ? 'text-slate-400 font-medium' : 'text-white'}`}>
                    {email.subject}
                  </h4>
                  
                  <p className="text-[10px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {email.body}
                  </p>

                  <div className="flex items-center justify-between mt-3">
                    <span className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${getCategoryTag(email.category)}`}>
                      {email.category}
                    </span>

                    {email.is_urgent && (
                      <span className="flex items-center gap-1 text-[8px] font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded uppercase">
                        <AlertCircle className="h-2.5 w-2.5" />
                        Urgent
                      </span>
                    )}
                  </div>
                </GlassCard>
              </div>
            ))
          )}
        </div>

        {/* Reading and drafting panes */}
        <div className="lg:col-span-2 overflow-y-auto pr-2 space-y-6">
          {selectedEmail ? (
            <div className="space-y-6">
              {/* Mail Detail Pane */}
              <GlassCard className="p-6" hoverEffect={false}>
                <div className="flex items-start justify-between border-b border-slate-800/80 pb-4 mb-4">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white">{selectedEmail.subject}</h3>
                    <div className="text-xs text-slate-400">
                      From: <span className="font-semibold text-slate-300">{selectedEmail.sender}</span>
                    </div>
                  </div>
                  <div className="text-xs text-slate-500">
                    Received: {new Date(selectedEmail.received_at).toLocaleString()}
                  </div>
                </div>

                <div className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {selectedEmail.body}
                </div>
              </GlassCard>

              {/* AI Auto Summary card */}
              {selectedEmail.summary && (
                <GlassCard className="p-5 bg-gradient-to-r from-violet-950/5 to-transparent border-violet-900/10" hoverEffect={false}>
                  <div className="flex items-center gap-2 text-violet-400 text-xs font-semibold mb-2">
                    <Sparkles className="h-4 w-4" />
                    <span>AI SUMMARIZATION</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed font-medium">
                    {selectedEmail.summary}
                  </p>
                </GlassCard>
              )}

              {/* AI Reply drafting pane */}
              {selectedEmail.draft_reply && (
                <GlassCard className="p-6 border-violet-900/20" hoverEffect={false}>
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-4">
                    <div className="flex items-center gap-2 text-violet-400 text-xs font-semibold">
                      <MessageSquare className="h-4 w-4" />
                      <span>AI ASSISTED DRAFT REPLY</span>
                    </div>
                    
                    <span className="text-[9px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 px-2 py-0.5 rounded-full font-bold uppercase">Proactive</span>
                  </div>

                  {replySent ? (
                    <div className="flex flex-col items-center justify-center py-8 text-emerald-400 space-y-2">
                      <CheckCircle2 className="h-8 w-8 animate-pulse" />
                      <span className="text-xs font-semibold">Email reply dispatched successfully.</span>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-300 whitespace-pre-wrap leading-relaxed font-sans">
                        {selectedEmail.draft_reply}
                      </div>

                      {/* Custom inputs */}
                      <form onSubmit={handleRegenerateDraft} className="space-y-3.5 pt-2">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase pl-1">Adjust Response Context</label>
                          <input
                            type="text"
                            value={customReplyText}
                            onChange={(e) => setCustomReplyText(e.target.value)}
                            placeholder="e.g. 'Tell him I can meet after 3 PM', 'Accept the invitation'"
                            className="w-full px-4 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-brandViolet text-xs"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="submit"
                            disabled={drafting}
                            className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700 disabled:opacity-50 text-xs font-semibold transition-colors flex items-center gap-1.5"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            {drafting ? 'Regenerating...' : 'Refine with AI'}
                          </button>
                          <button
                            type="button"
                            onClick={handleSendReply}
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-brandViolet to-brandTeal text-white text-xs font-semibold hover:opacity-90 transition-opacity flex items-center gap-1.5"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Send Response
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </GlassCard>
              )}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500 text-xs">
              Select an email from the inbox list to read and draft responses.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Emails;
