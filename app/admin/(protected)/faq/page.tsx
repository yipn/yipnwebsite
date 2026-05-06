'use client';

import { useEffect, useState } from 'react';
import { 
  Plus, 
  Pencil, 
  Trash2, 
  GripVertical,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Save
} from 'lucide-react';
import { 
  useAdminToast, 
  ActionBar, 
  Card, 
  DataTable, 
  Button, 
  StatusBadge, 
  Skeleton, 
  FormField 
} from '@/components/admin/ui';
import { getFAQs, createFAQ, updateFAQ, deleteFAQ } from '@/lib/admin/actions/faq';

export default function AdminFAQPage() {
  const { showToast } = useAdminToast();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  async function loadItems() {
    setLoading(true);
    try {
      const data = await getFAQs();
      setItems(data);
    } catch (err) {
      showToast('Failed to load FAQs', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadItems(); }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    const formData = new FormData(e.currentTarget);
    const payload = {
      question: formData.get('question'),
      answer: formData.get('answer'),
      category: formData.get('category'),
      order: Number(formData.get('order')) || 0,
    };

    try {
      if (editingItem) {
        await updateFAQ(editingItem.id, payload);
        showToast('FAQ updated!', 'success');
      } else {
        await createFAQ(payload);
        showToast('FAQ created!', 'success');
      }
      setShowForm(false);
      setEditingItem(null);
      loadItems();
    } catch (err) {
      showToast('Failed to save FAQ', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Delete this FAQ?')) return;
    try {
      await deleteFAQ(id);
      showToast('FAQ deleted', 'success');
      loadItems();
    } catch (err) {
      showToast('Delete failed', 'error');
    }
  }

  if (showForm) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-[22px] font-bold text-[var(--color-dark)]">
            {editingItem ? 'Edit FAQ' : 'New FAQ'}
          </h1>
        </div>
        <Card className="p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <FormField 
              label="Question" 
              name="question"
              required
              defaultValue={editingItem?.question}
              placeholder="e.g. What should I bring to class?"
            />
            <FormField 
              label="Answer" 
              name="answer"
              as="textarea"
              rows={5}
              required
              defaultValue={editingItem?.answer}
              placeholder="Detailed answer here..."
            />
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[12px] font-bold text-[var(--color-dark)] uppercase">Category</label>
                <select 
                  name="category"
                  className="field-input-v2 w-full"
                  defaultValue={editingItem?.category || 'General'}
                >
                  <option value="General">General</option>
                  <option value="Classes">Classes</option>
                  <option value="Booking">Booking</option>
                  <option value="Safety">Safety</option>
                  <option value="Community">Community</option>
                </select>
              </div>
              <FormField 
                type="number"
                label="Order" 
                name="order"
                defaultValue={editingItem?.order || 0}
              />
            </div>
            <div className="pt-6 border-t border-[var(--color-pale)] flex justify-end gap-4">
              <Button variant="ghost" onClick={() => { setShowForm(false); setEditingItem(null); }}>Cancel</Button>
              <Button variant="primary" type="submit" loading={saving} icon={<Save size={18} />}>
                Save FAQ
              </Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto">
      <ActionBar
        title="F.A.Q. Management"
        description="Manage frequently asked questions and help content."
        actions={
          <Button 
            variant="primary" 
            icon={<Plus size={16} />} 
            onClick={() => { setEditingItem(null); setShowForm(true); }}
          >
            Add Question
          </Button>
        }
      />

      <div className="mt-8">
        <Card className="overflow-hidden">
          {loading ? (
            <div className="p-8 space-y-4">
              <Skeleton height={60} />
              <Skeleton height={60} />
              <Skeleton height={60} />
            </div>
          ) : (
            <DataTable
              data={items}
              keyExtractor={item => item.id}
              columns={[
                {
                  header: 'Question',
                  accessor: (item) => (
                    <div className="flex items-start gap-3 max-w-md">
                      <div className="w-8 h-8 rounded-full bg-[var(--color-cream)] flex items-center justify-center text-[var(--color-tan)] shrink-0">
                        <HelpCircle size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--color-dark)] leading-snug">{item.question}</p>
                        <p className="text-[11px] text-[var(--color-muted)] mt-1 truncate">{item.answer}</p>
                      </div>
                    </div>
                  )
                },
                {
                  header: 'Category',
                  accessor: (item) => <StatusBadge status={item.category} variant="neutral" />
                },
                {
                  header: 'Order',
                  accessor: (item) => <span className="font-mono text-[13px]">{item.order}</span>
                },
                {
                  header: '',
                  accessor: (item) => (
                    <div className="flex gap-2 justify-end">
                      <button 
                        onClick={() => { setEditingItem(item); setShowForm(true); }} 
                        className="w-9 h-9 flex items-center justify-center rounded-lg border border-[var(--color-pale)] text-[var(--color-dark)] hover:bg-[var(--color-light-cream)] transition-all"
                      >
                        <Pencil size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(item.id)} 
                        className="w-9 h-9 flex items-center justify-center rounded-lg border border-[var(--color-alert)] text-[var(--color-alert)] hover:bg-red-50 transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ),
                  className: 'text-right',
                }
              ]}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
