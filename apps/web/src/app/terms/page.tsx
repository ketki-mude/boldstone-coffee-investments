import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal-page';
import { terms } from '@/content/legal';

export const metadata: Metadata = { title: 'Terms of use' };

export default function TermsPage() {
  return <LegalPage title="Terms of use" doc={terms} />;
}
