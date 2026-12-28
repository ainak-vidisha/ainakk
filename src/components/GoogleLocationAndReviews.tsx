import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map,
  Pin,
  useAdvancedMarkerRef,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ArrowUpRight,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { STUDIO_CONTACT } from '../data/seed';

export interface LiveGoogleRatingSummary {
  rating: number | null;
  userRatingCount: number | null;
  reviewsURI: string | null;
  writeAReviewURI: string | null;
}

interface ReviewItem {
  id: string;
  authorName: string;
  authorUri: string | null;
  authorPhotoUri: string | null;
  rating: number;
  text: string;
  relativeTime: string | null;
  googleMapsUri: string | null;
}

interface PlaceDetailsData {
  id: string;
  displayName: string;
  formattedAddress: string;
  location: { lat: number; lng: number } | null;
  rating: number | null;
  userRatingCount: number | null;
  reviews: ReviewItem[];
  placeURI: string | null;
  directionsURI: string | null;
  reviewsURI: string | null;
  writeAReviewURI: string | null;
  weekdayDescriptions: string[];
}

interface GoogleLocationAndReviewsProps {
  onRatingLoaded?: (summary: LiveGoogleRatingSummary) => void;
}

const STUDIO_QUERY = 'AINAK The Complete Eyewear Studio Gandhi Chowk Vidisha Madhya Pradesh';
const STUDIO_SEARCH_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${STUDIO_CONTACT.name} ${STUDIO_CONTACT.tagline} ${STUDIO_CONTACT.addressLine1} ${STUDIO_CONTACT.addressLine2} ${STUDIO_CONTACT.addressLine3}`
)}`;
const STUDIO_DIRECTIONS_FALLBACK_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  `${STUDIO_CONTACT.name} ${STUDIO_CONTACT.tagline} ${STUDIO_CONTACT.addressLine1} ${STUDIO_CONTACT.addressLine2} ${STUDIO_CONTACT.addressLine3}`
)}`;

function isQuotaError(error: unknown): boolean {
  const msg = String(
    error && typeof error === 'object' && 'message' in error
      ? (error as { message?: unknown }).message
      : error
  );
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const status =
    error && typeof error === 'object' && 'status' in error
      ? String((error as { status?: unknown }).status ?? '')
      : '';
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OverQuotaMapError') ||
    msg.includes('QuotaExceededError') ||
    msg.includes('429') ||
    code === 'RESOURCE_EXHAUSTED' ||
    code === 'OVER_QUERY_LIMIT' ||
    status === '429'
  );
}

function updateDynamicJsonLd(place: PlaceDetailsData): void {
  const scriptId = 'ainak-dynamic-jsonld';
  let script = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Optician',
    name: place.displayName || `${STUDIO_CONTACT.name} — ${STUDIO_CONTACT.tagline}`,
    telephone: '+917489345636',
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${STUDIO_CONTACT.addressLine1} ${STUDIO_CONTACT.addressLine2}`,
      addressLocality: 'Vidisha',
      addressRegion: 'Madhya Pradesh',
      postalCode: '464001',
      addressCountry: 'IN',
    },
    url: `${window.location.origin}${window.location.pathname}`,
  };

  if (place.placeURI) {
    schema.hasMap = place.placeURI;
  }

  if (place.location) {
    schema.geo = {
      '@type': 'GeoCoordinates',
      latitude: place.location.lat,
      longitude: place.location.lng,
    };
  }

  if (place.rating !== null && place.userRatingCount !== null && place.userRatingCount > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(place.rating.toFixed(1)),
      reviewCount: place.userRatingCount,
      bestRating: 5,
      worstRating: 1,
    };
  }

  script.textContent = JSON.stringify(schema);
}

function StarRow({
  rating,
  sizeClass = 'w-4 h-4',
}: {
  rating: number;
  sizeClass?: string;
}) {
  const rounded = Math.round(rating);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((starIndex) => (
        <Star
          key={starIndex}
          className={`${sizeClass} ${
            starIndex <= rounded ? 'text-accent fill-accent' : 'text-outline-variant'
          }`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function StudioMapAndPlaceContent({
  onRatingLoaded,
}: {
  onRatingLoaded?: (summary: LiveGoogleRatingSummary) => void;
}) {
  const placesLibrary = useMapsLibrary('places');
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);
  const [placeData, setPlaceData] = useState<PlaceDetailsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hoveredRating, setHoveredRating] = useState<number>(0);

  const onRatingLoadedRef = useRef(onRatingLoaded);
  onRatingLoadedRef.current = onRatingLoaded;

  const inFlightRef = useRef<{ key: string; promise: Promise<PlaceDetailsData | null> } | null>(
    null
  );
  const lastFetchedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!placesLibrary) return;

    const requestKey = STUDIO_QUERY;
    if (lastFetchedKeyRef.current === requestKey && !inFlightRef.current) {
      return;
    }

    let cancelled = false;

    const runSearch = async (): Promise<PlaceDetailsData | null> => {
      const { places } = await placesLibrary.Place.searchByText({
        textQuery: requestKey,
        fields: [
          'id',
          'displayName',
          'formattedAddress',
          'location',
          'rating',
          'userRatingCount',
          'reviews',
          'googleMapsURI',
          'googleMapsLinks',
          'regularOpeningHours',
        ],
        region: 'IN',
        language: 'en',
        maxResultCount: 1,
      });

      const found = places?.[0];
      if (!found) return null;

      const loc = found.location
        ? { lat: found.location.lat(), lng: found.location.lng() }
        : null;

      const reviews: ReviewItem[] = (found.reviews ?? []).map(
        (rev: google.maps.places.Review, idx: number) => ({
        id: `${found.id}-rev-${idx}`,
        authorName: rev.authorAttribution?.displayName ?? 'Google Reviewer',
        authorUri: rev.authorAttribution?.uri ?? null,
        authorPhotoUri: rev.authorAttribution?.photoURI ?? null,
        rating: typeof rev.rating === 'number' ? rev.rating : 5,
        text: rev.text ?? '',
        relativeTime: rev.relativePublishTimeDescription ?? null,
        googleMapsUri: rev.googleMapsURI ?? null,
      }));

      const links = found.googleMapsLinks;
      return {
        id: found.id,
        displayName: found.displayName ?? `${STUDIO_CONTACT.name} — ${STUDIO_CONTACT.tagline}`,
        formattedAddress:
          found.formattedAddress ??
          `${STUDIO_CONTACT.addressLine1} ${STUDIO_CONTACT.addressLine2} ${STUDIO_CONTACT.addressLine3}`,
        location: loc,
        rating: typeof found.rating === 'number' ? found.rating : null,
        userRatingCount:
          typeof found.userRatingCount === 'number' ? found.userRatingCount : null,
        reviews,
        placeURI: links?.placeURI ?? found.googleMapsURI ?? null,
        directionsURI: links?.directionsURI ?? null,
        reviewsURI: links?.reviewsURI ?? null,
        writeAReviewURI: links?.writeAReviewURI ?? null,
        weekdayDescriptions: found.regularOpeningHours?.weekdayDescriptions ?? [],
      };
    };

    const promise =
      inFlightRef.current && inFlightRef.current.key === requestKey
        ? inFlightRef.current.promise
        : (() => {
            const p = runSearch();
            inFlightRef.current = { key: requestKey, promise: p };
            return p;
          })();

    setLoading(true);
    setErrorMsg(null);

    void promise
      .then((result) => {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        inFlightRef.current = null;
        setPlaceData(result);
        setLoading(false);
        if (result) {
          updateDynamicJsonLd(result);
          onRatingLoadedRef.current?.({
            rating: result.rating,
            userRatingCount: result.userRatingCount,
            reviewsURI: result.reviewsURI,
            writeAReviewURI: result.writeAReviewURI,
          });
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error('Google Places lookup failed:', error);
        lastFetchedKeyRef.current = requestKey;
        inFlightRef.current = null;
        setLoading(false);
        if (isQuotaError(error)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setErrorMsg('Live Google Reviews are temporarily unavailable due to API quota limits.');
        } else {
          setErrorMsg('Unable to load live Google Map details right now. Use the directions link below.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLibrary]);

  const directionsHref = placeData?.directionsURI ?? STUDIO_DIRECTIONS_FALLBACK_URL;
  const placeHref = placeData?.placeURI ?? STUDIO_SEARCH_URL;
  const writeReviewHref = placeData?.writeAReviewURI ?? placeHref;
  const reviewsHref = placeData?.reviewsURI ?? placeHref;
  const visibleReviews = useMemo(() => (placeData?.reviews ?? []).slice(0, 6), [placeData]);

  return (
    <div className="flex flex-col gap-12">
      {/* Map & Studio Directions Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Interactive Google Map */}
        <div className="lg:col-span-7 border border-outline-variant bg-surface-container-low p-3 flex flex-col gap-2">
          <div className="w-full h-[360px] sm:h-[420px] bg-surface-container overflow-hidden relative">
            {placeData?.location ? (
              <Map
                defaultCenter={placeData.location}
                defaultZoom={16}
                mapId="DEMO_MAP_ID"
                gestureHandling="cooperative"
                disableDefaultUI={false}
                mapTypeControl={false}
                streetViewControl={false}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                className="w-full h-full"
              >
                <AdvancedMarker
                  ref={markerRef}
                  position={placeData.location}
                  title={placeData.displayName}
                  onClick={() => setInfoOpen(true)}
                >
                  <Pin
                    background="#7A5628"
                    borderColor="#2B1B12"
                    glyphColor="#FAF6EE"
                  />
                </AdvancedMarker>
                {infoOpen && marker && (
                  <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)}>
                    <div className="p-1 max-w-[230px] text-[#2B1B12] font-sans">
                      <p className="font-semibold text-sm leading-tight">
                        {placeData.displayName}
                      </p>
                      <p className="text-xs text-[#605044] mt-1 leading-snug">
                        {placeData.formattedAddress}
                      </p>
                      {placeData.rating !== null && (
                        <p className="text-xs font-medium mt-1.5">
                          ★ {placeData.rating.toFixed(1)}
                          {placeData.userRatingCount !== null
                            ? ` (${placeData.userRatingCount} Google reviews)`
                            : ''}
                        </p>
                      )}
                      <div className="flex items-center gap-3 mt-2 text-xs">
                        <a
                          href={directionsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline font-medium text-[#7A5628]"
                        >
                          Directions
                        </a>
                        <a
                          href={writeReviewHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline font-medium text-[#7A5628]"
                        >
                          Write Review
                        </a>
                      </div>
                    </div>
                  </InfoWindow>
                )}
              </Map>
            ) : loading ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-center px-6">
                <MapPin className="w-6 h-6 text-primary animate-pulse" aria-hidden="true" />
                <span className="font-body text-body-sm text-on-surface-variant">
                  Loading live Google Map for Gandhi Chowk, Vidisha...
                </span>
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-4 text-center px-6">
                <MapPin className="w-7 h-7 text-primary" aria-hidden="true" />
                <div>
                  <p className="font-headline text-headline-sm text-on-surface">
                    {STUDIO_CONTACT.name} — {STUDIO_CONTACT.locationShort}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant mt-1 max-w-sm">
                    {errorMsg ??
                      `${STUDIO_CONTACT.addressLine1} ${STUDIO_CONTACT.addressLine2} ${STUDIO_CONTACT.addressLine3}`}
                  </p>
                </div>
                <a
                  href={directionsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-5 py-2.5 font-label text-label-sm uppercase hover:bg-secondary transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open Directions in Google Maps</span>
                </a>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1">
            <span className="font-body text-body-sm text-on-surface-variant">
              Gandhi Chowk · Laxmi Complex, Vidisha
            </span>
            <a
              href={placeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-label text-label-sm uppercase text-primary hover:text-secondary transition-colors"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Directions & Contact Info Card */}
        <div className="lg:col-span-5 border border-outline-variant bg-surface p-6 md:p-8 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-5">
            <div>
              <span className="font-label text-label-sm uppercase text-primary block mb-1">
                Find Our Optical Studio
              </span>
              <h3 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface leading-tight">
                Visit AINAK in Vidisha
              </h3>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-primary shrink-0 mt-1" aria-hidden="true" />
              <p className="font-body text-body-sm text-on-surface">
                {STUDIO_CONTACT.addressLine1}
                <br />
                {STUDIO_CONTACT.addressLine2}
                <br />
                {STUDIO_CONTACT.addressLine3}
              </p>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-primary shrink-0 mt-1" aria-hidden="true" />
              <div className="font-body text-body-sm text-on-surface tabular-nums">
                <span>Open Daily: {STUDIO_CONTACT.hours}</span>
                {placeData?.weekdayDescriptions && placeData.weekdayDescriptions.length > 0 && (
                  <p className="text-on-surface-variant mt-0.5">
                    Live hours verified via Google Maps
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <a
                href={STUDIO_CONTACT.phoneHref}
                className="font-body text-body-sm text-on-surface hover:text-primary tabular-nums transition-colors"
              >
                {STUDIO_CONTACT.phoneDisplay}
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-4 border-t border-outline-variant">
            <a
              href={directionsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-6 py-3 font-label text-label-lg hover:bg-secondary transition-colors"
            >
              <Navigation className="w-4 h-4" aria-hidden="true" />
              <span>Get Google Maps Directions</span>
            </a>

            <a
              href={writeReviewHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-primary text-primary px-6 py-2.5 font-label text-label-sm uppercase hover:bg-surface-container-low transition-colors"
            >
              <Star className="w-3.5 h-3.5 fill-accent text-accent" aria-hidden="true" />
              <span>Rate Us on Google</span>
            </a>
          </div>
        </div>
      </div>

      {/* Live Google Reviews & Direct Rating Card */}
      <div id="reviews" className="scroll-mt-24 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-outline-variant">
          <div>
            <span className="font-label text-label-sm uppercase text-primary block mb-1">
              Verified Feedback · Google Reviews
            </span>
            <h2 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
              Loved Across Vidisha
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {placeData?.rating !== null && placeData?.rating !== undefined && (
              <div className="inline-flex items-center gap-2.5 border border-outline-variant bg-surface-container-low px-4 py-2">
                <span className="font-display text-headline-md text-on-surface leading-none tabular-nums">
                  {placeData.rating.toFixed(1)}
                </span>
                <div className="flex flex-col">
                  <StarRow rating={placeData.rating} sizeClass="w-3.5 h-3.5" />
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    {placeData.userRatingCount !== null
                      ? `${placeData.userRatingCount} Google Reviews`
                      : 'Google Rating'}
                  </span>
                </div>
              </div>
            )}

            <a
              href={reviewsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-label text-label-sm uppercase text-primary hover:text-secondary transition-colors whitespace-nowrap"
            >
              <span>See All on Google</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Rate Directly on Google Interactive Bar (All 1-5 stars link straight to Google) */}
        <div className="border border-outline-variant bg-surface-container-low p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-headline text-headline-sm text-on-surface">
              Visited our Gandhi Chowk studio? Leave a review on Google.
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              Tap a star below to open AINAK&apos;s official Google review box directly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div
              className="inline-flex items-center gap-1"
              onMouseLeave={() => setHoveredRating(0)}
              aria-label="Rate AINAK Vidisha on Google"
            >
              {[1, 2, 3, 4, 5].map((starValue) => {
                const filled = starValue <= hoveredRating;
                return (
                  <a
                    key={starValue}
                    href={writeReviewHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Rate ${starValue} out of 5 stars on Google`}
                    onMouseEnter={() => setHoveredRating(starValue)}
                    className="p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        filled ? 'text-accent fill-accent' : 'text-outline'
                      }`}
                      aria-hidden="true"
                    />
                  </a>
                );
              })}
            </div>
            <a
              href={writeReviewHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary text-on-primary px-5 py-2.5 font-label text-label-sm uppercase hover:bg-secondary transition-colors whitespace-nowrap"
            >
              <span>Write Google Review</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Live Review Cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="border border-outline-variant bg-surface p-6 flex flex-col gap-3 animate-pulse"
              >
                <div className="h-4 w-24 bg-surface-container-low" />
                <div className="h-16 w-full bg-surface-container-low" />
                <div className="h-4 w-32 bg-surface-container-low mt-auto" />
              </div>
            ))}
          </div>
        ) : visibleReviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {visibleReviews.map((review) => (
              <article
                key={review.id}
                className="border border-outline-variant bg-surface p-6 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <StarRow rating={review.rating} sizeClass="w-3.5 h-3.5" />
                    {review.relativeTime && (
                      <span className="font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                        {review.relativeTime}
                      </span>
                    )}
                  </div>
                  {review.text && (
                    <p className="font-body text-body-sm text-on-surface text-pretty line-clamp-5">
                      &ldquo;{review.text}&rdquo;
                    </p>
                  )}
                </div>

                <footer className="flex items-center justify-between gap-3 pt-4 border-t border-outline-variant">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {review.authorPhotoUri ? (
                      <img
                        src={review.authorPhotoUri}
                        alt={review.authorName}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover shrink-0 bg-surface-container"
                      />
                    ) : (
                      <span className="w-8 h-8 rounded-full bg-surface-container-low border border-outline-variant flex items-center justify-center font-label text-label-sm text-primary shrink-0">
                        {review.authorName.charAt(0).toUpperCase()}
                      </span>
                    )}
                    {review.authorUri ? (
                      <a
                        href={review.authorUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-body text-body-sm font-medium text-on-surface hover:text-primary truncate"
                      >
                        {review.authorName}
                      </a>
                    ) : (
                      <span className="font-body text-body-sm font-medium text-on-surface truncate">
                        {review.authorName}
                      </span>
                    )}
                  </div>
                  {review.googleMapsUri && (
                    <a
                      href={review.googleMapsUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View ${review.authorName}'s review on Google Maps`}
                      className="font-label text-label-sm uppercase text-primary hover:text-secondary shrink-0"
                    >
                      Google
                    </a>
                  )}
                </footer>
              </article>
            ))}
          </div>
        ) : (
          <div className="border border-outline-variant bg-surface p-8 text-center flex flex-col items-center gap-3">
            <p className="font-body text-body-sm text-on-surface-variant max-w-md">
              {errorMsg ??
                'Read customer experiences and share your own rating on our official Google Business listing.'}
            </p>
            <a
              href={reviewsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-label text-label-sm uppercase text-primary underline underline-offset-4 hover:text-secondary"
            >
              <span>View Google Reviews</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        )}

        <p className="font-body text-body-sm text-on-surface-variant text-right">
          Reviews &amp; map powered by Google Maps Platform.
        </p>
      </div>
    </div>
  );
}

function FallbackLocationAndReviews() {
  const [hoveredRating, setHoveredRating] = useState(0);
  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 border border-outline-variant bg-surface-container-low p-8 flex flex-col items-start justify-center gap-4 min-h-[320px]">
          <MapPin className="w-7 h-7 text-primary" aria-hidden="true" />
          <h3 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface">
            {STUDIO_CONTACT.name} — {STUDIO_CONTACT.locationShort}
          </h3>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            {STUDIO_CONTACT.addressLine1} {STUDIO_CONTACT.addressLine2}{' '}
            {STUDIO_CONTACT.addressLine3}
          </p>
          <a
            href={STUDIO_DIRECTIONS_FALLBACK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-6 py-3 font-label text-label-lg hover:bg-secondary transition-colors"
          >
            <Navigation className="w-4 h-4" aria-hidden="true" />
            <span>Get Google Maps Directions</span>
          </a>
        </div>
        <div
          id="reviews"
          className="lg:col-span-5 scroll-mt-24 border border-outline-variant bg-surface p-8 flex flex-col justify-between gap-6"
        >
          <div>
            <span className="font-label text-label-sm uppercase text-primary block mb-1">
              Google Reviews
            </span>
            <h3 className="font-headline text-headline-md text-on-surface">
              Rate AINAK Vidisha on Google
            </h3>
            <p className="font-body text-body-sm text-on-surface-variant mt-2">
              Open our Google listing to read verified customer reviews or share your feedback.
            </p>
          </div>
          <div className="flex flex-col gap-4">
            <div className="inline-flex items-center gap-1" onMouseLeave={() => setHoveredRating(0)}>
              {[1, 2, 3, 4, 5].map((starValue) => (
                <a
                  key={starValue}
                  href={STUDIO_SEARCH_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Rate ${starValue} out of 5 stars on Google`}
                  onMouseEnter={() => setHoveredRating(starValue)}
                  className="p-1"
                >
                  <Star
                    className={`w-6 h-6 ${
                      starValue <= hoveredRating ? 'text-accent fill-accent' : 'text-outline'
                    }`}
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
            <a
              href={STUDIO_SEARCH_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-primary text-primary px-6 py-2.5 font-label text-label-sm uppercase hover:bg-surface-container-low transition-colors"
            >
              <span>Open Google Listing</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export function GoogleLocationAndReviews({ onRatingLoaded }: GoogleLocationAndReviewsProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return <FallbackLocationAndReviews />;
  }

  return (
    <APIProvider apiKey={apiKey} language="en" region="IN">
      <StudioMapAndPlaceContent onRatingLoaded={onRatingLoaded} />
    </APIProvider>
  );
}
