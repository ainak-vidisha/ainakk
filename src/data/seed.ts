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

export const STUDIO_IMAGES = {
  heroAtelier:
    'https://lh3.googleusercontent.com/aida/ALJJyrBVU4Pp6JFZUa4FiYnf6p1y_YAo0cssu3hOqL4cwuF5E9CW7UZYBFbuHWhDTN4vo5Wip19kp7TOgPj9GILHSJG9KVYQCAArF4HfOmSDbywsHWafJlTs03eFcJmK3oxkaT9N-A-8xjpEVBrgtm4YjqyKQnqse7uRA28ZbWMNrGlqfF1sT9UuBmVL32-5xAX1AlSfmNCsFJLcUosEx3QeFhuCkS_VcmpurQgT0pFSZGb1dXDS9HOmxddIDTYPncyN6w',
  sanchiAviator:
    'https://lh3.googleusercontent.com/aida/ALJJyrBHOcswyZ5s13VluXha5wrT3WkoZM1MJp0K1k2vk0NKdhBGE2LezsUKfjBsz1jeeZmB_oYQnzbhvpocdW5YVuXshd3O6ABMekGuSHRTLu8hlLBljJ_bTYJgGNRy4dxt7ISrWkjI221MeGvgISp4HGH9Mi3XDsp8AA-Y6_BpZX7q64rI38PMABXLjTk0NpM64frB_jMrLpOGS93BKRaQ3tRO9FwzMf4-yBWItlc5yYn17J1H3_hTCZUbSL7hMrJVWQ',
  betwaRound:
    'https://lh3.googleusercontent.com/aida/ALJJyrAxIPB05RqiC3lg3goGi-g33S4Tu-oMNqK3W3NPYafzmFMjIcS6wDaHwHvvU3XAJ8r6F8qQLwqaaEKAmFntoJ2g9Xe-aw-6JT7RPLK9r6V_0iON4kXhZBNG5LY3ShC4Wg0osSF7fVXAecvubH57dw7H7uvVgPs3w_kK4xEUcN2rR1s9iLDJWCBG4eXxGQ_ChH60UzNg2zV8y9UoyCam1wanEQsT9D8m8RT-8Gbi5XeZGrtRtFDOBFf8eF17woUn',
  noorRimless:
    'https://lh3.googleusercontent.com/aida/ALJJyrBPwIOQmb8vYz-ZcVQEc-dqKteY6d2qc3GVa5paSAPxYEtg4x8A3J_hVwTPz5bwdvV-T47_yV-LZ49bjGNBdZ2hYqjxR_qw-ptsyqJrsTLWasacAIV8tkYgdHYg0SlqZNZs4nvQZT8_Y5hYJjPiejb8EFtLoJocEbKk9cXZR6EOyjOnnytMO0qlGzjW4xOmnSfzuYXC3dlLy5YUIUTnUfm3ak5g2kk4uJvVqC1tn8DhkU6o1VQ2gzkOb1qIkA0',
  neemtalCatEye:
    'https://lh3.googleusercontent.com/aida/ALJJyrAOx5axYGHUM14u0TlYx-TDLx0UQUTYZPbvuithZ2UFmbP6GhnzBZj9uK5H4jR1gPmA2_saccteSnK1Wy2yQwW8bJ5ttHDMtjNBC3X3JBbWJ66tDMxcnOR5JCicgzQPI6ivu3JWh4w8aZqbmUdIopxkUchN8RQoghzrsfrQx04hPL9PbqCcg86OmhpnFToZLOE7U87erDhSWR-TsjCUM963CPe9cC3BoKb1oqgaHQC-kqsZVW6ppqyosnkx_w',
  eyeExamRoom:
    'https://lh3.googleusercontent.com/aida/ALJJyrCaNNDEzKv5a7ZOV9anbnXP_Vj4aUm8U3pQlerXPEdEXembC5LL-uk6Z6kIZ9TygmyBy8UsTGTtGx3eMtLzUe3PCIwAJ7ih46zz5p4qndMv66bt71ehXwEdos5VOdfSYWrZxUQ9pFC5noVLPL8-UQHUuOEOh_5k82W28MKSmnXpO3fgnQV85vYo6L_l99moOjJCWNFDlwBy8AXl1rS-qVTxfKij6lzIR_C-J2UvCg5gfKbenudR3cuU7A',
};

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
  { label: 'Brushed Gold Aviator Plate', url: STUDIO_IMAGES.sanchiAviator },
  { label: 'Tortoiseshell Acetate Plate', url: STUDIO_IMAGES.betwaRound },
  { label: 'Champagne Rimless Plate', url: STUDIO_IMAGES.noorRimless },
  { label: 'Espresso Cat-Eye Plate', url: STUDIO_IMAGES.neemtalCatEye },
  { label: 'Travertine Studio Plate', url: STUDIO_IMAGES.heroAtelier },
];

export const INITIAL_STUDIO_STATE: StudioState = {
  frames: [
    {
      id: 'frame-101',
      sku: 'SKU-101',
      name: 'Sanchi Aviator',
      price: 4290,
      stock: 8,
      categories: ['sunglasses', 'titanium'],
      categoryLabel: 'Sunglasses · Titanium',
      materialSubtitle: 'Brushed Gold Titanium',
      cardSummary: 'Brushed gold beta-titanium · Polarized amber',
      description:
        'Brushed gold beta-titanium with UV400 polarized amber lenses and sculpted nose pads.',
      specs: '54-18-145 mm · 14g Featherweight',
      imageUrl: STUDIO_IMAGES.sanchiAviator,
      imageAlt: 'Sanchi Aviator brushed gold sunglasses',
    },
    {
      id: 'frame-102',
      sku: 'SKU-102',
      name: 'Betwa Round',
      price: 3490,
      stock: 2,
      categories: ['optical'],
      categoryLabel: 'Optical',
      materialSubtitle: 'Dark Tortoiseshell Acetate',
      cardSummary: 'Hand-polished dark tortoiseshell · Italian acetate',
      description:
        'Sculpted Mazzucchelli tortoiseshell acetate paired with Crizal anti-reflective blue-cut lenses.',
      specs: '48-20-142 mm · Keyhole Bridge',
      imageUrl: STUDIO_IMAGES.betwaRound,
      imageAlt: 'Betwa Round tortoiseshell Italian acetate eyeglasses',
    },
    {
      id: 'frame-103',
      sku: 'SKU-103',
      name: 'Noor Rimless',
      price: 5190,
      stock: 11,
      categories: ['optical', 'titanium'],
      categoryLabel: 'Optical · Titanium',
      materialSubtitle: 'Champagne Titanium',
      cardSummary: 'Champagne titanium temples · Ultra-thin 1.67 index',
      description:
        'Minimalist three-piece rimless architecture in Japanese titanium, custom-edged for high-index prescriptions.',
      specs: '52-17-140 mm · 11g Ultra-Light',
      imageUrl: STUDIO_IMAGES.noorRimless,
      imageAlt: 'Noor Rimless champagne gold titanium eyeglasses',
    },
    {
      id: 'frame-104',
      sku: 'SKU-104',
      name: 'Neemtal Cat-Eye',
      price: 3890,
      stock: 2,
      categories: ['sunglasses'],
      categoryLabel: 'Sunglasses',
      materialSubtitle: 'Espresso Acetate',
      cardSummary: 'Espresso acetate · Brushed bronze temple core',
      description:
        'Sculpted architectural cat-eye silhouette with warm gradient UV400 lenses and five-barrel hinges.',
      specs: '51-19-140 mm · Prescription Ready',
      imageUrl: STUDIO_IMAGES.neemtalCatEye,
      imageAlt: 'Neemtal Cat-Eye espresso sunglasses',
    },
    {
      id: 'frame-105',
      sku: 'SKU-105',
      name: 'Gandhi Square',
      price: 4650,
      stock: 6,
      categories: ['optical', 'titanium'],
      categoryLabel: 'Optical · Titanium',
      materialSubtitle: 'Antique Bronze Titanium',
      cardSummary: 'Antique bronze titanium · Zeiss DuraVision',
      description:
        'Geometric square optical frame crafted in antique bronze titanium, suited for progressive and office lenses.',
      specs: '50-21-145 mm · Progressive Ready',
      imageUrl: STUDIO_IMAGES.heroAtelier,
      imageAlt: 'Gandhi Square brushed brass optical frame',
    },
    {
      id: 'frame-106',
      sku: 'SKU-106',
      name: 'Udayagiri Panto',
      price: 3990,
      stock: 5,
      categories: ['sunglasses', 'optical'],
      categoryLabel: 'Optical · Sun Clip',
      materialSubtitle: 'Warm Horn Acetate',
      cardSummary: 'Warm horn acetate · Photochromic sun clip',
      description:
        'Classic crown-panto silhouette in warm horn acetate with magnetic polarized sun-clip compatibility.',
      specs: '47-21-145 mm · Sun-Clip Included',
      imageUrl: STUDIO_IMAGES.betwaRound,
      imageAlt: 'Udayagiri Crown Panto warm horn frame',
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
