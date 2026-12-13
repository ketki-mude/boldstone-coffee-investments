import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { INQUIRY_TYPE_LABEL, type InquiryConfirmation, type InquiryRequest } from '@boldstone/shared';
import { buyerActor } from '../common/actor.js';
import { toDb } from '../common/enum-map.js';
import type { RoasterType, WholesaleBusinessType } from '../generated/prisma/enums.js';
import { nextNumber } from '../common/numbering.js';
import { AuditService } from '../audit/audit.service.js';
import { LotsService } from '../lots/lots.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { checkInquiry, nextStepFor, normaliseLotCodes } from './inquiry.rules.js';

@Injectable()
export class InquiriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lots: LotsService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(request: InquiryRequest, now: Date = new Date()): Promise<InquiryConfirmation> {
    const email = request.email.trim().toLowerCase();
    const actor = buyerActor(email);
    const codes = normaliseLotCodes(request.lotCodes);
    const found = await this.lots.findMany(codes);

    const problems = checkInquiry(request.type, codes, found, { phone: request.phone, businessType: request.businessType });
    const invalid = problems.filter((p) => p.kind === 'invalid');
    if (invalid.length) throw new BadRequestException({ message: invalid.map((p) => p.message), error: 'Invalid inquiry' });
    if (problems.length) throw new ConflictException({ message: problems.map((p) => p.message), error: 'Lot unavailable' });

    const inquiry = await this.prisma.$transaction(async (tx) => {
      const reference = await nextNumber(tx, 'INQ', now);
      const row = await tx.inquiry.create({
        data: {
          reference,
          type: request.type,
          lotCodes: codes,
          company: request.company.trim(),
          contactName: request.contactName.trim(),
          email,
          phone: request.phone?.trim() || null,
          country: request.country.trim(),
          roasterType: request.roasterType ? toDb<RoasterType>(request.roasterType) : null,
          volumeBags: request.volumeBags ?? null,
          businessType: request.businessType ? toDb<WholesaleBusinessType>(request.businessType) : null,
          monthlyKg: request.monthlyKg ?? null,
          location: request.location?.trim() || null,
          message: request.message?.trim() || null,
        },
      });
      await this.audit.record(
        { actor, action: 'inquiry.created', entity: 'Inquiry', entityId: row.id, data: { reference, type: request.type, lotCodes: codes } },
        tx,
      );
      return row;
    });

    await this.notifications.send({
      channel: 'email',
      to: email,
      template: 'inquiry.received',
      data: { reference: inquiry.reference, type: inquiry.type, lotCodes: codes },
    });
    await this.notifications.alertStaff('orders', 'staff.new-enquiry', {
      id: inquiry.id,
      reference: inquiry.reference,
      typeLabel: INQUIRY_TYPE_LABEL[request.type],
      company: inquiry.company,
      contactName: inquiry.contactName,
      country: inquiry.country,
      message: inquiry.message ?? '',
    });

    return {
      reference: inquiry.reference,
      receivedAt: inquiry.createdAt.toISOString(),
      nextStep: nextStepFor(request.type),
    };
  }
}
