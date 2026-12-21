import {
  ArrowLeft,
  Eye,
  Glasses,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStudio } from '../context/StudioContext';
import { STUDIO_CONTACT, formatINR } from '../data/seed';
import type { AppointmentStatus } from '../types';
import { AddFrameModal } from './AddFrameModal';
import { WalkInModal } from './WalkInModal';

type AdminTab = 'overview' | 'appointments' | 'inventory' | 'inquiries';

interface AdminViewProps {
  onOpenStorefront: () => void;
}

const NAV_ITEMS: { id: AdminTab; label: string; heading: string; icon: typeof LayoutDashboard }[] =
  [
    { id: 'overview', label: 'Overview', heading: 'Studio Overview', icon: LayoutDashboard },
    { id: 'appointments', label: 'Eye-Test Queue', heading: 'Eye-Test Queue', icon: Eye },
    { id: 'inventory', label: 'Frame Inventory', heading: 'Frame Inventory', icon: Glasses },
    { id: 'inquiries', label: 'WhatsApp Leads', heading: 'WhatsApp Leads', icon: MessageCircle },
  ];

function getStatusPillClasses(status: AppointmentStatus): string {
  if (status === 'Completed') {
    return 'bg-success text-on-success';
  }
  if (status === 'Checked In') {
    return 'bg-primary text-on-primary';
  }
  return 'border border-outline-variant bg-surface-container text-on-surface';
}

export function AdminView({ onOpenStorefront }: AdminViewProps) {
  const {
    user,
    authReady,
    isAdmin,
    adminCheckPending,
    authError,
    signInAsAdmin,
    signOutAdmin,
    frames,
    framesLoading,
    appointments,
    appointmentsLoading,
    leads,
    leadsLoading,
    adjustFrameStock,
    removeFrame,
    cycleAppointmentStatus,
    removeAppointment,
    toggleLeadStatus,
    seedSignatureCatalog,
    seedSampleQueueAndLeads,
  } = useStudio();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [addFrameOpen, setAddFrameOpen] = useState(false);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [inventorySearch, setInventorySearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AppointmentStatus>('All');
  const [seedingCatalog, setSeedingCatalog] = useState(false);
  const [seedingSamples, setSeedingSamples] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const activeMeta = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  const metrics = useMemo(() => {
    const totalStock = frames.reduce((sum, f) => sum + f.stock, 0);
    const lowStockCount = frames.filter((f) => f.stock <= 2).length;
    const awaitingCount = leads.filter((l) => l.status === 'Awaiting Reply').length;
    return { totalStock, lowStockCount, awaitingCount };
  }, [frames, leads]);

  const filteredAppointments = useMemo(() => {
    if (statusFilter === 'All') return appointments;
    return appointments.filter((a) => a.status === statusFilter);
  }, [appointments, statusFilter]);

  const filteredFrames = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    if (!q) return frames;
    return frames.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.sku.toLowerCase().includes(q) ||
        f.categoryLabel.toLowerCase().includes(q) ||
        f.materialSubtitle.toLowerCase().includes(q)
    );
  }, [frames, inventorySearch]);

  // --- Auth & RBAC Protection Gate ---
  if (!authReady || adminCheckPending) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
        <div className="border border-outline-variant bg-surface-container-low px-8 py-10 text-center flex flex-col gap-2">
          <span className="font-display text-headline-lg text-on-surface">AINAK</span>
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Verifying Studio Credentials...
          </span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-outline-variant bg-surface-container-low p-8 sm:p-10 flex flex-col items-center text-center gap-6">
          <div className="flex flex-col items-center gap-2">
            <span className="font-display text-headline-lg text-on-surface leading-none">
              AINAK
            </span>
            <span className="font-label text-label-sm uppercase text-primary">
              Atelier Backend · Authorized Personnel Only
            </span>
          </div>

          <div className="w-11 h-11 rounded-full border border-outline-variant bg-surface flex items-center justify-center">
            <Lock className="w-4 h-4 text-primary" aria-hidden="true" />
          </div>

          <p className="font-body text-body-sm text-on-surface-variant">
            Sign in with an authorized AINAK studio Google account to manage frame inventory,
            private eye-test bookings, and WhatsApp inquiries.
          </p>

          {authError && (
            <p role="alert" className="font-body text-body-sm text-error">
              {authError}
            </p>
          )}

          <div className="flex flex-col gap-3 w-full">
            <button
              type="button"
              onClick={() => void signInAsAdmin()}
              className="w-full rounded-full bg-primary text-on-primary px-6 py-3 font-label text-label-lg hover:bg-secondary transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
            <button
              type="button"
              onClick={onOpenStorefront}
              className="w-full rounded-full border border-outline text-on-surface px-6 py-2.5 font-label text-label-sm uppercase hover:bg-surface-container transition-colors cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-outline-variant bg-surface-container-low p-8 sm:p-10 flex flex-col items-center text-center gap-5">
          <span className="font-display text-headline-lg text-on-surface leading-none">
            AINAK
          </span>
          <h1 className="font-headline text-headline-md text-on-surface">Access Restricted</h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Signed in as <strong className="text-on-surface">{user.email}</strong>. This account
            does not have permission to access the AINAK Store Admin backend.
          </p>
          <div className="flex flex-col gap-3 w-full pt-2">
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="w-full rounded-full bg-primary text-on-primary px-6 py-2.5 font-label text-label-lg hover:bg-secondary transition-colors cursor-pointer"
            >
              Sign Out &amp; Switch Account
            </button>
            <button
              type="button"
              onClick={onOpenStorefront}
              className="w-full rounded-full border border-outline text-on-surface px-6 py-2.5 font-label text-label-sm uppercase hover:bg-surface-container transition-colors cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  const showAppointments = activeTab === 'overview' || activeTab === 'appointments';
  const showInventory = activeTab === 'overview' || activeTab === 'inventory';
  const showInquiries = activeTab === 'overview' || activeTab === 'inquiries';

  const handleSeedCatalog = async () => {
    setSeedingCatalog(true);
    setActionError(null);
    try {
      await seedSignatureCatalog();
    } catch {
      setActionError('Unable to publish signature frames right now.');
    } finally {
      setSeedingCatalog(false);
    }
  };

  const handleSeedSamples = async () => {
    setSeedingSamples(true);
    setActionError(null);
    try {
      await seedSampleQueueAndLeads();
    } catch {
      setActionError('Unable to load sample appointments and leads right now.');
    } finally {
      setSeedingSamples(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface">
      {/* Persistent Studio Admin Sidebar */}
      <aside className="lg:w-64 lg:min-h-screen bg-surface-container-low border-b lg:border-b-0 lg:border-r border-outline-variant flex flex-col justify-between p-6 shrink-0">
        <div className="flex flex-col gap-6 lg:gap-8">
          {/* Brand Anchor */}
          <div className="flex items-center justify-between lg:block pb-4 border-b border-outline-variant">
            <div>
              <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface block leading-none">
                AINAK
              </span>
              <span className="font-label text-label-sm uppercase text-primary block mt-1">
                Atelier Backend · Vidisha
              </span>
            </div>

            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-full border border-outline px-3 py-1.5 font-label text-label-sm uppercase text-on-surface hover:bg-surface-container cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>

          {/* Primary Admin Navigation */}
          <nav
            aria-label="Admin sections"
            className="flex flex-row lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0"
          >
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isCurrent = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-full text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isCurrent
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-lg">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Studio Status Footer */}
        <div className="hidden lg:flex flex-col gap-3 pt-6 border-t border-outline-variant">
          <button
            type="button"
            onClick={onOpenStorefront}
            className="flex items-center gap-2 font-label text-label-sm uppercase text-primary hover:text-secondary transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>View Storefront</span>
          </button>

          <div className="flex flex-col gap-1 pt-2 border-t border-outline-variant">
            <span className="font-label text-label-sm uppercase text-on-surface">
              Gandhi Chowk Open
            </span>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {STUDIO_CONTACT.hours}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {STUDIO_CONTACT.phoneDisplay}
            </span>
          </div>

          <div className="pt-2 border-t border-outline-variant flex flex-col gap-2">
            <span className="font-body text-body-sm text-on-surface-variant truncate" title={user.email ?? ''}>
              {user.email}
            </span>
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="inline-flex items-center gap-1.5 font-label text-label-sm uppercase text-on-surface hover:text-error transition-colors cursor-pointer w-fit"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Admin Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="bg-surface border-b border-outline-variant px-4 md:px-10 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-label text-label-sm uppercase text-primary block mb-1">
                Laxmi Complex · Studio Operations
              </span>
              <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface">
                {activeMeta.heading}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setWalkInOpen(true)}
                className="inline-flex items-center justify-center rounded-full border border-outline bg-transparent text-on-surface px-5 py-2.5 transition-colors hover:bg-surface-container-low whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="font-label text-label-lg">Add Walk-In Test</span>
              </button>

              <button
                type="button"
                onClick={() => setAddFrameOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary text-on-primary px-5 py-2.5 transition-colors hover:bg-secondary whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span className="font-label text-label-lg">Add New Frame</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-10 flex flex-col gap-8 max-w-7xl w-full">
          {actionError && (
            <div
              role="alert"
              className="border border-error bg-surface-container-low px-4 py-3 text-error font-body text-body-sm"
            >
              {actionError}
            </div>
          )}

          {/* Glanceable Top Metrics (3 focused hairline cards) */}
          <section
            aria-label="Today's studio metrics"
            className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch"
          >
            <article className="bg-surface-container-low border border-outline-variant p-6 flex flex-col justify-between gap-2">
              <span className="font-label text-label-sm uppercase text-on-surface-variant">
                Today&apos;s Eye Tests
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tabular-nums">
                  {appointmentsLoading ? '—' : appointments.length}
                </span>
                <span className="font-body text-body-sm text-success">Digital Refraction</span>
              </div>
            </article>

            <article className="bg-surface-container-low border border-outline-variant p-6 flex flex-col justify-between gap-2">
              <span className="font-label text-label-sm uppercase text-on-surface-variant">
                Curated Stock Count
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tabular-nums">
                  {framesLoading ? '—' : metrics.totalStock}
                </span>
                {!framesLoading && metrics.lowStockCount > 0 ? (
                  <span className="inline-flex items-center rounded-full bg-warning text-on-warning px-2.5 py-0.5 font-label text-label-sm uppercase tabular-nums">
                    {metrics.lowStockCount} Low Stock
                  </span>
                ) : (
                  <span className="font-body text-body-sm text-success">
                    {frames.length === 0 ? 'Catalog Empty' : 'Healthy Stock'}
                  </span>
                )}
              </div>
            </article>

            <article className="bg-surface-container-low border border-outline-variant p-6 flex flex-col justify-between gap-2">
              <span className="font-label text-label-sm uppercase text-on-surface-variant">
                WhatsApp Concierge
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tabular-nums">
                  {leadsLoading ? '—' : leads.length}
                </span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {metrics.awaitingCount} Awaiting Reply
                </span>
              </div>
            </article>
          </section>

          {/* Panel 1: Eye-Test Appointments Queue */}
          {showAppointments && (
            <section className="bg-surface border border-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-outline-variant bg-surface-container-low">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Eye-Test Queue — Today
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Click any status pill to advance patron from Pending to Checked In or
                    Completed.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!appointmentsLoading && appointments.length === 0 && (
                    <button
                      type="button"
                      disabled={seedingSamples}
                      onClick={() => void handleSeedSamples()}
                      className="rounded-full border border-outline px-3 py-1 font-label text-label-sm uppercase text-on-surface hover:bg-surface-container cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {seedingSamples ? 'Loading...' : 'Load Sample Queue & Leads'}
                    </button>
                  )}

                  {activeTab === 'appointments' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['All', 'Pending', 'Checked In', 'Completed'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={`rounded-full px-3 py-1 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap ${
                            statusFilter === status
                              ? 'bg-primary text-on-primary'
                              : 'border border-outline-variant text-on-surface hover:bg-surface-container'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface">
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Slot
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Patron
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Service
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Phone
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant text-right">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {appointmentsLoading ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 px-6 text-center font-body text-body-sm text-on-surface-variant"
                        >
                          Loading live eye-test queue...
                        </td>
                      </tr>
                    ) : filteredAppointments.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 px-6 text-center font-body text-body-sm text-on-surface-variant"
                        >
                          No eye-test appointments yet. Storefront bookings and walk-ins appear
                          here live.
                        </td>
                      </tr>
                    ) : (
                      filteredAppointments.map((appt) => (
                        <tr key={appt.id} className="hover:bg-surface-container-low/60">
                          <td className="py-3.5 px-6 font-body text-body-sm text-on-surface tabular-nums whitespace-nowrap">
                            {appt.slot}
                          </td>
                          <td className="py-3.5 px-6 font-body text-body-md text-on-surface whitespace-nowrap">
                            {appt.patronName}
                          </td>
                          <td className="py-3.5 px-6 font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                            {appt.service}
                          </td>
                          <td className="py-3.5 px-6 font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                            {appt.phone}
                          </td>
                          <td className="py-3.5 px-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActionError(null);
                                  void cycleAppointmentStatus(appt.id, appt.status).catch(() =>
                                    setActionError('Could not update appointment status.')
                                  );
                                }}
                                className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap ${getStatusPillClasses(
                                  appt.status
                                )}`}
                              >
                                {appt.status}
                              </button>
                              {activeTab === 'appointments' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionError(null);
                                    void removeAppointment(appt.id).catch(() =>
                                      setActionError('Could not remove appointment.')
                                    );
                                  }}
                                  aria-label={`Remove appointment for ${appt.patronName}`}
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-outline-variant text-on-surface-variant hover:text-error hover:border-error transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Panel 2: Frame Inventory Table */}
          {showInventory && (
            <section className="bg-surface border border-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-outline-variant bg-surface-container-low">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Frame Inventory &amp; Pricing
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Live Firestore catalog synced instantly with the storefront.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!framesLoading && frames.length === 0 && (
                    <button
                      type="button"
                      disabled={seedingCatalog}
                      onClick={() => void handleSeedCatalog()}
                      className="rounded-full bg-primary text-on-primary px-4 py-1.5 font-label text-label-sm uppercase hover:bg-secondary cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {seedingCatalog ? 'Publishing...' : 'Publish 6 Signature Frames'}
                    </button>
                  )}

                  {activeTab === 'inventory' && frames.length > 0 && (
                    <input
                      type="search"
                      value={inventorySearch}
                      onChange={(e) => setInventorySearch(e.target.value)}
                      placeholder="Search frame, SKU, material..."
                      aria-label="Search frame inventory"
                      className="w-full sm:w-64 bg-surface border border-outline-variant px-3 py-1.5 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface">
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Frame
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Category
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Price
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Stock
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant text-right">
                        Adjust
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {framesLoading ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 px-6 text-center font-body text-body-sm text-on-surface-variant"
                        >
                          Loading live frame inventory...
                        </td>
                      </tr>
                    ) : filteredFrames.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 px-6 text-center font-body text-body-sm text-on-surface-variant"
                        >
                          {frames.length === 0
                            ? 'Your Firestore catalog is empty. Click "Publish 6 Signature Frames" above or "Add New Frame" to begin.'
                            : 'No frames match your search.'}
                        </td>
                      </tr>
                    ) : (
                      filteredFrames.map((frame) => (
                        <tr key={frame.id} className="hover:bg-surface-container-low/60">
                          <td className="py-3.5 px-6">
                            <span className="font-body text-body-md text-on-surface block whitespace-nowrap">
                              {frame.name}
                            </span>
                            <span className="font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                              {frame.sku} · {frame.materialSubtitle}
                            </span>
                          </td>
                          <td className="py-3.5 px-6 font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                            {frame.categoryLabel}
                          </td>
                          <td className="py-3.5 px-6 font-body text-body-sm text-on-surface tabular-nums whitespace-nowrap">
                            {formatINR(frame.price)}
                          </td>
                          <td className="py-3.5 px-6 whitespace-nowrap">
                            <span
                              className={`font-body text-body-sm tabular-nums ${
                                frame.stock <= 2 ? 'text-warning font-medium' : 'text-on-surface'
                              }`}
                            >
                              {frame.stock}
                            </span>
                          </td>
                          <td className="py-3.5 px-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setActionError(null);
                                  void adjustFrameStock(frame.id, frame.stock, -1).catch(() =>
                                    setActionError('Could not adjust stock level.')
                                  );
                                }}
                                aria-label={`Decrease stock for ${frame.name}`}
                                className="w-7 h-7 rounded-full border border-outline-variant text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                              >
                                -
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActionError(null);
                                  void adjustFrameStock(frame.id, frame.stock, 1).catch(() =>
                                    setActionError('Could not adjust stock level.')
                                  );
                                }}
                                aria-label={`Increase stock for ${frame.name}`}
                                className="w-7 h-7 rounded-full border border-outline-variant text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                              >
                                +
                              </button>
                              {activeTab === 'inventory' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionError(null);
                                    void removeFrame(frame.id).catch(() =>
                                      setActionError('Could not remove frame from catalog.')
                                    );
                                  }}
                                  aria-label={`Remove ${frame.name} from catalog`}
                                  className="ml-1 inline-flex items-center justify-center w-7 h-7 rounded-full border border-outline-variant text-on-surface-variant hover:text-error hover:border-error transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Panel 3: WhatsApp Inquiries */}
          {showInquiries && (
            <section className="bg-surface border border-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-outline-variant bg-surface-container-low">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Recent WhatsApp Concierge Leads
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Direct frame inquiries routed live from the storefront.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-outline-variant">
                {leadsLoading ? (
                  <div className="px-6 py-8 text-center font-body text-body-sm text-on-surface-variant">
                    Loading live inquiries...
                  </div>
                ) : leads.length === 0 ? (
                  <div className="px-6 py-8 text-center font-body text-body-sm text-on-surface-variant">
                    No inquiries logged yet. Storefront WhatsApp requests and Studio Notes will
                    appear here live.
                  </div>
                ) : (
                  leads.map((lead) => (
                    <div
                      key={lead.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
                    >
                      <div className="min-w-0">
                        <span className="font-body text-body-md text-on-surface block">
                          {lead.patronName} · {lead.frameName} ({formatINR(lead.framePrice)})
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          &ldquo;{lead.message}&rdquo;
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setActionError(null);
                          void toggleLeadStatus(lead.id, lead.status).catch(() =>
                            setActionError('Could not update inquiry status.')
                          );
                        }}
                        className={`rounded-full px-4 py-1.5 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          lead.status === 'Replied'
                            ? 'bg-success text-on-success'
                            : 'border border-primary text-primary hover:bg-primary hover:text-on-primary'
                        }`}
                      >
                        {lead.status === 'Replied' ? 'Replied' : 'Mark Replied'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </main>
      </div>

      <AddFrameModal open={addFrameOpen} onClose={() => setAddFrameOpen(false)} />
      <WalkInModal open={walkInOpen} onClose={() => setWalkInOpen(false)} />
    </div>
  );
}
