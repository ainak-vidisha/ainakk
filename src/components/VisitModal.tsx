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
  const [paidFull, setPaidFull] = useState(false);
  const [advanceAmount, setAdvanceAmount] = useState('0');
  const [status, setStatus] = useState<VisitStatus>('In Progress');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const today = getTodayLocalDateISO();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setErrorMsg(null);
      setSubmitting(false);
      if (editingVisit) {
        const currentToday = getTodayLocalDateISO();
        const safeDate =
          editingVisit.visitDate && editingVisit.visitDate <= currentToday
            ? editingVisit.visitDate
            : currentToday;
        const editTotal = Math.max(0, Number(editingVisit.amount) || 0);
        const editAdvance = Math.max(0, Number(editingVisit.advanceAmount ?? 0) || 0);
        const isAlreadyPaidFull = editTotal > 0 && editAdvance >= editTotal;
        setVisitDate(safeDate);
        setCustomerName(editingVisit.customerName);
        setPhone(editingVisit.phone);
        setVisitType(editingVisit.visitType);
        setFrameDetails(editingVisit.frameDetails);
        setRemarks(editingVisit.remarks);
        setAmount(editTotal > 0 ? String(editTotal) : '');
        setPaidFull(isAlreadyPaidFull);
        setAdvanceAmount(String(editAdvance));
        setStatus(editingVisit.status);
      } else {
        setVisitDate(getTodayLocalDateISO());
        setCustomerName('');
        setPhone('');
        setVisitType('Lens Change');
        setFrameDetails('');
        setRemarks('');
        setAmount('');
        setPaidFull(false);
        setAdvanceAmount('0');
        setStatus('In Progress');
      }
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, editingVisit]);

  const numericTotal = Math.max(0, Number(amount) || 0);
  const numericAdvance = paidFull ? numericTotal : Math.max(0, Number(advanceAmount) || 0);
  const balanceToCollect = Math.max(0, numericTotal - numericAdvance);
  const advanceExceedsTotal = !paidFull && numericAdvance > numericTotal;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const currentToday = getTodayLocalDateISO();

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
    if (visitDate > currentToday) {
      setErrorMsg('Visit date cannot be in the future.');
      return;
    }

    const parsedAmount = amount.trim() === '' ? 0 : Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0 || parsedAmount > FIELD_LIMITS.amount.max) {
      setErrorMsg('Please enter a valid total amount in INR (0 to 500,000).');
      return;
    }

    const parsedAdvance = paidFull
      ? parsedAmount
      : advanceAmount.trim() === ''
        ? 0
        : Number(advanceAmount);
    if (
      !Number.isFinite(parsedAdvance) ||
      parsedAdvance < 0 ||
      parsedAdvance > FIELD_LIMITS.advanceAmount.max
    ) {
      setErrorMsg('Please enter a valid amount paid (0 or more).');
      return;
    }
    if (parsedAdvance > parsedAmount) {
      setErrorMsg('Amount paid cannot be more than the total amount.');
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
              max={today}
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

        {/* Paid Full vs Partial Payment Selection */}
        <div className="border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-sm uppercase text-on-surface-variant">
              Paid Full Amount Now?
            </span>
            <div className="inline-flex items-center gap-2" role="radiogroup" aria-label="Paid full amount now">
              <button
                type="button"
                role="radio"
                aria-checked={paidFull}
                onClick={() => {
                  setPaidFull(true);
                  setErrorMsg(null);
                }}
                className={`rounded-full px-4 py-1.5 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap ${
                  paidFull
                    ? 'bg-success text-on-success'
                    : 'border border-outline-variant bg-surface text-on-surface hover:bg-surface-container'
                }`}
              >
                Yes, Paid Full
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={!paidFull}
                onClick={() => {
                  setPaidFull(false);
                  if (numericAdvance >= numericTotal && numericTotal > 0) {
                    setAdvanceAmount('0');
                  }
                  setErrorMsg(null);
                }}
                className={`rounded-full px-4 py-1.5 font-label text-label-sm uppercase transition-colors cursor-pointer whitespace-nowrap ${
                  !paidFull
                    ? 'bg-primary text-on-primary'
                    : 'border border-outline-variant bg-surface text-on-surface hover:bg-surface-container'
                }`}
              >
                No, Partial / Unpaid
              </button>
            </div>
          </div>

          {!paidFull && (
            <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-2 border-t border-outline-variant">
              <div className="flex-1">
                <label
                  htmlFor="visit-advance"
                  className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
                >
                  Amount Paid Now (₹)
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
                  className="w-full bg-surface border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
                />
              </div>
              <div className="sm:text-right pb-1 shrink-0">
                <span className="font-label text-label-sm uppercase text-on-surface-variant block">
                  {advanceExceedsTotal ? 'Overpaid' : 'Amount Left'}
                </span>
                <strong
                  className={`font-label text-label-lg uppercase tabular-nums ${
                    advanceExceedsTotal
                      ? 'text-error'
                      : balanceToCollect > 0
                        ? 'text-primary'
                        : 'text-success'
                  }`}
                >
                  {advanceExceedsTotal
                    ? 'Exceeds Total'
                    : balanceToCollect === 0 && numericTotal > 0
                      ? '₹0 Left'
                      : formatINR(balanceToCollect)}
                </strong>
              </div>
            </div>
          )}

          {paidFull && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant font-body text-body-sm tabular-nums">
              <span className="text-on-surface-variant">
                Paid {formatINR(numericTotal)} of {formatINR(numericTotal)}
              </span>
              <strong className="font-label text-label-sm uppercase text-success">
                {numericTotal > 0 ? 'Fully Paid · ₹0 Left' : 'Marked Paid Full'}
              </strong>
            </div>
          )}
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
