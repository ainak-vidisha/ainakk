import { X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useStudio } from '../context/StudioContext';
import { PRESET_FRAME_PLATES } from '../data/seed';

interface AddFrameModalProps {
  open: boolean;
  onClose: () => void;
}

const CATEGORY_OPTIONS = [
  'Optical',
  'Sunglasses',
  'Optical · Titanium',
  'Sunglasses · Titanium',
  'Optical · Sun Clip',
];

export function AddFrameModal({ open, onClose }: AddFrameModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { addFrame } = useStudio();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('6');
  const [categoryLabel, setCategoryLabel] = useState('Optical');
  const [materialSubtitle, setMaterialSubtitle] = useState('');
  const [specs, setSpecs] = useState('');
  const [imageUrl, setImageUrl] = useState(PRESET_FRAME_PLATES[0].url);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setErrorMsg(null);
      setSubmitting(false);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await addFrame({
        name,
        price: Number(price),
        stock: Number(stock),
        categoryLabel,
        materialSubtitle: materialSubtitle.trim() || 'New Studio Arrival',
        description: `Hand-curated ${categoryLabel.toLowerCase()} frame crafted with ${materialSubtitle.trim() || 'premium atelier materials'}, available for personalized fitting at AINAK Gandhi Chowk.`,
        specs: specs.trim() || 'Custom Prescription Ready · Studio Warranty',
        imageUrl,
      });

      setName('');
      setPrice('');
      setStock('6');
      setCategoryLabel('Optical');
      setMaterialSubtitle('');
      setSpecs('');
      setImageUrl(PRESET_FRAME_PLATES[0].url);
      onClose();
    } catch {
      setErrorMsg('Failed to publish frame to Firestore. Please verify admin access and retry.');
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
      aria-labelledby="add-frame-title"
      className="bg-surface text-on-surface border border-outline-variant p-6 sm:p-8 max-w-lg w-[calc(100%-2rem)] m-auto"
    >
      <header className="flex items-start justify-between gap-4 pb-4 border-b border-outline-variant mb-6">
        <div>
          <h2 id="add-frame-title" className="font-headline text-headline-md text-on-surface">
            Add Frame to Catalog
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Publishes immediately to the live Firestore catalog.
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
            htmlFor="new-frame-name"
            className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
          >
            Frame Name
          </label>
          <input
            id="new-frame-name"
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Malwa Heritage"
            className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="new-frame-price"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Price (₹)
            </label>
            <input
              id="new-frame-price"
              type="number"
              min="0"
              max="500000"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="4490"
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="new-frame-stock"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Initial Stock
            </label>
            <input
              id="new-frame-stock"
              type="number"
              min="0"
              max="10000"
              required
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="new-frame-cat"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Category
            </label>
            <select
              id="new-frame-cat"
              value={categoryLabel}
              onChange={(e) => setCategoryLabel(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
            >
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="new-frame-plate"
              className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
            >
              Studio Plate Photo
            </label>
            <select
              id="new-frame-plate"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
            >
              {PRESET_FRAME_PLATES.map((plate) => (
                <option key={plate.label} value={plate.url}>
                  {plate.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="new-frame-material"
            className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
          >
            Material &amp; Finish (Optional)
          </label>
          <input
            id="new-frame-material"
            type="text"
            maxLength={100}
            value={materialSubtitle}
            onChange={(e) => setMaterialSubtitle(e.target.value)}
            placeholder="e.g. Brushed Bronze Acetate · Polarized"
            className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="new-frame-specs"
            className="font-label text-label-sm uppercase text-on-surface-variant block mb-1"
          >
            Dimensions &amp; Specs (Optional)
          </label>
          <input
            id="new-frame-specs"
            type="text"
            maxLength={140}
            value={specs}
            onChange={(e) => setSpecs(e.target.value)}
            placeholder="e.g. 51-19-145 mm · 15g Titanium"
            className="w-full bg-surface-container-low border border-outline-variant px-4 py-2 font-body text-body-md text-on-surface tabular-nums focus:border-primary focus:outline-none"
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
            {submitting ? 'Saving...' : 'Save Frame'}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
