/*
 * The "signed in" flag the shop header reads in the browser. The real session cookie is hidden
 * from scripts; this one only holds the customer's first name (or "1" when we don't know it).
 */

const FLAG = "bs_signed_in";
const CHANGED = "boldstone:account-changed";

/** null: signed out. "": signed in, no name known. Otherwise the first name. */
export function readAccountName(): string | null {
  const match = document.cookie.match(/(?:^|;\s*)bs_signed_in=([^;]*)/);
  if (!match) return null;
  let value = match[1];
  try {
    value = decodeURIComponent(value);
  } catch {
    /* keep it as it is */
  }
  return value === "1" ? "" : value;
}

/** Keeps the flag in step with the account (e.g. an older "1" flag, or a changed name). */
export function writeAccountName(firstName: string) {
  const value = encodeURIComponent(firstName.trim().slice(0, 24) || "1");
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${FLAG}=${value}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax${secure}`;
}

/** Tell the header to read the flag again (after signing in or out on the same page). */
export function announceAccountChange() {
  window.dispatchEvent(new Event(CHANGED));
}

export function onAccountChange(listener: () => void): () => void {
  window.addEventListener(CHANGED, listener);
  return () => window.removeEventListener(CHANGED, listener);
}
