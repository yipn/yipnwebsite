'use client';

import { useEffect, useMemo, useState } from 'react';
import { 
  FileText, 
  Plus, 
  Pencil, 
  Trash2, 
  Calendar,
  Tag
} from 'lucide-react';
import { normalizeImageUrl } from '@/lib/media';
import { 
  useAdminToast, 
  ActionBar, 
  Card, 
  DataTable, 
  Button, 
  StatusBadge, 
  Skeleton, 
  RadioPillGroup 
} from '@/components/admin/ui';
import BlogForm from '@/components/admin/BlogForm';
import { getBlogPosts, deleteBlogPost } from '@/lib/admin/actions/blog';
import { BlogPost } from '@/types/firestore';

const STATUS_OPTIONS = [
  { label: 'All Status', value: 'all' },
  { label: 'Published', value: 'published' },
  { label: 'Drafts', value: 'draft' }
];

export default function AdminBlogPage() {
  const { showToast } = useAdminToast();
  const [items, setItems] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<BlogPost | null>(null);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  async function loadItems() {
    setLoading(true);
    try {
      const data = await getBlogPosts();
      setItems(data as BlogPost[]);
    } catch (err) {
      showToast('Failed to load blog posts', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadItems(); }, []);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const q = search.toLowerCase();
      const bySearch = !q || item.title?.toLowerCase().includes(q) || item.author?.toLowerCase().includes(q);
      const byStatus = statusFilter === 'all' || (statusFilter === 'published' && item.isPublished) || (statusFilter === 'draft' && !item.isPublished);
      return bySearch && byStatus;
    });
  }, [items, search, statusFilter]);

  async function handleDelete(id: string) {
    if (!window.confirm('Permanently delete this article?')) return;
    try {
      await deleteBlogPost(id);
      showToast('Article deleted', 'success');
      loadItems();
    } catch (err) {
      showToast('Delete failed', 'error');
    }
  }

  if (showForm) {
    return (
      <div className="max-w-[1200px] mx-auto">
        <div className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-[22px] font-medium text-[var(--color-dark)] m-0">
              {editingItem ? 'Edit Article' : 'New Article'}
            </h1>
            <p className="text-[13px] text-[var(--color-muted)] mt-1">
              {editingItem ? `Updating ${editingItem.title}` : 'Draft a new wellness article'}
            </p>
          </div>
        </div>

        <BlogForm 
          initialData={editingItem} 
          onSuccess={() => { setShowForm(false); setEditingItem(null); loadItems(); }} 
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto">
      <ActionBar
        title="Blog Posts"
        description="Manage your wellness articles and community stories."
        search={{ value: search, onChange: setSearch, placeholder: 'Search articles...' }}
        actions={
          <Button 
            variant="primary" 
            icon={<Plus size={16} />} 
            onClick={() => { setEditingItem(null); setShowForm(true); }}
          >
            New Article
          </Button>
        }
      />

      <div className="mt-6 flex justify-between items-center">
        <RadioPillGroup 
          options={STATUS_OPTIONS} 
          value={statusFilter} 
          onChange={(val) => setStatusFilter(val as 'all' | 'published' | 'draft')} 
        />
      </div>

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
              data={filteredItems}
              keyExtractor={item => item.id}
              columns={[
                {
                  header: 'Article',
                  accessor: (item: BlogPost) => (
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-[var(--color-light-cream)] border border-[var(--color-pale)] overflow-hidden flex-shrink-0">
                        {(item.image || item.imageUrl) ? (
                          <img src={normalizeImageUrl(item.image || item.imageUrl || '')} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[var(--color-tan)]">
                            <FileText size={20} />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--color-dark)] truncate">{item.title}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-[11px] text-[var(--color-muted)] flex items-center gap-1">
                            <Calendar size={12} /> {item.publishDate ? new Date(item.publishDate).toLocaleDateString() : 'Draft'}
                          </span>
                          <span className="text-[11px] text-[var(--color-muted)] flex items-center gap-1">
                            <Tag size={12} /> {item.category}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                },
                {
                  header: 'Author',
                  accessor: (item: BlogPost) => <span className="text-[13px] font-medium text-[var(--color-dark)]">{item.author}</span>,
                  hideOnMobile: true
                },
                {
                  header: 'Read Time',
                  accessor: (item: BlogPost) => <span className="text-[13px] text-[var(--color-muted)]">{item.readTime} min</span>,
                  hideOnMobile: true
                },
                {
                  header: 'Status',
                  accessor: (item: BlogPost) => <StatusBadge status={item.isPublished ? 'Published' : 'Draft'} />
                },
                {
                  header: '',
                  accessor: (item: BlogPost) => (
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
