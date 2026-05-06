'use client';

import { useEffect, useMemo, useState } from 'react';
import { 
  LayoutGrid, 
  Plus, 
  Pencil, 
  Trash2, 
  TrendingUp, 
  Calendar,
  Save,
  Check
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
  FormField,
  RadioPillGroup,
  ToggleSwitch 
} from '@/components/admin/ui';
import ClassForm from '@/components/admin/ClassForm';
import { RevenuePanel } from '@/components/admin/ui/RevenuePanel';
import { getClassesSummaryRevenue } from '@/lib/admin/actions/revenue';
import { YogaClass, PricingPlan } from '@/types/firestore';

const TAB_OPTIONS = [
  { label: 'Schedule', value: 'classes' },
  { label: 'Pricing Plans', value: 'plans' }
];

export default function AdminClassesPage() {
  const { showToast } = useAdminToast();
  const [activeTab, setActiveTab] = useState<'classes' | 'plans'>('classes');
  
  const [items, setItems] = useState<YogaClass[]>([]);
  const [revenue, setRevenue] = useState<Record<string, { sold: number, revenue: number }>>({});
  const [loading, setLoading] = useState(false);
  const [editingItem, setEditingItem] = useState<YogaClass | null>(null);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PricingPlan | null>(null);
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planHighlight, setPlanHighlight] = useState(false);

  async function loadItems() {
    setLoading(true);
    try {
      const [res, rev] = await Promise.all([
        fetch('/api/admin/classes').then(r => r.json()),
        getClassesSummaryRevenue()
      ]);
      setItems(res.items ?? []);
      setRevenue(rev);
    } catch (err) {
      showToast('Failed to load classes', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function loadPlans() {
    setPlansLoading(true);
    try {
      const res = await fetch('/api/admin/pricing-plans').then(r => r.json());
      setPlans(res.items ?? []);
    } catch (err) {
      showToast('Failed to load plans', 'error');
    } finally {
      setPlansLoading(false);
    }
  }

  useEffect(() => { 
    loadItems();
    loadPlans();
  }, []);

  useEffect(() => {
    if (editingPlan) {
      setPlanHighlight(editingPlan.isHighlighted);
    } else {
      setPlanHighlight(false);
    }
  }, [editingPlan]);

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase();
    return items.filter((item) => {
      return !q || item.name?.toLowerCase().includes(q);
    });
  }, [items, search]);

  async function handleDelete(id: string) {
    if (!window.confirm('Permanently delete this class?')) return;
    try {
      const res = await fetch(`/api/admin/classes?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      showToast('Class deleted', 'success');
      loadItems();
    } catch (err) {
      showToast('Delete failed', 'error');
    }
  }

  async function handlePlanSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingPlan(true);
    const fd = new FormData(e.currentTarget);
    const payload = {
      name: fd.get('name'),
      price: Number(fd.get('price')),
      period: fd.get('period'),
      order: Number(fd.get('order')),
      isHighlighted: planHighlight,
      features: (fd.get('features') as string).split('\n').filter(Boolean),
    };

    try {
      const res = await fetch('/api/admin/pricing-plans', {
        method: editingPlan ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingPlan ? { id: editingPlan.id, ...payload } : payload),
      });
      if (!res.ok) throw new Error('Save failed');
      showToast(editingPlan ? 'Plan updated' : 'Plan created', 'success');
      setShowPlanForm(false);
      setEditingPlan(null);
      loadPlans();
    } catch (err) {
      showToast('Save failed', 'error');
    } finally {
      setSavingPlan(false);
    }
  }

  async function handleDeletePlan(id: string) {
    if (!window.confirm('Delete this plan?')) return;
    try {
      const res = await fetch(`/api/admin/pricing-plans?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      showToast('Plan deleted', 'success');
      loadPlans();
    } catch (err) {
      showToast('Delete failed', 'error');
    }
  }

  if (showForm) {
    return (
      <div className="max-w-[1200px] mx-auto">
        <div className="mb-8">
          <h1 className="text-[22px] font-medium text-[var(--color-dark)] m-0">
            {editingItem ? 'Edit Class' : 'New Class'}
          </h1>
          <p className="text-[13px] text-[var(--color-muted)] mt-1">
            {editingItem ? `Updating ${editingItem.name}` : 'Add a new class to the schedule'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2">
            <ClassForm 
              initialData={editingItem} 
              onSuccess={() => { setShowForm(false); setEditingItem(null); loadItems(); }} 
            />
          </div>
          <div className="lg:col-span-1">
            {editingItem && (
              <RevenuePanel 
                entityType="class" 
                entityId={editingItem.id} 
                entityName={editingItem.name} 
              />
            )}
            {!editingItem && (
              <Card className="p-6 text-center border-dashed">
                <Calendar size={32} className="text-[var(--color-pale)] mx-auto mb-4" />
                <p className="text-[13px] text-[var(--color-muted)] italic">
                  Revenue data will appear once the class is active.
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
        title="Classes & Pricing"
        description="Manage your class schedules and pricing plans."
        search={activeTab === 'classes' ? { value: search, onChange: setSearch, placeholder: 'Search classes...' } : undefined}
        actions={
          <Button 
            variant="primary" 
            icon={<Plus size={16} />} 
            onClick={activeTab === 'classes' ? () => { setEditingItem(null); setShowForm(true); } : () => { setEditingPlan(null); setShowPlanForm(true); }}
          >
            {activeTab === 'classes' ? 'Add Class' : 'Add Plan'}
          </Button>
        }
      />

      <div className="mt-6">
        <RadioPillGroup 
          options={TAB_OPTIONS} 
          value={activeTab} 
          onChange={(val) => setActiveTab(val as 'classes' | 'plans')} 
        />
      </div>

      <div className="mt-8">
        {activeTab === 'classes' ? (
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
                    header: 'Class',
                    accessor: (item: YogaClass) => (
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-[var(--color-light-cream)] border border-[var(--color-pale)] overflow-hidden flex-shrink-0">
                          {item.image ? (
                            <img src={normalizeImageUrl(item.image)} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[var(--color-tan)]">
                              <LayoutGrid size={20} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[var(--color-dark)] truncate">{item.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] uppercase font-bold text-[var(--color-tan)] bg-[var(--color-light-cream)] px-1.5 py-0.5 rounded">
                              Yoga
                            </span>
                            <span className="text-[11px] text-[var(--color-muted)]">{item.schedule}</span>
                          </div>
                        </div>
                      </div>
                    )
                  },
                  {
                    header: 'Performance',
                    accessor: (item: YogaClass) => {
                      const rev = revenue[item.id] || { sold: 0, revenue: 0 };
                      return (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-dark)]">
                            <TrendingUp size={12} className="text-[var(--color-tan)]" />
                            KES {rev.revenue.toLocaleString()}
                          </div>
                          <div className="text-[11px] text-[var(--color-muted)]">
                            {rev.sold} attendees
                          </div>
                        </div>
                      );
                    },
                    hideOnMobile: true,
                  },
                  {
                    header: 'Status',
                    accessor: (item: YogaClass) => <StatusBadge status={item.isActive ? 'Active' : 'Inactive'} />
                  },
                  {
                    header: '',
                    accessor: (item: YogaClass) => (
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
        ) : (
          <div className="space-y-8">
            {showPlanForm && (
              <Card className="p-8 animate-in fade-in slide-in-from-top-4 duration-300">
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-[18px] font-medium text-[var(--color-dark)] m-0">
                    {editingPlan ? 'Edit Pricing Plan' : 'New Pricing Plan'}
                  </h3>
                  <Button variant="ghost" onClick={() => setShowPlanForm(false)}>Cancel</Button>
                </div>
                <form onSubmit={handlePlanSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField label="Plan Name" name="name" required defaultValue={editingPlan?.name} placeholder="Monthly Pass" />
                    <FormField label="Price (KES)" name="price" type="number" required defaultValue={editingPlan?.price} placeholder="5000" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <FormField label="Period" name="period" defaultValue={editingPlan?.period} placeholder="per month" />
                    <FormField label="Sort Order" name="order" type="number" defaultValue={editingPlan?.order || 0} />
                    <div className="flex items-center pt-8">
                      <ToggleSwitch 
                        checked={planHighlight} 
                        onChange={setPlanHighlight} 
                        label="Highlight as Popular" 
                      />
                    </div>
                  </div>
                  <FormField 
                    as="textarea" 
                    label="Features (one per line)" 
                    name="features" 
                    rows={5} 
                    defaultValue={editingPlan?.features?.join('\n')}
                    placeholder="Unlimited Yoga&#10;Free Water&#10;Access to all locations"
                  />
                  <div className="flex justify-end gap-4 border-t border-[var(--color-pale)] pt-6">
                    <Button variant="primary" type="submit" loading={savingPlan} icon={<Save size={18} />}>
                      {editingPlan ? 'Save Changes' : 'Create Plan'}
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {plansLoading ? (
                <Skeleton height={200} className="w-full rounded-3xl" />
              ) : plans.map((plan) => (
                <Card key={plan.id} className={`p-8 relative ${plan.isHighlighted ? 'border-2 border-[var(--color-tan)] shadow-xl shadow-tan/5' : ''}`}>
                  {plan.isHighlighted && (
                    <span className="absolute top-4 right-4 bg-[var(--color-tan)] text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-widest">
                      Popular
                    </span>
                  )}
                  <h4 className="text-[20px] font-bold text-[var(--color-dark)] m-0">{plan.name}</h4>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-[28px] font-black text-[var(--color-dark)]">KES {plan.price.toLocaleString()}</span>
                    <span className="text-[13px] text-[var(--color-muted)]">{plan.period}</span>
                  </div>
                  <div className="mt-6 space-y-3">
                    {plan.features?.map((f: string, i: number) => (
                      <div key={i} className="flex items-start gap-2 text-[13px] text-[var(--color-muted)]">
                        <Check size={14} className="text-[var(--color-tan)] mt-0.5 flex-shrink-0" />
                        {f}
                      </div>
                    ))}
                  </div>
                  <div className="mt-8 flex gap-3 border-t border-[var(--color-pale)] pt-6">
                    <button 
                      onClick={() => { setEditingPlan(plan); setShowPlanForm(true); }} 
                      className="flex-1 h-10 flex items-center justify-center rounded-lg border border-[var(--color-pale)] text-[var(--color-dark)] hover:bg-[var(--color-light-cream)] transition-all font-medium text-[13px]"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => handleDeletePlan(plan.id)} 
                      className="w-12 h-10 flex items-center justify-center rounded-lg border border-[var(--color-alert)] text-[var(--color-alert)] hover:bg-red-50 transition-all"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
