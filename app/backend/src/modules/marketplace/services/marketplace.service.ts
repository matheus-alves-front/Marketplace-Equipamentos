import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { MarketplaceListQueryDto } from '../dtos/marketplace-list-query.dto';
import { MarketplaceCalendarQueryDto } from '../dtos/marketplace-calendar-query.dto';

function parseMaybeDate(value?: string) {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) throw new BadRequestException('Data inválida.');
  return date;
}

@Injectable()
export class MarketplaceService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: MarketplaceListQueryDto) {
    const startDate = parseMaybeDate(query.startDate);
    const endDate = parseMaybeDate(query.endDate);
    if ((startDate && !endDate) || (!startDate && endDate)) {
      throw new BadRequestException('Informe startDate e endDate.');
    }
    if (startDate && endDate && endDate <= startDate) {
      throw new BadRequestException('Intervalo inválido.');
    }

    const baseWhere: any = {
      status: 'ACTIVE',
      minPhotosOk: true,
      supplierCompany: { profileCompletionStatus: 'COMPLETE' },
    };

    if (query.categoryId) baseWhere.categoryId = query.categoryId;
    if (query.region) baseWhere.region = { contains: query.region, mode: 'insensitive' };
    if (query.requiresOperator !== undefined)
      baseWhere.requiresOperator = query.requiresOperator;
    if (query.priceMin !== undefined || query.priceMax !== undefined) {
      baseWhere.dailyPrice = {};
      if (query.priceMin !== undefined) baseWhere.dailyPrice.gte = query.priceMin;
      if (query.priceMax !== undefined) baseWhere.dailyPrice.lte = query.priceMax;
    }

    if (startDate && endDate) {
      baseWhere.availabilityBlocks = {
        none: { startDateTime: { lt: endDate }, endDateTime: { gt: startDate } },
      };
    }

    const equipments = await this.prisma.equipment.findMany({
      where: baseWhere,
      include: {
        media: true,
        category: true,
        supplierCompany: {
          select: {
            id: true,
            companyName: true,
            description: true,
            serviceRegion: true,
            eventTypes: true,
            operationalRules: true,
            profileCompletionStatus: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { equipments };
  }

  async detail(id: string) {
    const equipment = await this.prisma.equipment.findFirst({
      where: {
        id,
        status: 'ACTIVE',
        minPhotosOk: true,
        supplierCompany: { profileCompletionStatus: 'COMPLETE' },
      },
      include: {
        media: true,
        category: true,
        supplierCompany: {
          select: {
            id: true,
            companyName: true,
            description: true,
            serviceRegion: true,
            eventTypes: true,
            operationalRules: true,
            profileCompletionStatus: true,
          },
        },
      },
    });
    if (!equipment) throw new NotFoundException('Equipamento não encontrado.');
    return { equipment };
  }

  async calendar(id: string, query: MarketplaceCalendarQueryDto) {
    const startDate = parseMaybeDate(query.startDate) ?? new Date(Date.now() - 7 * 86_400_000);
    const endDate = parseMaybeDate(query.endDate) ?? new Date(Date.now() + 90 * 86_400_000);
    if (endDate <= startDate) throw new BadRequestException('Intervalo inválido.');

    const equipment = await this.prisma.equipment.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!equipment) throw new NotFoundException('Equipamento não encontrado.');

    const blocks = await this.prisma.availabilityBlock.findMany({
      where: {
        equipmentId: id,
        startDateTime: { lt: endDate },
        endDateTime: { gt: startDate },
      },
      orderBy: { startDateTime: 'asc' },
    });

    return {
      calendar: {
        startDate,
        endDate,
        blocks: blocks.map((b) => ({
          id: b.id,
          type: b.type,
          startDateTime: b.startDateTime,
          endDateTime: b.endDateTime,
        })),
      },
    };
  }
}
