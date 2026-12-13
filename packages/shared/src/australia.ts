/** Australian address, phone and business-number checks, shared by the checkout page and the API. */

/** 04xx xxx xxx, (03) 9xxx xxxx, +61 4xx xxx xxx … (spaces, dashes and brackets are ignored). */
export function isAustralianPhone(phone: string): boolean {
  const compact = phone.replace(/[\s()-]/g, '');
  return /^(\+?61|0)[2-478][0-9]{8}$/.test(compact);
}

export function isAustralianPostcode(postcode: string): boolean {
  return /^[0-9]{4}$/.test(postcode.trim());
}

/** True when an 11-digit ABN passes the ATO checksum (spaces are ignored). */
export function isValidAbn(abn: string): boolean {
  const digits = abn.replace(/\s/g, '');
  if (!/^[0-9]{11}$/.test(digits)) return false;
  const weights = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
  const sum = [...digits].reduce((acc, d, i) => acc + (Number(d) - (i === 0 ? 1 : 0)) * weights[i], 0);
  return sum % 89 === 0;
}
