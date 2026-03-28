import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { AppConfigService } from '../../../common/configs/app-config.service';
import { UpdateSupplierProfileDto } from '../dtos/update-supplier-profile.dto';
import { CreateEquipmentDto } from '../dtos/create-equipment.dto';
import { UpdateEquipmentDto } from '../dtos/update-equipment.dto';
import { StorageService } from './storage.service';
import { CreateEquipmentMediaDto } from '../dtos/create-equipment-media.dto';
import { RejectRentalRequestDto } from '../dtos/reject-rental-request.dto';

function computeSupplierCompletion(dto: {
  companyName: string | null;
  description: string | null;
  serviceRegion: string | null;
  eventTypes: string[];
  operationalRules: string | null;
}) {
  const ok =
    Boolean(dto.companyName?.trim()) &&
    Boolean(dto.description?.trim()) &&
    Boolean(dto.serviceRegion?.trim()) &&
    (dto.eventTypes?.length ?? 0) > 0 &&
    Boolean(dto.operationalRules?.trim());
  return ok ? 'COMPLETE' : 'INCOMPLETE';
}

@Injectable()
export class SupplierService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
    private readonly storage: StorageService,
  ) {}

  private requireSupplierCompanyId(user: CurrentUser) {
    if (!user.supplierCompanyId) throw new BadRequestException('Fornecedor inválido.');
    return user.supplierCompanyId;
  }

  async getProfile(user: CurrentUser) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);
    const profile = await this.prisma.supplierCompany.findUnique({
      where: { id: supplierCompanyId },
    });
    if (!profile) throw new NotFoundException('Perfil do fornecedor não encontrado.');
    return { profile };
  }

  async updateProfile(user: CurrentUser, dto: UpdateSupplierProfileDto) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);
    const existing = await this.prisma.supplierCompany.findUnique({
      where: { id: supplierCompanyId },
    });
    if (!existing) throw new NotFoundException('Perfil do fornecedor não encontrado.');

    const next = {
      companyName: dto.companyName?.trim() ?? existing.companyName,
      description: dto.description?.trim() ?? existing.description,
      serviceRegion: dto.serviceRegion?.trim() ?? existing.serviceRegion,
      eventTypes: dto.eventTypes ?? existing.eventTypes,
      operationalRules: dto.operationalRules?.trim() ?? existing.operationalRules,
    };
    const profileCompletionStatus = computeSupplierCompletion({
      ...next,
      eventTypes: next.eventTypes ?? [],
    });

    const profile = await this.prisma.supplierCompany.update({
      where: { id: supplierCompanyId },
      data: {
        ...dto,
        eventTypes: dto.eventTypes ? dto.eventTypes : undefined,
        profileCompletionStatus,
      },
    });
    return { profile };
  }

  async createEquipment(user: CurrentUser, dto: CreateEquipmentDto) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);
    const category = await this.prisma.equipmentCategory.findUnique({
      where: { id: dto.categoryId },
      select: { id: true, active: true },
    });
    if (!category || !category.active) throw new NotFoundException('Categoria inválida.');

    const equipment = await this.prisma.equipment.create({
      data: {
        supplierCompanyId,
        categoryId: dto.categoryId,
        name: dto.name.trim(),
        technicalDescription: dto.technicalDescription.trim(),
        dailyPrice: dto.dailyPrice,
        requiresOperator: dto.requiresOperator,
        region: dto.region.trim(),
        status: dto.status ?? 'INACTIVE',
      },
    });
    return { equipment };
  }

  async listEquipments(user: CurrentUser) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);
    const equipments = await this.prisma.equipment.findMany({
      where: { supplierCompanyId },
      include: { media: true, category: true },
      orderBy: { createdAt: 'desc' },
    });
    return { equipments };
  }

  async getEquipment(user: CurrentUser, id: string) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);
    const equipment = await this.prisma.equipment.findFirst({
      where: { id, supplierCompanyId },
      include: { media: true, category: true },
    });
    if (!equipment) throw new NotFoundException('Equipamento não encontrado.');
    return { equipment };
  }

  async updateEquipment(user: CurrentUser, id: string, dto: UpdateEquipmentDto) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);
    const existing = await this.prisma.equipment.findFirst({
      where: { id, supplierCompanyId },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Equipamento não encontrado.');

    if (dto.categoryId) {
      const category = await this.prisma.equipmentCategory.findUnique({
        where: { id: dto.categoryId },
        select: { id: true, active: true },
      });
      if (!category || !category.active) throw new NotFoundException('Categoria inválida.');
    }

    const equipment = await this.prisma.equipment.update({
      where: { id },
      data: {
        ...dto,
        name: dto.name?.trim(),
        technicalDescription: dto.technicalDescription?.trim(),
        region: dto.region?.trim(),
      },
      include: { media: true, category: true },
    });
    return { equipment };
  }

  async removeEquipment(user: CurrentUser, id: string) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);

    const equipment = await this.prisma.equipment.findFirst({
      where: { id, supplierCompanyId },
      select: { id: true },
    });
    if (!equipment) throw new NotFoundException('Equipamento não encontrado.');

    const future = await this.prisma.rental.findFirst({
      where: {
        equipmentId: id,
        status: { in: ['CONFIRMED', 'IN_PROGRESS'] },
        startDateTime: { gt: new Date() },
      },
      select: { id: true },
    });
    if (future) {
      throw new ConflictException({
        error: 'CONFLICT',
        message:
          'Existe aluguel futuro confirmado/em andamento. Desative o equipamento ao invés de remover.',
      });
    }

    const updated = await this.prisma.equipment.update({
      where: { id },
      data: { status: 'INACTIVE' },
    });
    return { equipment: updated };
  }

  async addEquipmentMedia(
    user: CurrentUser,
    equipmentId: string,
    dto: CreateEquipmentMediaDto,
    file?: Express.Multer.File,
  ) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);
    const equipment = await this.prisma.equipment.findFirst({
      where: { id: equipmentId, supplierCompanyId },
      select: { id: true },
    });
    if (!equipment) throw new NotFoundException('Equipamento não encontrado.');

    const kind = dto.type;
    let storageKey: string | null = null;
    let url: string | null = null;

    if (file && ((file as any).buffer || (file as any).path)) {
      const saved = this.storage.saveMulterFile(file);
      storageKey = saved.storageKey;
      url = saved.urlPath;
    } else if (dto.url) {
      url = dto.url.trim();
    } else {
      throw new BadRequestException('Envie um arquivo ou uma URL.');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const media = await tx.equipmentMedia.create({
        data: {
          equipmentId,
          type: kind,
          url,
          storageKey,
        },
      });

      if (kind === 'PHOTO') {
        const photoCount = await tx.equipmentMedia.count({
          where: { equipmentId, type: 'PHOTO' },
        });
        await tx.equipment.update({
          where: { id: equipmentId },
          data: { photoCount, minPhotosOk: photoCount >= 3 },
        });
      }

      return media;
    });

    return { media: result };
  }

  async deleteEquipmentMedia(user: CurrentUser, equipmentId: string, mediaId: string) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);
    const equipment = await this.prisma.equipment.findFirst({
      where: { id: equipmentId, supplierCompanyId },
      select: { id: true },
    });
    if (!equipment) throw new NotFoundException('Equipamento não encontrado.');

    const media = await this.prisma.equipmentMedia.findFirst({
      where: { id: mediaId, equipmentId },
    });
    if (!media) throw new NotFoundException('Mídia não encontrada.');

    await this.prisma.$transaction(async (tx) => {
      await tx.equipmentMedia.delete({ where: { id: mediaId } });

      if (media.type === 'PHOTO') {
        const photoCount = await tx.equipmentMedia.count({
          where: { equipmentId, type: 'PHOTO' },
        });
        await tx.equipment.update({
          where: { id: equipmentId },
          data: { photoCount, minPhotosOk: photoCount >= 3 },
        });
      }
    });

    return { ok: true };
  }

  async listRentalRequests(user: CurrentUser) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);
    const requests = await this.prisma.rentalRequest.findMany({
      where: { supplierCompanyId },
      include: {
        rental: true,
        equipment: true,
        clientAccount: {
          select: {
            id: true,
            identityDocument: {
              select: {
                personType: true,
                legalName: true,
                tradeName: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return { requests };
  }

  async approveRentalRequest(user: CurrentUser, requestId: string) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);

    return this.prisma.$transaction(async (tx) => {
      const request = await tx.rentalRequest.findUnique({
        where: { id: requestId },
        include: { rental: true, equipment: true, supplierCompany: true },
      });
      if (!request || request.supplierCompanyId !== supplierCompanyId) {
        throw new NotFoundException('Solicitação não encontrada.');
      }
      if (request.status !== 'PENDING') {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Solicitação não está pendente.',
        });
      }
      if (request.supplierCompany.profileCompletionStatus !== 'COMPLETE') {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Perfil do fornecedor incompleto.',
        });
      }

      await tx.$queryRaw`SELECT id FROM "Equipment" WHERE id = ${request.equipmentId} FOR UPDATE`;

      const overlapping = await tx.availabilityBlock.findFirst({
        where: {
          equipmentId: request.equipmentId,
          startDateTime: { lt: request.endDateTime },
          endDateTime: { gt: request.startDateTime },
        },
        select: { id: true },
      });
      if (overlapping) {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Equipamento indisponível (conflito de agenda).',
        });
      }

      const paymentDueAt = new Date(
        Date.now() + this.config.rentalPaymentDueMinutes * 60_000,
      );

      await tx.availabilityBlock.create({
        data: {
          equipmentId: request.equipmentId,
          type: 'SYSTEM_HOLD',
          startDateTime: request.startDateTime,
          endDateTime: request.endDateTime,
          originId: request.id,
        },
      });

      await tx.rentalRequest.update({
        where: { id: request.id },
        data: {
          status: 'APPROVED',
          approvedAt: new Date(),
          paymentDueAt,
        },
      });

      const rental = await tx.rental.update({
        where: { id: request.rental!.id },
        data: { status: 'PAYMENT_PENDING' },
      });

      await tx.rentalStatusHistory.create({
        data: {
          rentalId: rental.id,
          fromStatus: 'AWAITING_APPROVAL',
          toStatus: 'PAYMENT_PENDING',
          actorType: 'SUPPLIER',
          actorId: user.accountId,
        },
      });

      return { ok: true, paymentDueAt };
    });
  }

  async rejectRentalRequest(user: CurrentUser, requestId: string, dto: RejectRentalRequestDto) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);

    return this.prisma.$transaction(async (tx) => {
      const request = await tx.rentalRequest.findUnique({
        where: { id: requestId },
        include: { rental: true },
      });
      if (!request || request.supplierCompanyId !== supplierCompanyId) {
        throw new NotFoundException('Solicitação não encontrada.');
      }
      if (request.status !== 'PENDING') {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Solicitação não está pendente.',
        });
      }

      await tx.rentalRequest.update({
        where: { id: request.id },
        data: { status: 'REJECTED', rejectedReason: dto.rejectedReason?.trim() || null },
      });
      const rental = await tx.rental.update({
        where: { id: request.rental!.id },
        data: { status: 'CANCELED' },
      });
      await tx.rentalStatusHistory.create({
        data: {
          rentalId: rental.id,
          fromStatus: 'AWAITING_APPROVAL',
          toStatus: 'CANCELED',
          actorType: 'SUPPLIER',
          actorId: user.accountId,
          note: dto.rejectedReason?.trim() || null,
        },
      });

      return { ok: true };
    });
  }

  async finishRental(user: CurrentUser, rentalId: string) {
    const supplierCompanyId = this.requireSupplierCompanyId(user);

    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findUnique({
        where: { id: rentalId },
        include: { chatThread: true, payment: true },
      });
      if (!rental || rental.supplierCompanyId !== supplierCompanyId) {
        throw new NotFoundException('Aluguel não encontrado.');
      }
      if (rental.status !== 'IN_PROGRESS' && rental.status !== 'CONFIRMED') {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Aluguel não pode ser finalizado nesse status.',
        });
      }

      const updated = await tx.rental.update({
        where: { id: rental.id },
        data: { status: 'FINISHED' },
      });

      if (rental.chatThread) {
        await tx.chatThread.update({
          where: { id: rental.chatThread.id },
          data: { status: 'ARCHIVED' },
        });
      }

      await tx.rentalStatusHistory.create({
        data: {
          rentalId: rental.id,
          fromStatus: rental.status,
          toStatus: 'FINISHED',
          actorType: 'SUPPLIER',
          actorId: user.accountId,
        },
      });

      if (rental.payment?.status === 'PAID') {
        await tx.payout.create({
          data: {
            supplierCompanyId,
            rentalId: rental.id,
            amount: rental.payment.amountNetSupplier,
            status: 'SCHEDULED',
          },
        });
      }

      return { rental: updated };
    });
  }
}
