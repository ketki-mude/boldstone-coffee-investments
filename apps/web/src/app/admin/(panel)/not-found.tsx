import Link from 'next/link';

export default function AdminNotFound() {
  return (
    <div className="py-16">
      <p className="font-mono text-sm text-ink-3">Not found</p>
      <h1 className="mt-2 font-display text-3xl">We couldn’t find that.</h1>
      <p className="mt-2 text-ink-2">It may have been typed wrong, or it no longer exists.</p>
      <Link href="/admin" className="mt-5 inline-block underline">
        Back to Today
      </Link>
    </div>
  );
}
