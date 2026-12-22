export type FrameFilterCategory = 'all' | 'optical' | 'sunglasses' | 'titanium';

export interface EyewearFrame {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  categories: Exclude<FrameFilterCategory, 'all'>[];
  categoryLabel: string;
  materialSubtitle: string;
  cardSummary: string;
  description: string;
  specs: string;
  imageUrl: string;
  imageAlt: string;
}

export type AppointmentStatus = 'Pending' | 'Checked In' | 'Completed';

export interface EyeTestAppointment {
  id: string;
  slot: string;
  patronName: string;
  service: string;
  phone: string;
  status: AppointmentStatus;
  appointmentDate?: string;
  rightEye?: string;
  leftEye?: string;
  prescriptionNotes?: string;
  createdAt: string;
}

export type PotentialCustomerStatus = 'Scheduled' | 'Confirmed' | 'Cancelled';

export interface PotentialCustomer {
  id: string;
  appointmentDate: string;
  slot: string;
  patronName: string;
  service: string;
  phone: string;
  status: PotentialCustomerStatus;
  createdAt: string;
}

export interface WhatsAppLead {
  id: string;
  patronName: string;
  frameName: string;
  framePrice: number;
  message: string;
  status: 'Awaiting Reply' | 'Replied';
  createdAt: string;
}

export type VisitType =
  | 'Lens Change'
  | 'New Frame'
  | 'Repair / Adjustment'
  | 'Eye Exam'
  | 'Contact Lenses'
  | 'Other';

export type VisitStatus = 'In Progress' | 'Ready for Pickup' | 'Delivered';

export interface CustomerVisit {
  id: string;
  visitDate: string;
  customerName: string;
  phone: string;
  visitType: VisitType;
  frameDetails: string;
  remarks: string;
  amount: number;
  advanceAmount?: number;
  status: VisitStatus;
  createdAt: string;
}

export interface StudioState {
  frames: EyewearFrame[];
  appointments: EyeTestAppointment[];
  leads: WhatsAppLead[];
}
