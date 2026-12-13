import type { AustralianState, CustomerMe, DeliveryAddress } from '@boldstone/shared';

interface CustomerRow {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  savedLine1: string | null;
  savedSuburb: string | null;
  savedState: string | null;
  savedPostcode: string | null;
  savedDirections: string | null;
}

export function savedAddress(c: CustomerRow): DeliveryAddress | undefined {
  if (!c.savedLine1 || !c.savedSuburb || !c.savedState || !c.savedPostcode) return undefined;
  return {
    line1: c.savedLine1,
    suburb: c.savedSuburb,
    state: c.savedState as AustralianState,
    postcode: c.savedPostcode,
    ...(c.savedDirections ? { directions: c.savedDirections } : {}),
  };
}

export function toCustomerMe(c: CustomerRow): CustomerMe {
  const address = savedAddress(c);
  return {
    id: c.id,
    email: c.email,
    fullName: c.fullName,
    phone: c.phone,
    ...(address ? { address } : {}),
  };
}
