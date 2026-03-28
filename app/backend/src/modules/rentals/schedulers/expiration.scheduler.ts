import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../../common/prisma/prisma.service';

@Injectable()
export class ExpirationScheduler {
  constructor(private readonly prisma: PrismaService) {}

  @Cron('*/1 * * * *')
  async run() {
    const now = new Date();

    const expired = await this.prisma.rentalRequest.findMany({
      where: {
        status: 'APPROVED',
        paymentDueAt: { lt: now },
        rental: { status: 'PAYMENT_PENDING' },
      },
      include: { rental: true },
      take: 50,
    });

    for (const request of expired) {
      await this.prisma.$transaction(async (tx) => {
        await tx.rentalRequest.update({
          where: { id: request.id },
          data: { status: 'EXPIRED' },
        });
        await tx.rental.update({
          where: { id: request.rental!.id },
          data: { status: 'EXPIRED' },
        });
        await tx.availabilityBlock.deleteMany({
          where: { type: 'SYSTEM_HOLD', originId: request.id },
        });
        await tx.rentalStatusHistory.create({
          data: {
            rentalId: request.rental!.id,
            fromStatus: 'PAYMENT_PENDING',
            toStatus: 'EXPIRED',
            actorType: 'SYSTEM',
            actorId: null,
          },
        });
      });
    }
  }
}

