import { X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useStudio } from '../context/StudioContext';
import { FIELD_LIMITS } from '../lib/validation';
import type { EyeTestAppointment } from '../types';

interface CompleteCheckupModalProps {
  appointment: EyeTestAppointment | null;
  onClose: () => void;
}

export function CompleteCheckupModal({ appointment, onClose }: CompleteCheckupModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { completeCheckup } = useStudio();
  const [rightEye, setRightEye] = useState('');
  const [leftEye, setLeftEye] = useState('');
  const [prescriptionNotes, setPrescriptionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (appointment) {
      setRightEye(appointment.rightEye ?? '');
      setLeftEye(appointment.leftEye ?? '');
      setPrescriptionNotes(appointment.prescriptionNotes ?? '');
      setErrorMsg(null);
      setSubmitting(false);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [appointment]);

  if (!appointment) return null;

  const isAlreadyCompleted = appointment.status === 'Completed';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await completeCheckup(appointment.id, {
        rightEye,
        leftEye,
        prescriptionNotes,
      });
      onClose();
    } catch {
      setErrorMsg('Unable to save eye number and complete checkup. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="checkup-modal-title"
      className="bg-surface text-on-surface border border-outline-variant p-6 sm:p-8 max-w-lg w-[calc(100%-2rem)] m-auto"
    >
      <header className="flex items-start justify-between gap-4 pb-4 border-b border-outline-variant mb-6">
        <div>
          <h2 id="checkup-modal-title" className="font-headline text-headline-md text-on-surface">
            {isAlreadyCompleted ? 'Update Eye Prescription' : 'Finish Checkup & Eye Number'}
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            {appointment.patronName} · {appointment.slot} · {appointment.phone}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close checkup dialog"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="rx-right-eye"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Right Eye (OD) Number
            </label>
            <input
              id="rx-right-eye"
              type="text"
              maxLength={FIELD_LIMITS.rightEye.max}
              value={rightEye}
              onChange={(e) => setRightEye(e.target.value)}
              placeholder="e.g. -1.50 SPH / -0.50 x 90"
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2.5 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="rx-left-eye"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Left Eye (OS) Number
            </label>
            <input
              id="rx-left-eye"
              type="text"
              maxLength={FIELD_LIMITS.leftEye.max}
              value={leftEye}
              onChange={(e) => setLeftEye(e.target.value)}
              placeholder="e.g. -1.25 SPH"
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2.5 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="rx-notes"
            className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
          >
            PD / Add Power / Notes (Optional)
          </label>
          <textarea
            id="rx-notes"
            rows={3}
            maxLength={FIELD_LIMITS.prescriptionNotes.max}
            value={prescriptionNotes}
            onChange={(e) => setPrescriptionNotes(e.target.value)}
            placeholder="e.g. PD 62mm, Reading +1.00, recommended blue-cut anti-glare lenses"
            className="w-full bg-surface-container-low border border-outline-variant px-4 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:outline-none resize-y"
          />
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
              : isAlreadyCompleted
                ? 'Save Eye Number'
                : 'Mark Finished & Save'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
