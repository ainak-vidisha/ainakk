import { MessageCircle, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useStudio } from '../context/StudioContext';
import { buildWhatsAppUrl, formatINR } from '../data/seed';
import type { EyewearFrame } from '../types';
import { EditorialImage } from './EditorialImage';

interface FrameModalProps {
  frame: EyewearFrame | null;
  onClose: () => void;
  onBookTryOn: (frame: EyewearFrame) => void;
}

export function FrameModal({ frame, onClose, onBookTryOn }: FrameModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { addLead } = useStudio();
  const [showInquiryForm, setShowInquiryForm] = useState(false);
  const [visitorName, setVisitorName] = useState('');
  const [visitorNote, setVisitorNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [leadLogged, setLeadLogged] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (frame) {
      setShowInquiryForm(false);
      setVisitorName('');
      setVisitorNote('');
      setSubmitting(false);
      setErrorMsg(null);
      setLeadLogged(false);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [frame]);

  if (!frame) return null;

  const formattedPrice = formatINR(frame.price);
  const defaultWaText = `Hello AINAK Vidisha, I would like to inquire about the ${frame.name} (${formattedPrice}).`;
  const waHref = buildWhatsAppUrl(
    visitorNote.trim() ? `${defaultWaText} ${visitorNote.trim()}` : defaultWaText
  );

  const handleLogLead = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await addLead({
        patronName: visitorName.trim() || 'Storefront Visitor',
        frameName: frame.name,
        framePrice: frame.price,
        message:
          visitorNote.trim() ||
          `Interested in trying the ${frame.name} (${formattedPrice}) at Gandhi Chowk.`,
      });
      setLeadLogged(true);
    } catch {
      setErrorMsg('Could not save your inquiry right now. Please message us directly on WhatsApp.');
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
      aria-labelledby="frame-modal-title"
      className="bg-surface text-on-surface border border-outline-variant p-6 sm:p-8 max-w-2xl w-[calc(100%-2rem)] m-auto"
    >
      <header className="flex items-start justify-between gap-4 pb-4 border-b border-outline-variant mb-6">
        <div>
          <span className="font-label text-label-sm uppercase text-primary block mb-1">
            AINAK Atelier Frame
          </span>
          <h2 id="frame-modal-title" className="font-headline text-headline-md text-on-surface">
            {frame.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close frame inspection"
          className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6 items-center">
        <div className="rounded-t-full border border-outline-variant p-1">
          <div className="rounded-t-full overflow-hidden aspect-[3/4] bg-surface-container-low">
            <EditorialImage src={frame.imageUrl} alt={frame.imageAlt} title={frame.name} />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-3">
            <div className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tabular-nums">
              {formattedPrice}
            </div>
            <span
              className={`font-label text-label-sm uppercase ${
                frame.stock === 0
                  ? 'text-error'
                  : frame.stock <= 2
                    ? 'text-warning'
                    : 'text-success'
              }`}
            >
              {frame.stock === 0
                ? 'Made to Order'
                : frame.stock <= 2
                  ? `${frame.stock} Left in Studio`
                  : 'In Studio'}
            </span>
          </div>

          <p className="font-body text-body-md text-on-surface-variant">{frame.description}</p>

          <div className="pt-3 border-t border-outline-variant">
            <span className="font-label text-label-sm uppercase text-on-surface-variant block mb-1">
              Category
            </span>
            <span className="font-body text-body-sm text-on-surface">{frame.categoryLabel}</span>
          </div>

          <div className="pt-3 border-t border-outline-variant">
            <span className="font-label text-label-sm uppercase text-on-surface-variant block mb-1">
              Specifications
            </span>
            <span className="font-body text-body-sm text-on-surface tabular-nums">
              {frame.specs}
            </span>
          </div>
        </div>
      </div>

      {showInquiryForm && (
        <form
          onSubmit={handleLogLead}
          className="mb-6 bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-3"
        >
          <span className="font-label text-label-sm uppercase text-primary">
            Send Inquiry to Studio Desk
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              maxLength={80}
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              placeholder="Your name"
              className="w-full bg-surface border border-outline-variant px-3 py-2 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
            />
            <input
              type="text"
              maxLength={400}
              value={visitorNote}
              onChange={(e) => setVisitorNote(e.target.value)}
              placeholder="Lens power or question..."
              className="w-full bg-surface border border-outline-variant px-3 py-2 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p role="alert" className="text-error font-body text-body-sm">
              {errorMsg}
            </p>
          )}

          {leadLogged ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-success font-body text-body-sm">
              <span>Inquiry received by the AINAK Studio desk.</span>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="font-label text-label-sm uppercase underline underline-offset-4 text-primary"
              >
                Open WhatsApp Chat
              </a>
            </div>
          ) : (
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowInquiryForm(false)}
                className="rounded-full border border-outline-variant px-4 py-1.5 font-label text-label-sm uppercase text-on-surface hover:bg-surface-container cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-primary px-4 py-1.5 font-label text-label-sm uppercase text-on-primary hover:bg-secondary disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Sending...' : 'Send Inquiry'}
              </button>
            </div>
          )}
        </form>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-outline-variant">
        <button
          type="button"
          onClick={() => setShowInquiryForm((v) => !v)}
          className="font-label text-label-sm uppercase text-on-surface-variant hover:text-primary underline underline-offset-4 transition-colors cursor-pointer"
        >
          {showInquiryForm ? 'Hide Note Form' : 'Leave Studio Note'}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const target = frame;
              onClose();
              onBookTryOn(target);
            }}
            className="inline-flex items-center justify-center rounded-full border border-outline px-6 py-2.5 text-on-surface hover:bg-surface-container-low transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="font-label text-label-lg">Try In Studio</span>
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              if (!leadLogged) {
                void addLead({
                  patronName: visitorName.trim() || 'Storefront Visitor',
                  frameName: frame.name,
                  framePrice: frame.price,
                  message:
                    visitorNote.trim() ||
                    `WhatsApp inquiry for ${frame.name} (${formattedPrice}).`,
                })
                  .then(() => setLeadLogged(true))
                  .catch(() => {
                    // Do not block WhatsApp navigation
                  });
              }
            }}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-on-primary hover:bg-secondary transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span className="font-label text-label-lg">Inquire on WhatsApp</span>
          </a>
        </div>
      </footer>
    </dialog>
  );
}
