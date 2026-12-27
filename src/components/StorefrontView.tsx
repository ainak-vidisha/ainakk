import { ArrowUpRight, Calendar, ChevronDown, Glasses, MessageCircle, Phone, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStudio } from '../context/StudioContext';
import {
  AVAILABLE_TIME_SLOTS,
  FRAME_LOOKBOOK,
  STUDIO_CONTACT,
  STUDIO_GALLERY,
  STUDIO_IMAGES,
  STUDIO_LOGO_URL,
  buildWhatsAppUrl,
  formatINR,
} from '../data/seed';
import { formatBookingDate, getTodayLocalDateISO, isValidDateISO } from '../lib/validation';
import type { EyewearFrame, FrameFilterCategory } from '../types';
import { BookingModal } from './BookingModal';
import { EditorialImage } from './EditorialImage';
import { FrameModal } from './FrameModal';
import {
  GoogleLocationAndReviews,
  type LiveGoogleRatingSummary,
} from './GoogleLocationAndReviews';

// Toggle to true to show the Collections nav link, CTA, and Signature Frames gallery again.
const SHOW_COLLECTIONS = false;

const LOCAL_SERVICES = [
  {
    eyebrow: 'Prescription Eyewear',
    title: 'Specs, Glasses & Chashme',
    body: 'Full-rim, half-rim browline, aviator, rimless, and lightweight beta-titanium frames fitted with accurate power lenses in Vidisha.',
  },
  {
    eyebrow: 'Lens Upgrades',
    title: 'Zeiss, Crizal & Blue-Cut',
    body: 'Anti-glare computer glasses, high-index thin lenses, photochromic day-night lenses, and progressive lenses calibrated for clarity.',
  },
  {
    eyebrow: 'Soft & Toric Optics',
    title: 'Contact Lenses & Trials',
    body: 'Daily, monthly, astigmatism (toric), and natural-tint contact lenses with hygienic in-studio fitting and guidance.',
  },
  {
    eyebrow: 'Frame Care',
    title: 'Lens Change & Repairs',
    body: 'Bring your own frame to Gandhi Chowk for fresh prescription lenses, nose-pad replacement, alignment, and hinge tuning.',
  },
] as const;

const LOCAL_FAQS = [
  {
    question: 'Where can I buy specs, glasses, or chashme in Vidisha?',
    answer:
      'AINAK — The Complete Eyewear Studio is located at Shop No. 1, Gandhi Chowk, Laxmi Complex, Neemtal Chouraha, Swarnkar Colony, Vidisha (MP 464001). We offer everyday optical frames, beta-titanium specs, browline and aviator chashme, and custom prescription eyewear.',
  },
  {
    question: 'Are contact lenses and lens fittings available at AINAK Vidisha?',
    answer:
      'Yes. We stock daily, monthly, toric, and cosmetic contact lenses with guided in-studio contact lens trials and fittings tailored to your prescription.',
  },
  {
    question: 'Can I book a digital eye test in Gandhi Chowk, Vidisha?',
    answer:
      'Yes. Reserve a 20-minute computerized digital eye exam right here on our website with half-hour slots from 11:30 AM to 9:00 PM, or walk in daily from 10:00 AM to 9:30 PM.',
  },
  {
    question: 'Which lens brands do you fit for power glasses and blue-cut chashme?',
    answer:
      'We fit genuine Zeiss and Crizal lenses, single-vision power lenses, blue-cut anti-glare computer glasses, high-index thin lenses, photochromic lenses, and progressive lenses.',
  },
  {
    question: 'Do you replace lenses in my existing frame or repair glasses?',
    answer:
      'Yes. Bring your own spectacles to our Laxmi Complex studio for new lens fitting, frame adjustments, nose pads, and quick repairs.',
  },
] as const;

const FILTER_OPTIONS: { id: FrameFilterCategory; label: string }[] = [
  { id: 'all', label: 'All Frames' },
  { id: 'optical', label: 'Optical' },
  { id: 'sunglasses', label: 'Sunglasses' },
  { id: 'titanium', label: 'Titanium' },
];

export function StorefrontView() {
  const { frames, framesLoading, framesError, addLead } = useStudio();
  const today = getTodayLocalDateISO();
  const [activeFilter, setActiveFilter] = useState<FrameFilterCategory>('all');
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [selectedSlot, setSelectedSlot] = useState<string>('5:00 PM');
  const [inspectedFrame, setInspectedFrame] = useState<EyewearFrame | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingService, setBookingService] = useState('Digital Refraction');
  const [liveRating, setLiveRating] = useState<LiveGoogleRatingSummary | null>(null);

  const filteredFrames = useMemo(() => {
    if (activeFilter === 'all') return frames;
    return frames.filter((frame) => frame.categories.includes(activeFilter));
  }, [frames, activeFilter]);

  const openBooking = (service = 'Digital Refraction') => {
    setBookingService(service);
    setBookingOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Top Studio Utility Bar & Centered Magazine Masthead */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-sm border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 md:px-10 py-2.5 md:py-3.5">
          <div className="grid grid-cols-3 items-center gap-3 md:gap-4">
            {/* Left Navigation Links */}
            <nav aria-label="Primary sections" className="flex items-center gap-4 lg:gap-6">
              {SHOW_COLLECTIONS && (
                <a
                  href="#collections"
                  className="font-label text-label-sm uppercase text-on-surface hover:text-primary transition-colors whitespace-nowrap shrink-0"
                >
                  Collections
                </a>
              )}
              <a
                href="#eye-exam"
                className="font-label text-label-sm uppercase text-on-surface hover:text-primary transition-colors whitespace-nowrap shrink-0"
              >
                Eye Exam
              </a>
              <a
                href="#visit-us"
                className="hidden md:inline-block font-label text-label-sm uppercase text-on-surface hover:text-primary transition-colors whitespace-nowrap shrink-0"
              >
                Map &amp; Reviews
              </a>
            </nav>

            {/* Centered Editorial Masthead */}
            <a href="#top" className="flex items-center justify-center gap-2 md:gap-2.5 group">
              <img
                src={STUDIO_LOGO_URL}
                alt="AINAK logo"
                className="w-8 h-8 md:w-10 md:h-10 object-contain invert mix-blend-multiply shrink-0"
              />
              <div className="flex flex-col items-start text-left">
                <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface tracking-tight leading-none whitespace-nowrap">
                  AINAK
                </span>
                <span className="hidden sm:block font-label text-label-sm uppercase text-on-surface-variant mt-0.5 whitespace-nowrap">
                  Vidisha
                </span>
              </div>
            </a>

            {/* Right Corner Actions (no admin link exposed to public visitors) */}
            <div className="flex items-center justify-end gap-3 md:gap-4">
              <button
                type="button"
                onClick={() => openBooking('Digital Refraction')}
                className="hidden sm:inline-flex items-center font-label text-label-sm uppercase text-on-surface hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Book Test
              </button>
              <a
                href={buildWhatsAppUrl(
                  'Hello AINAK Vidisha, I would like to inquire about your luxury eyewear collection.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-primary px-3 md:px-4 py-1.5 text-primary hover:bg-primary hover:text-on-primary transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="font-label text-label-sm uppercase">WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Band 1: Passe-Partout Editorial Hero */}
        <section className="max-w-7xl mx-auto px-4 md:px-10 py-6 md:py-10 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-6 flex flex-col items-start gap-4 md:gap-5">
              <a
                href="#reviews"
                className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-4 py-1.5 hover:border-primary transition-colors"
              >
                <Star
                  className="w-3.5 h-3.5 text-accent fill-accent shrink-0"
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm uppercase text-on-surface tabular-nums">
                  {liveRating?.rating !== null && liveRating?.rating !== undefined
                    ? `${liveRating.rating.toFixed(1)} Google Rated${
                        liveRating.userRatingCount !== null
                          ? ` · ${liveRating.userRatingCount} Reviews`
                          : ''
                      }`
                    : 'Google Reviews · Rate Us in Vidisha'}
                </span>
              </a>

              <h1 className="font-display text-display-xl-mobile sm:text-[52px] sm:leading-[56px] lg:text-display-xl text-on-surface text-balance">
                Architectural eyewear, <em className="italic text-primary">curated</em> for Vidisha.
              </h1>

              <p className="font-headline text-body-lg text-on-surface-variant max-w-prose text-pretty">
                Your trusted optical studio in Gandhi Chowk for specs, glasses, chashme,
                sunglasses, and contact lenses—paired with Zeiss &amp; Crizal optics and digital
                eye exams.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => openBooking('Digital Refraction')}
                  className="inline-flex items-center justify-center rounded-full bg-primary text-on-primary px-6 py-3 transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="font-label text-label-lg">Book Eye Test</span>
                </button>

                {SHOW_COLLECTIONS && (
                  <a
                    href="#collections"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-primary bg-surface-container-low text-on-surface px-6 py-3 transition-colors hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary whitespace-nowrap shrink-0"
                  >
                    <Glasses className="w-4 h-4 text-primary" aria-hidden="true" />
                    <span className="font-label text-label-lg">Browse Collection</span>
                  </a>
                )}
              </div>

              {/* Quiet Studio Metadata Strip */}
              <div className="w-full pt-6 mt-2 border-t border-outline-variant grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <span className="font-label text-label-sm uppercase text-on-surface-variant block">
                    Atelier Location
                  </span>
                  <span className="font-body text-body-sm text-on-surface">
                    {STUDIO_CONTACT.locationShort}
                  </span>
                </div>
                <div>
                  <span className="font-label text-label-sm uppercase text-on-surface-variant block">
                    Open Daily
                  </span>
                  <span className="font-body text-body-sm text-on-surface tabular-nums">
                    {STUDIO_CONTACT.hours}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="font-label text-label-sm uppercase text-on-surface-variant block">
                    Optics Partners
                  </span>
                  <span className="font-body text-body-sm text-on-surface">
                    Zeiss &amp; Crizal Precision
                  </span>
                </div>
              </div>
            </div>

            {/* Passe-Partout Hero Plate with Offset Hairline */}
            <div className="lg:col-span-6">
              <div className="border border-outline-variant p-3 md:p-4 bg-surface-container-low">
                <div className="overflow-hidden aspect-[4/3] lg:aspect-[5/4] lg:max-h-[460px] w-full bg-surface-container">
                  <EditorialImage
                    src={STUDIO_IMAGES.heroAtelier}
                    alt="Tortoiseshell and brushed gold optical frames on warm travertine stone at AINAK Vidisha"
                    title="Atelier Edit · 2026"
                  />
                </div>
                <div className="flex items-baseline justify-between gap-4 pt-3">
                  <span className="font-headline text-headline-sm text-on-surface text-balance">
                    Atelier Edit · 2026
                  </span>
                  <span className="font-label text-label-sm uppercase text-on-surface-variant whitespace-nowrap">
                    Plate No. 01
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Band 2: Quiet Tinted-Paper Statement Interval */}
        <section className="bg-surface-container-low border-y border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 md:px-10 py-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="flex flex-col gap-1 md:border-r md:border-outline-variant md:pr-6">
                <span className="font-label text-label-sm uppercase text-primary">
                  Material Craft
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Japanese Beta-Titanium
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                  Featherweight, hypoallergenic frames engineered for all-day poise without bridge
                  pressure.
                </p>
              </div>
              <div className="flex flex-col gap-1 md:border-r md:border-outline-variant md:pr-6">
                <span className="font-label text-label-sm uppercase text-primary">
                  Clinical Precision
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Digital Eye Refraction
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                  20-minute private optometry exam with glare-free Zeiss and Crizal lens
                  calibration.
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-primary">
                  Bespoke Styling
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Face-Shape Fitting
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                  One-on-one temple adjustment and silhouette pairing at our Laxmi Complex studio.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Band 2B: Studio Counter Frame Lookbook (real studio photography, Collections tab stays hidden) */}
        <section className="max-w-7xl mx-auto px-4 md:px-10 py-14 md:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-5 border-b border-outline-variant">
            <div>
              <span className="font-label text-label-sm uppercase text-primary block mb-1">
                From the Studio Counter
              </span>
              <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
                Recent Eyewear Highlights
              </h2>
            </div>
            <a
              href={buildWhatsAppUrl(
                'Hello AINAK Vidisha, I saw your eyewear highlights on the website and would like to inquire about availability.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-label text-label-sm uppercase text-primary hover:text-secondary transition-colors whitespace-nowrap shrink-0"
            >
              <span>Inquire on WhatsApp</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FRAME_LOOKBOOK.map((item) => (
              <figure
                key={item.title}
                className="bg-surface border border-outline-variant p-3 flex flex-col gap-3"
              >
                <div
                  className={`overflow-hidden aspect-[4/3] ${
                    item.fit === 'contain' ? 'bg-white' : 'bg-surface-container-low'
                  }`}
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    className={`w-full h-full ${
                      item.fit === 'contain' ? 'object-contain p-3' : 'object-cover'
                    }`}
                  />
                </div>
                <figcaption className="flex items-baseline justify-between gap-3 pt-1">
                  <span className="font-headline text-headline-sm text-on-surface">
                    {item.title}
                  </span>
                  <span className="font-label text-label-sm uppercase text-on-surface-variant text-right">
                    {item.subtitle}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Band 2C: Inside Our Vidisha Studio Gallery */}
        <section className="bg-surface-container-low border-t border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 md:px-10 py-14 md:py-16">
            <div className="mb-8 pb-5 border-b border-outline-variant">
              <span className="font-label text-label-sm uppercase text-primary block mb-1">
                Gandhi Chowk · Laxmi Complex
              </span>
              <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
                Inside Our Vidisha Studio
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
              {STUDIO_GALLERY.map((photo, idx) => (
                <figure
                  key={photo.caption}
                  className={`bg-surface border border-outline-variant p-3 flex flex-col justify-between gap-3 ${
                    idx === 0
                      ? 'md:col-span-5 md:row-span-2'
                      : idx === 1
                        ? 'md:col-span-7'
                        : idx === 2
                          ? 'md:col-span-4'
                          : 'md:col-span-3'
                  }`}
                >
                  <div
                    className={`overflow-hidden bg-surface-container w-full ${
                      idx === 0
                        ? 'aspect-[3/4] md:aspect-auto md:h-full md:min-h-[380px]'
                        : 'aspect-[4/3]'
                    }`}
                  >
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="flex items-baseline justify-between gap-3">
                    <span className="font-headline text-headline-sm text-on-surface">
                      {photo.caption}
                    </span>
                    <span className="font-label text-label-sm uppercase text-on-surface-variant whitespace-nowrap">
                      {photo.sublabel}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* Band 3: Curated Frame Showcase with Hairline Arch Keyline Cards (hidden via SHOW_COLLECTIONS flag) */}
        {SHOW_COLLECTIONS && (
        <section id="collections" className="max-w-7xl mx-auto px-4 md:px-10 py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 pb-6 border-b border-outline-variant">
            <div>
              <span className="font-label text-label-sm uppercase text-primary block mb-1">
                Curated Gallery
              </span>
              <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
                Signature Frames
              </h2>
            </div>

            {/* Interactive Category Filter Chips */}
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter eyewear collection"
            >
              {FILTER_OPTIONS.map((opt) => {
                const isActive = activeFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveFilter(opt.id)}
                    className={`inline-flex items-center justify-center rounded-full px-4 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-primary text-on-primary'
                        : 'border border-outline-variant bg-transparent text-on-surface hover:bg-surface-container-low'
                    }`}
                  >
                    <span className="font-label text-label-sm uppercase">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3-Column Hairline Arch Keyline Media Card Grid */}
          {framesLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="bg-surface p-4 border border-outline-variant flex flex-col gap-4 animate-pulse"
                >
                  <div className="rounded-t-full border border-outline-variant p-1">
                    <div className="rounded-t-full bg-surface-container-low aspect-[3/4]" />
                  </div>
                  <div className="h-5 w-2/3 bg-surface-container-low" />
                  <div className="h-4 w-full bg-surface-container-low" />
                </div>
              ))}
            </div>
          ) : framesError ? (
            <div className="border border-error/40 bg-surface-container-low p-10 text-center">
              <p className="font-headline text-headline-sm text-on-surface mb-2">
                {framesError}
              </p>
              <p className="font-body text-body-sm text-on-surface-variant">
                Please contact our Gandhi Chowk studio on WhatsApp for today&apos;s available
                pieces.
              </p>
            </div>
          ) : filteredFrames.length === 0 ? (
            <div className="border border-outline-variant bg-surface-container-low p-12 text-center flex flex-col items-center gap-3">
              <p className="font-headline text-headline-sm text-on-surface">
                {frames.length === 0
                  ? 'Our seasonal eyewear edit is being prepared.'
                  : 'No frames in this category right now.'}
              </p>
              <p className="font-body text-body-sm text-on-surface-variant max-w-md">
                {frames.length === 0
                  ? 'Visit our Gandhi Chowk atelier or message us on WhatsApp to preview new arrivals.'
                  : 'Try another filter to explore our full studio collection.'}
              </p>
              {activeFilter !== 'all' ? (
                <button
                  type="button"
                  onClick={() => setActiveFilter('all')}
                  className="font-label text-label-sm uppercase text-primary underline underline-offset-4 cursor-pointer"
                >
                  Show All Frames
                </button>
              ) : (
                <a
                  href={buildWhatsAppUrl(
                    'Hello AINAK Vidisha, I would like to preview your current eyewear arrivals.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-primary text-on-primary px-5 py-2 font-label text-label-sm uppercase hover:bg-secondary transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Message Concierge</span>
                </a>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-stretch">
              {filteredFrames.map((frame) => {
                const priceLabel = formatINR(frame.price);
                return (
                  <article
                    key={frame.id}
                    className="flex flex-col justify-between bg-surface p-4 border border-outline-variant h-full transition-colors hover:border-outline"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setInspectedFrame(frame)}
                        className="w-full block text-left rounded-t-full border border-outline-variant p-1 mb-4 cursor-pointer group focus-visible:outline-2 focus-visible:outline-primary"
                        aria-label={`Inspect ${frame.name}`}
                      >
                        <div className="rounded-t-full overflow-hidden bg-surface-container-low aspect-[3/4]">
                          <EditorialImage
                            src={frame.imageUrl}
                            alt={frame.imageAlt}
                            title={frame.name}
                            className="transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                      </button>

                      <header className="flex items-baseline justify-between gap-2 mb-1">
                        <h3 className="font-headline text-headline-sm text-on-surface">
                          {frame.name}
                        </h3>
                        <span className="font-body text-body-md text-on-surface tabular-nums shrink-0">
                          {priceLabel}
                        </span>
                      </header>
                      <p className="font-body text-body-sm text-on-surface-variant mb-4">
                        {frame.cardSummary}
                      </p>
                    </div>

                    <footer className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant">
                      <button
                        type="button"
                        onClick={() => setInspectedFrame(frame)}
                        className="font-label text-label-sm uppercase text-on-surface hover:text-primary transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Inspect Frame
                      </button>
                      <a
                        href={buildWhatsAppUrl(
                          `Hello AINAK Vidisha, I am interested in the ${frame.name} (${priceLabel}).`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          void addLead({
                            patronName: 'Storefront Visitor',
                            frameName: frame.name,
                            framePrice: frame.price,
                            message: `WhatsApp inquiry for ${frame.name} (${priceLabel}).`,
                          }).catch(() => {
                            // Keep WhatsApp navigation smooth even if logging fails
                          });
                        }}
                        className="font-label text-label-sm uppercase text-primary hover:text-secondary transition-colors whitespace-nowrap"
                      >
                        WhatsApp
                      </a>
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </section>
        )}

        {/* Band 4: Deep Brushed-Bronze Eye Exam & Studio Booking Band */}
        <section id="eye-exam" className="bg-primary text-on-primary">
          <div className="max-w-7xl mx-auto px-4 md:px-10 py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Studio Optometry Photograph */}
              <div className="lg:col-span-6">
                <div className="border border-on-primary/30 p-2">
                  <div className="aspect-[4/3] overflow-hidden bg-secondary">
                    <EditorialImage
                      src={STUDIO_IMAGES.eyeExamRoom}
                      alt="Private digital eye examination room at AINAK Vidisha"
                      title="Private Optometry Atelier"
                    />
                  </div>
                </div>
              </div>

              {/* Booking Copy & Interactive Slot Selector */}
              <div className="lg:col-span-6 flex flex-col gap-6">
                <span className="font-label text-label-sm uppercase text-primary-container">
                  Private Optometry Atelier
                </span>
                <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-primary text-balance">
                  Clinical precision, unhurried <em className="italic">hospitality</em>.
                </h2>
                <p className="font-body text-body-md text-primary-container max-w-prose text-pretty">
                  Book a 20-minute computerized eye exam and contact lens fitting at our Gandhi
                  Chowk studio. Walk-ins are welcome daily, or reserve your private slot below.
                </p>

                {/* Quick Inline Date & Slot Picker */}
                <div className="bg-secondary p-6 border border-on-primary/20 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-label text-label-sm uppercase text-primary-container">
                      Available Slots · {formatBookingDate(selectedDate)}
                    </span>
                    <span className="font-body text-body-sm text-primary-container tabular-nums">
                      {STUDIO_CONTACT.hours}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label
                      htmlFor="inline-exam-date"
                      className="inline-flex items-center gap-1.5 font-label text-label-sm uppercase text-on-primary shrink-0"
                    >
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Select Date</span>
                    </label>
                    <input
                      id="inline-exam-date"
                      type="date"
                      min={today}
                      value={selectedDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (isValidDateISO(val) && val >= today) {
                          setSelectedDate(val);
                        } else {
                          setSelectedDate(today);
                        }
                      }}
                      className="bg-primary/60 border border-on-primary/40 px-3 py-1.5 font-body text-body-sm text-on-primary tabular-nums focus:border-surface focus:outline-none [color-scheme:dark]"
                    />
                    {selectedDate !== today && (
                      <button
                        type="button"
                        onClick={() => setSelectedDate(today)}
                        className="font-label text-label-sm uppercase text-primary-container underline underline-offset-4 hover:text-on-primary cursor-pointer"
                      >
                        Reset to Today
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                    {AVAILABLE_TIME_SLOTS.map((slot) => {
                      const active = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedSlot(slot)}
                          className={`rounded-full px-2 py-2 font-label text-label-sm transition-colors tabular-nums cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-surface text-on-surface'
                              : 'border border-on-primary/40 text-on-primary hover:bg-on-primary hover:text-primary'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <button
                      type="button"
                      onClick={() => openBooking('Digital Refraction')}
                      className="inline-flex items-center justify-center rounded-full bg-surface text-on-surface px-6 py-3 hover:bg-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span className="font-label text-label-lg">Reserve Selected Slot</span>
                    </button>
                    <a
                      href={STUDIO_CONTACT.phoneHref}
                      className="inline-flex items-center gap-1.5 font-label text-label-lg text-on-primary underline underline-offset-4 hover:text-primary-container whitespace-nowrap shrink-0"
                    >
                      <Phone className="w-4 h-4" aria-hidden="true" />
                      <span className="tabular-nums">{STUDIO_CONTACT.phoneDisplay}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Band 4B: Interactive Google Map, Directions & Live Google Reviews */}
        <section id="visit-us" className="max-w-7xl mx-auto px-4 md:px-10 py-16 md:py-20">
          <GoogleLocationAndReviews onRatingLoaded={setLiveRating} />
        </section>

        {/* Band 4C: Local Eyewear Services & SEO-Friendly FAQs */}
        <section className="bg-surface-container-low border-t border-outline-variant">
          <div className="max-w-7xl mx-auto px-4 md:px-10 py-14 md:py-16 flex flex-col gap-12">
            <div>
              <div className="mb-8 pb-5 border-b border-outline-variant">
                <span className="font-label text-label-sm uppercase text-primary block mb-1">
                  Swarnkar Colony · Neemtal Chouraha · Gandhi Chowk
                </span>
                <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
                  Complete Optical Services in Vidisha
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
                {LOCAL_SERVICES.map((item) => (
                  <article
                    key={item.title}
                    className="bg-surface border border-outline-variant p-6 flex flex-col gap-2"
                  >
                    <span className="font-label text-label-sm uppercase text-primary">
                      {item.eyebrow}
                    </span>
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      {item.title}
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                      {item.body}
                    </p>
                  </article>
                ))}
              </div>
            </div>

            <div className="max-w-4xl">
              <div className="mb-6">
                <span className="font-label text-label-sm uppercase text-primary block mb-1">
                  Common Questions
                </span>
                <h2 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface">
                  Frequently Asked Questions
                </h2>
              </div>

              <div className="divide-y divide-outline-variant border-y border-outline-variant bg-surface">
                {LOCAL_FAQS.map((faq) => (
                  <details key={faq.question} className="group px-5 py-4">
                    <summary className="flex items-center justify-between gap-4 font-headline text-headline-sm text-on-surface cursor-pointer list-none">
                      <span>{faq.question}</span>
                      <ChevronDown
                        className="w-4 h-4 text-primary shrink-0 transition-transform group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="font-body text-body-sm text-on-surface-variant mt-3 text-pretty">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Band 5: Vidisha Studio Footer (zero admin links for public visitors) */}
      <footer id="atelier" className="bg-surface-container-low border-t border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 md:px-10 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-outline-variant">
            <div className="md:col-span-5 flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={STUDIO_LOGO_URL}
                  alt="AINAK logo"
                  className="w-10 h-10 object-contain invert mix-blend-multiply shrink-0"
                />
                <span className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface leading-none">
                  AINAK
                </span>
              </div>
              <p className="font-headline text-body-lg text-on-surface-variant text-balance">
                The Complete Eyewear Studio — Vidisha&apos;s destination for architectural frames,
                Zeiss &amp; Crizal optics, and clinical eye care.
              </p>
            </div>

            <div className="md:col-span-4 flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-primary">
                Visit the Studio
              </span>
              <p className="font-body text-body-sm text-on-surface">
                {STUDIO_CONTACT.addressLine1}
                <br />
                {STUDIO_CONTACT.addressLine2}
                <br />
                {STUDIO_CONTACT.addressLine3}
              </p>
            </div>

            <div className="md:col-span-3 flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-primary">
                Hours &amp; Concierge
              </span>
              <p className="font-body text-body-sm text-on-surface tabular-nums">
                Mon – Sun: {STUDIO_CONTACT.hours}
              </p>
              <p className="font-body text-body-sm text-on-surface tabular-nums">
                Phone: {STUDIO_CONTACT.phoneDisplay}
              </p>
              <a
                href={`https://wa.me/${STUDIO_CONTACT.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-label text-label-sm uppercase text-primary hover:text-secondary mt-1 inline-flex items-center gap-1"
              >
                <span>Message on WhatsApp</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-6">
            <span className="font-body text-body-sm text-on-surface-variant">
              © 2026 AINAK — The Complete Eyewear Studio, Vidisha.
            </span>
            <div className="flex flex-wrap items-center gap-4 font-label text-label-sm uppercase text-on-surface-variant">
              <a
                href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-primary transition-colors"
              >
                Google Maps Terms
              </a>
              <a
                href="https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-primary transition-colors"
              >
                Google Privacy
              </a>
            </div>
          </div>
        </div>
      </footer>

      <FrameModal
        frame={inspectedFrame}
        onClose={() => setInspectedFrame(null)}
        onBookTryOn={(frame) => openBooking(`Try-On: ${frame.name}`)}
      />

      <BookingModal
        open={bookingOpen}
        defaultSlot={selectedSlot}
        defaultDate={selectedDate}
        initialService={bookingService}
        onClose={() => setBookingOpen(false)}
      />
    </div>
  );
}
