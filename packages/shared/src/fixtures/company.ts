import { dollars } from '../money';
import type { DeliveryZone } from '../types';

/** Company information — taken from the manager's reference site (see docs/content-from-reference-site.md). */
export const company = {
  name: 'Boldstone',
  /** Name shown to shoppers, e.g. in the footer copyright line. */
  brand: 'Boldstone Coffee',
  legalName: 'Boldstone Property Investments LLC',
  tagline: 'The #1 Source of Traceable & Sustainably Grown Coffee',
  mission: 'To farm and help bring African grown coffee to local and global markets.',
  oneLiner:
    'A diversified alternative asset investment firm with specialist expertise in commercial coffee farming, processing and trade in Uganda and East Africa.',
  office: 'Nyabukara, Fort Portal, Uganda',
  roastery: 'Melbourne, Australia',
  email: 'boldstone.investments@gmail.com',
  phones: [
    { label: 'Australia', number: '+61 413 008 254' },
    { label: 'Uganda', number: '+256 785 688 921' },
  ],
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
    // PLACEHOLDER roles until Moses confirms them. Peter's role is left empty (hidden) until then.
    { name: 'Peter Martin Leong', role: '' },
    { name: 'Ketki Mude', role: 'Software Engineer' },
  ] as { name: string; role: string; photo?: string }[],
} as const;

/** PLACEHOLDER delivery fee and times: the team is still choosing the courier (Q9 in Moses's answers). */
export const deliveryZones: DeliveryZone[] = [
  {
    id: 'australia',
    name: 'Australia-wide delivery',
    detail: 'Tracked delivery to your door',
    eta: '2–6 business days',
    fee: dollars(9.95),
  },
];

/** Orders at or above this amount (after subscription discounts) get free delivery. */
export const FREE_DELIVERY_THRESHOLD = dollars(100);
