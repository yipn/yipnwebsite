'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Pencil,
  Eye,
  FileText,
  Plus,
  Save,
  Loader2,
  Tag,
  X,
  Trash2,
} from 'lucide-react';

type BlogItem = {
  id: string;
  title: string;
  excerpt?: string | null;
  content: string;
  image?: string | null;
  imageUrl?: string | null;
  author?: string;
  category?: string;
  tags?: string[];
  isPublished?: boolean;
  slug?: string;
  readTime?: number;
  publishDate?: string | null;
  createdAt?: any;
  updatedAt?: any;
};

const CATEGORIES = [
  'Yoga',
  'Wellness',
  'Meditation',
  'Fitness',
  'Nutrition',
  'Mental Health',
  'Community',
  'Events',
  'Tips & Tricks',
];

const toSlug = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

function BlogModal({ isOpen, onClose, title, children }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative z-10 w-full max-w-5xl rounded-3xl border border-[var(--color-pale)] bg-white shadow-[0_20px_60px_rgba(102,55,27,0.12)]">
        <div className="flex items-center justify-between border-b border-[var(--color-pale)] p-6">
          <h2 className="text-2xl font-bold text-[var(--color-dark)]">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-[var(--color-muted)] transition hover:bg-[var(--color-cream)] hover:text-[var(--color-dark)]"
            title="Close modal"
          >
            <X size={20} />
          </button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function AdminBlogPage() {
  const [items, setItems] = useState<BlogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<BlogItem | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [form, setForm] = useState({
    title: '',
    excerpt: '',
    content: '',
    author: '',
    category: '',
    tags: '',
    slug: '',
    readTime: 5,
    image: '',
    publishDate: '',
    isPublished: false,
  });

  async function loadItems() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/blog');
      if (!res.ok) throw new Error('Failed to load blog posts.');
      const data = await res.json();
      setItems(data.items ?? []);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to load blog posts.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const query = search.toLowerCase();
      const bySearch =
        !query ||
        item.title?.toLowerCase().includes(query) ||
        item.excerpt?.toLowerCase().includes(query) ||
        item.author?.toLowerCase().includes(query) ||
        item.slug?.toLowerCase().includes(query);
      const byCategory = categoryFilter === 'all' || (item.category ?? '') === categoryFilter;
      const byStatus =
        statusFilter === 'all' ||
        (statusFilter === 'published' && Boolean(item.isPublished)) ||
        (statusFilter === 'draft' && !Boolean(item.isPublished));
      return bySearch && byCategory && byStatus;
    });
  }, [items, search, categoryFilter, statusFilter]);

  function resetForm() {
    setSelectedPost(null);
    setForm({
      title: '',
      excerpt: '',
      content: '',
      author: '',
      category: '',
      tags: '',
      slug: '',
      readTime: 5,
      image: '',
      publishDate: '',
      isPublished: false,
    });
  }

  function openAddModal() {
    resetForm();
    setIsAddModalOpen(true);
  }

  function openEditModal(item: BlogItem) {
    setSelectedPost(item);
    setForm({
      title: item.title ?? '',
      excerpt: item.excerpt ?? '',
      content: item.content ?? '',
      author: item.author ?? '',
      category: item.category ?? '',
      tags: (item.tags ?? []).join(', '),
      slug: item.slug ?? '',
      readTime: item.readTime ?? 5,
      image: item.imageUrl ?? item.image ?? '',
      publishDate: item.publishDate ?? '',
      isPublished: Boolean(item.isPublished),
    });
    setIsEditModalOpen(true);
  }

  function openViewModal(item: BlogItem) {
    setSelectedPost(item);
    setIsViewModalOpen(true);
  }

  function closeModal() {
    setIsAddModalOpen(false);
    setIsEditModalOpen(false);
    setIsViewModalOpen(false);
    setSelectedPost(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      alert('Title and content are required.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        title: form.title.trim(),
        excerpt: form.excerpt.trim(),
        content: form.content.trim(),
        image: form.image.trim() || null,
        author: form.author.trim() || 'YIPN Team',
        category: form.category || 'Wellness',
        tags: form.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        slug: (form.slug.trim() || toSlug(form.title)).trim(),
        readTime: Number(form.readTime) > 0 ? Number(form.readTime) : 5,
        publishDate: form.publishDate.trim() || null,
        isPublished: form.isPublished,
      };

      const isEdit = isEditModalOpen && selectedPost?.id;
      const res = await fetch('/api/admin/blog', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isEdit ? { id: selectedPost.id, ...payload } : payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Save failed.');

      alert(isEdit ? 'Blog post updated successfully!' : 'Blog post created successfully!');
      closeModal();
      await loadItems();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save blog post.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const confirmed = window.confirm('Are you sure you want to delete this blog post? This action cannot be undone.');
    if (!confirmed) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/blog?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Delete failed.');
      alert('Blog post deleted successfully!');
      await loadItems();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setLoading(false);
    }
  }

  async function togglePublishStatus(post: BlogItem) {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/blog', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: post.id,
          isPublished: !post.isPublished,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Status update failed.');
      
      alert(`Blog post ${!post.isPublished ? 'published' : 'unpublished'} successfully!`);
      await loadItems();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update status.');
      setLoading(false);
    }
  }

  async function testConnection() {
    try {
      const res = await fetch('/api/admin/blog');
      if (res.ok) {
        const data = await res.json();
        alert(`Firebase connection successful! Found ${data.items?.length || 0} blog posts.`);
      } else {
        alert('Firebase connection failed: Unauthorized or Server Error');
      }
    } catch (err) {
      alert(`Firebase connection failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[var(--admin-accent)] mb-1.5">
            Content
          </p>
          <h1 className="admin-serif text-3xl text-[var(--admin-text)] m-0">Blog Posts</h1>
          <p className="text-sm text-[var(--admin-muted)] mt-1.5">
            Create, edit, and manage your blog content.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={testConnection}
            className="btn-secondary"
            title="Test Firebase connection"
          >
            Test Connection
          </button>
          <button
            onClick={openAddModal}
            className="btn-primary"
          >
            <Plus size={16} />
            New Post
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="admin-card mb-6 p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="relative flex-1 w-full">
            <input
              type="text"
              placeholder="Search blog posts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="field-input w-full"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="field-select w-full sm:w-auto"
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="field-select w-full sm:w-auto"
            aria-label="Filter by status"
          >
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      {/* Blog Posts List */}
      <div className="admin-card overflow-x-auto">
        {loading ? (
          <div className="empty-state">
            <Loader2 className="animate-spin text-[var(--admin-accent)] mb-2" size={32} />
            <p className="text-[var(--admin-muted)]">Loading posts...</p>
          </div>
        ) : (
          <table className="admin-table whitespace-nowrap">
            <thead>
              <tr>
                <th>Post</th>
                <th>Author</th>
                <th>Category</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="empty-state">
                      <FileText size={40} className="text-[var(--admin-accent)] mb-4 opacity-80" />
                      <p className="font-bold text-[var(--admin-text)]">No posts found</p>
                      <p className="text-sm text-[var(--admin-muted)] mt-1">Try adjusting filters or create a new post.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredItems.map((post) => (
                  <tr key={post.id}>
                    <td className="max-w-[300px]">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 shrink-0 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-center overflow-hidden">
                          {post.image || post.imageUrl ? (
                            <img src={post.image || post.imageUrl || ''} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <FileText size={20} className="text-[var(--admin-muted)]" />
                          )}
                        </div>
                        <div className="min-w-0 pr-4">
                          <p className="truncate font-semibold text-[13.5px] text-[var(--admin-text)] m-0">{post.title}</p>
                          <div className="mt-1 flex items-center space-x-3 text-xs text-[var(--admin-muted)]">
                            <span className="flex items-center gap-1.5"><Calendar size={12} /> {post.publishDate ? new Date(post.publishDate).toLocaleDateString() : 'No date'}</span>
                            <span className="flex items-center gap-1.5"><Tag size={12} /> {post.readTime} min read</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="text-[13px]">{post.author}</td>
                    <td>
                      <span className="badge badge-gray">{post.category || 'Categorized'}</span>
                    </td>
                    <td>
                      <button
                        onClick={() => togglePublishStatus(post)}
                        className={`badge border-none cursor-pointer font-bold ${post.isPublished ? 'badge-green' : 'badge-gray'}`}
                      >
                        {post.isPublished ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openViewModal(post)} className="btn-secondary px-3 py-1.5" title="View"><Eye size={14} /></button>
                        <button onClick={() => openEditModal(post)} className="btn-secondary px-3 py-1.5" title="Edit"><Pencil size={14} /></button>
                        <button onClick={() => handleDelete(post.id)} className="btn-danger border-none px-3 py-1.5" title="Delete"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal */}
      <BlogModal
        isOpen={isAddModalOpen || isEditModalOpen}
        onClose={closeModal}
        title={isAddModalOpen ? 'Create New Blog Post' : 'Edit Blog Post'}
      >
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            
            {/* Basic Information */}
            <div className="space-y-5">
              <h3 className="text-lg font-bold text-[var(--color-dark)] border-b border-[var(--color-pale)] pb-2">Basic Information</h3>
              
              <div>
                <label className="mb-2 block text-sm font-bold text-[var(--color-dark)]">Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value, slug: prev.slug || toSlug(e.target.value) }))}
                  className="w-full rounded-xl border border-[var(--color-pale)] bg-white px-4 py-3 text-[var(--color-dark)] focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)]"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[var(--color-dark)]">Excerpt *</label>
                <textarea
                  value={form.excerpt}
                  onChange={(e) => setForm((prev) => ({ ...prev, excerpt: e.target.value }))}
                  rows={3}
                  className="w-full rounded-xl border border-[var(--color-pale)] bg-white px-4 py-3 text-[var(--color-dark)] focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)]"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[var(--color-dark)]">Author *</label>
                <input
                  type="text"
                  value={form.author}
                  onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--color-pale)] bg-white px-4 py-3 text-[var(--color-dark)] focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)]"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[var(--color-dark)]">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--color-pale)] bg-white px-4 py-3 text-[var(--color-dark)] focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)]"
                  required
                >
                  <option value="">Select Category</option>
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[var(--color-dark)]">Slug *</label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm((prev) => ({ ...prev, slug: toSlug(e.target.value) }))}
                  className="w-full rounded-xl border border-[var(--color-pale)] bg-white px-4 py-3 text-[var(--color-dark)] focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)]"
                  required
                  placeholder="auto-generated-from-title"
                />
                <p className="mt-1 text-xs text-[var(--color-muted)]">
                  URL-friendly version of the title. Auto-generated but editable.
                </p>
              </div>
            </div>

            {/* Additional Details */}
            <div className="space-y-5">
              <h3 className="text-lg font-bold text-[var(--color-dark)] border-b border-[var(--color-pale)] pb-2">Additional Details</h3>
              
              <div>
                <label className="mb-2 block text-sm font-bold text-[var(--color-dark)]">Publish Date</label>
                <input
                  type="date"
                  value={form.publishDate ? new Date(form.publishDate).toISOString().split('T')[0] : ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, publishDate: e.target.value }))}
                  className="w-full rounded-xl border border-[var(--color-pale)] bg-white px-4 py-3 text-[var(--color-dark)] focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[var(--color-dark)]">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={form.tags}
                  onChange={(e) => setForm((prev) => ({ ...prev, tags: e.target.value }))}
                  placeholder="yoga, wellness, beginners"
                  className="w-full rounded-xl border border-[var(--color-pale)] bg-white px-4 py-3 text-[var(--color-dark)] focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[var(--color-dark)]">Read Time (minutes)</label>
                <input
                  type="number"
                  min="1"
                  value={form.readTime}
                  onChange={(e) => setForm((prev) => ({ ...prev, readTime: parseInt(e.target.value) || 5 }))}
                  className="w-full rounded-xl border border-[var(--color-pale)] bg-white px-4 py-3 text-[var(--color-dark)] focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[var(--color-dark)]">Featured Image URL</label>
                <div className="flex gap-4">
                  <input
                    type="url"
                    value={form.image}
                    onChange={(e) => setForm((prev) => ({ ...prev, image: e.target.value }))}
                    placeholder="https://..."
                    className="flex-1 rounded-xl border border-[var(--color-pale)] bg-white px-4 py-3 text-[var(--color-dark)] focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)]"
                  />
                  {form.image && (
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[var(--color-pale)] bg-[var(--color-cream)]">
                      <img src={form.image} alt="Preview" className="h-full w-full object-cover" />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-[var(--color-dark)]">Status</label>
                <select
                  value={form.isPublished ? 'published' : 'draft'}
                  onChange={(e) => setForm((prev) => ({ ...prev, isPublished: e.target.value === 'published' }))}
                  className="w-full rounded-xl border border-[var(--color-pale)] bg-white px-4 py-3 text-[var(--color-dark)] focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)]"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="pt-2 border-t border-[var(--color-pale)]">
            <label className="mb-2 block text-sm font-bold text-[var(--color-dark)]">Content *</label>
            <textarea
              value={form.content}
              onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
              rows={12}
              className="w-full rounded-xl border border-[var(--color-pale)] bg-white px-4 py-3 font-mono text-sm text-[var(--color-dark)] focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)] leading-relaxed"
              placeholder="Write your blog post content here. You can use HTML tags for formatting like <p>, <h2>, <strong>..."
              required
            />
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-4 rounded-b-xl border-t border-[var(--color-pale)] bg-[var(--color-light-cream)] -mx-6 -mb-6 p-6">
            <button
              type="button"
              onClick={closeModal}
              className="rounded-xl border border-[var(--color-pale)] bg-white px-6 py-3 font-bold text-[var(--color-dark)] transition-colors hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary py-3 px-8 text-sm"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              <span>{isAddModalOpen ? 'Create Post' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </BlogModal>

      {/* View Modal */}
      <BlogModal
        isOpen={isViewModalOpen}
        onClose={closeModal}
        title={`Preview: ${selectedPost?.title}`}
      >
        {selectedPost && (
          <div className="space-y-6">
            {/* Header */}
            <div className="border-b border-[var(--color-pale)] pb-6">
              <div className="mb-6 overflow-hidden rounded-2xl bg-[var(--color-cream)]">
                {selectedPost.image || selectedPost.imageUrl ? (
                  <img src={selectedPost.image || selectedPost.imageUrl || ''} alt={selectedPost.title} className="h-64 w-full object-cover" />
                ) : null}
              </div>
              <h1 className="text-3xl font-bold text-[var(--color-dark)]">{selectedPost.title}</h1>
              <p className="mt-4 text-lg leading-relaxed text-[var(--color-muted)]">{selectedPost.excerpt}</p>
              
              <div className="mt-6 flex flex-wrap gap-4 text-sm font-medium text-[var(--color-muted)]">
                <span className="flex items-center gap-2 rounded-full border border-[var(--color-pale)] px-3 py-1">
                  <Calendar size={14} /> {selectedPost.publishDate ? new Date(selectedPost.publishDate).toLocaleDateString() : 'No date'}
                </span>
                <span className="rounded-full bg-[var(--color-tan)]/10 px-3 py-1 text-[var(--color-tan)]">
                  {selectedPost.category || 'Categorized'}
                </span>
                <span className="flex items-center gap-2 rounded-full border border-[var(--color-pale)] px-3 py-1">
                  <Tag size={14} /> {selectedPost.readTime} min read
                </span>
              </div>
            </div>

            {/* View Content */}
            <div className="prose prose-stone max-w-none pt-4">
              <div dangerouslySetInnerHTML={{ __html: selectedPost.content }} />
            </div>

            <div className="flex justify-end pt-6 border-t border-[var(--color-pale)]">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-xl border border-[var(--color-pale)] bg-white px-6 py-2 font-bold text-[var(--color-dark)] transition hover:bg-[var(--color-cream)]"
              >
                Close Preview
              </button>
            </div>
          </div>
        )}
      </BlogModal>
    </div>
  );
}
