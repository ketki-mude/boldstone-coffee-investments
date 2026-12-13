import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { default: 'Boldstone admin', template: '%s · Boldstone admin' },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-paper">{children}</div>;
}
