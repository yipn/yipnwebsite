'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  Send,
  History,
  Trash2,
  CheckCircle2,
  ChevronRight,
  Info,
  Download,
  Paperclip,
  Save,
  FileText
} from 'lucide-react';
import { 
  useAdminToast, 
  ActionBar, 
  Card, 
  DataTable, 
  FormField, 
  Button, 
  Skeleton,
  RadioPillGroup,
  RichTextEditor,
  Dialog
} from '@/components/admin/ui';
import { getNewsletterData, deleteSubscriber, saveNewsletterDraft, deleteNewsletterDraft } from '@/lib/admin/actions/newsletter';
import { Subscriber, NewsletterHistory, Serialized, NewsletterDraft } from '@/types/firestore';
import MediaPicker from '@/components/admin/MediaPicker';
import { normalizeImageUrl } from '@/lib/media';

const TAB_OPTIONS = [
  { label: 'Compose', value: 'send' },
  { label: 'Subscribers', value: 'subscribers' },
  { label: 'History', value: 'history' },
  { label: 'Drafts', value: 'drafts' }
];

export default function AdminNewsletterPage() {
  const { showToast } = useAdminToast();
  const [subscribers, setSubscribers] = useState<Serialized<Subscriber>[]>([]);
  const [history, setHistory] = useState<Serialized<NewsletterHistory>[]>([]);
  const [drafts, setDrafts] = useState<Serialized<NewsletterDraft>[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [activeTab, setActiveTab] = useState<'send' | 'subscribers' | 'history' | 'drafts'>('send');

  const [form, setForm] = useState({ subject: '', content: '' });
  const [attachments, setAttachments] = useState<string[]>([]);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentDraftId, setCurrentDraftId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<Serialized<NewsletterHistory> | null>(null);

  async function loadData() {
    setLoading(true);
    try {
      const data = await getNewsletterData();
      setSubscribers((data.subscribers as unknown as Serialized<Subscriber>[]) || []);
      setHistory((data.history as unknown as Serialized<NewsletterHistory>[]) || []);
      setDrafts((data.drafts as unknown as Serialized<NewsletterDraft>[]) || []);
    } catch (err) {
      showToast('Failed to load newsletter data', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject || !form.content) {
      showToast('Subject and content are required.', 'error');
      return;
    }
    if (!window.confirm(`Send this newsletter to ${subscribers.length} subscribers?`)) return;

    setSending(true);
    try {
      const res = await fetch('/api/admin/newsletter/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, attachments }),
      });
      if (res.ok) {
        showToast('Newsletter sent successfully!', 'success');
        setForm({ subject: '', content: '' });
        setAttachments([]);
        if (currentDraftId) await deleteNewsletterDraft(currentDraftId);
        setCurrentDraftId(null);
        loadData();
        setActiveTab('history');
      } else {
        showToast('Failed to send newsletter', 'error');
      }
    } catch (err) {
      showToast('An error occurred', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!form.subject && !form.content) return;
    setSavingDraft(true);
    try {
      const res = await saveNewsletterDraft({
        id: currentDraftId || undefined,
        subject: form.subject,
        content: form.content,
        attachments
      });
      if (res.success) {
        showToast('Draft saved successfully', 'success');
        setCurrentDraftId(res.id || null);
        loadData();
      }
    } catch (err) {
      showToast('Failed to save draft', 'error');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleLoadDraft = (draft: Serialized<NewsletterDraft>) => {
    setForm({ subject: draft.subject, content: draft.content });
    setAttachments(draft.attachments || []);
    setCurrentDraftId(draft.id);
    setActiveTab('send');
    showToast('Draft loaded', 'info');
  };

  const handleDeleteSubscriber = async (id: string, email: string) => {
    if (!window.confirm(`Delete ${email}?`)) return;
    try {
      await deleteSubscriber(id);
      setSubscribers(subscribers.filter(s => s.id !== id));
      showToast('Subscriber removed', 'success');
    } catch (err) {
      showToast('Delete failed', 'error');
    }
  };

  const exportCSV = () => {
    if (subscribers.length === 0) return;
    const headers = ['Email', 'Subscribed At'];
    const rows = subscribers.map(s => [s.email, s.subscribedAt || s.dateJoined || 'N/A']);
    const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'yipn_subscribers.csv';
    link.click();
  };

  const filteredSubscribers = useMemo(() => {
    return subscribers.filter(s => s.email.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [subscribers, searchTerm]);

  return (
    <div className="max-w-[1200px] mx-auto">
      <ActionBar
        title="Newsletter Center"
        description="Engage your community with updates and wellness inspiration."
        search={activeTab === 'subscribers' ? { value: searchTerm, onChange: setSearchTerm, placeholder: 'Search by email...' } : undefined}
        actions={
          <div className="flex gap-4">
            {activeTab === 'send' && (
              <Button variant="ghost" onClick={handleSaveDraft} loading={savingDraft} icon={<Save size={16} />}>
                Save Draft
              </Button>
            )}
            {activeTab === 'subscribers' && (
              <Button variant="ghost" onClick={exportCSV} icon={<Download size={16} />}>
                Export CSV
              </Button>
            )}
          </div>
        }
      />

      <div className="mt-6">
        <RadioPillGroup 
          options={TAB_OPTIONS} 
          value={activeTab} 
          onChange={(val) => setActiveTab(val as any)} 
        />
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="space-y-4">
            <Skeleton height={200} />
            <Skeleton height={200} />
          </div>
        ) : activeTab === 'send' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <Card className="p-8">
                <form onSubmit={handleSend} className="space-y-6">
                  <FormField 
                    label="Campaign Subject" 
                    required 
                    value={form.subject} 
                    onChange={e => setForm({ ...form, subject: e.target.value })} 
                    placeholder="e.g. Monthly Wellness Flow ✨" 
                  />
                  
                  <RichTextEditor
                    label="Email Content"
                    content={form.content}
                    onChange={v => setForm({ ...form, content: v })}
                    placeholder="Write your message here..."
                    minHeight={400}
                  />

                  <div className="space-y-4 pt-4 border-t border-[var(--color-pale)]">
                    <div className="flex justify-between items-center">
                      <label className="text-[12px] font-bold text-[var(--color-dark)] uppercase tracking-widest flex items-center gap-2">
                        <Paperclip size={14} /> Attachments
                      </label>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setMediaPickerOpen(true)}>
                        Add File
                      </Button>
                    </div>
                    
                    <div className="flex flex-wrap gap-3">
                      {attachments.map((url, i) => (
                        <div key={i} className="flex items-center gap-2 bg-[var(--color-light-cream)] border border-[var(--color-pale)] pl-3 pr-1 py-1 rounded-full text-[12px]">
                          <span className="truncate max-w-[150px]">{url.split('/').pop()}</span>
                          <button 
                            type="button" 
                            onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))}
                            className="p-1 hover:bg-white rounded-full text-[var(--color-alert)]"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                      {attachments.length === 0 && (
                        <p className="text-[12px] text-[var(--color-muted)] italic">No attachments added.</p>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end pt-6 gap-4">
                    <Button 
                      type="submit" 
                      variant="primary" 
                      disabled={sending || subscribers.length === 0} 
                      loading={sending}
                      icon={<Send size={18} />}
                    >
                      Blast to {subscribers.length} Subscribers
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
            <div className="lg:col-span-1 space-y-6">
              <Card className="p-6 bg-[var(--color-dark)] text-white">
                <h3 className="text-[16px] font-bold mb-4 flex items-center gap-2">
                  <Info size={18} className="text-[var(--color-tan)]" /> Reach Stats
                </h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-[12px] uppercase opacity-60 font-bold tracking-widest">Active List</p>
                    <p className="text-[32px] font-black">{subscribers.length}</p>
                  </div>
                  <div className="pt-4 border-t border-white/10 text-[13px] opacity-80 leading-relaxed italic">
                    "Consistent updates keep your community engaged. Aim for one blast every two weeks."
                  </div>
                </div>
              </Card>
              <Card className="p-6">
                <h3 className="text-[14px] font-bold mb-4">Email Part</h3>
                <p className="text-[13px] text-[var(--color-muted)] mb-4">
                  You can now use a full Rich Text Editor for your newsletters and save them as drafts for later.
                </p>
                <div className="flex items-center gap-2 text-[12px] font-bold text-[var(--color-tan)] bg-[var(--color-light-cream)] p-3 rounded-xl border border-[var(--color-pale)]">
                  <FileText size={16} /> 
                  {currentDraftId ? 'Editing Saved Draft' : 'New Composition'}
                </div>
              </Card>
            </div>
          </div>
        ) : activeTab === 'subscribers' ? (
          <Card>
            <DataTable
              data={filteredSubscribers}
              keyExtractor={s => s.id}
              columns={[
                { 
                  header: 'Subscriber', 
                  accessor: (s: Serialized<Subscriber>) => (
                    <div className="font-medium text-[var(--color-dark)]">{s.email}</div>
                  ) 
                },
                { 
                  header: 'Date Joined', 
                  accessor: (s: Serialized<Subscriber>) => (
                    <span className="text-[var(--color-muted)] text-[13px]">
                      {s.subscribedAt ? new Date(s.subscribedAt).toLocaleDateString() : s.dateJoined || 'N/A'}
                    </span>
                  ) 
                },
                { 
                  header: '', 
                  className: 'text-right',
                  accessor: (s: Serialized<Subscriber>) => (
                    <button 
                      onClick={() => handleDeleteSubscriber(s.id, s.email)} 
                      className="w-9 h-9 flex items-center justify-center rounded-lg border border-[var(--color-alert)] text-[var(--color-alert)] hover:bg-red-50 transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                  )
                }
              ]}
            />
          </Card>
        ) : activeTab === 'drafts' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {drafts.map(draft => (
              <Card key={draft.id} className="p-6 hover:border-[var(--color-tan)] transition-colors group">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[var(--color-light-cream)] flex items-center justify-center text-[var(--color-tan)]">
                    <FileText size={20} />
                  </div>
                  <button onClick={() => deleteNewsletterDraft(draft.id).then(loadData)} className="p-2 text-[var(--color-alert)] opacity-0 group-hover:opacity-100 transition-opacity">
                    <Trash2 size={16} />
                  </button>
                </div>
                <h3 className="font-bold text-[var(--color-dark)] mb-1 truncate">{draft.subject || 'Untitled Draft'}</h3>
                <p className="text-[12px] text-[var(--color-muted)] mb-6 line-clamp-2" dangerouslySetInnerHTML={{ __html: draft.content || 'No content...' }} />
                <div className="flex justify-between items-center">
                  <span className="text-[11px] text-[var(--color-muted)]">
                    {draft.updatedAt ? new Date(draft.updatedAt).toLocaleDateString() : 'Just now'}
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => handleLoadDraft(draft)}>
                    Load Draft
                  </Button>
                </div>
              </Card>
            ))}
            {drafts.length === 0 && (
              <div className="col-span-full py-12 text-center text-[var(--color-muted)]">
                No drafts found.
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {history.map(item => (
              <Card key={item.id} className="p-6">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-[var(--color-dark)] truncate">{item.subject}</h3>
                    <div className="flex items-center gap-4 mt-2">
                      <span className="text-[12px] text-[var(--color-muted)] flex items-center gap-1.5">
                        <History size={14} /> {item.sentAt ? new Date(item.sentAt).toLocaleDateString() : 'Sent'}
                      </span>
                      <span className="text-[12px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 size={12} /> {item.recipientCount} sent
                      </span>
                      <span className="text-[12px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                        {item.successRate}% success
                      </span>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    icon={<ChevronRight size={16} />}
                    onClick={() => setPreviewItem(item)}
                  >
                    View Content
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <MediaPicker
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onSelect={(selected) => {
          const urls = selected.map(s => s.url);
          setAttachments(prev => [...new Set([...prev, ...urls])]);
        }}
        title="Select Attachments"
      />

      <Dialog
        open={!!previewItem}
        onClose={() => setPreviewItem(null)}
        title="Email Preview"
        cancelLabel="Close"
      >
        {previewItem && (
          <div className="space-y-4">
            <div className="bg-[var(--color-pale)]/30 p-4 rounded-xl border border-[var(--color-pale)]">
              <div className="text-[12px] text-[var(--color-muted)] flex flex-col gap-1">
                <div><span className="font-bold">From:</span> Yoga in the Park Nairobi</div>
                <div><span className="font-bold">Subject:</span> {previewItem.subject}</div>
                <div><span className="font-bold">Sent:</span> {new Date(previewItem.sentAt).toLocaleString()}</div>
              </div>
            </div>
            <div className="bg-white border border-[var(--color-pale)] rounded-xl overflow-hidden min-h-[300px]">
              <div className="p-8 max-w-2xl mx-auto prose prose-sm" dangerouslySetInnerHTML={{ __html: previewItem.body }} />
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function X({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
