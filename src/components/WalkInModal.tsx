import { X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useStudio } from '../context/StudioContext';
import { AVAILABLE_TIME_SLOTS } from '../data/seed';
import { formatBookingDate, getTodayLocalDateISO, isValidDateISO, isValidPhone } from '../lib/validation';

interface WalkInModalProps {
  open: boolean;
  onClose: () => void;
}

export function WalkInModal({ open, onClose }: WalkInModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { addAppointment } = useStudio();
  const today = getTodayLocalDateISO();
  const [name, setName] = useState('');
  const [date, setDate] = useState(today);
  const [slot, setSlot] = useState<string>('6:00 PM');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState('Walk-In Refraction');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setDate(getTodayLocalDateISO());
      setErrorMsg(null);
      setSubmitting(false);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isFutureDate = date > today;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg('Please enter patron name.');
      return;
    }
    if (!isValidPhone(phone)) {
      setErrorMsg('Please enter a valid phone number (6–24 digits).');
      return;
    }
    const currentToday = getTodayLocalDateISO();
    if (!isValidDateISO(date) || date < currentToday) {
      setErrorMsg('Please select today or a future date.');
      return;
    }

    setSubmitting(true);
    try {
      await addAppointment({
        patronName: name,
        slot,
        phone,
        service,
        appointmentDate: date,
        initialStatus: 'Checked In',
      });

      setName('');
      setDate(getTodayLocalDateISO());
      setSlot('6:00 PM');
      setPhone('');
      setService('Walk-In Refraction');
      onClose();
    } catch (error) {
      setErrorMsg(
        error instanceof Error && error.message
          ? error.message
          : 'Failed to save appointment to Firestore. Please retry.'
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
      aria-labelledby="walkin-title"
      className="bg-surface text-on-surface border border-outline-variant p-6 sm:p-8 max-w-lg w-[calc(100%-2rem)] m-auto"
    >
      <header className="flex items-start justify-between gap-4 pb-4 border-b border-outline-variant mb-6">
        <div>
          <h2 id="walkin-title" className="font-headline text-headline-md text-on-surface">
            {isFutureDate ? 'Schedule Future Eye Test' : 'Add Walk-In Eye Test'}
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            {isFutureDate
              ? `Schedules patron in Future Checkups for ${formatBookingDate(date)}.`
              : "Assigns patron to today's Gandhi Chowk refraction queue."}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label
            htmlFor="walkin-name"
            className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
          >
            Patron Name
          </label>
          <input
            id="walkin-name"
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Siddharth Patel"
            className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="walkin-date"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Date
            </label>
            <input
              id="walkin-date"
              type="date"
              required
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="walkin-slot"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Time Slot
            </label>
            <select
              id="walkin-slot"
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            >
              {AVAILABLE_TIME_SLOTS.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="walkin-phone"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Phone
            </label>
            <input
              id="walkin-phone"
              type="tel"
              required
              maxLength={24}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXX XXXXX"
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="walkin-service"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Service
            </label>
            <select
              id="walkin-service"
              value={service}
              onChange={(e) => setService(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="Walk-In Refraction">Walk-In Refraction</option>
              <option value="Digital Refraction">Digital Refraction</option>
              <option value="Contact Lens Fitting">Contact Lens Fitting</option>
              <option value="Progressive Lens Trial">Progressive Lens Trial</option>
            </select>
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="text-error font-body text-body-sm">
            {errorMsg}
          </p>
        )}

        <footer className="flex items-center justify-end gap-2 pt-4 border-t border-outline-variant mt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-outline px-6 py-2 font-label text-label-lg text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-primary px-6 py-2 font-label text-label-lg text-on-primary hover:bg-secondary disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting
              ? 'Saving...'
              : isFutureDate
                ? 'Schedule Checkup'
                : "Add to Today's Queue"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
