import { Injectable, NotFoundException } from '@nestjs/common';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { PrismaService } from '../../../common/prisma/prisma.service';

@Injectable()
export class FavoritesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: CurrentUser) {
    const favorites = await this.prisma.favorites.findMany({
      where: { clientAccountId: user.accountId },
      orderBy: { createdAt: 'desc' },
      include: {
        equipment: {
          include: { media: true, category: true },
        },
      },
      take: 100,
    });

    return {
      favorites: favorites.map((f) => ({
        id: f.id,
        equipmentId: f.equipmentId,
        createdAt: f.createdAt,
        equipment: {
          id: f.equipment.id,
          name: f.equipment.name,
          dailyPrice: f.equipment.dailyPrice,
          category: f.equipment.category,
          media: f.equipment.media,
        },
      })),
    };
  }

  async add(user: CurrentUser, equipmentId: string) {
    const equipment = await this.prisma.equipment.findUnique({
      where: { id: equipmentId },
      select: { id: true },
    });
    if (!equipment) throw new NotFoundException('Equipamento não encontrado.');

    const favorite = await this.prisma.favorites.upsert({
      where: {
        clientAccountId_equipmentId: { clientAccountId: user.accountId, equipmentId },
      },
      create: {
        clientAccountId: user.accountId,
        equipmentId,
      },
      update: {},
    });

    return { favorite: { id: favorite.id, equipmentId: favorite.equipmentId } };
  }

  async remove(user: CurrentUser, equipmentId: string) {
    await this.prisma.favorites.deleteMany({
      where: { clientAccountId: user.accountId, equipmentId },
    });
    return { ok: true };
  }
}

