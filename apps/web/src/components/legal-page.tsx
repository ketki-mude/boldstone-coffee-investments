import type { LegalDoc } from '@/content/legal';

export function LegalPage({ title, doc }: { title: string; doc: LegalDoc }) {
  // Group consecutive list items so they render as proper lists.
  const groups: (LegalDoc['blocks'][number] | { t: 'ul'; items: string[] })[] = [];
  for (const b of doc.blocks) {
    const last = groups[groups.length - 1];
    if (b.t === 'li') {
      if (last && last.t === 'ul') last.items.push(b.x);
      else groups.push({ t: 'ul', items: [b.x] });
    } else groups.push(b);
  }

  return (
    <section className="container-x grid gap-10 pb-24 pt-10 lg:grid-cols-12 lg:pt-16">
      <div className="lg:col-span-4">
        <p className="eyebrow text-ink-3">Legal</p>
        <h1 className="mt-4 text-[2.8rem] leading-none sm:text-[3.6rem]">{title}</h1>
        {doc.updated && <p className="mt-4 font-mono text-xs uppercase tracking-[0.1em] text-ink-3">{doc.updated}</p>}
        <p className="mt-6 max-w-xs rounded-[3px] border border-dashed border-line-2 p-4 text-sm text-ink-2">
          Being updated to cover online coffee sales, delivery, refunds and green coffee contracts before launch.
        </p>
      </div>
      <article className="max-w-3xl space-y-4 text-[0.9875rem] leading-relaxed text-ink-2 lg:col-span-8">
        {groups.map((g, i) => {
          if (g.t === 'h') return <h2 key={i} className="pt-6 font-display text-2xl text-ink">{g.x}</h2>;
          if (g.t === 'sub') return <p key={i} className="pt-2 font-medium text-ink">{g.x}</p>;
          if (g.t === 'ul')
            return (
              <ul key={i} className="list-disc space-y-1 pl-5 marker:text-ink-3">
                {g.items.map((it, j) => (
                  <li key={j}>{it}</li>
                ))}
              </ul>
            );
          return <p key={i}>{g.x}</p>;
        })}
      </article>
    </section>
  );
}
