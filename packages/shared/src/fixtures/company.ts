import { money } from '../money';
import type { DeliveryZone } from '../types';

/** Company information — taken from the manager's reference site (see docs/content-from-reference-site.md). */
export const company = {
  name: 'Boldstone',
  legalName: 'Boldstone Property Investments LLC',
  tagline: 'The #1 Source of Traceable & Sustainably Grown Coffee',
  mission: 'To farm and help bring African grown coffee to local and global markets.',
  oneLiner:
    'A diversified alternative asset investment firm with specialist expertise in commercial coffee farming, processing and trade in Uganda and East Africa.',
  office: 'Nyabukara, Fort Portal, Uganda',
  email: 'boldstone.investments@gmail.com',
  phones: ['+256 785 688 921', '+256 787 964 572'],
  whatsapp: 'https://wa.me/256785688921',
  operatingDistricts: ['Kabarole', 'Kyenjojo', 'Kyegegwa', 'Kamwenge'],
  numbers: [
    { value: '300+', label: 'Partner farmers' },
    { value: '50+', label: 'Acres of coffee' },
    { value: 'US$200K+', label: 'Assets under management' },
    { value: '20+', label: 'Combined years of experience' },
  ],
  values: [
    {
      title: 'Trust above everything',
      body: 'Honest about what we can and can’t do. Long-term relationships over short-term revenue.',
    },
    {
      title: 'Collective growth',
      body: 'We are here to create value with farmers, investors and partners — not to extract it.',
    },
    {
      title: 'Empathy',
      body: 'We put ourselves in the shoes of the people we work with, so we serve them well.',
    },
    {
      title: 'Open, honest and constructive',
      body: 'We look for the truth, keep it real and welcome feedback.',
    },
  ],
  team: [
    { name: 'Moses Alicwamu', role: 'Founder & Managing Director' },
    { name: 'Patrick Muhereza', role: 'Head of Coffee Business' },
    { name: 'Jonathan Byaruhanga', role: 'Head of Agronomy' },
    { name: 'Okwiiri Expedito', role: 'Head of International Partnerships' },
    { name: 'Nelson Gumisiriza', role: 'Investor' },
    { name: 'Sabira Ssemata', role: 'Backend Software Engineer' },
    { name: 'Habib Tumwesige', role: 'Frontend Software Engineer' },
  ],
} as const;

/** PLACEHOLDER delivery fees — to be confirmed by the team. */
export const deliveryZones: DeliveryZone[] = [
  {
    id: 'fort-portal',
    name: 'Fort Portal & Tooro',
    detail: 'Kabarole, Kyenjojo, Kamwenge, Kyegegwa',
    eta: 'Same or next day',
    fee: money(5000),
  },
  {
    id: 'kampala',
    name: 'Kampala, Wakiso & Entebbe',
    detail: 'Delivered to your door by courier',
    eta: '1–2 days',
    fee: money(10000),
  },
  {
    id: 'upcountry',
    name: 'Rest of Uganda',
    detail: 'Courier or bus parcel to your town',
    eta: '2–4 days',
    fee: money(15000),
  },
  {
    id: 'pickup',
    name: 'Pick up in Fort Portal',
    detail: 'Boldstone office, Nyabukara',
    eta: 'Ready within 24 hours',
    fee: money(0),
  },
];

/** Orders at or above this subtotal get free delivery (not upcountry). */
export const FREE_DELIVERY_THRESHOLD = money(150000);
