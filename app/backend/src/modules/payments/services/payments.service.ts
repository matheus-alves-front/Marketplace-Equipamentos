import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { InitiatePaymentDto } from '../dtos/initiate-payment.dto';
import { ConfirmPaymentDto } from '../dtos/confirm-payment.dto';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async getCheckout(user: CurrentUser, rentalId: string) {
    const rental = await this.prisma.rental.findFirst({
      where: { id: rentalId, clientAccountId: user.accountId },
      include: { request: true, equipment: true },
    });
    if (!rental) throw new NotFoundException('Aluguel não encontrado.');
    if (rental.status !== 'PAYMENT_PENDING') {
      throw new ConflictException({
        error: 'CONFLICT',
        message: 'Checkout disponível apenas em PAYMENT_PENDING.',
      });
    }

    return {
      checkout: {
        rentalId: rental.id,
        equipment: {
          id: rental.equipment.id,
          name: rental.equipment.name,
          dailyPrice: rental.equipment.dailyPrice,
        },
        startDateTime: rental.startDateTime,
        endDateTime: rental.endDateTime,
        gross: rental.amountGross,
        fee: rental.platformFeeAmount,
        total: rental.amountGross,
        methods: ['CARD', 'PIX'],
        paymentDueAt: rental.request.paymentDueAt,
      },
    };
  }

  async initiate(user: CurrentUser, dto: InitiatePaymentDto) {
    const rental = await this.prisma.rental.findFirst({
      where: { id: dto.rentalId, clientAccountId: user.accountId },
      include: { payment: true },
    });
    if (!rental) throw new NotFoundException('Aluguel não encontrado.');
    if (rental.status !== 'PAYMENT_PENDING') {
      throw new ConflictException({
        error: 'CONFLICT',
        message: 'Pagamento só pode ser iniciado em PAYMENT_PENDING.',
      });
    }
    if (rental.payment?.status === 'PAID') {
      throw new ConflictException({
        error: 'CONFLICT',
        message: 'Pagamento já confirmado.',
      });
    }

    const payment = await this.prisma.payment.upsert({
      where: { rentalId: rental.id },
      create: {
        rentalId: rental.id,
        provider: 'DEV',
        method: dto.method,
        amountGross: rental.amountGross,
        platformFeeAmount: rental.platformFeeAmount,
        amountNetSupplier: rental.amountNetSupplier,
        currency: rental.currency,
        status: 'PENDING',
      },
      update: { method: dto.method, status: 'PENDING' },
    });

    const instructions =
      dto.method === 'PIX'
        ? { pixPayload: `pix_dev_${payment.id}` }
        : { cardClientSecret: `card_dev_${payment.id}` };

    return { payment, instructions };
  }

  async confirm(user: CurrentUser, dto: ConfirmPaymentDto) {
    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findFirst({
        where: { id: dto.rentalId, clientAccountId: user.accountId },
        include: { request: true, payment: true, chatThread: true },
      });
      if (!rental) throw new NotFoundException('Aluguel não encontrado.');
      if (rental.status !== 'PAYMENT_PENDING') {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Pagamento só pode ser confirmado em PAYMENT_PENDING.',
        });
      }
      if (!rental.payment) {
        throw new BadRequestException('Inicie o pagamento antes de confirmar.');
      }
      if (rental.payment.status === 'PAID') return { ok: true };

      await tx.$queryRaw`SELECT id FROM "Equipment" WHERE id = ${rental.equipmentId} FOR UPDATE`;

      const anyOverlapExceptOwnHold = await tx.availabilityBlock.findFirst({
        where: {
          equipmentId: rental.equipmentId,
          startDateTime: { lt: rental.endDateTime },
          endDateTime: { gt: rental.startDateTime },
          NOT: { type: 'SYSTEM_HOLD', originId: rental.requestId },
        },
        select: { id: true, type: true },
      });
      if (anyOverlapExceptOwnHold) {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Equipamento indisponível (conflito de agenda).',
        });
      }

      const confirmedOverlap = await tx.availabilityBlock.findFirst({
        where: {
          equipmentId: rental.equipmentId,
          type: 'RENT_CONFIRMED',
          startDateTime: { lt: rental.endDateTime },
          endDateTime: { gt: rental.startDateTime },
        },
        select: { id: true },
      });
      if (confirmedOverlap) {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Conflito de agenda (aluguel já confirmado).',
        });
      }

      await tx.payment.update({
        where: { id: rental.payment.id },
        data: { status: 'PAID', paidAt: new Date() },
      });

      await tx.rental.update({
        where: { id: rental.id },
        data: { status: 'CONFIRMED' },
      });

      const converted = await tx.availabilityBlock.updateMany({
        where: { type: 'SYSTEM_HOLD', originId: rental.requestId },
        data: { type: 'RENT_CONFIRMED', originId: rental.id },
      });
      if (converted.count === 0) {
        await tx.availabilityBlock.create({
          data: {
            equipmentId: rental.equipmentId,
            type: 'RENT_CONFIRMED',
            startDateTime: rental.startDateTime,
            endDateTime: rental.endDateTime,
            originId: rental.id,
          },
        });
      }

      await tx.rentalStatusHistory.create({
        data: {
          rentalId: rental.id,
          fromStatus: 'PAYMENT_PENDING',
          toStatus: 'CONFIRMED',
          actorType: 'SYSTEM',
          actorId: null,
        },
      });

      await tx.chatThread.upsert({
        where: { rentalId: rental.id },
        create: { rentalId: rental.id, status: 'OPEN' },
        update: { status: 'OPEN' },
      });

      return { ok: true };
    });
  }
}
