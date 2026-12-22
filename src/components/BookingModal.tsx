import { X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useStudio } from '../context/StudioContext';
import { AVAILABLE_TIME_SLOTS } from '../data/seed';
import { isValidDateISO, isValidPhone, getTodayLocalDateISO, formatBookingDate } from '../lib/validation';

interface BookingModalProps {
  open: boolean;
  defaultSlot: string;
  defaultDate?: string;
  initialService?: string;
  onClose: () => void;
}

const SERVICE_OPTIONS = [
  'Digital Refraction',
  'Contact Lens Fitting',
  'Progressive Lens Trial',
  'Frame Styling & Try-On',
];

interface BookingConfirmation {
  destination: 'appointments' | 'futureAppointments';
  appointmentDate: string;
  slot: string;
}

export function BookingModal({
  open,
  defaultSlot,
  defaultDate,
  initialService = 'Digital Refraction',
  onClose,
}: BookingModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { addAppointment } = useStudio();
  const today = getTodayLocalDateISO();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(defaultDate && isValidDateISO(defaultDate) ? defaultDate : today);
  const [slot, setSlot] = useState(defaultSlot);
  const [service, setService] = useState(initialService);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      const currentToday = getTodayLocalDateISO();
      const nextDate =
        defaultDate && isValidDateISO(defaultDate) && defaultDate >= currentToday
          ? defaultDate
          : currentToday;
      setDate(nextDate);
      setSlot(defaultSlot);
      setService(initialService);
      setSubmitting(false);
      setErrorMsg(null);
      setConfirmation(null);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, defaultSlot, defaultDate, initialService]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (!isValidPhone(phone)) {
      setErrorMsg('Please enter a valid phone or WhatsApp number (6–24 digits).');
      return;
    }
    const currentToday = getTodayLocalDateISO();
    if (!isValidDateISO(date) || date < currentToday) {
      setErrorMsg('Please choose today or a future date for your eye test.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await addAppointment({
        patronName: name,
        phone,
        slot,
        service,
        appointmentDate: date,
        initialStatus: 'Pending',
      });
      setConfirmation({
        destination: result.destination,
        appointmentDate: result.appointmentDate,
        slot,
      });
      setName('');
      setPhone('');
    } catch (error) {
      setErrorMsg(
        error instanceof Error && error.message
          ? error.message
          : 'Unable to save your appointment right now. Please call or WhatsApp our studio.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="booking-modal-title"
      className="bg-surface text-on-surface border border-outline-variant p-6 sm:p-8 max-w-lg w-[calc(100%-2rem)] m-auto"
    >
      <header className="flex items-start justify-between gap-4 pb-4 border-b border-outline-variant mb-6">
        <div>
          <h2 id="booking-modal-title" className="font-headline text-headline-md text-on-surface">
            Book Private Eye Test
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Gandhi Chowk Studio · 20-min digital refraction
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close booking dialog"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label
            htmlFor="patron-name"
            className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
          >
            Your Name
          </label>
          <input
            id="patron-name"
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Aarav Sharma"
            className="w-full bg-surface-container-low border border-outline-variant px-4 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="patron-phone"
            className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
          >
            Phone / WhatsApp Number
          </label>
          <input
            id="patron-phone"
            type="tel"
            required
            maxLength={24}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXX XXXXX"
            className="w-full bg-surface-container-low border border-outline-variant px-4 py-2.5 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="patron-date"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Preferred Date
            </label>
            <input
              id="patron-date"
              type="date"
              required
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2.5 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="patron-slot"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Preferred Time
            </label>
            <select
              id="patron-slot"
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2.5 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            >
              {AVAILABLE_TIME_SLOTS.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="patron-service"
            className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
          >
            Service
          </label>
          <select
            id="patron-service"
            value={service}
            onChange={(e) => setService(e.target.value)}
            className="w-full bg-surface-container-low border border-outline-variant px-4 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
          >
            {SERVICE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
            {!SERVICE_OPTIONS.includes(service) && <option value={service}>{service}</option>}
          </select>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="bg-surface-container-low border border-error p-3 text-error font-body text-body-sm"
          >
            {errorMsg}
          </div>
        )}

        {confirmation && (
          <div
            role="status"
            className="bg-surface-container-low border border-success p-4 text-success font-body text-body-sm"
          >
            {confirmation.destination === 'appointments'
              ? `Added to today's eye-test queue at AINAK Gandhi Chowk for ${confirmation.slot}! Our optometrist will confirm via WhatsApp shortly.`
              : `Appointment scheduled for ${formatBookingDate(confirmation.appointmentDate)} at ${confirmation.slot}. Our studio will confirm via WhatsApp closer to your visit.`}
          </div>
        )}

        <footer className="flex items-center justify-end gap-2 pt-4 border-t border-outline-variant mt-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-full border border-outline px-6 py-2.5 text-on-surface hover:bg-surface-container-low transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="font-label text-label-lg">{confirmation ? 'Done' : 'Cancel'}</span>
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-on-primary hover:bg-secondary disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="font-label text-label-lg">
              {submitting ? 'Reserving...' : 'Confirm Appointment'}
            </span>
          </button>
        </footer>
      </form>
    </dialog>
  );
}
