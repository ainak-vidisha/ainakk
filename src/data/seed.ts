import { StudioState } from '../types';

export const STUDIO_CONTACT = {
  name: 'AINAK',
  tagline: 'The Complete Eyewear Studio',
  locationShort: 'Gandhi Chowk, Vidisha',
  hours: '10:00 AM – 9:30 PM',
  phoneDisplay: '+91 74893 45636',
  phoneHref: 'tel:+917489345636',
  whatsappNumber: '917489345636',
  addressLine1: 'Shop No. 1, Gandhi Chowk, Laxmi Complex,',
  addressLine2: 'Neemtal Chouraha, Swarnkar Colony,',
  addressLine3: 'Vidisha, Madhya Pradesh 464001',
};

export const STUDIO_LOGO_URL = `${import.meta.env.BASE_URL}assets/aistudio/ainak_69ade386.jpeg`;

const ASSET_BASE = `${import.meta.env.BASE_URL}assets/studio/`;

export const STUDIO_IMAGES = {
  // Permanently hosted real photos of AINAK — The Complete Eyewear Studio, Vidisha
  heroAtelier: `${ASSET_BASE}ainak-studio-3.jpg`,
  studioInterior: `${ASSET_BASE}ainak-studio-1.jpg`,
  studioReception: `${ASSET_BASE}ainak-studio-2.jpg`,
  studioStorefront: `${ASSET_BASE}ainak-studio-4.jpg`,
  eyeExamRoom: `${ASSET_BASE}ainak-studio-1.jpg`,

  // Permanently hosted real frame photos from the studio counter
  browlineGold: `${ASSET_BASE}frame-browline.jpg`,
  tomGreenSquare: `${ASSET_BASE}frame-tom-green.jpg`,
  gkAviator: `${ASSET_BASE}frame-gk-aviator.jpg`,
  gallonSquare: `${ASSET_BASE}frame-gallon-square.jpg`,
  doubleBridgeSide: `${ASSET_BASE}frame-double-bridge.jpg`,
  lexxotiWilton: `${ASSET_BASE}frame-lexxoti-wilton.jpg`,
};

export const STUDIO_GALLERY = [
  {
    src: STUDIO_IMAGES.studioStorefront,
    alt: 'Exterior storefront signage of AINAK — The Complete Eyewear Studio in Gandhi Chowk, Vidisha',
    caption: 'Gandhi Chowk Storefront',
    sublabel: 'Laxmi Complex, Vidisha',
    aspect: 'portrait' as const,
  },
  {
    src: STUDIO_IMAGES.studioInterior,
    alt: 'Wide interior view of AINAK Vidisha optical display walls and lighting',
    caption: 'Inside the Atelier',
    sublabel: 'Optometry & Styling Floor',
    aspect: 'landscape' as const,
  },
  {
    src: STUDIO_IMAGES.studioReception,
    alt: 'Reception counter and optical display shelves at AINAK Vidisha',
    caption: 'Reception & Consultation Desk',
    sublabel: 'Open Daily 10 AM – 9:30 PM',
    aspect: 'landscape' as const,
  },
  {
    src: STUDIO_IMAGES.heroAtelier,
    alt: 'Sunglasses and prescription optical displays at AINAK Vidisha',
    caption: 'Curated Display Walls',
    sublabel: 'Optical & Sunwear',
    aspect: 'landscape' as const,
  },
] as const;

export const FRAME_LOOKBOOK = [
  {
    src: STUDIO_IMAGES.browlineGold,
    alt: 'Black and brushed gold browline optical frame at AINAK Vidisha',
    title: 'Classic Browline · Black & Gold',
    subtitle: 'Acetate & Metal Half-Rim',
    fit: 'contain' as const,
  },
  {
    src: STUDIO_IMAGES.tomGreenSquare,
    alt: 'Matte black rectangular Tom Green optical frame on stone counter',
    title: 'Tom Green Square',
    subtitle: 'Matte Black Everyday Frame',
    fit: 'cover' as const,
  },
  {
    src: STUDIO_IMAGES.gkAviator,
    alt: 'Black metal GK aviator prescription frame on studio counter',
    title: 'GK Metal Aviator',
    subtitle: 'Lightweight Double-Bridge',
    fit: 'cover' as const,
  },
  {
    src: STUDIO_IMAGES.gallonSquare,
    alt: 'Gallon Eyewear slim gunmetal square optical frame',
    title: 'Gallon Eyewear Slim',
    subtitle: 'Architectural Metal Square',
    fit: 'cover' as const,
  },
  {
    src: STUDIO_IMAGES.lexxotiWilton,
    alt: 'Lexxoti Wilton gunmetal double-bridge navigator optical frame',
    title: 'Lexxoti Wilton',
    subtitle: 'Gunmetal Double-Bridge Navigator',
    fit: 'cover' as const,
  },
  {
    src: STUDIO_IMAGES.doubleBridgeSide,
    alt: 'Side profile of bronze double-bridge optical frame at AINAK Vidisha',
    title: 'Bronze Double-Bridge Profile',
    subtitle: 'Custom Prescription Ready',
    fit: 'cover' as const,
  },
] as const;

export const AVAILABLE_TIME_SLOTS = [
  '11:30 AM',
  '12:00 PM',
  '12:30 PM',
  '1:00 PM',
  '1:30 PM',
  '2:00 PM',
  '2:30 PM',
  '3:00 PM',
  '3:30 PM',
  '4:00 PM',
  '4:30 PM',
  '5:00 PM',
  '5:30 PM',
  '6:00 PM',
  '6:30 PM',
  '7:00 PM',
  '7:30 PM',
  '8:00 PM',
  '8:30 PM',
  '9:00 PM',
] as const;

export const PRESET_FRAME_PLATES = [
  { label: 'Classic Browline · Black & Gold', url: STUDIO_IMAGES.browlineGold },
  { label: 'Tom Green Matte Square', url: STUDIO_IMAGES.tomGreenSquare },
  { label: 'GK Metal Aviator', url: STUDIO_IMAGES.gkAviator },
  { label: 'Gallon Eyewear Slim', url: STUDIO_IMAGES.gallonSquare },
  { label: 'Lexxoti Wilton Navigator', url: STUDIO_IMAGES.lexxotiWilton },
  { label: 'Bronze Double-Bridge Profile', url: STUDIO_IMAGES.doubleBridgeSide },
  { label: 'AINAK Studio Display Wall', url: STUDIO_IMAGES.heroAtelier },
];

export const INITIAL_STUDIO_STATE: StudioState = {
  frames: [
    {
      id: 'frame-101',
      sku: 'SKU-101',
      name: 'Classic Browline',
      price: 3890,
      stock: 8,
      categories: ['optical'],
      categoryLabel: 'Optical',
      materialSubtitle: 'Black & Brushed Gold',
      cardSummary: 'Classic clubmaster browline · Gold metal lower rim',
      description:
        'Iconic black acetate browline paired with brushed gold lower rim and sculpted adjustable nose pads.',
      specs: '51-19-142 mm · Prescription Ready',
      imageUrl: STUDIO_IMAGES.browlineGold,
      imageAlt: 'Classic black and gold browline optical frame',
    },
    {
      id: 'frame-102',
      sku: 'SKU-102',
      name: 'Tom Green Square',
      price: 2990,
      stock: 6,
      categories: ['optical'],
      categoryLabel: 'Optical',
      materialSubtitle: 'Matte Black Composite',
      cardSummary: 'Modern wide rectangular silhouette · Lightweight everyday fit',
      description:
        'Clean matte black rectangular frame ready for blue-cut anti-glare or high-index prescription lenses.',
      specs: '55-17-146 mm · Full-Rim Comfort',
      imageUrl: STUDIO_IMAGES.tomGreenSquare,
      imageAlt: 'Tom Green matte black square optical frame',
    },
    {
      id: 'frame-103',
      sku: 'SKU-103',
      name: 'GK Metal Aviator',
      price: 3290,
      stock: 11,
      categories: ['optical', 'titanium'],
      categoryLabel: 'Optical · Metal',
      materialSubtitle: 'Matte Black Alloy',
      cardSummary: 'Timeless teardrop aviator · Featherweight thin rim',
      description:
        'Minimalist black metal aviator with double bridge and soft silicone nose pads for all-day clarity.',
      specs: '56-20-140 mm · Double-Bridge',
      imageUrl: STUDIO_IMAGES.gkAviator,
      imageAlt: 'GK black metal aviator optical frame',
    },
    {
      id: 'frame-104',
      sku: 'SKU-104',
      name: 'Gallon Eyewear Slim',
      price: 3490,
      stock: 5,
      categories: ['optical', 'titanium'],
      categoryLabel: 'Optical · Metal',
      materialSubtitle: 'Gunmetal Wireframe',
      cardSummary: 'Ultra-thin gunmetal square · Minimalist studio pick',
      description:
        'Crisp geometric square metal frame designed for light daily wear and clean office styling.',
      specs: '53-18-145 mm · Slim Metal',
      imageUrl: STUDIO_IMAGES.gallonSquare,
      imageAlt: 'Gallon Eyewear slim gunmetal square frame',
    },
    {
      id: 'frame-105',
      sku: 'SKU-105',
      name: 'Lexxoti Wilton',
      price: 4290,
      stock: 6,
      categories: ['optical', 'titanium'],
      categoryLabel: 'Optical · Metal',
      materialSubtitle: 'Gunmetal Double-Bridge',
      cardSummary: 'Structured navigator silhouette · Zeiss & Crizal ready',
      description:
        'Architectural double-bridge gunmetal navigator offering generous lens height for progressive lenses.',
      specs: '53-16-145 mm · Progressive Ready',
      imageUrl: STUDIO_IMAGES.lexxotiWilton,
      imageAlt: 'Lexxoti Wilton gunmetal navigator optical frame',
    },
    {
      id: 'frame-106',
      sku: 'SKU-106',
      name: 'Bronze Double-Bridge',
      price: 4490,
      stock: 4,
      categories: ['optical', 'sunglasses'],
      categoryLabel: 'Optical · Sun Clip',
      materialSubtitle: 'Antique Bronze Metal',
      cardSummary: 'Sculpted metallic bronze temples · Refined side profile',
      description:
        'Distinguished bronze-and-gold double-bridge metal frame built for custom prescription or tinted lenses.',
      specs: '52-18-145 mm · Custom Lens Ready',
      imageUrl: STUDIO_IMAGES.doubleBridgeSide,
      imageAlt: 'Side profile of bronze double-bridge optical frame',
    },
  ],
  appointments: [
    {
      id: 'appt-1',
      slot: '11:30 AM',
      patronName: 'Aarav Sharma',
      service: 'Digital Refraction',
      phone: '+91 98261 44120',
      status: 'Completed',
      createdAt: '2026-12-20T09:15:00Z',
    },
    {
      id: 'appt-2',
      slot: '2:30 PM',
      patronName: 'Priya Raghuwanshi',
      service: 'Contact Lens Fitting',
      phone: '+91 94250 88219',
      status: 'Checked In',
      createdAt: '2026-12-20T10:20:00Z',
    },
    {
      id: 'appt-3',
      slot: '5:00 PM',
      patronName: 'Dr. Vivek Jain',
      service: 'Progressive Lens Trial',
      phone: '+91 98932 10544',
      status: 'Pending',
      createdAt: '2026-12-20T11:05:00Z',
    },
    {
      id: 'appt-4',
      slot: '7:30 PM',
      patronName: 'Meera Tiwari',
      service: 'Digital Refraction',
      phone: '+91 75660 39812',
      status: 'Pending',
      createdAt: '2026-12-20T12:10:00Z',
    },
  ],
  leads: [
    {
      id: 'lead-1',
      patronName: 'Rohan Verma',
      frameName: 'Sanchi Aviator',
      framePrice: 4290,
      message: 'Can I try the gold polarized aviator with power lenses today?',
      status: 'Awaiting Reply',
      createdAt: '2026-12-20T10:40:00Z',
    },
    {
      id: 'lead-2',
      patronName: 'Ananya Dubey',
      frameName: 'Noor Rimless',
      framePrice: 5190,
      message: 'Looking for 1.67 high-index Zeiss lenses in Gandhi Chowk.',
      status: 'Awaiting Reply',
      createdAt: '2026-12-20T11:45:00Z',
    },
  ],
};

export function formatINR(value: number): string {
  return `₹${Math.max(0, Math.round(value)).toLocaleString('en-IN')}`;
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${STUDIO_CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
