'use client';

import Link from 'next/link';
import { ReactNode, useState, useEffect, useCallback, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import '@/app/admin/admin.css';
import {
  LayoutDashboard,
  Home,
  FileText,
  Image as ImageIcon,
  Settings2,
  ShoppingBag,
  Dumbbell,
  CalendarDays,
  CreditCard,
  Mail,
  ChevronRight,
  Menu,
  X,
  ExternalLink,
  LogOut,
  Bell,
  Settings,
  HelpCircle,
} from 'lucide-react';
import {
  NAV_STATE_KEY,
  DEFAULT_NAV_STATE,
  SESSION_TIMEOUT_MS,
  SESSION_WARN_MS,
} from '@/lib/admin/constants';

// ─── Navigation Tree ──────────────────────────────────────────

interface NavChild {
  label: string;
  href: string;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  children?: NavChild[];
}

interface NavGroup {
  label: string;
  key: 'content' | 'commerce' | 'engagement';
  items: NavItem[];
}

const STANDALONE_TOP: NavItem[] = [
  { label: 'Overview', href: '/admin/dashboard', icon: LayoutDashboard },
];

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'CONTENT',
    key: 'content',
    items: [
      {
        label: 'Settings & Media',
        href: '/admin/media',
        icon: Settings2,
        children: [
          { label: 'Home Page Assets', href: '/admin/media?tab=home' },
          { label: 'Classes Page Assets', href: '/admin/media?tab=classes' },
          { label: 'Announcement Bar', href: '/admin/media?tab=announcement' },
        ],
      },
      {
        label: 'Blog',
        href: '/admin/blog',
        icon: FileText,
      },
      {
        label: 'Gallery',
        href: '/admin/gallery',
        icon: ImageIcon,
      },
      {
        label: 'F.A.Q.',
        href: '/admin/faq',
        icon: HelpCircle,
      },
    ],
  },
  {
    label: 'COMMERCE',
    key: 'commerce',
    items: [
      {
        label: 'Shop',
        href: '/admin/shop',
        icon: ShoppingBag,
      },
      {
        label: 'Classes',
        href: '/admin/classes',
        icon: Dumbbell,
      },
      {
        label: 'Events',
        href: '/admin/events',
        icon: CalendarDays,
      },
      {
        label: 'Payments',
        href: '/admin/payments/tickets',
        icon: CreditCard,
        children: [
          { label: 'Tickets', href: '/admin/payments/tickets' },
          { label: 'Merchandise', href: '/admin/payments/merchandise' },
          { label: 'Classes', href: '/admin/payments/classes' },
        ],
      },
    ],
  },
  {
    label: 'ENGAGEMENT',
    key: 'engagement',
    items: [
      {
        label: 'Contacted',
        href: '/admin/contacted',
        icon: Mail, // We can reuse Mail or maybe another icon like MessageSquare
      },
      {
        label: 'Newsletter',
        href: '/admin/newsletter',
        icon: Mail,
      },
    ],
  },
];

const STANDALONE_BOTTOM: NavItem[] = [];

// ─── Breadcrumb ───────────────────────────────────────────────

function getBreadcrumb(pathname: string): { group: string; page: string } {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (pathname.startsWith(item.href.split('?')[0] ?? '')) {
        return { group: group.label, page: item.label };
      }
    }
  }
  if (pathname.startsWith('/admin/settings')) {
    return { group: '', page: 'Settings' };
  }
  return { group: '', page: 'Overview' };
}

// ─── Component ────────────────────────────────────────────────

export default function AdminShellClient({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Group collapse state
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({
    content: !DEFAULT_NAV_STATE.content,
    commerce: !DEFAULT_NAV_STATE.commerce,
    engagement: !DEFAULT_NAV_STATE.engagement,
  });

  // Hydrate local storage state on client mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(NAV_STATE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Record<string, boolean>;
        setCollapsed({
          content: !parsed.content,
          commerce: !parsed.commerce,
          engagement: !parsed.engagement,
        });
      }
    } catch { /* use defaults */ }
  }, []);

  // Item expand state — auto-expand active parent
  const [expandedItems, setExpandedItems] = useState<Set<string>>(() => {
    const set = new Set<string>();
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        const baseHref = item.href.split('?')[0] ?? '';
        if (pathname.startsWith(baseHref)) {
          set.add(item.href);
        }
      }
    }
    return set;
  });

  // Persist collapse state
  useEffect(() => {
    try {
      localStorage.setItem(
        NAV_STATE_KEY,
        JSON.stringify({
          content: !collapsed.content,
          commerce: !collapsed.commerce,
          engagement: !collapsed.engagement,
        })
      );
    } catch { /* ignore */ }
  }, [collapsed]);

  // Auto-expand active group/item on route change
  useEffect(() => {
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        const baseHref = item.href.split('?')[0] ?? '';
        if (pathname.startsWith(baseHref)) {
          setCollapsed((prev) => ({ ...prev, [group.key]: false }));
          setExpandedItems((prev) => new Set(prev).add(item.href));
        }
      }
    }
  }, [pathname]);

  // Close mobile on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Lock body scroll on mobile
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  // Session timeout
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    let warnId: ReturnType<typeof setTimeout>;

    const resetTimers = () => {
      clearTimeout(timeoutId);
      clearTimeout(warnId);
      warnId = setTimeout(() => {
        // Could show a modal here; for now just log
      }, SESSION_TIMEOUT_MS - SESSION_WARN_MS);
      timeoutId = setTimeout(async () => {
        await fetch('/api/admin/session', { method: 'DELETE' });
        router.replace('/admin');
      }, SESSION_TIMEOUT_MS);
    };

    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((e) => window.addEventListener(e, resetTimers, { passive: true }));
    resetTimers();

    return () => {
      clearTimeout(timeoutId);
      clearTimeout(warnId);
      events.forEach((e) => window.removeEventListener(e, resetTimers));
    };
  }, [router]);

  const toggleGroup = useCallback((key: string) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const toggleItem = useCallback((href: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(href)) next.delete(href);
      else next.add(href);
      return next;
    });
  }, []);

  const isActive = useCallback(
    (href: string) => {
      const base = href.split('?')[0] ?? '';
      return pathname === base || pathname.startsWith(base + '/');
    },
    [pathname]
  );

  const isExactActive = useCallback(
    (href: string) => {
      // For items with query params, match pathname + search
      if (href.includes('?')) {
        return typeof window !== 'undefined' && window.location.pathname + window.location.search === href;
      }
      return pathname === href;
    },
    [pathname]
  );

  async function signOut() {
    await fetch('/api/admin/session', { method: 'DELETE' });
    router.replace('/admin');
  }

  const breadcrumb = useMemo(() => getBreadcrumb(pathname), [pathname]);

  // ── Render ────────────────────────────────────────────────

  function renderNavItem(item: NavItem) {
    const active = isActive(item.href);
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.has(item.href);
    const Icon = item.icon;

    return (
      <div key={item.href}>
        {hasChildren ? (
          <button
            className={`nav-item nav-parent${active ? ' active' : ''}`}
            onClick={() => toggleItem(item.href)}
            aria-expanded={isExpanded}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Icon size={18} className="nav-icon" />
              <span>{item.label}</span>
            </span>
            <ChevronRight
              size={14}
              className={`nav-chevron${isExpanded ? ' expanded' : ''}`}
            />
          </button>
        ) : (
          <Link
            href={item.href}
            className={`nav-item${active ? ' active' : ''}`}
          >
            <Icon size={18} className="nav-icon" />
            <span>{item.label}</span>
          </Link>
        )}

        {hasChildren && (
          <div className={`nav-children${isExpanded ? ' expanded' : ' collapsed'}`}>
            {item.children?.map((child) => (
              <Link
                key={child.href}
                href={child.href}
                className={`nav-child${isExactActive(child.href) ? ' active' : ''}`}
              >
                <span>{child.label}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="admin-shell">
      {/* Skip to content */}
      <a href="#admin-main-content" className="skip-link">
        Skip to content
      </a>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="admin-drawer-overlay"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`admin-sidebar${mobileOpen ? ' mobile-open' : ''}`}
        aria-label="Admin Navigation"
        role="navigation"
      >
        {/* Wordmark */}
        <div className="admin-wordmark">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h1>YIPN</h1>
            <button
              className="icon-btn icon-btn-default"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              style={{ display: 'none' }}
              data-mobile-close
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Notification Bell */}
        <div style={{ padding: '0 16px 8px', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            className="icon-btn icon-btn-default"
            aria-label="Notifications"
            style={{ position: 'relative' }}
          >
            <Bell size={20} style={{ color: 'var(--color-tan)' }} />
          </button>
        </div>

        {/* Main Nav */}
        <nav style={{ flex: 1, overflowY: 'auto', paddingBottom: 8 }} className="hide-scrollbar">
          {/* Overview */}
          {STANDALONE_TOP.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item${isActive(item.href) ? ' active' : ''}`}
              >
                <Icon size={18} className="nav-icon" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {/* Nav Groups */}
          {NAV_GROUPS.map((group) => (
            <div key={group.key}>
              <div 
                className="nav-group-label" 
                onClick={() => toggleGroup(group.key)}
                style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                title={`Click to toggle ${group.label}`}
              >
                {group.label}
                <ChevronRight 
                  size={14} 
                  className={`nav-chevron${collapsed[group.key] ? '' : ' expanded'}`} 
                  style={{ transition: 'transform 0.2s', transform: collapsed[group.key] ? 'rotate(0deg)' : 'rotate(90deg)' }}
                />
              </div>
              <div className={`nav-children${collapsed[group.key] ? ' collapsed' : ' expanded'}`}>
                {group.items.map(renderNavItem)}
              </div>
            </div>
          ))}

          {/* Divider + Settings */}
          <div className="sidebar-divider" />
          {STANDALONE_BOTTOM.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item${isActive(item.href) ? ' active' : ''}`}
              >
                <Icon size={18} className="nav-icon" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="sidebar-footer">
          <div className="admin-profile-card">
            <div className="admin-avatar">A</div>
            <div>
              <p className="admin-profile-name">Admin</p>
              <p className="admin-profile-role">Super User</p>
            </div>
          </div>
          <Link
            href="/"
            target="_blank"
            rel="noreferrer"
            className="sidebar-live-link"
          >
            <span>Live Site</span>
            <ExternalLink size={12} />
          </Link>
          <button
            onClick={signOut}
            className="sidebar-signout"
            aria-label="Sign out"
          >
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-main">
        {/* Top Bar */}
        <header className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              className="icon-btn icon-btn-default"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              style={{ display: 'none' }}
              data-mobile-menu
            >
              <Menu size={22} />
            </button>
            <div className="admin-breadcrumb">
              {breadcrumb.group && (
                <>
                  <span className="admin-breadcrumb-group">{breadcrumb.group}</span>
                  <span className="admin-breadcrumb-sep">›</span>
                </>
              )}
              <span className="admin-breadcrumb-page">{breadcrumb.page}</span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main id="admin-main-content" className="admin-content">
          {children}
        </main>
      </div>

      {/* Mobile menu button styles — show only on mobile */}
      <style>{`
        @media (max-width: 639px) {
          [data-mobile-menu] { display: inline-flex !important; }
          [data-mobile-close] { display: inline-flex !important; }
        }
      `}</style>
    </div>
  );
}
