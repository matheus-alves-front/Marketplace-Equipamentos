import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../../common/prisma/prisma.service';

@Injectable()
export class LifecycleScheduler {
  constructor(private readonly prisma: PrismaService) {}

  @Cron('*/5 * * * *')
  async markInProgress() {
    const now = new Date();
    const rentals = await this.prisma.rental.findMany({
      where: { status: 'CONFIRMED', startDateTime: { lte: now } },
      select: { id: true },
      take: 50,
    });

    for (const rental of rentals) {
      await this.prisma.$transaction(async (tx) => {
        const current = await tx.rental.findUnique({
          where: { id: rental.id },
          select: { status: true },
        });
        if (!current || current.status !== 'CONFIRMED') return;

        await tx.rental.update({
          where: { id: rental.id },
          data: { status: 'IN_PROGRESS' },
        });
        await tx.rentalStatusHistory.create({
          data: {
            rentalId: rental.id,
            fromStatus: 'CONFIRMED',
            toStatus: 'IN_PROGRESS',
            actorType: 'SYSTEM',
            actorId: null,
          },
        });
      });
    }
  }
}

