import type { GreenLot, InquiryType } from '@boldstone/shared';

/** Pure rules for B2B inquiries. Returns problems (empty = OK) and an HTTP-ish kind. */
export interface InquiryProblem {
  kind: 'invalid' | 'unavailable';
  message: string;
}

export function checkInquiry(type: InquiryType, requestedCodes: string[], found: GreenLot[]): InquiryProblem[] {
  const problems: InquiryProblem[] = [];
  const codes = [...new Set(requestedCodes.map((c) => c.trim().toUpperCase()))];

  if ((type === 'sample' || type === 'quote') && codes.length === 0) {
    problems.push({ kind: 'invalid', message: `Pick at least one lot to request a ${type}.` });
  }
  for (const code of codes) {
    const lot = found.find((l) => l.code === code);
    if (!lot) {
      problems.push({ kind: 'invalid', message: `Lot ${code} does not exist.` });
      continue;
    }
    if (type !== 'general' && (lot.status === 'sold-out' || lot.status === 'contracted')) {
      const state = lot.status === 'sold-out' ? 'sold out' : 'fully contracted';
      problems.push({
        kind: 'unavailable',
        message: `${lot.name} (${lot.code}) is ${state}. Send a general inquiry and we'll suggest a similar lot.`,
      });
    }
  }
  return problems;
}

export function normaliseLotCodes(codes: string[]): string[] {
  return [...new Set(codes.map((c) => c.trim().toUpperCase()).filter(Boolean))];
}

export function nextStepFor(type: InquiryType): string {
  switch (type) {
    case 'sample':
      return 'We’ll confirm sample availability and courier details within 2 working days.';
    case 'quote':
      return 'Our coffee team will send you a quote within 2 working days.';
    case 'general':
      return 'Thanks — someone from our coffee team will reply within 2 working days.';
  }
}
