/**
 * Prisma enum identifiers use underscores (`medium_dark`, `mtn_momo`) because hyphens are not
 * valid identifiers. The database stores the hyphenated value via @map, and the website / shared
 * types use the hyphenated value too. These two helpers convert between the two forms.
 */
export function fromDb<T extends string>(value: string): T {
  return value.replace(/_/g, '-') as T;
}

export function toDb<T extends string>(value: string): T {
  return value.replace(/-/g, '_') as T;
}

export function fromDbList<T extends string>(values: string[]): T[] {
  return values.map((v) => fromDb<T>(v));
}
