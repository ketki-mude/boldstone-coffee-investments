import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import QRCode from 'qrcode';
import { ROAST_LABEL, type RoastView, company } from '@boldstone/shared';
import { KV, Notice, PageHeader, Panel } from '@/components/admin/ui';
import { fmtDate, sizeLabel } from '@/lib/admin-format';
import { staffGet } from '@/lib/server-api';
import { PrintButton } from '../../../orders/print-button';

type Params = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { code } = await params;
  return { title: `Bag labels ${decodeURIComponent(code)}` };
}

/** One label per bag size for this roast: coffee, size, dates, trace code and a QR to /trace/<code>. */
export default async function BagLabelsPage({ params }: Params) {
  const { code } = await params;
  const roast = await staffGet<RoastView>(`/admin/roasts/${encodeURIComponent(code)}`);

  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '');
  const h = await headers();
  const origin = configured ?? `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'}`;

  const labels = await Promise.all(
    roast.traceCodes.map(async (t) => {
      const url = `${origin}/trace/${t.code}`;
      // Generated from our own URL, so it's safe to inline.
      const svg = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
      return { ...t, url, svg };
    }),
  );

  return (
    <div className="print-sheet">
      <PageHeader
        back={{ href: '/admin/roasts', label: 'Roasts & labels' }}
        eyebrow={`Roast ${roast.code} · ${fmtDate(roast.roastedOn)}`}
        title="Bag labels"
      >
        <PrintButton label="Print labels" />
      </PageHeader>

      <div className="no-print mb-5 space-y-4">
        {!configured && (
          <Notice tone="warn">
            These labels link to {origin}, which isn’t the live shop. Ask the developer to set the shop’s web address before printing labels for real bags.
          </Notice>
        )}
        <Panel title="This roast">
          <KV
            items={[
              ['Coffee', roast.productName],
              ['Roast', ROAST_LABEL[roast.roastLevel]],
              ['Green coffee from', roast.lotCode ? <span className="font-mono">{roast.lotCode}</span> : ''],
              ['Green coffee', `${roast.greenKg} kg`],
              ['Roasted coffee', roast.roastedKg !== undefined ? `${roast.roastedKg} kg` : ''],
              ['Notes', roast.notes ?? ''],
            ]}
          />
        </Panel>
        <p className="text-sm text-ink-3">
          One label per bag size. Print as many as you need; every bag of that size from this roast uses the same code.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2 print:gap-3">
        {labels.map((l) => (
          <article
            key={l.code}
            className="flex break-inside-avoid items-center gap-4 rounded-[4px] border border-ink/70 bg-white p-4"
          >
            <div className="min-w-0 flex-1">
              <p className="eyebrow text-leaf">{company.brand}</p>
              <p className="mt-1 font-display text-xl leading-tight">{roast.productName}</p>
              <p className="mt-1 text-sm">
                {sizeLabel(l.weightGrams)} · {ROAST_LABEL[roast.roastLevel]}
              </p>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-2 text-xs">
                <dt className="text-ink-3">Roasted</dt>
                <dd>{fmtDate(roast.roastedOn)}</dd>
                <dt className="text-ink-3">Best before</dt>
                <dd>{fmtDate(l.bestBefore)}</dd>
              </dl>
              <p className="mt-2 font-mono text-sm font-medium tracking-wide">{l.code}</p>
              <p className="text-[0.6875rem] text-ink-3">Scan to see the farm your coffee came from</p>
            </div>
            <div className="w-24 shrink-0 text-center">
              <div className="aspect-square w-24 [&_svg]:h-full [&_svg]:w-full" role="img" aria-label={`QR code for ${l.url}`} dangerouslySetInnerHTML={{ __html: l.svg }} />
            </div>
          </article>
        ))}
      </div>

      <p className="no-print mt-6 text-sm">
        <Link href="/admin/roasts" className="underline">
          Back to roasts
        </Link>
      </p>
    </div>
  );
}
