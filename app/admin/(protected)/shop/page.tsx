'use client';

import { useEffect, useMemo, useState } from 'react';
import { ShoppingBag, Plus, Pencil, Trash2, PackageSearch, TrendingUp } from 'lucide-react';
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
import { getProducts, deleteProduct, updateProduct } from '@/lib/admin/actions/products';
import { getProductsSummaryRevenue } from '@/lib/admin/actions/revenue';
import ProductForm from '@/components/admin/ProductForm';
import { RevenuePanel } from '@/components/admin/ui/RevenuePanel';
import { Product } from '@/types/firestore';

const CATEGORIES = ['all', 'Apparel', 'Accessories', 'Yoga Gear', 'Wellness', 'Other'];

export default function AdminShopPage() {
  const { showToast } = useAdminToast();
  const [items, setItems] = useState<Product[]>([]);
  const [revenue, setRevenue] = useState<Record<string, { sold: number, revenue: number }>>({});
  const [loading, setLoading] = useState(false);
  const [editingItem, setEditingItem] = useState<Product | null>(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);

  async function loadItems() {
    setLoading(true);
    try {
      const [products, rev] = await Promise.all([
        getProducts(),
        getProductsSummaryRevenue()
      ]);
      setItems(products as Product[]);
      setRevenue(rev);
    } catch (err) {
      showToast('Failed to load shop items', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadItems(); }, []);

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase();
    return items.filter((item) => {
      const bySearch = !q || item.name?.toLowerCase().includes(q) || item.sku?.toLowerCase().includes(q);
      const byCat = catFilter === 'all' || (item.category ?? '') === catFilter;
      return bySearch && byCat;
    });
  }, [items, search, catFilter]);

  async function handleDelete(id: string) {
    const confirmed = window.confirm('Are you sure you want to delete this product?');
    if (!confirmed) return;
    try {
      await deleteProduct(id);
      showToast('Product deleted', 'success');
      loadItems();
    } catch (err) {
      showToast('Delete failed', 'error');
    }
  }

  async function togglePublish(item: Product) {
    try {
      await updateProduct(item.id, { isPublished: !item.isPublished });
      showToast(item.isPublished ? 'Product drafted' : 'Product published', 'success');
      loadItems();
    } catch (err) {
      showToast('Update failed', 'error');
    }
  }

  const columns = [
    {
      header: 'Product',
      accessor: (item: Product) => (
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-[var(--color-light-cream)] border border-[var(--color-pale)] overflow-hidden flex-shrink-0">
            {item.images?.[0] ? (
              <img src={normalizeImageUrl(item.images[0])} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[var(--color-tan)]">
                <ShoppingBag size={20} />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-[var(--color-dark)] truncate">{item.name}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] uppercase font-bold text-[var(--color-tan)] bg-[var(--color-light-cream)] px-1.5 py-0.5 rounded">
                {item.category}
              </span>
              {item.sku && <span className="text-[11px] text-[var(--color-muted)]">SKU: {item.sku}</span>}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: 'Performance',
      accessor: (item: Product) => {
        const rev = revenue[item.id] || { sold: 0, revenue: 0 };
        return (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-dark)]">
              <TrendingUp size={12} className="text-[var(--color-tan)]" />
              KES {rev.revenue.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--color-muted)]">
              {rev.sold} units sold
            </div>
          </div>
        );
      },
      hideOnMobile: true,
    },
    {
      header: 'Inventory',
      accessor: (item: Product) => (
        <div>
          <div className="text-[13px] font-medium text-[var(--color-dark)]">
            KES {item.price.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--color-muted)] mt-0.5">
            {item.stock == null ? '∞ Unlimited' : item.stock <= 5 ? (
              <span className="text-[var(--color-alert)] font-bold">{item.stock} left</span>
            ) : `${item.stock} in stock`}
          </div>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (item: Product) => (
        <button onClick={() => togglePublish(item)} className="cursor-pointer hover:opacity-80 transition-opacity">
          <StatusBadge status={item.isPublished ? 'Published' : 'Draft'} />
        </button>
      ),
    },
    {
      header: '',
      accessor: (item: Product) => (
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
    },
  ];

  if (showForm) {
    return (
      <div className="max-w-[1200px] mx-auto">
        <div className="mb-8">
          <h1 className="text-[22px] font-medium text-[var(--color-dark)] m-0">
            {editingItem ? 'Edit Product' : 'New Product'}
          </h1>
          <p className="text-[13px] text-[var(--color-muted)] mt-1">
            {editingItem ? `Updating ${editingItem.name}` : 'Add a new product to your shop catalogue'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2">
            <ProductForm 
              initialData={editingItem} 
              onSuccess={() => { setShowForm(false); setEditingItem(null); loadItems(); }} 
            />
          </div>
          <div className="lg:col-span-1">
            {editingItem && (
              <RevenuePanel 
                entityType="product" 
                entityId={editingItem.id} 
                entityName={editingItem.name} 
              />
            )}
            {!editingItem && (
              <Card className="p-6 text-center border-dashed">
                <PackageSearch size={32} className="text-[var(--color-pale)] mx-auto mb-4" />
                <p className="text-[13px] text-[var(--color-muted)] italic">
                  Revenue data will appear once the product is created.
                </p>
              </Card>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto">
      <ActionBar
        title="Shop"
        description="Manage products, variants, pricing and inventory."
        search={{ value: search, onChange: setSearch, placeholder: 'Search products...' }}
        actions={
          <Button variant="primary" onClick={() => { setEditingItem(null); setShowForm(true); }} icon={<Plus size={16} />}>
            Add Product
          </Button>
        }
        filters={
          <RadioPillGroup 
            options={CATEGORIES.map(c => ({ label: c.charAt(0).toUpperCase() + c.slice(1), value: c }))} 
            value={catFilter} 
            onChange={setCatFilter} 
          />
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
              data={filteredItems}
              columns={columns}
              keyExtractor={(item) => item.id}
              emptyStateIcon={<PackageSearch size={40} className="text-[var(--color-pale)]" />}
              emptyStateMessage={items.length === 0 ? "No products found. Start by adding one." : "No products match your filters."}
            />
          )}
        </Card>
      </div>
    </div>
  );
}