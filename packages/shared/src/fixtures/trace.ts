import type { TraceRecord } from '../types';

/** Sample "trace your bag" records — what a customer sees after scanning the QR code on a bag. */
export const traceRecords: TraceRecord[] = [
  {
    code: 'BSK-2611-0142',
    productSlug: 'legacy-coffee-estate',
    lotCode: 'BSL-26-KYE-01',
    farmId: 'legacy-coffee-estate',
    roastBatch: 'R-2611-07',
    roastedOn: '2026-11-20',
    bestBefore: '2027-05-20',
    weightGrams: 250,
    events: [
      {
        date: '2026-10-14',
        stage: 'harvest',
        title: 'Hand-picked, ripe cherry only',
        place: 'Legacy Coffee Estate · Butiiti, Kyenjojo',
        detail: 'Picked by hand over four days, red cherries only. Unripe and overripe cherries are sorted out at the tree.',
      },
      {
        date: '2026-10-18',
        stage: 'drying',
        title: 'Dried whole in the cherry',
        place: 'Legacy Coffee Estate',
        detail: 'Dried for 21 days and turned four times a day, down to 11.5% moisture.',
      },
      {
        date: '2026-11-10',
        stage: 'milling',
        title: 'Hulled, graded and hand-sorted',
        place: 'Boldstone dry mill · Fort Portal',
        detail: 'Hulled, screened to Screen 18 and hand-sorted for defects before roasting.',
      },
      {
        date: '2026-11-20',
        stage: 'roasting',
        title: 'Roasted to medium',
        place: 'Roastery · Melbourne',
        detail: 'Batch R-2611-07 · 12 kg of green coffee · 11 min 40 s · first crack at 9 min 05 s.',
      },
      {
        date: '2026-11-21',
        stage: 'packing',
        title: 'Packed and sealed',
        place: 'Melbourne',
        detail: 'Bag 142 of 210 from this batch. One-way valve bag to keep it fresh.',
      },
    ],
    isSample: true,
  },
];
