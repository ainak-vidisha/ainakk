import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { INITIAL_STUDIO_STATE, STUDIO_IMAGES } from '../data/seed';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  FIELD_LIMITS,
  clampString,
  getTodayLocalDateISO,
  isValidDateISO,
  isValidPhone,
  parseCategoriesFromLabel,
  sanitizeImageUrl,
  sanitizePhone,
  sanitizeSku,
} from '../lib/validation';
import type {
  AppointmentStatus,
  CustomerVisit,
  EyeTestAppointment,
  EyewearFrame,
  FrameFilterCategory,
  FutureAppointment,
  FutureAppointmentStatus,
  PotentialCustomer,
  PotentialCustomerStatus,
  VisitStatus,
  VisitType,
  WhatsAppLead,
} from '../types';

interface AddFrameInput {
  name: string;
  price: number;
  stock: number;
  categoryLabel: string;
  materialSubtitle: string;
  description: string;
  specs: string;
  imageUrl: string;
}

interface AddAppointmentInput {
  patronName: string;
  slot: string;
  phone: string;
  service: string;
  appointmentDate?: string;
  initialStatus?: AppointmentStatus;
}

interface AddAppointmentResult {
  destination: 'appointments' | 'futureAppointments';
  appointmentDate: string;
}

interface AddLeadInput {
  patronName: string;
  frameName: string;
  framePrice: number;
  message: string;
}

export interface VisitInput {
  visitDate: string;
  customerName: string;
  phone: string;
  visitType: VisitType;
  frameDetails: string;
  remarks: string;
  amount: number;
  advanceAmount: number;
  status: VisitStatus;
}

interface StudioContextValue {
  // Auth state
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminCheckPending: boolean;
  authError: string | null;
  signInAsAdmin: () => Promise<void>;
  signOutAdmin: () => Promise<void>;

  // Live Firestore collections
  frames: EyewearFrame[];
  framesLoading: boolean;
  framesError: string | null;

  appointments: EyeTestAppointment[];
  appointmentsLoading: boolean;

  futureAppointments: FutureAppointment[];
  futureAppointmentsLoading: boolean;

  potentialCustomers: PotentialCustomer[];
  potentialCustomersLoading: boolean;

  visits: CustomerVisit[];
  visitsLoading: boolean;

  leads: WhatsAppLead[];
  leadsLoading: boolean;

  // Real Firestore mutations
  addFrame: (input: AddFrameInput) => Promise<void>;
  adjustFrameStock: (frameId: string, currentStock: number, delta: number) => Promise<void>;
  removeFrame: (frameId: string) => Promise<void>;
  addAppointment: (input: AddAppointmentInput) => Promise<AddAppointmentResult>;
  cycleAppointmentStatus: (appointment: EyeTestAppointment) => Promise<void>;
  completeCheckup: (
    appointment: EyeTestAppointment,
    rx: { rightEye: string; leftEye: string; prescriptionNotes: string }
  ) => Promise<void>;
  removeAppointment: (appointmentId: string) => Promise<void>;
  cycleFutureAppointmentStatus: (
    appointmentId: string,
    currentStatus: FutureAppointmentStatus
  ) => Promise<void>;
  promoteFutureAppointmentToToday: (appointment: FutureAppointment) => Promise<void>;
  removeFutureAppointment: (appointmentId: string) => Promise<void>;
  cyclePotentialCustomerStatus: (
    customerId: string,
    currentStatus: PotentialCustomerStatus
  ) => Promise<void>;
  updatePotentialCustomerRx: (
    customerId: string,
    rx: { rightEye: string; leftEye: string; prescriptionNotes: string }
  ) => Promise<void>;
  removePotentialCustomer: (customerId: string) => Promise<void>;
  addVisit: (input: VisitInput) => Promise<void>;
  updateVisit: (visitId: string, input: VisitInput) => Promise<void>;
  cycleVisitStatus: (visitId: string, currentStatus: VisitStatus) => Promise<void>;
  markVisitPaidFull: (visit: CustomerVisit) => Promise<void>;
  removeVisit: (visitId: string) => Promise<void>;
  addLead: (input: AddLeadInput) => Promise<void>;
  toggleLeadStatus: (leadId: string, currentStatus: 'Awaiting Reply' | 'Replied') => Promise<void>;
  seedSignatureCatalog: () => Promise<void>;
  seedSampleQueueAndLeads: () => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

function normalizeCategories(raw: unknown): Exclude<FrameFilterCategory, 'all'>[] {
  if (!Array.isArray(raw)) return ['optical'];
  const valid = raw.filter(
    (c): c is Exclude<FrameFilterCategory, 'all'> =>
      c === 'optical' || c === 'sunglasses' || c === 'titanium'
  );
  return valid.length > 0 ? valid.slice(0, 3) : ['optical'];
}

function timestampToIso(value: unknown): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckPending, setAdminCheckPending] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [frames, setFrames] = useState<EyewearFrame[]>([]);
  const [framesLoading, setFramesLoading] = useState(true);
  const [framesError, setFramesError] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<EyeTestAppointment[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);

  const [futureAppointments, setFutureAppointments] = useState<FutureAppointment[]>([]);
  const [futureAppointmentsLoading, setFutureAppointmentsLoading] = useState(false);

  const [potentialCustomers, setPotentialCustomers] = useState<PotentialCustomer[]>([]);
  const [potentialCustomersLoading, setPotentialCustomersLoading] = useState(false);

  const [visits, setVisits] = useState<CustomerVisit[]>([]);
  const [visitsLoading, setVisitsLoading] = useState(false);

  const [leads, setLeads] = useState<WhatsAppLead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);

  // 1. Auth readiness gate & RBAC admin verification
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setIsAdmin(false);
        setAdminCheckPending(false);
        setAuthReady(true);
        return;
      }

      if (nextUser.emailVerified && nextUser.email === BOOTSTRAPPED_ADMIN_EMAIL) {
        setIsAdmin(true);
        setAdminCheckPending(false);
        setAuthReady(true);
        return;
      }

      if (!nextUser.emailVerified) {
        setIsAdmin(false);
        setAdminCheckPending(false);
        setAuthReady(true);
        return;
      }

      setAdminCheckPending(true);
      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminSnap.exists());
      } catch (error) {
        console.error('Admin verification failed:', error);
        setIsAdmin(false);
      } finally {
        setAdminCheckPending(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // 2. Public live catalog listener (/frames) — readable by all storefront visitors
  useEffect(() => {
    setFramesLoading(true);
    setFramesError(null);
    const framesQuery = query(
      collection(db, 'frames'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      framesQuery,
      (snapshot) => {
        const nextFrames: EyewearFrame[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            sku: String(data.sku ?? ''),
            name: String(data.name ?? ''),
            price: Number(data.price ?? 0),
            stock: Number(data.stock ?? 0),
            categories: normalizeCategories(data.categories),
            categoryLabel: String(data.categoryLabel ?? 'Optical'),
            materialSubtitle: String(data.materialSubtitle ?? ''),
            cardSummary: String(data.cardSummary ?? ''),
            description: String(data.description ?? ''),
            specs: String(data.specs ?? ''),
            imageUrl: String(data.imageUrl ?? STUDIO_IMAGES.heroAtelier),
            imageAlt: String(data.imageAlt ?? data.name ?? 'AINAK eyewear frame'),
          };
        });
        setFrames(nextFrames);
        setFramesLoading(false);
      },
      (error) => {
        console.error('Error loading frames:', error);
        setFramesError(
          error.message.includes('Quota exceeded')
            ? 'Daily database quota exceeded. Please try again tomorrow.'
            : 'Unable to load the live catalog right now.'
        );
        setFramesLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  // 3. Admin-only live listeners (/appointments, /futureAppointments, /potentialCustomers, /visits, /leads) — strictly gated on authReady && isAdmin
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setAppointments([]);
      setFutureAppointments([]);
      setPotentialCustomers([]);
      setVisits([]);
      setLeads([]);
      setAppointmentsLoading(false);
      setFutureAppointmentsLoading(false);
      setPotentialCustomersLoading(false);
      setVisitsLoading(false);
      setLeadsLoading(false);
      return;
    }

    setAppointmentsLoading(true);
    setFutureAppointmentsLoading(true);
    setPotentialCustomersLoading(true);
    setVisitsLoading(true);
    setLeadsLoading(true);

    const appointmentsQuery = query(
      collection(db, 'appointments'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const futureAppointmentsQuery = query(
      collection(db, 'futureAppointments'),
      orderBy('appointmentDate', 'asc'),
      limit(200)
    );
    const potentialCustomersQuery = query(
      collection(db, 'potentialCustomers'),
      orderBy('createdAt', 'desc'),
      limit(200)
    );
    const visitsQuery = query(
      collection(db, 'visits'),
      orderBy('createdAt', 'desc'),
      limit(200)
    );
    const leadsQuery = query(
      collection(db, 'leads'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    const unsubAppts = onSnapshot(
      appointmentsQuery,
      (snapshot) => {
        const next: EyeTestAppointment[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const status: AppointmentStatus =
            data.status === 'Checked In' || data.status === 'Completed'
              ? data.status
              : 'Pending';
          return {
            id: docSnap.id,
            slot: String(data.slot ?? ''),
            patronName: String(data.patronName ?? ''),
            service: String(data.service ?? ''),
            phone: String(data.phone ?? ''),
            status,
            appointmentDate:
              typeof data.appointmentDate === 'string' ? data.appointmentDate : undefined,
            rightEye: typeof data.rightEye === 'string' ? data.rightEye : undefined,
            leftEye: typeof data.leftEye === 'string' ? data.leftEye : undefined,
            prescriptionNotes:
              typeof data.prescriptionNotes === 'string' ? data.prescriptionNotes : undefined,
            createdAt: timestampToIso(data.createdAt),
          };
        });
        setAppointments(next);
        setAppointmentsLoading(false);
      },
      (error) => {
        setAppointmentsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'appointments');
      }
    );

    const unsubFuture = onSnapshot(
      futureAppointmentsQuery,
      (snapshot) => {
        const next: FutureAppointment[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const status: FutureAppointmentStatus =
            data.status === 'Confirmed' || data.status === 'Cancelled'
              ? data.status
              : 'Scheduled';
          return {
            id: docSnap.id,
            appointmentDate: String(data.appointmentDate ?? ''),
            slot: String(data.slot ?? ''),
            patronName: String(data.patronName ?? ''),
            service: String(data.service ?? ''),
            phone: String(data.phone ?? ''),
            status,
            createdAt: timestampToIso(data.createdAt),
          };
        });
        setFutureAppointments(next);
        setFutureAppointmentsLoading(false);
      },
      (error) => {
        setFutureAppointmentsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'futureAppointments');
      }
    );

    const unsubPotential = onSnapshot(
      potentialCustomersQuery,
      (snapshot) => {
        const next: PotentialCustomer[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const status: PotentialCustomerStatus =
            data.status === 'Contacted' || data.status === 'Converted'
              ? data.status
              : 'New Lead';
          return {
            id: docSnap.id,
            checkupDate: String(data.checkupDate ?? data.appointmentDate ?? ''),
            slot: String(data.slot ?? ''),
            patronName: String(data.patronName ?? ''),
            service: String(data.service ?? ''),
            phone: String(data.phone ?? ''),
            rightEye: typeof data.rightEye === 'string' ? data.rightEye : undefined,
            leftEye: typeof data.leftEye === 'string' ? data.leftEye : undefined,
            prescriptionNotes:
              typeof data.prescriptionNotes === 'string' ? data.prescriptionNotes : undefined,
            status,
            createdAt: timestampToIso(data.createdAt),
          };
        });
        setPotentialCustomers(next);
        setPotentialCustomersLoading(false);
      },
      (error) => {
        setPotentialCustomersLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'potentialCustomers');
      }
    );

    const unsubVisits = onSnapshot(
      visitsQuery,
      (snapshot) => {
        const next: CustomerVisit[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const rawType = String(data.visitType ?? 'Other');
          const visitType: VisitType =
            rawType === 'Lens Change' ||
            rawType === 'New Frame' ||
            rawType === 'Repair / Adjustment' ||
            rawType === 'Eye Exam' ||
            rawType === 'Contact Lenses'
              ? rawType
              : 'Other';
          const status: VisitStatus =
            data.status === 'Ready for Pickup' || data.status === 'Delivered'
              ? data.status
              : 'In Progress';
          return {
            id: docSnap.id,
            visitDate: String(data.visitDate ?? ''),
            customerName: String(data.customerName ?? ''),
            phone: String(data.phone ?? ''),
            visitType,
            frameDetails: String(data.frameDetails ?? ''),
            remarks: String(data.remarks ?? ''),
            amount: Number(data.amount ?? 0),
            advanceAmount: Number(data.advanceAmount ?? 0),
            status,
            createdAt: timestampToIso(data.createdAt),
          };
        });
        setVisits(next);
        setVisitsLoading(false);
      },
      (error) => {
        setVisitsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'visits');
      }
    );

    const unsubLeads = onSnapshot(
      leadsQuery,
      (snapshot) => {
        const next: WhatsAppLead[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const status: 'Awaiting Reply' | 'Replied' =
            data.status === 'Replied' ? 'Replied' : 'Awaiting Reply';
          return {
            id: docSnap.id,
            patronName: String(data.patronName ?? 'Storefront Visitor'),
            frameName: String(data.frameName ?? 'Studio Collection'),
            framePrice: Number(data.framePrice ?? 0),
            message: String(data.message ?? ''),
            status,
            createdAt: timestampToIso(data.createdAt),
          };
        });
        setLeads(next);
        setLeadsLoading(false);
      },
      (error) => {
        setLeadsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'leads');
      }
    );

    return () => {
      unsubAppts();
      unsubFuture();
      unsubPotential();
      unsubVisits();
      unsubLeads();
    };
  }, [authReady, isAdmin]);

  const signInAsAdmin = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code ?? '')
          : '';
      const msg = error instanceof Error ? error.message : String(error);

      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        msg.includes('popup-closed-by-user') ||
        msg.includes('cancelled-popup-request')
      ) {
        return;
      }

      if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        setAuthError(
          `Domain "${window.location.hostname}" is not authorized in Firebase Auth. Add it under Firebase Console → Authentication → Settings → Authorized domains.`
        );
        return;
      }

      if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
        if (window.self === window.top) {
          try {
            await signInWithRedirect(auth, googleProvider);
            return;
          } catch {
            // Fall through to helpful error message
          }
        }
        setAuthError('Sign-in popup was blocked by your browser. Please allow popups and try again.');
        return;
      }

      if (code === 'auth/operation-not-allowed' || msg.includes('operation-not-allowed')) {
        setAuthError('Google Sign-In is disabled in Firebase Console. Enable Google under Authentication → Sign-in method.');
        return;
      }

      setAuthError(
        code
          ? `Sign-in failed (${code}). Please try again.`
          : 'Sign-in could not be completed. Please try again.'
      );
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const addFrame = useCallback(async (input: AddFrameInput) => {
    const cleanName = clampString(input.name, FIELD_LIMITS.frameName.max, 'Untitled Frame');
    const cleanCategoryLabel = clampString(
      input.categoryLabel,
      FIELD_LIMITS.categoryLabel.max,
      'Optical'
    );
    const cleanMaterial = clampString(
      input.materialSubtitle,
      FIELD_LIMITS.materialSubtitle.max,
      'New Studio Arrival'
    );
    const sku = sanitizeSku(`SKU-${Date.now().toString().slice(-5)}`);
    const price = Math.min(FIELD_LIMITS.price.max, Math.max(0, Number(input.price) || 0));
    const stock = Math.min(
      FIELD_LIMITS.stock.max,
      Math.max(0, Math.floor(Number(input.stock) || 0))
    );

    try {
      await addDoc(collection(db, 'frames'), {
        sku,
        name: cleanName,
        price,
        stock,
        categories: parseCategoriesFromLabel(cleanCategoryLabel),
        categoryLabel: cleanCategoryLabel,
        materialSubtitle: cleanMaterial,
        cardSummary: clampString(
          `${cleanMaterial} · ${cleanCategoryLabel}`,
          FIELD_LIMITS.cardSummary.max
        ),
        description: clampString(
          input.description,
          FIELD_LIMITS.description.max,
          `Curated ${cleanCategoryLabel.toLowerCase()} frame at AINAK Gandhi Chowk.`
        ),
        specs: clampString(
          input.specs,
          FIELD_LIMITS.specs.max,
          'Custom Prescription Ready · Studio Warranty'
        ),
        imageUrl: sanitizeImageUrl(input.imageUrl, STUDIO_IMAGES.heroAtelier),
        imageAlt: clampString(`${cleanName} eyewear frame at AINAK Vidisha`, FIELD_LIMITS.imageAlt.max),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'frames');
    }
  }, []);

  const adjustFrameStock = useCallback(
    async (frameId: string, currentStock: number, delta: number) => {
      const nextStock = Math.min(
        FIELD_LIMITS.stock.max,
        Math.max(0, Math.floor(currentStock) + Math.floor(delta))
      );
      if (nextStock === currentStock) return;
      try {
        await updateDoc(doc(db, 'frames', frameId), {
          stock: nextStock,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `frames/${frameId}`);
      }
    },
    []
  );

  const removeFrame = useCallback(async (frameId: string) => {
    try {
      await deleteDoc(doc(db, 'frames', frameId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `frames/${frameId}`);
    }
  }, []);

  const addAppointment = useCallback(
    async (input: AddAppointmentInput): Promise<AddAppointmentResult> => {
      const cleanedPhone = sanitizePhone(input.phone);
      if (!isValidPhone(cleanedPhone)) {
        throw new Error('Please enter a valid phone number (6–24 digits).');
      }
      const today = getTodayLocalDateISO();
      const targetDate =
        input.appointmentDate && isValidDateISO(input.appointmentDate)
          ? input.appointmentDate.trim()
          : today;

      if (targetDate < today) {
        throw new Error('Scheduled date cannot be in the past.');
      }

      const commonPayload = {
        slot: clampString(input.slot, FIELD_LIMITS.slot.max, '5:00 PM'),
        patronName: clampString(input.patronName, FIELD_LIMITS.patronName.max),
        service: clampString(input.service, FIELD_LIMITS.service.max, 'Digital Refraction'),
        phone: cleanedPhone,
        appointmentDate: targetDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (targetDate === today) {
        const status: AppointmentStatus =
          isAdmin && input.initialStatus ? input.initialStatus : 'Pending';
        try {
          await addDoc(collection(db, 'appointments'), {
            ...commonPayload,
            status,
          });
          return { destination: 'appointments', appointmentDate: targetDate };
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'appointments');
        }
      }

      try {
        await addDoc(collection(db, 'futureAppointments'), {
          ...commonPayload,
          status: 'Scheduled',
        });
        return { destination: 'futureAppointments', appointmentDate: targetDate };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'futureAppointments');
      }
    },
    [isAdmin]
  );

  const completeCheckup = useCallback(
    async (
      appointment: EyeTestAppointment,
      rx: { rightEye: string; leftEye: string; prescriptionNotes: string }
    ) => {
      const today = getTodayLocalDateISO();
      const checkupDate =
        appointment.appointmentDate && isValidDateISO(appointment.appointmentDate)
          ? appointment.appointmentDate
          : today;
      const rightEye = clampString(rx.rightEye, FIELD_LIMITS.rightEye.max);
      const leftEye = clampString(rx.leftEye, FIELD_LIMITS.leftEye.max);
      const prescriptionNotes = clampString(
        rx.prescriptionNotes,
        FIELD_LIMITS.prescriptionNotes.max
      );

      try {
        const batch = writeBatch(db);
        const customerRef = doc(collection(db, 'potentialCustomers'));
        batch.set(customerRef, {
          checkupDate,
          slot: clampString(appointment.slot, FIELD_LIMITS.slot.max, '5:00 PM'),
          patronName: clampString(appointment.patronName, FIELD_LIMITS.patronName.max),
          service: clampString(appointment.service, FIELD_LIMITS.service.max, 'Digital Refraction'),
          phone: sanitizePhone(appointment.phone),
          rightEye,
          leftEye,
          prescriptionNotes,
          status: 'New Lead',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.delete(doc(db, 'appointments', appointment.id));
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `appointments/${appointment.id}`);
      }
    },
    []
  );

  const cycleAppointmentStatus = useCallback(
    async (appointment: EyeTestAppointment) => {
      if (appointment.status === 'Checked In') {
        await completeCheckup(appointment, {
          rightEye: appointment.rightEye ?? '',
          leftEye: appointment.leftEye ?? '',
          prescriptionNotes: appointment.prescriptionNotes ?? '',
        });
        return;
      }
      const nextStatus: AppointmentStatus =
        appointment.status === 'Pending' ? 'Checked In' : 'Pending';
      try {
        await updateDoc(doc(db, 'appointments', appointment.id), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointment.id}`);
      }
    },
    [completeCheckup]
  );

  const removeAppointment = useCallback(async (appointmentId: string) => {
    try {
      await deleteDoc(doc(db, 'appointments', appointmentId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `appointments/${appointmentId}`);
    }
  }, []);

  const cycleFutureAppointmentStatus = useCallback(
    async (appointmentId: string, currentStatus: FutureAppointmentStatus) => {
      const nextStatus: FutureAppointmentStatus =
        currentStatus === 'Scheduled'
          ? 'Confirmed'
          : currentStatus === 'Confirmed'
            ? 'Cancelled'
            : 'Scheduled';
      try {
        await updateDoc(doc(db, 'futureAppointments', appointmentId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `futureAppointments/${appointmentId}`);
      }
    },
    []
  );

  const promoteFutureAppointmentToToday = useCallback(async (appointment: FutureAppointment) => {
    const today = getTodayLocalDateISO();
    try {
      const batch = writeBatch(db);
      const newApptRef = doc(collection(db, 'appointments'));
      batch.set(newApptRef, {
        slot: clampString(appointment.slot, FIELD_LIMITS.slot.max, '5:00 PM'),
        patronName: clampString(appointment.patronName, FIELD_LIMITS.patronName.max),
        service: clampString(appointment.service, FIELD_LIMITS.service.max, 'Digital Refraction'),
        phone: sanitizePhone(appointment.phone),
        status: 'Pending',
        appointmentDate: today,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.delete(doc(db, 'futureAppointments', appointment.id));
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `futureAppointments/${appointment.id}`);
    }
  }, []);

  const removeFutureAppointment = useCallback(async (appointmentId: string) => {
    try {
      await deleteDoc(doc(db, 'futureAppointments', appointmentId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `futureAppointments/${appointmentId}`);
    }
  }, []);

  const cyclePotentialCustomerStatus = useCallback(
    async (customerId: string, currentStatus: PotentialCustomerStatus) => {
      const nextStatus: PotentialCustomerStatus =
        currentStatus === 'New Lead'
          ? 'Contacted'
          : currentStatus === 'Contacted'
            ? 'Converted'
            : 'New Lead';
      try {
        await updateDoc(doc(db, 'potentialCustomers', customerId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `potentialCustomers/${customerId}`);
      }
    },
    []
  );

  const updatePotentialCustomerRx = useCallback(
    async (
      customerId: string,
      rx: { rightEye: string; leftEye: string; prescriptionNotes: string }
    ) => {
      try {
        await updateDoc(doc(db, 'potentialCustomers', customerId), {
          rightEye: clampString(rx.rightEye, FIELD_LIMITS.rightEye.max),
          leftEye: clampString(rx.leftEye, FIELD_LIMITS.leftEye.max),
          prescriptionNotes: clampString(rx.prescriptionNotes, FIELD_LIMITS.prescriptionNotes.max),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `potentialCustomers/${customerId}`);
      }
    },
    []
  );

  const removePotentialCustomer = useCallback(async (customerId: string) => {
    try {
      await deleteDoc(doc(db, 'potentialCustomers', customerId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `potentialCustomers/${customerId}`);
    }
  }, []);

  const addVisit = useCallback(async (input: VisitInput) => {
    const cleanedPhone = sanitizePhone(input.phone);
    if (!isValidPhone(cleanedPhone)) {
      throw new Error('Please enter a valid phone number (6–24 digits).');
    }
    const today = getTodayLocalDateISO();
    const visitDate = isValidDateISO(input.visitDate)
      ? input.visitDate.trim()
      : today;
    if (visitDate > today) {
      throw new Error('Visit date cannot be in the future.');
    }
    const amount = Math.min(FIELD_LIMITS.amount.max, Math.max(0, Number(input.amount) || 0));
    const advanceAmount = Math.min(
      amount,
      FIELD_LIMITS.advanceAmount.max,
      Math.max(0, Number(input.advanceAmount) || 0)
    );

    try {
      await addDoc(collection(db, 'visits'), {
        visitDate,
        customerName: clampString(input.customerName, FIELD_LIMITS.customerName.max, 'Walk-In Customer'),
        phone: cleanedPhone,
        visitType: input.visitType,
        frameDetails: clampString(input.frameDetails, FIELD_LIMITS.frameDetails.max),
        remarks: clampString(input.remarks, FIELD_LIMITS.remarks.max),
        amount,
        advanceAmount,
        status: input.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'visits');
    }
  }, []);

  const updateVisit = useCallback(async (visitId: string, input: VisitInput) => {
    const cleanedPhone = sanitizePhone(input.phone);
    if (!isValidPhone(cleanedPhone)) {
      throw new Error('Please enter a valid phone number (6–24 digits).');
    }
    const today = getTodayLocalDateISO();
    const visitDate = isValidDateISO(input.visitDate)
      ? input.visitDate.trim()
      : today;
    if (visitDate > today) {
      throw new Error('Visit date cannot be in the future.');
    }
    const amount = Math.min(FIELD_LIMITS.amount.max, Math.max(0, Number(input.amount) || 0));
    const advanceAmount = Math.min(
      amount,
      FIELD_LIMITS.advanceAmount.max,
      Math.max(0, Number(input.advanceAmount) || 0)
    );

    try {
      await updateDoc(doc(db, 'visits', visitId), {
        visitDate,
        customerName: clampString(input.customerName, FIELD_LIMITS.customerName.max, 'Walk-In Customer'),
        phone: cleanedPhone,
        visitType: input.visitType,
        frameDetails: clampString(input.frameDetails, FIELD_LIMITS.frameDetails.max),
        remarks: clampString(input.remarks, FIELD_LIMITS.remarks.max),
        amount,
        advanceAmount,
        status: input.status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `visits/${visitId}`);
    }
  }, []);

  const cycleVisitStatus = useCallback(async (visitId: string, currentStatus: VisitStatus) => {
    const nextStatus: VisitStatus =
      currentStatus === 'In Progress'
        ? 'Ready for Pickup'
        : currentStatus === 'Ready for Pickup'
          ? 'Delivered'
          : 'In Progress';
    try {
      await updateDoc(doc(db, 'visits', visitId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `visits/${visitId}`);
    }
  }, []);

  const markVisitPaidFull = useCallback(async (visit: CustomerVisit) => {
    const total = Math.min(FIELD_LIMITS.amount.max, Math.max(0, Number(visit.amount) || 0));
    try {
      await updateDoc(doc(db, 'visits', visit.id), {
        advanceAmount: total,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `visits/${visit.id}`);
    }
  }, []);

  const removeVisit = useCallback(async (visitId: string) => {
    try {
      await deleteDoc(doc(db, 'visits', visitId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `visits/${visitId}`);
    }
  }, []);

  const addLead = useCallback(async (input: AddLeadInput) => {
    try {
      await addDoc(collection(db, 'leads'), {
        patronName: clampString(
          input.patronName,
          FIELD_LIMITS.patronName.max,
          'Storefront Visitor'
        ),
        frameName: clampString(input.frameName, FIELD_LIMITS.frameName.max, 'Studio Collection'),
        framePrice: Math.min(FIELD_LIMITS.price.max, Math.max(0, Number(input.framePrice) || 0)),
        message: clampString(
          input.message,
          FIELD_LIMITS.message.max,
          `Inquiry for ${input.frameName} at AINAK Gandhi Chowk.`
        ),
        status: 'Awaiting Reply',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'leads');
    }
  }, []);

  const toggleLeadStatus = useCallback(
    async (leadId: string, currentStatus: 'Awaiting Reply' | 'Replied') => {
      const nextStatus = currentStatus === 'Awaiting Reply' ? 'Replied' : 'Awaiting Reply';
      try {
        await updateDoc(doc(db, 'leads', leadId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `leads/${leadId}`);
      }
    },
    []
  );

  const seedSignatureCatalog = useCallback(async () => {
    try {
      const batch = writeBatch(db);
      for (const frame of INITIAL_STUDIO_STATE.frames) {
        batch.set(doc(db, 'frames', frame.id), {
          sku: sanitizeSku(frame.sku),
          name: clampString(frame.name, FIELD_LIMITS.frameName.max),
          price: frame.price,
          stock: Math.floor(frame.stock),
          categories: frame.categories,
          categoryLabel: clampString(frame.categoryLabel, FIELD_LIMITS.categoryLabel.max),
          materialSubtitle: clampString(frame.materialSubtitle, FIELD_LIMITS.materialSubtitle.max),
          cardSummary: clampString(frame.cardSummary, FIELD_LIMITS.cardSummary.max),
          description: clampString(frame.description, FIELD_LIMITS.description.max),
          specs: clampString(frame.specs, FIELD_LIMITS.specs.max),
          imageUrl: sanitizeImageUrl(frame.imageUrl, STUDIO_IMAGES.heroAtelier),
          imageAlt: clampString(frame.imageAlt, FIELD_LIMITS.imageAlt.max),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'frames');
    }
  }, []);

  const seedSampleQueueAndLeads = useCallback(async () => {
    try {
      const batch = writeBatch(db);
      for (const appt of INITIAL_STUDIO_STATE.appointments) {
        batch.set(doc(db, 'appointments', appt.id), {
          slot: appt.slot,
          patronName: appt.patronName,
          service: appt.service,
          phone: appt.phone,
          status: appt.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const lead of INITIAL_STUDIO_STATE.leads) {
        batch.set(doc(db, 'leads', lead.id), {
          patronName: lead.patronName,
          frameName: lead.frameName,
          framePrice: lead.framePrice,
          message: lead.message,
          status: lead.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'appointments');
    }
  }, []);

  const value = useMemo<StudioContextValue>(
    () => ({
      user,
      authReady,
      isAdmin,
      adminCheckPending,
      authError,
      signInAsAdmin,
      signOutAdmin,
      frames,
      framesLoading,
      framesError,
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
      addFrame,
      adjustFrameStock,
      removeFrame,
      addAppointment,
      cycleAppointmentStatus,
      completeCheckup,
      removeAppointment,
      cycleFutureAppointmentStatus,
      promoteFutureAppointmentToToday,
      removeFutureAppointment,
      cyclePotentialCustomerStatus,
      updatePotentialCustomerRx,
      removePotentialCustomer,
      addVisit,
      updateVisit,
      cycleVisitStatus,
      markVisitPaidFull,
      removeVisit,
      addLead,
      toggleLeadStatus,
      seedSignatureCatalog,
      seedSampleQueueAndLeads,
    }),
    [
      user,
      authReady,
      isAdmin,
      adminCheckPending,
      authError,
      signInAsAdmin,
      signOutAdmin,
      frames,
      framesLoading,
      framesError,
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
      addFrame,
      adjustFrameStock,
      removeFrame,
      addAppointment,
      cycleAppointmentStatus,
      completeCheckup,
      removeAppointment,
      cycleFutureAppointmentStatus,
      promoteFutureAppointmentToToday,
      removeFutureAppointment,
      cyclePotentialCustomerStatus,
      updatePotentialCustomerRx,
      removePotentialCustomer,
      addVisit,
      updateVisit,
      cycleVisitStatus,
      markVisitPaidFull,
      removeVisit,
      addLead,
      toggleLeadStatus,
      seedSignatureCatalog,
      seedSampleQueueAndLeads,
    ]
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used within a StudioProvider');
  }
  return ctx;
}
