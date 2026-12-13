import type { Metadata } from 'next';
import { company } from '@boldstone/shared';
import { ContactForm } from '@/components/contact-form';
import { IconMail, IconPhone, IconPin } from '@/components/icons';
import { telHref } from '@/lib/format';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Talk to Boldstone Coffee about an order, wholesale, green coffee or working with us. Phone, email or the form.',
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const { topic } = await searchParams;
  return (
    <section className="container-x grid gap-14 pb-24 pt-10 lg:grid-cols-12 lg:pt-16">
      <div className="lg:col-span-5">
        <p className="eyebrow text-ink-3">Contact</p>
        <h1 className="mt-4 text-[2.8rem] leading-[0.98] sm:text-[4rem]">We’d love to hear from you.</h1>
        <p className="mt-5 max-w-md text-lg text-ink-2">Questions about an order, buying green coffee, or working with us — we read everything.</p>
        <ul className="mt-10 divide-y divide-line border-y border-line">
          <li className="flex items-start gap-4 py-5">
            <IconPin size={20} className="mt-0.5 text-leaf" />
            <span>
              <span className="block font-medium">Where we are</span>
              <span className="block text-ink-2">Roastery: {company.roastery}</span>
              <span className="block text-ink-2">Farm office: {company.office}</span>
            </span>
          </li>
          <li className="flex items-start gap-4 py-5">
            <IconPhone size={20} className="mt-0.5 text-leaf" />
            <span>
              <span className="block font-medium">Phone</span>
              {company.phones.map((p) => (
                <a key={p.number} href={telHref(p.number)} className="block text-ink-2 hover:text-ink">
                  <span className="text-ink-3">{p.label}</span> {p.number}
                </a>
              ))}
            </span>
          </li>
          <li className="flex items-start gap-4 py-5">
            <IconMail size={20} className="mt-0.5 text-leaf" />
            <span>
              <span className="block font-medium">Email</span>
              <a href={`mailto:${company.email}`} className="break-all text-ink-2 hover:text-ink">
                {company.email}
              </a>
            </span>
          </li>
        </ul>
      </div>
      <div className="lg:col-span-6 lg:col-start-7">
        <div className="rounded-[3px] border border-line bg-paper-2/40 p-6 sm:p-8">
          <ContactForm initialTopic={topic} />
        </div>
      </div>
    </section>
  );
}
