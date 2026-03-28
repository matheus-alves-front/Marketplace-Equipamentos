import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { AppConfigService } from '../../../common/configs/app-config.service';
import { AvailabilityService } from '../../supplier/services/availability.service';
import { CreateRentalRequestDto } from '../dtos/create-rental-request.dto';

function parseDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) throw new BadRequestException('Data inválida.');
  return date;
}

@Injectable()
export class RentalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
    private readonly availability: AvailabilityService,
  ) {}

  async createRequest(user: CurrentUser, dto: CreateRentalRequestDto) {
    const start = parseDate(dto.startDateTime);
    const end = parseDate(dto.endDateTime);
    if (end <= start) throw new BadRequestException('Intervalo inválido.');

    const equipment = await this.prisma.equipment.findUnique({
      where: { id: dto.equipmentId },
      include: { supplierCompany: true },
    });
    if (!equipment) throw new NotFoundException('Equipamento não encontrado.');
    if (equipment.status !== 'ACTIVE' || !equipment.minPhotosOk) {
      throw new ConflictException({
        error: 'CONFLICT',
        message: 'Equipamento indisponível para solicitação.',
      });
    }
    if (equipment.supplierCompany.profileCompletionStatus !== 'COMPLETE') {
      throw new ConflictException({
        error: 'CONFLICT',
        message: 'Fornecedor indisponível (perfil incompleto).',
      });
    }

    const available = await this.availability.isEquipmentAvailable(
      equipment.id,
      start,
      end,
    );
    if (!available) {
      throw new ConflictException({
        error: 'CONFLICT',
        message: 'Equipamento indisponível no período.',
      });
    }

    const days = Math.max(
      1,
      Math.ceil((end.getTime() - start.getTime()) / 86_400_000),
    );
    const gross = equipment.dailyPrice * days;
    const fee = Math.round((gross * this.config.platformFeeBps) / 10_000);
    const net = gross - fee;

    const result = await this.prisma.$transaction(async (tx) => {
      const request = await tx.rentalRequest.create({
        data: {
          equipmentId: equipment.id,
          clientAccountId: user.accountId,
          supplierCompanyId: equipment.supplierCompanyId,
          startDateTime: start,
          endDateTime: end,
          notes: dto.notes?.trim() || null,
          status: 'PENDING',
        },
      });

      const rental = await tx.rental.create({
        data: {
          requestId: request.id,
          equipmentId: equipment.id,
          clientAccountId: user.accountId,
          supplierCompanyId: equipment.supplierCompanyId,
          startDateTime: start,
          endDateTime: end,
          status: 'AWAITING_APPROVAL',
          amountGross: gross,
          platformFeeAmount: fee,
          amountNetSupplier: net,
          currency: 'BRL',
        },
      });

      await tx.rentalStatusHistory.create({
        data: {
          rentalId: rental.id,
          fromStatus: null,
          toStatus: 'AWAITING_APPROVAL',
          actorType: 'CLIENT',
          actorId: user.accountId,
        },
      });

      return { request, rental };
    });

    return result;
  }

  async listMyRequests(user: CurrentUser) {
    const requests = await this.prisma.rentalRequest.findMany({
      where: { clientAccountId: user.accountId },
      include: { rental: true, equipment: { include: { media: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return { requests };
  }

  async getRequest(user: CurrentUser, id: string) {
    const request = await this.prisma.rentalRequest.findFirst({
      where: { id, clientAccountId: user.accountId },
      include: { rental: true, equipment: { include: { media: true } } },
    });
    if (!request) throw new NotFoundException('Solicitação não encontrada.');
    return { request };
  }

  async cancelPaymentPending(user: CurrentUser, rentalId: string) {
    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findFirst({
        where: { id: rentalId, clientAccountId: user.accountId },
        include: { request: true, payment: true },
      });
      if (!rental) throw new NotFoundException('Aluguel não encontrado.');

      if (rental.payment?.status === 'PAID') {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Cancelamento pós-pagamento é pós-MVP.',
        });
      }

      if (rental.status !== 'PAYMENT_PENDING') {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Cancelamento permitido apenas em PAYMENT_PENDING.',
        });
      }

      await tx.rental.update({
        where: { id: rental.id },
        data: { status: 'CANCELED' },
      });
      await tx.rentalRequest.update({
        where: { id: rental.requestId },
        data: { status: 'CANCELED' },
      });
      await tx.availabilityBlock.deleteMany({
        where: { type: 'SYSTEM_HOLD', originId: rental.requestId },
      });
      await tx.rentalStatusHistory.create({
        data: {
          rentalId: rental.id,
          fromStatus: 'PAYMENT_PENDING',
          toStatus: 'CANCELED',
          actorType: 'CLIENT',
          actorId: user.accountId,
        },
      });

      return { ok: true };
    });
  }
}
