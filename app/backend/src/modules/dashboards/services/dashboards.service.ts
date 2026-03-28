import { BadRequestException, Injectable } from '@nestjs/common';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { SupplierFinanceQueryDto } from '../dtos/supplier-finance-query.dto';

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 1);
}

function parseMaybeDate(value?: string) {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) throw new BadRequestException('Data inválida.');
  return date;
}

@Injectable()
export class DashboardsService {
  constructor(private readonly prisma: PrismaService) {}

  async supplierDashboard(user: CurrentUser) {
    const supplierCompanyId = user.supplierCompanyId!;
    const now = new Date();
    const start = startOfMonth(now);
    const end = endOfMonth(now);

    const [equipmentsTotal, requestsPending, paidInMonth, upcoming, rentedInMonth, rentalsForOccupancy] =
      await Promise.all([
        this.prisma.equipment.count({ where: { supplierCompanyId } }),
        this.prisma.rentalRequest.count({
          where: { supplierCompanyId, status: 'PENDING' },
        }),
        this.prisma.payment.aggregate({
          where: {
            rental: { supplierCompanyId },
            status: 'PAID',
            paidAt: { gte: start, lt: end },
          },
          _sum: {
            amountGross: true,
            platformFeeAmount: true,
            amountNetSupplier: true,
          },
        }),
        this.prisma.rental.findMany({
          where: {
            supplierCompanyId,
            status: { in: ['CONFIRMED', 'IN_PROGRESS'] },
            startDateTime: { gte: now },
          },
          orderBy: { startDateTime: 'asc' },
          take: 10,
          include: { equipment: true },
        }),
        this.prisma.rental.count({
          where: {
            supplierCompanyId,
            status: { in: ['CONFIRMED', 'IN_PROGRESS', 'FINISHED'] },
            startDateTime: { gte: start, lt: end },
          },
        }),
        this.prisma.rental.findMany({
          where: {
            supplierCompanyId,
            status: { in: ['CONFIRMED', 'IN_PROGRESS', 'FINISHED'] },
            startDateTime: { lt: end },
            endDateTime: { gt: start },
          },
          select: { startDateTime: true, endDateTime: true },
        }),
      ]);

    const gross = paidInMonth._sum.amountGross ?? 0;
    const fee = paidInMonth._sum.platformFeeAmount ?? 0;
    const net = paidInMonth._sum.amountNetSupplier ?? 0;

    const dayMs = 86_400_000;
    const daysInMonth = Math.max(1, Math.round((end.getTime() - start.getTime()) / dayMs));
    const occupiedDays = rentalsForOccupancy.reduce((sum, r) => {
      const a = Math.max(r.startDateTime.getTime(), start.getTime());
      const b = Math.min(r.endDateTime.getTime(), end.getTime());
      const diff = Math.max(0, b - a);
      return sum + Math.ceil(diff / dayMs);
    }, 0);
    const occupancyRate =
      equipmentsTotal > 0 ? occupiedDays / (daysInMonth * equipmentsTotal) : 0;

    return {
      dashboard: {
        equipmentsTotal,
        rentedInMonth,
        requestsPending,
        revenue: { gross, fee, net, currency: 'BRL' },
        upcomingRentals: upcoming.map((r) => ({
          id: r.id,
          equipmentName: r.equipment.name,
          startDateTime: r.startDateTime,
          endDateTime: r.endDateTime,
          status: r.status,
        })),
        occupancyRate,
      },
    };
  }

  async supplierFinance(user: CurrentUser, query: SupplierFinanceQueryDto) {
    const supplierCompanyId = user.supplierCompanyId!;
    const start = parseMaybeDate(query.startDate) ?? startOfMonth(new Date());
    const end = parseMaybeDate(query.endDate) ?? endOfMonth(new Date());
    if (end <= start) throw new BadRequestException('Intervalo inválido.');

    const [paid, pendingEscrow, topEquipments, history] = await Promise.all([
      this.prisma.payment.aggregate({
        where: {
          rental: { supplierCompanyId },
          status: 'PAID',
          paidAt: { gte: start, lt: end },
        },
        _sum: {
          amountGross: true,
          platformFeeAmount: true,
          amountNetSupplier: true,
        },
      }),
      this.prisma.payment.aggregate({
        where: {
          rental: { supplierCompanyId, status: { not: 'FINISHED' } },
          status: 'PAID',
        },
        _sum: { amountNetSupplier: true },
      }),
      this.prisma.rental.groupBy({
        by: ['equipmentId'],
        where: { supplierCompanyId, status: { in: ['CONFIRMED', 'IN_PROGRESS', 'FINISHED'] } },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 5,
      }),
      this.prisma.rental.findMany({
        where: {
          supplierCompanyId,
          startDateTime: { lt: end },
          endDateTime: { gt: start },
        },
        include: { equipment: true, payment: true, payout: true },
        orderBy: { startDateTime: 'desc' },
        take: 50,
      }),
    ]);

    const equipments = await this.prisma.equipment.findMany({
      where: { id: { in: topEquipments.map((t) => t.equipmentId) } },
      select: { id: true, name: true },
    });
    const equipmentsById = new Map(equipments.map((e) => [e.id, e.name]));

    return {
      finance: {
        period: { start, end },
        revenue: {
          gross: paid._sum.amountGross ?? 0,
          fee: paid._sum.platformFeeAmount ?? 0,
          net: paid._sum.amountNetSupplier ?? 0,
          currency: 'BRL',
        },
        pendingEscrowNet: pendingEscrow._sum.amountNetSupplier ?? 0,
        topEquipments: topEquipments.map((t) => ({
          equipmentId: t.equipmentId,
          equipmentName: equipmentsById.get(t.equipmentId) ?? null,
          rentalsCount: t._count.id,
        })),
        history: history.map((r) => ({
          id: r.id,
          equipmentName: r.equipment.name,
          startDateTime: r.startDateTime,
          endDateTime: r.endDateTime,
          status: r.status,
          gross: r.amountGross,
          fee: r.platformFeeAmount,
          net: r.amountNetSupplier,
          currency: r.currency,
          paymentStatus: r.payment?.status ?? null,
          payoutStatus: r.payout?.status ?? null,
        })),
      },
    };
  }

  async clientDashboard(user: CurrentUser) {
    const [rentals, favorites] = await Promise.all([
      this.prisma.rental.findMany({
        where: { clientAccountId: user.accountId },
        include: { equipment: true, payment: true },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.favorites.findMany({
        where: { clientAccountId: user.accountId },
        include: { equipment: { include: { media: true, category: true } } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    return {
      dashboard: {
        rentals: rentals.map((r) => ({
          id: r.id,
          equipmentName: r.equipment.name,
          startDateTime: r.startDateTime,
          endDateTime: r.endDateTime,
          status: r.status,
          paidTotal: r.payment?.status === 'PAID' ? r.payment.amountGross : null,
          currency: r.currency,
        })),
        favorites: favorites.map((f) => ({
          id: f.id,
          equipment: {
            id: f.equipment.id,
            name: f.equipment.name,
            dailyPrice: f.equipment.dailyPrice,
            category: f.equipment.category,
            media: f.equipment.media,
          },
        })),
      },
    };
  }
}
