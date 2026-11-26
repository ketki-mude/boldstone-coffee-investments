import type { Metadata } from 'next';
import Image from 'next/image';
import { photoCredits } from '@/content/photo-credits';

export const metadata: Metadata = { title: 'Photo credits', robots: { index: false } };

export default function CreditsPage() {
  return (
    <section className="container-x pb-24 pt-10 lg:pt-16">
      <p className="eyebrow text-ink-3">Photo credits</p>
      <h1 className="mt-4 max-w-3xl text-[2.6rem] leading-none sm:text-[3.4rem]">Photographs used on this site</h1>
      <p className="mt-5 max-w-2xl text-ink-2">
        Until our own photography from the farms is ready, we use these documentary photographs under their open licences. Map data:
        Natural Earth (public domain); Lake George and the Kazinga Channel ©{' '}
        <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-2">
          OpenStreetMap contributors
        </a>{' '}
        (ODbL).
      </p>
      <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {photoCredits.map((p) => (
          <li key={p.file}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[3px] bg-paper-3">
              <Image src={p.file} alt={p.alt} fill sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 100vw" className="object-cover" />
            </div>
            <p className="mt-3 font-medium">{p.title}</p>
            <p className="mt-1 text-sm text-ink-2">
              {p.author} ·{' '}
              <a href={p.licenseUrl} className="underline underline-offset-2" rel="license noopener">
                {p.license}
              </a>{' '}
              ·{' '}
              <a href={p.sourceUrl} className="underline underline-offset-2" rel="noopener">
                Source
              </a>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
