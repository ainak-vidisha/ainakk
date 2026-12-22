import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Eye,
  Glasses,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStudio } from '../context/StudioContext';
import { STUDIO_CONTACT, STUDIO_LOGO_URL, formatINR } from '../data/seed';
import { formatBookingDate, getTodayLocalDateISO } from '../lib/validation';
import type {
  AppointmentStatus,
  CustomerVisit,
  EyeTestAppointment,
  FutureAppointmentStatus,
  PotentialCustomer,
  PotentialCustomerStatus,
  VisitStatus,
} from '../types';
import { AddFrameModal } from './AddFrameModal';
import { CompleteCheckupModal } from './CompleteCheckupModal';
import { VisitModal } from './VisitModal';
import { WalkInModal } from './WalkInModal';

type AdminTab =
  | 'overview'
  | 'appointments'
  | 'future'
  | 'customers'
  | 'visits'
  | 'inventory'
  | 'inquiries';

interface AdminViewProps {
  onOpenStorefront: () => void;
}

const NAV_ITEMS: { id: AdminTab; label: string; heading: string; icon: typeof LayoutDashboard }[] =
  [
    { id: 'overview', label: 'Overview', heading: 'Studio Overview', icon: LayoutDashboard },
    { id: 'appointments', label: 'Eye-Test Queue', heading: "Today's Eye-Test Queue", icon: Eye },
    {
      id: 'future',
      label: 'Future Checkups',
      heading: 'Future Checkups Scheduled',
      icon: CalendarClock,
    },
    { id: 'customers', label: 'Potential Customers', heading: 'Potential Customers', icon: Users },
    { id: 'visits', label: 'Customer Visits', heading: 'Customer Visits & Jobs', icon: ClipboardList },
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

function getFutureStatusPillClasses(status: FutureAppointmentStatus): string {
  if (status === 'Confirmed') {
    return 'bg-success text-on-success';
  }
  if (status === 'Cancelled') {
    return 'border border-error/50 bg-surface-container text-error';
  }
  return 'border border-outline-variant bg-surface-container text-on-surface';
}

function getCustomerStatusPillClasses(status: PotentialCustomerStatus): string {
  if (status === 'Converted') {
    return 'bg-success text-on-success';
  }
  if (status === 'Contacted') {
    return 'bg-primary text-on-primary';
  }
  return 'border border-outline-variant bg-surface-container text-on-surface';
}

function getVisitStatusPillClasses(status: VisitStatus): string {
  if (status === 'Delivered') {
    return 'bg-success text-on-success';
  }
  if (status === 'Ready for Pickup') {
    return 'bg-primary text-on-primary';
  }
  return 'border border-outline-variant bg-surface-container text-on-surface';
}

function buildFutureAppointmentWhatsAppHref(
  phone: string,
  patronName: string,
  dateIso: string,
  slot: string
): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const message = encodeURIComponent(
    `Hello ${patronName}, this is AINAK Vidisha confirming your eye-test booking on ${formatBookingDate(dateIso)} at ${slot}.`
  );
  return `https://wa.me/${normalized}?text=${message}`;
}

function buildPotentialCustomerWhatsAppHref(customer: PotentialCustomer): string {
  const digits = customer.phone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const rxSummary = [
    customer.rightEye ? `R: ${customer.rightEye}` : '',
    customer.leftEye ? `L: ${customer.leftEye}` : '',
  ]
    .filter(Boolean)
    .join(', ');
  const message = rxSummary
    ? `Hello ${customer.patronName}, thank you for completing your eye checkup at AINAK Vidisha! Your saved eye number is ${rxSummary}. Let us know if you would like to explore frames matching your prescription.`
    : `Hello ${customer.patronName}, thank you for visiting AINAK Vidisha for your eye checkup on ${formatBookingDate(customer.checkupDate)}! Let us know whenever you'd like to try frames in-store.`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

function buildVisitWhatsAppHref(visit: CustomerVisit): string {
  const digits = visit.phone.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const text =
    visit.status === 'Ready for Pickup'
      ? `Hello ${visit.customerName}, your eyewear (${visit.visitType}${visit.frameDetails ? ` - ${visit.frameDetails}` : ''}) is ready for pickup at AINAK Vidisha!`
      : `Hello ${visit.customerName}, this is AINAK Vidisha regarding your ${visit.visitType.toLowerCase()} record from ${formatBookingDate(visit.visitDate)}.`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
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
    futureAppointments,
    futureAppointmentsLoading,
    potentialCustomers,
    potentialCustomersLoading,
    visits,
    visitsLoading,
    leads,
    leadsLoading,
    adjustFrameStock,
    removeFrame,
    cycleAppointmentStatus,
    removeAppointment,
    cycleFutureAppointmentStatus,
    promoteFutureAppointmentToToday,
    removeFutureAppointment,
    cyclePotentialCustomerStatus,
    removePotentialCustomer,
    cycleVisitStatus,
    markVisitPaidFull,
    removeVisit,
    toggleLeadStatus,
    seedSignatureCatalog,
    seedSampleQueueAndLeads,
  } = useStudio();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [addFrameOpen, setAddFrameOpen] = useState(false);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [visitModalOpen, setVisitModalOpen] = useState(false);
  const [editingVisit, setEditingVisit] = useState<CustomerVisit | null>(null);
  const [checkupAppointment, setCheckupAppointment] = useState<EyeTestAppointment | null>(null);
  const [editingCustomerRx, setEditingCustomerRx] = useState<PotentialCustomer | null>(null);
  const [inventorySearch, setInventorySearch] = useState('');
  const [futureSearch, setFutureSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [visitSearch, setVisitSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AppointmentStatus>('All');
  const [futureStatusFilter, setFutureStatusFilter] = useState<'All' | FutureAppointmentStatus>('All');
  const [customerStatusFilter, setCustomerStatusFilter] = useState<'All' | PotentialCustomerStatus>('All');
  const [visitStatusFilter, setVisitStatusFilter] = useState<'All' | VisitStatus>('All');
  const [seedingCatalog, setSeedingCatalog] = useState(false);
  const [seedingSamples, setSeedingSamples] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const today = getTodayLocalDateISO();
  const activeMeta = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  const todayAppointments = useMemo(() => {
    return appointments.filter((a) => !a.appointmentDate || a.appointmentDate === today);
  }, [appointments, today]);

  const metrics = useMemo(() => {
    const totalStock = frames.reduce((sum, f) => sum + f.stock, 0);
    const lowStockCount = frames.filter((f) => f.stock <= 2).length;
    const awaitingCount = leads.filter((l) => l.status === 'Awaiting Reply').length;
    const confirmedFutureCount = futureAppointments.filter((c) => c.status === 'Confirmed').length;
    const dueTodayCount = futureAppointments.filter((c) => c.appointmentDate <= today).length;
    const newLeadsCount = potentialCustomers.filter((c) => c.status === 'New Lead').length;
    const activeVisitsCount = visits.filter((v) => v.status !== 'Delivered').length;
    const readyForPickupCount = visits.filter((v) => v.status === 'Ready for Pickup').length;
    return {
      totalStock,
      lowStockCount,
      awaitingCount,
      confirmedFutureCount,
      dueTodayCount,
      newLeadsCount,
      activeVisitsCount,
      readyForPickupCount,
    };
  }, [frames, leads, futureAppointments, potentialCustomers, visits, today]);

  const salesReport = useMemo(() => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
    const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6);
    const toISO = (dt: Date) =>
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const weekStartISO = toISO(weekStart);
    const weekEndISO = toISO(weekEnd);
    const monthPrefix = today.slice(0, 7);

    const makeBucket = () => ({ total: 0, advance: 0, due: 0, count: 0 });
    const day = makeBucket();
    const week = makeBucket();
    const month = makeBucket();

    for (const v of visits) {
      const total = Math.max(0, Number(v.amount) || 0);
      const advance = Math.min(total, Math.max(0, Number(v.advanceAmount ?? 0) || 0));
      const due = Math.max(0, total - advance);

      if (v.visitDate === today) {
        day.total += total;
        day.advance += advance;
        day.due += due;
        day.count += 1;
      }
      if (v.visitDate >= weekStartISO && v.visitDate <= weekEndISO) {
        week.total += total;
        week.advance += advance;
        week.due += due;
        week.count += 1;
      }
      if (v.visitDate.startsWith(monthPrefix)) {
        month.total += total;
        month.advance += advance;
        month.due += due;
        month.count += 1;
      }
    }

    return { day, week, month };
  }, [visits, today]);

  const filteredAppointments = useMemo(() => {
    if (statusFilter === 'All') return todayAppointments;
    return todayAppointments.filter((a) => a.status === statusFilter);
  }, [todayAppointments, statusFilter]);

  const filteredFutureAppointments = useMemo(() => {
    const q = futureSearch.trim().toLowerCase();
    return futureAppointments.filter((c) => {
      const matchesStatus = futureStatusFilter === 'All' || c.status === futureStatusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        c.patronName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.service.toLowerCase().includes(q) ||
        c.appointmentDate.toLowerCase().includes(q)
      );
    });
  }, [futureAppointments, futureSearch, futureStatusFilter]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return potentialCustomers.filter((c) => {
      const matchesStatus = customerStatusFilter === 'All' || c.status === customerStatusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        c.patronName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.service.toLowerCase().includes(q) ||
        c.checkupDate.toLowerCase().includes(q) ||
        (c.rightEye ?? '').toLowerCase().includes(q) ||
        (c.leftEye ?? '').toLowerCase().includes(q) ||
        (c.prescriptionNotes ?? '').toLowerCase().includes(q)
      );
    });
  }, [potentialCustomers, customerSearch, customerStatusFilter]);

  const filteredVisits = useMemo(() => {
    const q = visitSearch.trim().toLowerCase();
    return visits.filter((v) => {
      const matchesStatus = visitStatusFilter === 'All' || v.status === visitStatusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        v.customerName.toLowerCase().includes(q) ||
        v.phone.toLowerCase().includes(q) ||
        v.visitType.toLowerCase().includes(q) ||
        v.frameDetails.toLowerCase().includes(q) ||
        v.remarks.toLowerCase().includes(q) ||
        v.visitDate.toLowerCase().includes(q)
      );
    });
  }, [visits, visitSearch, visitStatusFilter]);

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
        <div className="border border-outline-variant bg-surface-container-low px-8 py-10 text-center flex flex-col items-center gap-3">
          <img
            src={STUDIO_LOGO_URL}
            alt="AINAK logo"
            className="w-11 h-11 object-contain invert mix-blend-multiply"
          />
          <span className="font-display text-headline-lg text-on-surface leading-none">AINAK</span>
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
            <img
              src={STUDIO_LOGO_URL}
              alt="AINAK logo"
              className="w-14 h-14 object-contain invert mix-blend-multiply"
            />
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
          <img
            src={STUDIO_LOGO_URL}
            alt="AINAK logo"
            className="w-12 h-12 object-contain invert mix-blend-multiply"
          />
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
  const showFuture = activeTab === 'overview' || activeTab === 'future';
  const showCustomers = activeTab === 'overview' || activeTab === 'customers';
  const showVisits = activeTab === 'overview' || activeTab === 'visits';
  const showInventory = activeTab === 'overview' || activeTab === 'inventory';
  const showInquiries = activeTab === 'overview' || activeTab === 'inquiries';

  const openNewVisitModal = () => {
    setEditingVisit(null);
    setVisitModalOpen(true);
  };

  const openEditVisitModal = (visit: CustomerVisit) => {
    setEditingVisit(visit);
    setVisitModalOpen(true);
  };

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
              <div className="flex items-center gap-2">
                <img
                  src={STUDIO_LOGO_URL}
                  alt="AINAK logo"
                  className="w-9 h-9 object-contain invert mix-blend-multiply shrink-0"
                />
                <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface block leading-none">
                  AINAK
                </span>
              </div>
              <span className="font-label text-label-sm uppercase text-primary block mt-1.5">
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
                onClick={openNewVisitModal}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-primary bg-transparent text-primary px-5 py-2.5 transition-colors hover:bg-primary hover:text-on-primary whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardList className="w-4 h-4" aria-hidden="true" />
                <span className="font-label text-label-lg">Log Visit</span>
              </button>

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

          {/* Glanceable Top Metrics (5 focused hairline cards) */}
          <section
            aria-label="Today's studio metrics"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-stretch"
          >
            <article className="bg-surface-container-low border border-outline-variant p-5 flex flex-col justify-between gap-2">
              <span className="font-label text-label-sm uppercase text-on-surface-variant">
                Today&apos;s Queue
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tabular-nums">
                  {appointmentsLoading ? '—' : todayAppointments.length}
                </span>
                <span className="font-body text-body-sm text-success">Today</span>
              </div>
            </article>

            <article className="bg-surface-container-low border border-outline-variant p-5 flex flex-col justify-between gap-2">
              <span className="font-label text-label-sm uppercase text-on-surface-variant">
                Future Checkups
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tabular-nums">
                  {futureAppointmentsLoading ? '—' : futureAppointments.length}
                </span>
                {!futureAppointmentsLoading && metrics.dueTodayCount > 0 ? (
                  <span className="inline-flex items-center rounded-full bg-warning text-on-warning px-2.5 py-0.5 font-label text-label-sm uppercase tabular-nums">
                    {metrics.dueTodayCount} Due
                  </span>
                ) : (
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    {metrics.confirmedFutureCount} Conf.
                  </span>
                )}
              </div>
            </article>

            <article className="bg-surface-container-low border border-outline-variant p-5 flex flex-col justify-between gap-2">
              <span className="font-label text-label-sm uppercase text-on-surface-variant">
                Potential Customers
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tabular-nums">
                  {potentialCustomersLoading ? '—' : potentialCustomers.length}
                </span>
                <span className="font-body text-body-sm text-primary tabular-nums">
                  {metrics.newLeadsCount} New
                </span>
              </div>
            </article>

            <article className="bg-surface-container-low border border-outline-variant p-5 flex flex-col justify-between gap-2">
              <span className="font-label text-label-sm uppercase text-on-surface-variant">
                Active Visits
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tabular-nums">
                  {visitsLoading ? '—' : metrics.activeVisitsCount}
                </span>
                {!visitsLoading && metrics.readyForPickupCount > 0 ? (
                  <span className="inline-flex items-center rounded-full bg-primary text-on-primary px-2.5 py-0.5 font-label text-label-sm uppercase tabular-nums">
                    {metrics.readyForPickupCount} Ready
                  </span>
                ) : (
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    {visits.length} Total
                  </span>
                )}
              </div>
            </article>

            <article className="bg-surface-container-low border border-outline-variant p-5 flex flex-col justify-between gap-2">
              <span className="font-label text-label-sm uppercase text-on-surface-variant">
                WhatsApp Leads
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tabular-nums">
                  {leadsLoading ? '—' : leads.length}
                </span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {metrics.awaitingCount} Open
                </span>
              </div>
            </article>
          </section>

          {/* Panel 1: Eye-Test Appointments Queue (Today Only) */}
          {showAppointments && (
            <section className="bg-surface border border-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-outline-variant bg-surface-container-low">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Eye-Test Queue — Today
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Today&apos;s bookings ({formatBookingDate(today)}). Marking a checkup complete
                    moves the patron automatically to Potential Customers.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!appointmentsLoading && todayAppointments.length === 0 && (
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
                          No eye-test appointments scheduled for today yet. Today&apos;s storefront
                          bookings and walk-ins appear here live.
                        </td>
                      </tr>
                    ) : (
                      filteredAppointments.map((appt) => {
                        const hasRx = Boolean(
                          appt.rightEye || appt.leftEye || appt.prescriptionNotes
                        );
                        return (
                          <tr key={appt.id} className="hover:bg-surface-container-low/60 align-top">
                            <td className="py-3.5 px-6 font-body text-body-sm text-on-surface tabular-nums whitespace-nowrap">
                              {appt.slot}
                            </td>
                            <td className="py-3.5 px-6">
                              <span className="font-body text-body-md text-on-surface whitespace-nowrap block">
                                {appt.patronName}
                              </span>
                              {hasRx && (
                                <div className="mt-1 flex flex-col gap-0.5 text-body-sm font-body text-on-surface-variant tabular-nums">
                                  {(appt.rightEye || appt.leftEye) && (
                                    <span>
                                      {appt.rightEye && (
                                        <>
                                          <strong className="text-on-surface">R:</strong>{' '}
                                          {appt.rightEye}
                                        </>
                                      )}
                                      {appt.rightEye && appt.leftEye && ' · '}
                                      {appt.leftEye && (
                                        <>
                                          <strong className="text-on-surface">L:</strong>{' '}
                                          {appt.leftEye}
                                        </>
                                      )}
                                    </span>
                                  )}
                                  {appt.prescriptionNotes && (
                                    <span className="break-words">{appt.prescriptionNotes}</span>
                                  )}
                                </div>
                              )}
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
                                    void cycleAppointmentStatus(appt).catch(() =>
                                      setActionError('Could not update appointment status.')
                                    );
                                  }}
                                  className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap ${getStatusPillClasses(
                                    appt.status
                                  )}`}
                                >
                                  {appt.status}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCustomerRx(null);
                                    setCheckupAppointment(appt);
                                  }}
                                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap ${
                                    appt.status === 'Completed'
                                      ? 'border border-outline-variant text-on-surface hover:border-primary hover:text-primary'
                                      : 'border border-success text-success hover:bg-success hover:text-on-success'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>
                                    {appt.status === 'Completed' ? (hasRx ? 'Edit Rx' : 'Add Rx') : 'Finish Checkup'}
                                  </span>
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
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Panel 1B: Future Checkups Scheduled (Upcoming Dates Column) */}
          {showFuture && (
            <section className="bg-surface border border-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-outline-variant bg-surface-container-low">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Future Checkups Scheduled
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Upcoming eye tests booked for future days. Move a patron to today&apos;s queue
                    when they arrive.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeTab === 'future' && futureAppointments.length > 0 && (
                    <input
                      type="search"
                      value={futureSearch}
                      onChange={(e) => setFutureSearch(e.target.value)}
                      placeholder="Search name, phone, date..."
                      aria-label="Search future checkups"
                      className="w-full sm:w-56 bg-surface border border-outline-variant px-3 py-1.5 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                  )}

                  {activeTab === 'future' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['All', 'Scheduled', 'Confirmed', 'Cancelled'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setFutureStatusFilter(status)}
                          className={`rounded-full px-3 py-1 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap ${
                            futureStatusFilter === status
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
                        Date &amp; Slot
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
                        Status &amp; Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {futureAppointmentsLoading ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 px-6 text-center font-body text-body-sm text-on-surface-variant"
                        >
                          Loading scheduled future checkups...
                        </td>
                      </tr>
                    ) : filteredFutureAppointments.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 px-6 text-center font-body text-body-sm text-on-surface-variant"
                        >
                          {futureAppointments.length === 0
                            ? 'No future-day checkups scheduled yet. Customers who book upcoming dates appear here.'
                            : 'No future checkups match your filter.'}
                        </td>
                      </tr>
                    ) : (
                      filteredFutureAppointments.map((item) => {
                        const isDueToday = item.appointmentDate === today;
                        const isPastDue = item.appointmentDate < today;
                        return (
                          <tr key={item.id} className="hover:bg-surface-container-low/60">
                            <td className="py-3.5 px-6 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <Calendar
                                  className="w-3.5 h-3.5 text-primary shrink-0"
                                  aria-hidden="true"
                                />
                                <span className="font-body text-body-sm text-on-surface tabular-nums">
                                  {formatBookingDate(item.appointmentDate)}
                                </span>
                                {(isDueToday || isPastDue) && (
                                  <span className="inline-flex items-center rounded-full bg-warning text-on-warning px-2 py-0.5 font-label text-label-sm uppercase">
                                    {isDueToday ? 'Due Today' : 'Past Due'}
                                  </span>
                                )}
                              </div>
                              <span className="font-body text-body-sm text-on-surface-variant tabular-nums block pl-5">
                                {item.slot}
                              </span>
                            </td>
                            <td className="py-3.5 px-6 font-body text-body-md text-on-surface whitespace-nowrap">
                              {item.patronName}
                            </td>
                            <td className="py-3.5 px-6 font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                              {item.service}
                            </td>
                            <td className="py-3.5 px-6 whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                                  {item.phone}
                                </span>
                                <a
                                  href={buildFutureAppointmentWhatsAppHref(
                                    item.phone,
                                    item.patronName,
                                    item.appointmentDate,
                                    item.slot
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Message ${item.patronName} on WhatsApp`}
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-primary/40 text-primary hover:bg-primary hover:text-on-primary transition-colors"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                </a>
                              </div>
                            </td>
                            <td className="py-3.5 px-6 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionError(null);
                                    void cycleFutureAppointmentStatus(
                                      item.id,
                                      item.status
                                    ).catch(() =>
                                      setActionError('Could not update scheduled checkup status.')
                                    );
                                  }}
                                  className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap ${getFutureStatusPillClasses(
                                    item.status
                                  )}`}
                                >
                                  {item.status}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionError(null);
                                    void promoteFutureAppointmentToToday(item).catch(() =>
                                      setActionError("Could not move booking to today's queue.")
                                    );
                                  }}
                                  className="inline-flex items-center gap-1 rounded-full border border-primary px-3 py-1 font-label text-label-sm uppercase text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <span>Move to Today</span>
                                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                </button>
                                {activeTab === 'future' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActionError(null);
                                      void removeFutureAppointment(item.id).catch(() =>
                                        setActionError('Could not remove scheduled checkup.')
                                      );
                                    }}
                                    aria-label={`Remove future checkup for ${item.patronName}`}
                                    className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-outline-variant text-on-surface-variant hover:text-error hover:border-error transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Panel 1C: Potential Customers (Completed Eye Checkups with Eye Numbers) */}
          {showCustomers && (
            <section className="bg-surface border border-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-outline-variant bg-surface-container-low">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Potential Customers — Completed Checkups
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Every completed eye checkup automatically moves here with the patron&apos;s saved
                    eye number for follow-up.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeTab === 'customers' && potentialCustomers.length > 0 && (
                    <input
                      type="search"
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      placeholder="Search name, phone, Rx..."
                      aria-label="Search potential customers"
                      className="w-full sm:w-56 bg-surface border border-outline-variant px-3 py-1.5 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                  )}

                  {activeTab === 'customers' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['All', 'New Lead', 'Contacted', 'Converted'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setCustomerStatusFilter(status)}
                          className={`rounded-full px-3 py-1 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap ${
                            customerStatusFilter === status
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
                        Checkup Date
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Customer &amp; Eye Number
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Service
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Phone
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant text-right">
                        Lead Status &amp; Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {potentialCustomersLoading ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 px-6 text-center font-body text-body-sm text-on-surface-variant"
                        >
                          Loading potential customers database...
                        </td>
                      </tr>
                    ) : filteredCustomers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 px-6 text-center font-body text-body-sm text-on-surface-variant"
                        >
                          {potentialCustomers.length === 0
                            ? 'No completed checkups yet. As soon as an eye checkup is marked finished, the patron moves here automatically.'
                            : 'No potential customers match your filter.'}
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((customer) => {
                        const hasRx = Boolean(
                          customer.rightEye || customer.leftEye || customer.prescriptionNotes
                        );
                        return (
                          <tr
                            key={customer.id}
                            className="hover:bg-surface-container-low/60 align-top"
                          >
                            <td className="py-3.5 px-6 whitespace-nowrap">
                              <span className="font-body text-body-sm text-on-surface tabular-nums block">
                                {customer.checkupDate ? formatBookingDate(customer.checkupDate) : '—'}
                              </span>
                              <span className="font-body text-body-sm text-on-surface-variant tabular-nums block">
                                {customer.slot}
                              </span>
                            </td>
                            <td className="py-3.5 px-6">
                              <span className="font-body text-body-md text-on-surface whitespace-nowrap block">
                                {customer.patronName}
                              </span>
                              {hasRx ? (
                                <div className="mt-1 flex flex-col gap-0.5 text-body-sm font-body text-on-surface-variant tabular-nums">
                                  {(customer.rightEye || customer.leftEye) && (
                                    <span>
                                      {customer.rightEye && (
                                        <>
                                          <strong className="text-on-surface">R:</strong>{' '}
                                          {customer.rightEye}
                                        </>
                                      )}
                                      {customer.rightEye && customer.leftEye && ' · '}
                                      {customer.leftEye && (
                                        <>
                                          <strong className="text-on-surface">L:</strong>{' '}
                                          {customer.leftEye}
                                        </>
                                      )}
                                    </span>
                                  )}
                                  {customer.prescriptionNotes && (
                                    <span className="break-words">
                                      {customer.prescriptionNotes}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="mt-0.5 font-body text-body-sm text-on-surface-variant block">
                                  No eye number saved yet
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-6 font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                              {customer.service}
                            </td>
                            <td className="py-3.5 px-6 whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                                  {customer.phone}
                                </span>
                                <a
                                  href={buildPotentialCustomerWhatsAppHref(customer)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Follow up with ${customer.patronName} on WhatsApp`}
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-primary/40 text-primary hover:bg-primary hover:text-on-primary transition-colors"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                </a>
                              </div>
                            </td>
                            <td className="py-3.5 px-6 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionError(null);
                                    void cyclePotentialCustomerStatus(
                                      customer.id,
                                      customer.status
                                    ).catch(() =>
                                      setActionError('Could not update lead status.')
                                    );
                                  }}
                                  className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap ${getCustomerStatusPillClasses(
                                    customer.status
                                  )}`}
                                >
                                  {customer.status}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCheckupAppointment(null);
                                    setEditingCustomerRx(customer);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-full border border-outline-variant px-3 py-1 font-label text-label-sm uppercase text-on-surface hover:border-primary hover:text-primary transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <Pencil className="w-3 h-3" aria-hidden="true" />
                                  <span>{hasRx ? 'Edit Rx' : 'Add Rx'}</span>
                                </button>
                                {activeTab === 'customers' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActionError(null);
                                      void removePotentialCustomer(customer.id).catch(() =>
                                        setActionError('Could not remove potential customer.')
                                      );
                                    }}
                                    aria-label={`Remove ${customer.patronName} from potential customers`}
                                    className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-outline-variant text-on-surface-variant hover:text-error hover:border-error transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Panel 1C: Customer Visits & Service Log (Admin-Only Firestore Collection) */}
          {showVisits && (
            <section className="bg-surface border border-outline-variant">
              <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-outline-variant bg-surface-container-low">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Customer Visits &amp; Service Log
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Record every visit — lens changes, repairs, frame orders, remarks, and pickup
                    status.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeTab === 'visits' && visits.length > 0 && (
                    <input
                      type="search"
                      value={visitSearch}
                      onChange={(e) => setVisitSearch(e.target.value)}
                      placeholder="Search name, phone, remarks..."
                      aria-label="Search customer visits"
                      className="w-full sm:w-56 bg-surface border border-outline-variant px-3 py-1.5 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                  )}

                  {activeTab === 'visits' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['All', 'In Progress', 'Ready for Pickup', 'Delivered'] as const).map(
                        (status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setVisitStatusFilter(status)}
                            className={`rounded-full px-3 py-1 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap ${
                              visitStatusFilter === status
                                ? 'bg-primary text-on-primary'
                                : 'border border-outline-variant text-on-surface hover:bg-surface-container'
                            }`}
                          >
                            {status}
                          </button>
                        )
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={openNewVisitModal}
                    className="inline-flex items-center gap-1 rounded-full bg-primary text-on-primary px-4 py-1.5 font-label text-label-sm uppercase hover:bg-secondary transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Log Visit</span>
                  </button>
                </div>
              </div>

              {/* Sales Report Strip: Today, This Week, This Month */}
              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-outline-variant border-b border-outline-variant bg-surface">
                {[
                  { label: "Today's Sales", bucket: salesReport.day },
                  { label: "This Week's Sales", bucket: salesReport.week },
                  { label: "This Month's Sales", bucket: salesReport.month },
                ].map(({ label, bucket }) => (
                  <div key={label} className="px-6 py-4 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-sm uppercase text-on-surface-variant">
                        {label}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        {bucket.count} {bucket.count === 1 ? 'visit' : 'visits'}
                      </span>
                    </div>
                    <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tabular-nums leading-tight">
                      {visitsLoading ? '—' : formatINR(bucket.total)}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      Adv: <strong className="text-on-surface">{formatINR(bucket.advance)}</strong>
                      {' · '}
                      Due:{' '}
                      <strong className={bucket.due > 0 ? 'text-primary' : 'text-success'}>
                        {formatINR(bucket.due)}
                      </strong>
                    </span>
                  </div>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline-variant bg-surface">
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Date &amp; Type
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Customer
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Frame &amp; Remarks
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant">
                        Payment
                      </th>
                      <th className="py-3 px-6 font-label text-label-sm uppercase text-on-surface-variant text-right">
                        Status &amp; Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {visitsLoading ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 px-6 text-center font-body text-body-sm text-on-surface-variant"
                        >
                          Loading customer visit log...
                        </td>
                      </tr>
                    ) : filteredVisits.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 px-6 text-center font-body text-body-sm text-on-surface-variant"
                        >
                          {visits.length === 0
                            ? 'No visits logged yet. Click "Log Visit" to record a lens change, repair, or customer visit.'
                            : 'No visit records match your search.'}
                        </td>
                      </tr>
                    ) : (
                      filteredVisits.map((visit) => (
                        <tr key={visit.id} className="hover:bg-surface-container-low/60 align-top">
                          <td className="py-3.5 px-6 whitespace-nowrap">
                            <span className="font-body text-body-sm text-on-surface tabular-nums block">
                              {formatBookingDate(visit.visitDate)}
                            </span>
                            <span className="font-label text-label-sm uppercase text-primary block mt-0.5">
                              {visit.visitType}
                            </span>
                          </td>
                          <td className="py-3.5 px-6 whitespace-nowrap">
                            <span className="font-body text-body-md text-on-surface block">
                              {visit.customerName}
                            </span>
                            <div className="inline-flex items-center gap-2 mt-0.5">
                              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                                {visit.phone}
                              </span>
                              <a
                                href={buildVisitWhatsAppHref(visit)}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Message ${visit.customerName} on WhatsApp`}
                                className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-primary/40 text-primary hover:bg-primary hover:text-on-primary transition-colors"
                              >
                                <MessageCircle className="w-3 h-3" aria-hidden="true" />
                              </a>
                            </div>
                          </td>
                          <td className="py-3.5 px-6 max-w-xs">
                            {visit.frameDetails && (
                              <span className="font-body text-body-sm text-on-surface block font-medium">
                                {visit.frameDetails}
                              </span>
                            )}
                            <span className="font-body text-body-sm text-on-surface-variant block break-words">
                              {visit.remarks || (visit.frameDetails ? '' : '—')}
                            </span>
                          </td>
                          <td className="py-3.5 px-6 font-body text-body-sm tabular-nums whitespace-nowrap">
                            {visit.amount > 0 ? (
                              (() => {
                                const adv = Math.min(
                                  visit.amount,
                                  Math.max(0, Number(visit.advanceAmount ?? 0) || 0)
                                );
                                const due = Math.max(0, visit.amount - adv);
                                return (
                                  <div className="flex flex-col items-start gap-1">
                                    <span className="text-on-surface font-medium">
                                      {formatINR(visit.amount)}
                                    </span>
                                    <span className="text-on-surface-variant">
                                      Paid: {formatINR(adv)}
                                    </span>
                                    <span
                                      className={
                                        due > 0
                                          ? 'text-primary font-medium'
                                          : 'text-success font-medium'
                                      }
                                    >
                                      {due > 0 ? `Left: ${formatINR(due)}` : 'Fully Paid'}
                                    </span>
                                    {due > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setActionError(null);
                                          void markVisitPaidFull(visit).catch(() =>
                                            setActionError('Could not mark visit as paid in full.')
                                          );
                                        }}
                                        className="mt-0.5 inline-flex items-center rounded-full border border-success px-2.5 py-0.5 font-label text-label-sm uppercase text-success hover:bg-success hover:text-on-success transition-colors cursor-pointer whitespace-nowrap"
                                      >
                                        Mark Paid Full
                                      </button>
                                    )}
                                  </div>
                                );
                              })()
                            ) : (
                              <span className="text-on-surface-variant">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActionError(null);
                                  void cycleVisitStatus(visit.id, visit.status).catch(() =>
                                    setActionError('Could not update visit status.')
                                  );
                                }}
                                className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap ${getVisitStatusPillClasses(
                                  visit.status
                                )}`}
                              >
                                {visit.status}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditVisitModal(visit)}
                                aria-label={`Edit visit for ${visit.customerName}`}
                                className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              {activeTab === 'visits' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionError(null);
                                    void removeVisit(visit.id).catch(() =>
                                      setActionError('Could not delete visit record.')
                                    );
                                  }}
                                  aria-label={`Delete visit for ${visit.customerName}`}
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
      <CompleteCheckupModal
        appointment={checkupAppointment}
        potentialCustomer={editingCustomerRx}
        onClose={() => {
          setCheckupAppointment(null);
          setEditingCustomerRx(null);
        }}
      />
      <VisitModal
        open={visitModalOpen}
        editingVisit={editingVisit}
        onClose={() => {
          setVisitModalOpen(false);
          setEditingVisit(null);
        }}
      />
    </div>
  );
}
