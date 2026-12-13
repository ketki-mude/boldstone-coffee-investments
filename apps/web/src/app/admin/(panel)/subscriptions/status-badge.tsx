import type { SubscriptionView } from '@boldstone/shared';
import { Badge } from '@/components/admin/ui';

export function SubscriptionStatusBadge({ s }: { s: SubscriptionView }) {
  if (s.needsAttention) return <Badge className="border-cherry/40 bg-cherry/10 text-cherry">Needs attention</Badge>;
  if (s.status === 'ACTIVE') return <Badge className="border-leaf/40 bg-leaf-3 text-leaf">Active</Badge>;
  if (s.status === 'PAUSED') return <Badge className="border-sun/60 bg-[#f6e7c8] text-[#7a5410]">Paused</Badge>;
  return <Badge className="border-line-2 bg-transparent text-ink-3">Cancelled</Badge>;
}
