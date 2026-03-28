import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CreateManualBlockDto } from '../dtos/create-manual-block.dto';

function parseDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) throw new BadRequestException('Data inválida.');
  return date;
}

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async isEquipmentAvailable(equipmentId: string, start: Date, end: Date) {
    const overlapping = await this.prisma.availabilityBlock.findFirst({
      where: {
        equipmentId,
        startDateTime: { lt: end },
        endDateTime: { gt: start },
      },
      select: { id: true },
    });
    return !overlapping;
  }

  async createManualBlock(user: CurrentUser, equipmentId: string, dto: CreateManualBlockDto) {
    if (!user.supplierCompanyId) throw new BadRequestException('Fornecedor inválido.');

    const start = parseDate(dto.startDateTime);
    const end = parseDate(dto.endDateTime);
    if (end <= start) throw new BadRequestException('Intervalo inválido.');

    const equipment = await this.prisma.equipment.findFirst({
      where: { id: equipmentId, supplierCompanyId: user.supplierCompanyId },
      select: { id: true },
    });
    if (!equipment) throw new NotFoundException('Equipamento não encontrado.');

    const available = await this.isEquipmentAvailable(equipmentId, start, end);
    if (!available) {
      throw new ConflictException({
        error: 'CONFLICT',
        message: 'Equipamento indisponível no período.',
      });
    }

    const block = await this.prisma.availabilityBlock.create({
      data: {
        equipmentId,
        type: 'MANUAL_BLOCK',
        startDateTime: start,
        endDateTime: end,
        note: dto.note?.trim() || null,
      },
    });
    return { block };
  }

  async listEquipmentBlocksForSupplier(user: CurrentUser, equipmentId: string) {
    if (!user.supplierCompanyId) throw new BadRequestException('Fornecedor inválido.');
    const equipment = await this.prisma.equipment.findFirst({
      where: { id: equipmentId, supplierCompanyId: user.supplierCompanyId },
      select: { id: true },
    });
    if (!equipment) throw new NotFoundException('Equipamento não encontrado.');

    const blocks = await this.prisma.availabilityBlock.findMany({
      where: { equipmentId },
      orderBy: { startDateTime: 'asc' },
    });
    return { blocks };
  }

  async deleteManualBlock(user: CurrentUser, blockId: string) {
    if (!user.supplierCompanyId) throw new BadRequestException('Fornecedor inválido.');
    const block = await this.prisma.availabilityBlock.findUnique({
      where: { id: blockId },
      include: { equipment: true },
    });
    if (!block) throw new NotFoundException('Bloqueio não encontrado.');
    if (block.type !== 'MANUAL_BLOCK') {
      throw new BadRequestException('Somente MANUAL_BLOCK pode ser removido.');
    }
    if (block.equipment.supplierCompanyId !== user.supplierCompanyId) {
      throw new NotFoundException('Bloqueio não encontrado.');
    }

    await this.prisma.availabilityBlock.delete({ where: { id: blockId } });
    return { ok: true };
  }
}

