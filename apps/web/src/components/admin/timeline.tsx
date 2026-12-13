import type { TimelineEntry } from '@boldstone/shared';
import { fmtDateTime } from '@/lib/admin-format';
import { Panel } from './ui';

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <Panel title="Timeline">
      {entries.length === 0 ? (
        <p className="text-sm text-ink-3">Nothing yet.</p>
      ) : (
        <ol className="space-y-2.5">
          {[...entries].reverse().map((e, i) => (
            <li key={i} className="grid grid-cols-[7.5rem_1fr] gap-3 text-sm">
              <span className="tabular text-ink-3">{fmtDateTime(e.at)}</span>
              <span>
                {e.what} <span className="text-ink-3">· {e.who}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
