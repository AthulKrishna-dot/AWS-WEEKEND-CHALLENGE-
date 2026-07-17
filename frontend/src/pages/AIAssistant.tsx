import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Send, Upload, Sparkles, AlertCircle, FileText, CheckCircle2 } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import api from '../services/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  filename?: string;
}

export const AIAssistant: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Hello Sarah. I'm your digital executive partner. I can help summarize documents, reschedule calendar overlaps, draft replies, or discuss priority tasks. How can I assist you today?"
    }
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;

    const userMessage = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setSending(true);

    try {
      // Gather history
      const history = messages.map(m => ({
        role: m.role,
        content: m.content
      }));

      const res = await api.post<{ reply: string; recommendation_triggered: boolean }>(
        '/api/ai-assistant/chat',
        { message: userMessage, history }
      );

      setMessages(prev => [...prev, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "I'm having trouble connecting to my central reasoning network. Please ensure my Gemini API configurations are active." 
      }]);
    } finally {
      setSending(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadStatus(null);
    
    // Add user notice
    setMessages(prev => [...prev, { 
      role: 'user', 
      content: `Uploaded document '${file.name}' for executive analysis.`,
      filename: file.name
    }]);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post<{ filename: string; summary: string }>(
        '/api/ai-assistant/summarize-doc',
        formData
      );

      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `I've analyzed and compiled an overview of your document '${res.filename}':\n\n${res.summary}` 
      }]);
      setUploadStatus(`Uploaded and summarized ${file.name}`);
      setTimeout(() => setUploadStatus(null), 3000);
    } catch (err: any) {
      console.error(err);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `Error parsing document '${file.name}': ${err.message || 'File processing failed.'}` 
      }]);
    } finally {
      setUploading(false);
    }
  };

  const triggerUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Executive AI Partner</h2>
          <p className="text-xs text-slate-400 mt-1">interactive digital partner to converse, triage calendars, and summarize text briefs</p>
        </div>

        <div className="flex items-center gap-2">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
            accept=".txt,.md,.pdf,.doc,.docx"
          />
          <button
            onClick={triggerUploadClick}
            disabled={uploading}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/40 border border-slate-700 hover:bg-slate-800/80 text-slate-200 font-semibold text-xs transition-colors"
          >
            <Upload className={`h-4 w-4 ${uploading ? 'animate-pulse' : ''}`} />
            {uploading ? 'Analyzing Document...' : 'Summarize Document'}
          </button>
        </div>
      </div>

      {uploadStatus && (
        <div className="p-3.5 rounded-xl bg-violet-500/10 border border-violet-500/25 text-xs text-violet-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-400" />
          <span>{uploadStatus}</span>
        </div>
      )}

      {/* Main chat window container */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-8">
        {/* Chat Logs */}
        <GlassCard className="flex-1 flex flex-col p-5 min-h-0" hoverEffect={false}>
          <div className="flex-1 overflow-y-auto pr-2 space-y-4 mb-4">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl p-4 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-brandViolet to-brandTeal text-white rounded-tr-none'
                      : 'bg-slate-800/40 text-slate-300 rounded-tl-none border border-slate-800'
                  }`}
                >
                  {m.filename && (
                    <div className="flex items-center gap-1.5 mb-2 pb-2 border-b border-white/10 opacity-80">
                      <FileText className="h-4 w-4" />
                      <span className="font-semibold">{m.filename}</span>
                    </div>
                  )}
                  {m.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="bg-slate-800/40 text-slate-500 border border-slate-800 rounded-2xl rounded-tl-none p-4 text-xs flex items-center gap-2">
                  <div className="flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-500 animate-bounce" />
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-500 animate-bounce delay-75" />
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-500 animate-bounce delay-150" />
                  </div>
                  <span>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* User input box */}
          <form onSubmit={handleSendMessage} className="shrink-0 flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me to reschedule overlapping meetings, prioritize tasks, or draft email replies..."
              className="flex-1 px-4 py-3.5 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-brandViolet text-xs"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="p-3.5 rounded-xl bg-gradient-to-r from-brandViolet to-brandTeal text-white disabled:opacity-50 hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center shrink-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </GlassCard>

        {/* Suggestion hints panel */}
        <div className="w-full lg:w-80 shrink-0 space-y-4">
          <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider pl-2">Executive Inquiries</h3>
          
          <GlassCard className="p-5 space-y-3.5" hoverEffect={false}>
            <p className="text-[10px] text-slate-500 leading-normal mb-1">Select an action query to test with your AI executive partner:</p>
            
            <button
              onClick={() => setInput("Do I have any calendar overlaps tomorrow?")}
              className="w-full text-left p-3 rounded-xl bg-slate-800/20 hover:bg-slate-800/50 border border-slate-850 text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
            >
              "Do I have any calendar overlaps tomorrow?"
            </button>
            <button
              onClick={() => setInput("What critical tasks should I focus on first?")}
              className="w-full text-left p-3 rounded-xl bg-slate-800/20 hover:bg-slate-800/50 border border-slate-850 text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
            >
              "What critical tasks should I focus on first?"
            </button>
            <button
              onClick={() => setInput("Draft a quick status update email for my team.")}
              className="w-full text-left p-3 rounded-xl bg-slate-800/20 hover:bg-slate-800/50 border border-slate-850 text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
            >
              "Draft a quick status update email for my team."
            </button>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
