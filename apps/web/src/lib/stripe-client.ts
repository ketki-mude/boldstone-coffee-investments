import { type Appearance, loadStripe } from '@stripe/stripe-js';

/*
 * Stripe in the browser. The card form is Stripe's own (an iframe on our page), so card
 * numbers go straight to Stripe and never touch our servers. Without a publishable key
 * (e.g. a preview without the API) card payments are switched off.
 */
const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
export const stripePromise = PUBLISHABLE_KEY ? loadStripe(PUBLISHABLE_KEY) : null;

/** Stripe's card form, dressed in the site's colours and type. */
export const STRIPE_APPEARANCE: Appearance = {
  theme: 'stripe',
  variables: {
    colorPrimary: '#0f6e5a',
    colorText: '#141a17',
    colorDanger: '#b23a2b',
    colorBackground: '#ffffff',
    fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
    fontSizeBase: '15px',
    borderRadius: '3px',
  },
  rules: {
    '.Input': { borderColor: '#d9d2c4', boxShadow: 'none' },
    '.Input:focus': { borderColor: '#141a17', boxShadow: 'none' },
    '.Label': { fontWeight: '500' },
  },
};

export const STRIPE_FONTS = [{ cssSrc: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500&display=swap' }];
