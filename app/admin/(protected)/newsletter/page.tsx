'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  Send,
  Users,
  History,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Search,
  ExternalLink,
  ChevronRight,
  Info
} from 'lucide-react';

interface Subscriber {
  id: string;
  email: string;
  subscribedAt: any;
}

interface HistoryItem {
  id: string;
  subject: string;
  content: string;
  sentAt: any;
  recipientCount: number;
  failCount?: number;
}

export default function AdminNewsletterPage() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [activeTab, setActiveTab] = useState<'send' | 'subscribers' | 'history'>('send');

  // Form state
  const [form, setForm] = useState({ subject: '', content: '' });
  const [searchTerm, setSearchTerm] = useState('');

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/newsletter');
      const data = await res.json();
      if (res.ok) {
        setSubscribers(data.subscribers || []);
        setHistory(data.history || []);
      }
    } catch (err) {
      console.error('Failed to load newsletter data', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject || !form.content) return;
    if (!window.confirm(`Are you sure you want to send this newsletter to ${subscribers.length} subscribers?`)) return;

    setSending(true);
    try {
      const res = await fetch('/api/admin/newsletter/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        alert(`Success! Newsletter sent to ${data.sent} subscribers.`);
        setForm({ subject: '', content: '' });
        loadData();
        setActiveTab('history');
      } else {
        alert(data.error || 'Failed to send newsletter');
      }
    } catch (err) {
      alert('An error occurred while sending.');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteSubscriber = async (id: string, email: string) => {
    if (!window.confirm(`Delete ${email} from subscribers?`)) return;

    try {
      const res = await fetch(`/api/admin/newsletter?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSubscribers(subscribers.filter(s => s.id !== id));
      }
    } catch (err) {
      alert('Failed to delete subscriber');
    }
  };

  const filteredSubscribers = useMemo(() => {
    return subscribers.filter(s => s.email.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [subscribers, searchTerm]);

  return (
    <div className="max-w-[1200px] mx-auto animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--admin-accent)] mb-1.5">
            Engagement
          </p>
          <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0">Newsletter Center</h1>
          <p className="text-sm text-[var(--admin-muted)] mt-1.5">
            Manage your community and send wellness updates.
          </p>
        </div>
        <div className="flex items-center gap-1 bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)] shadow-sm">
          {[
            { id: 'send', icon: Send, label: 'Compose' },
            { id: 'subscribers', icon: Users, label: 'Subscribers' },
            { id: 'history', icon: History, label: 'History' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-bold transition-all ${
                activeTab === tab.id 
                  ? 'bg-white text-[var(--admin-accent)] shadow-sm border border-[var(--admin-border)]' 
                  : 'text-[var(--admin-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <tab.icon size={14} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="admin-card overflow-hidden min-h-[500px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-[500px] text-[var(--admin-muted)]">
            <Loader2 className="animate-spin mb-4" size={32} />
            <p className="font-medium">Loading newsletter data...</p>
          </div>
        ) : activeTab === 'send' ? (
          <div className="p-8">
            <div className="mb-8 flex items-start gap-4 p-5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                <Users className="text-blue-600" size={20} />
              </div>
              <div>
                <p className="font-bold text-[var(--admin-text)]">Reach your community</p>
                <p className="text-sm text-[var(--admin-muted)] mt-1">You are about to send an email to all <span className="font-bold text-[var(--admin-text)]">{subscribers.length}</span> active subscribers on your list.</p>
              </div>
            </div>

            <form onSubmit={handleSend} className="space-y-6">
              <div>
                <label className="field-label">Email Subject</label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={e => setForm({ ...form, subject: e.target.value })}
                  placeholder="e.g. Weekly Wellness: Finding balance in the city flow ✨"
                  className="field-input py-4 text-lg"
                  required
                />
              </div>

              <div>
                <label className="field-label">Message Content (HTML allowed)</label>
                <textarea
                  value={form.content}
                  onChange={e => setForm({ ...form, content: e.target.value })}
                  rows={12}
                  placeholder="Write your wellness update here..."
                  className="field-textarea font-mono text-sm leading-relaxed"
                  required
                />
                <p className="mt-2 text-xs text-[var(--admin-muted)] flex items-center gap-1.5">
                  <Info size={12} /> Pro-tip: You can use basic HTML tags for formatting.
                </p>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={sending || subscribers.length === 0}
                  className="btn-primary px-10 py-4 text-base group"
                >
                  {sending ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Send size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                  )}
                  Send Newsletter Now
                </button>
              </div>
            </form>
          </div>
        ) : activeTab === 'subscribers' ? (
          <div className="flex flex-col h-[600px]">
            <div className="p-6 border-b border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--admin-surface)]/50">
              <h2 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2 m-0">
                <Users className="text-[var(--admin-accent)]" size={18} />
                Active Subscribers
                <span className="badge badge-accent ml-2">{subscribers.length}</span>
              </h2>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-muted)]" size={16} />
                <input
                  type="text"
                  placeholder="Search by email..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="field-input pl-10 py-2"
                />
              </div>
            </div>

            <div className="flex-1 overflow-x-auto">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Subscriber Email</th>
                    <th>Joined Date</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-pale)]">
                  {filteredSubscribers.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center py-12">
                        <p className="text-[var(--admin-muted)] italic">No subscribers found.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredSubscribers.map(s => (
                      <tr key={s.id}>
                        <td className="font-bold text-[var(--admin-text)]">{s.email}</td>
                        <td className="text-[var(--admin-muted)] text-sm">
                          {s.subscribedAt?.seconds ? new Date(s.subscribedAt.seconds * 1000).toLocaleDateString() : 'Recent'}
                        </td>
                        <td className="text-right">
                          <button
                            onClick={() => handleDeleteSubscriber(s.id, s.email)}
                            className="btn-danger border-none p-2 inline-flex items-center justify-center"
                            title="Delete Subscriber"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="flex flex-col h-[600px]">
            <div className="p-6 border-b border-[var(--admin-border)] bg-[var(--admin-surface)]/50">
              <h2 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2 m-0">
                <History className="text-[var(--admin-accent)]" size={18} />
                Sent Newsletter History
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {history.length === 0 ? (
                <div className="empty-state h-full">
                  <History size={40} className="text-[var(--admin-muted)] opacity-20 mb-4" />
                  <p className="text-[var(--admin-muted)]">No history yet. Start your journey today!</p>
                </div>
              ) : (
                history.map(item => (
                  <div key={item.id} className="p-5 border border-[var(--admin-border)] rounded-2xl hover:border-[var(--admin-accent)]/30 transition-all bg-white group shadow-sm">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <h3 className="font-bold text-[var(--admin-text)] text-base m-0 flex-1">{item.subject}</h3>
                      <span className="badge badge-gray shrink-0">
                        {item.sentAt?.seconds ? new Date(item.sentAt.seconds * 1000).toLocaleDateString() : 'Sent'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-100">
                        <CheckCircle2 size={12} />
                        {item.recipientCount} Recipients
                      </span>
                      {item.failCount ? (
                        <span className="flex items-center gap-1.5 text-rose-600 text-xs font-bold bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-100">
                          <AlertTriangle size={12} />
                          {item.failCount} Failed
                        </span>
                      ) : null}
                    </div>
                    <details className="mt-4 outline-none">
                      <summary className="text-xs text-[var(--admin-accent)] font-bold cursor-pointer hover:underline list-none flex items-center gap-1">
                        <ChevronRight size={14} className="group-open:rotate-90 transition-transform" />
                        View Content Snippet
                      </summary>
                      <div className="mt-3 p-4 bg-[var(--admin-surface)] rounded-xl text-xs text-[var(--admin-muted)] leading-relaxed border border-[var(--admin-border)] whitespace-pre-wrap font-mono">
                        {item.content}
                      </div>
                    </details>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer Info / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-12">
        <div className="p-8 rounded-3xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm">
          <h3 className="font-bold text-[var(--admin-text)] mb-4 flex items-center gap-2 m-0">
            <Info className="text-[var(--admin-accent)]" size={18} />
            Admin Tips
          </h3>
          <ul className="text-sm text-[var(--admin-muted)] space-y-3 list-none p-0 m-0">
            <li className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--admin-accent)] mt-1.5 shrink-0" />
              <span>Keep subjects punchy to improve open rates.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--admin-accent)] mt-1.5 shrink-0" />
              <span>Use <strong>&lt;strong&gt;</strong> for emphasis in your content.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--admin-accent)] mt-1.5 shrink-0" />
              <span>Subscribers receive a Welcome email automatically when they sign up.</span>
            </li>
          </ul>
        </div>
        <div className="p-8 rounded-3xl bg-[var(--admin-text)] text-white shadow-xl flex flex-col justify-center relative overflow-hidden">
           <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12">
             <Send size={120} />
           </div>
           <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--admin-accent)] mb-2 relative z-10">Strategy</p>
           <h3 className="text-2xl font-bold mb-3 relative z-10 m-0">Keep the vibe alive ✨</h3>
           <p className="text-sm leading-relaxed text-white/80 relative z-10 m-0">
             Your community loves personal updates. Share the stories from the latest mat sessions to keep them engaged for the next big festival.
           </p>
        </div>
      </div>
    </div>
  );
}
