import { INQUIRY_STAGE_LABEL, type InquiryStageId } from '@boldstone/shared';
import { Badge } from '@/components/admin/ui';

const STYLE: Record<InquiryStageId, string> = {
  NEW: 'border-cherry/40 bg-cherry/10 text-cherry',
  SAMPLE_SENT: 'border-sun/60 bg-[#f6e7c8] text-[#7a5410]',
  NEGOTIATING: 'border-ink/30 bg-paper-2 text-ink',
  CONTRACTED: 'border-leaf/40 bg-leaf-3 text-leaf',
  LOST: 'border-line-2 bg-transparent text-ink-3',
};

export function StageBadge({ stage }: { stage: InquiryStageId }) {
  return <Badge className={STYLE[stage]}>{INQUIRY_STAGE_LABEL[stage]}</Badge>;
}
