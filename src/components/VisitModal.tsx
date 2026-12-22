import { X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useStudio } from '../context/StudioContext';
import { formatINR } from '../data/seed';
import {
  FIELD_LIMITS,
  VISIT_STATUSES,
  VISIT_TYPES,
  getTodayLocalDateISO,
  isValidDateISO,
  isValidPhone,
} from '../lib/validation';
import type { CustomerVisit, VisitStatus, VisitType } from '../types';

interface VisitModalProps {
  open: boolean;
  editingVisit?: CustomerVisit | null;
  onClose: () => void;
}

export function VisitModal({ open, editingVisit = null, onClose }: VisitModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { addVisit, updateVisit } = useStudio();
  const isEditing = Boolean(editingVisit);

  const [visitDate, setVisitDate] = useState(getTodayLocalDateISO());
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [visitType, setVisitType] = useState<VisitType>('Lens Change');
  const [frameDetails, setFrameDetails] = useState('');
  const [remarks, setRemarks] = useState('');
  const [amount, setAmount] = useState('');
  const [advanceAmount, setAdvanceAmount] = useState('0');
  const [status, setStatus] = useState<VisitStatus>('In Progress');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setErrorMsg(null);
      setSubmitting(false);
      if (editingVisit) {
        setVisitDate(editingVisit.visitDate || getTodayLocalDateISO());
        setCustomerName(editingVisit.customerName);
        setPhone(editingVisit.phone);
        setVisitType(editingVisit.visitType);
        setFrameDetails(editingVisit.frameDetails);
        setRemarks(editingVisit.remarks);
        setAmount(editingVisit.amount > 0 ? String(editingVisit.amount) : '');
        setAdvanceAmount(String(editingVisit.advanceAmount ?? 0));
        setStatus(editingVisit.status);
      } else {
        setVisitDate(getTodayLocalDateISO());
        setCustomerName('');
        setPhone('');
        setVisitType('Lens Change');
        setFrameDetails('');
        setRemarks('');
        setAmount('');
        setAdvanceAmount('0');
        setStatus('In Progress');
      }
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, editingVisit]);

  const numericTotal = Math.max(0, Number(amount) || 0);
  const numericAdvance = Math.max(0, Number(advanceAmount) || 0);
  const balanceToCollect = Math.max(0, numericTotal - numericAdvance);
  const advanceExceedsTotal = numericAdvance > numericTotal;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!customerName.trim()) {
      setErrorMsg('Please enter customer name.');
      return;
    }
    if (!isValidPhone(phone)) {
      setErrorMsg('Please enter a valid phone number (6–24 digits).');
      return;
    }
    if (!isValidDateISO(visitDate)) {
      setErrorMsg('Please select a valid visit date.');
      return;
    }

    const parsedAmount = amount.trim() === '' ? 0 : Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0 || parsedAmount > FIELD_LIMITS.amount.max) {
      setErrorMsg('Please enter a valid total amount in INR (0 to 500,000).');
      return;
    }

    const parsedAdvance = advanceAmount.trim() === '' ? 0 : Number(advanceAmount);
    if (
      !Number.isFinite(parsedAdvance) ||
      parsedAdvance < 0 ||
      parsedAdvance > FIELD_LIMITS.advanceAmount.max
    ) {
      setErrorMsg('Please enter a valid advance amount (0 or more).');
      return;
    }
    if (parsedAdvance > parsedAmount) {
      setErrorMsg('Advance paid cannot be more than the total amount.');
      return;
    }

    const payload = {
      visitDate,
      customerName,
      phone,
      visitType,
      frameDetails,
      remarks,
      amount: parsedAmount,
      advanceAmount: parsedAdvance,
      status,
    };

    setSubmitting(true);
    try {
      if (editingVisit) {
        await updateVisit(editingVisit.id, payload);
      } else {
        await addVisit(payload);
      }
      onClose();
    } catch {
      setErrorMsg('Failed to save visit record. Please retry.');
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
      aria-labelledby="visit-modal-title"
      className="bg-surface text-on-surface border border-outline-variant p-6 sm:p-8 max-w-xl w-[calc(100%-2rem)] m-auto"
    >
      <header className="flex items-start justify-between gap-4 pb-4 border-b border-outline-variant mb-6">
        <div>
          <h2 id="visit-modal-title" className="font-headline text-headline-md text-on-surface">
            {isEditing ? 'Update Customer Visit' : 'Log Customer Visit'}
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Track lens changes, frame drop-offs, repairs, and pickup remarks.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close visit dialog"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="visit-customer-name"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Customer Name
            </label>
            <input
              id="visit-customer-name"
              type="text"
              required
              maxLength={FIELD_LIMITS.customerName.max}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Rajesh Verma"
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="visit-phone"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Phone / WhatsApp
            </label>
            <input
              id="visit-phone"
              type="tel"
              required
              maxLength={FIELD_LIMITS.phone.max}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXX XXXXX"
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="visit-date"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Visit Date
            </label>
            <input
              id="visit-date"
              type="date"
              required
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="visit-type"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Visit Type
            </label>
            <select
              id="visit-type"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value as VisitType)}
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
            >
              {VISIT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="visit-frame"
            className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
          >
            Frame / Item Details
          </label>
          <input
            id="visit-frame"
            type="text"
            maxLength={FIELD_LIMITS.frameDetails.max}
            value={frameDetails}
            onChange={(e) => setFrameDetails(e.target.value)}
            placeholder="e.g. Customer's own black metal frame, lens change only"
            className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="visit-remarks"
            className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
          >
            Remarks / Notes
          </label>
          <textarea
            id="visit-remarks"
            rows={3}
            maxLength={FIELD_LIMITS.remarks.max}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="e.g. Blue-cut anti-glare lens, Rx -1.50 / -1.75, promised pickup Friday evening"
            className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="visit-amount"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Total Amount (₹)
            </label>
            <input
              id="visit-amount"
              type="number"
              min={0}
              max={FIELD_LIMITS.amount.max}
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 1800"
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="visit-advance"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Advance Paid (₹)
            </label>
            <input
              id="visit-advance"
              type="number"
              min={0}
              max={FIELD_LIMITS.advanceAmount.max}
              step="1"
              value={advanceAmount}
              onChange={(e) => setAdvanceAmount(e.target.value)}
              placeholder="0"
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="visit-status"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Status
            </label>
            <select
              id="visit-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as VisitStatus)}
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
            >
              {VISIT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Automatic Payment Balance Summary */}
        <div
          className={`border px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-surface-container-low ${
            advanceExceedsTotal ? 'border-error' : 'border-outline-variant'
          }`}
        >
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            {advanceExceedsTotal
              ? 'Advance exceeds total amount'
              : numericTotal === 0
                ? 'Balance to Collect'
                : balanceToCollect === 0
                  ? 'Payment Status'
                  : 'Balance to Collect'}
          </span>
          <div className="flex items-center gap-3 font-body text-body-sm tabular-nums">
            <span className="text-on-surface-variant">
              Total {formatINR(numericTotal)} − Adv {formatINR(numericAdvance)}
            </span>
            <strong
              className={`font-label text-label-lg uppercase ${
                advanceExceedsTotal
                  ? 'text-error'
                  : numericTotal > 0 && balanceToCollect === 0
                    ? 'text-success'
                    : 'text-primary'
              }`}
            >
              {numericTotal > 0 && balanceToCollect === 0
                ? 'Fully Paid'
                : formatINR(balanceToCollect)}
            </strong>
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
            {submitting ? 'Saving...' : isEditing ? 'Update Record' : 'Save Visit'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
