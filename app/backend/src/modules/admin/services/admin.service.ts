import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CategoriesService } from '../../categories/services/categories.service';
import { CreateCategoryDto } from '../../categories/dtos/create-category.dto';
import { UpdateCategoryDto } from '../../categories/dtos/update-category.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categoriesService: CategoriesService,
  ) {}

  async dashboard() {
    const [
      accountsTotal,
      accountsByStatus,
      profilesByRole,
      suppliersTotal,
      suppliersByCompletion,
      equipmentsTotal,
      equipmentsByStatus,
      requestsByStatus,
      rentalsByStatus,
      paymentsByStatus,
      payoutsByStatus,
      paidTotals,
    ] = await Promise.all([
      this.prisma.account.count(),
      this.prisma.account.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      this.prisma.profile.groupBy({
        by: ['role'],
        _count: { id: true },
      }),
      this.prisma.supplierCompany.count(),
      this.prisma.supplierCompany.groupBy({
        by: ['profileCompletionStatus'],
        _count: { id: true },
      }),
      this.prisma.equipment.count(),
      this.prisma.equipment.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      this.prisma.rentalRequest.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      this.prisma.rental.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      this.prisma.payment.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      this.prisma.payout.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      this.prisma.payment.aggregate({
        where: { status: 'PAID' },
        _sum: { amountGross: true, platformFeeAmount: true, amountNetSupplier: true },
      }),
    ]);

    const toCountMap = <T extends string>(rows: Array<{ [k: string]: any; _count: { id: number } }>, key: string) => {
      const out: Record<string, number> = {};
      for (const r of rows) out[r[key] as T] = r._count.id;
      return out;
    };

    return {
      dashboard: {
        accounts: {
          total: accountsTotal,
          byStatus: toCountMap(accountsByStatus as any, 'status'),
          byRole: toCountMap(profilesByRole as any, 'role'),
        },
        suppliers: {
          total: suppliersTotal,
          byCompletion: toCountMap(suppliersByCompletion as any, 'profileCompletionStatus'),
        },
        equipments: {
          total: equipmentsTotal,
          byStatus: toCountMap(equipmentsByStatus as any, 'status'),
        },
        rentals: {
          byStatus: toCountMap(rentalsByStatus as any, 'status'),
        },
        requests: {
          byStatus: toCountMap(requestsByStatus as any, 'status'),
        },
        payments: {
          byStatus: toCountMap(paymentsByStatus as any, 'status'),
          totalsPaid: {
            gross: paidTotals._sum.amountGross ?? 0,
            fee: paidTotals._sum.platformFeeAmount ?? 0,
            net: paidTotals._sum.amountNetSupplier ?? 0,
            currency: 'BRL',
          },
        },
        payouts: {
          byStatus: toCountMap(payoutsByStatus as any, 'status'),
        },
      },
    };
  }

  async categories(q?: string) {
    const categories = await this.prisma.equipmentCategory.findMany({
      where: q ? { name: { contains: q, mode: 'insensitive' } } : undefined,
      orderBy: { name: 'asc' },
      take: 100,
    });
    return { categories };
  }

  async createCategory(dto: CreateCategoryDto) {
    return this.categoriesService.create(dto);
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    return this.categoriesService.update(id, dto);
  }

  async accounts(q?: string) {
    const accounts = await this.prisma.account.findMany({
      where: q ? { email: { contains: q, mode: 'insensitive' } } : undefined,
      select: {
        id: true,
        email: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        lastLoginAt: true,
        profile: { select: { role: true } },
        identityDocument: {
          select: {
            personType: true,
            cpfCnpj: true,
            legalName: true,
            tradeName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { accounts };
  }

  async account(id: string) {
    const account = await this.prisma.account.findUnique({
      where: { id },
      include: { profile: true, identityDocument: true, supplierCompany: true },
    });
    if (!account) throw new NotFoundException('Conta não encontrada.');

    const rentalsCount = await this.prisma.rental.count({
      where: { clientAccountId: account.id },
    });

    return {
      account: {
        id: account.id,
        email: account.email,
        status: account.status,
        createdAt: account.createdAt,
        updatedAt: account.updatedAt,
        lastLoginAt: account.lastLoginAt,
        profileRole: account.profile?.role ?? null,
        identityDocument: account.identityDocument
          ? {
              personType: account.identityDocument.personType,
              cpfCnpj: account.identityDocument.cpfCnpj,
              legalName: account.identityDocument.legalName,
              tradeName: account.identityDocument.tradeName,
            }
          : null,
        supplierCompany: account.supplierCompany
          ? {
              id: account.supplierCompany.id,
              companyName: account.supplierCompany.companyName,
              profileCompletionStatus:
                account.supplierCompany.profileCompletionStatus,
            }
          : null,
        stats: {
          rentalsCount,
        },
      },
    };
  }

  async suppliers(q?: string) {
    const suppliers = await this.prisma.supplierCompany.findMany({
      where: q
        ? { companyName: { contains: q, mode: 'insensitive' } }
        : undefined,
      include: {
        account: {
          select: { id: true, email: true, status: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { suppliers };
  }

  async supplier(id: string) {
    const supplier = await this.prisma.supplierCompany.findUnique({
      where: { id },
      include: {
        account: {
          include: { profile: true, identityDocument: true },
        },
        equipments: {
          include: { category: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    });
    if (!supplier) throw new NotFoundException('Fornecedor não encontrado.');

    return {
      supplier,
    };
  }

  async equipments(q?: string) {
    const equipments = await this.prisma.equipment.findMany({
      where: q ? { name: { contains: q, mode: 'insensitive' } } : undefined,
      include: { supplierCompany: true, category: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { equipments };
  }

  async equipment(id: string) {
    const equipment = await this.prisma.equipment.findUnique({
      where: { id },
      include: {
        supplierCompany: true,
        category: true,
        media: true,
      },
    });
    if (!equipment) throw new NotFoundException('Equipamento não encontrado.');
    return { equipment };
  }

  async rentals(status?: string) {
    const rentals = await this.prisma.rental.findMany({
      where: status ? { status: status as any } : undefined,
      include: { equipment: true, payment: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { rentals };
  }

  async rental(id: string) {
    const rental = await this.prisma.rental.findUnique({
      where: { id },
      include: {
        equipment: {
          include: { category: true, supplierCompany: true },
        },
        payment: true,
        payout: true,
        request: {
          include: {
            clientAccount: {
              include: { identityDocument: true, profile: true },
            },
          },
        },
        statusHistory: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!rental) throw new NotFoundException('Aluguel não encontrado.');
    return { rental };
  }

  async requests(status?: string) {
    const requests = await this.prisma.rentalRequest.findMany({
      where: status ? { status: status as any } : undefined,
      include: {
        equipment: true,
        rental: true,
        clientAccount: {
          select: {
            id: true,
            email: true,
            status: true,
            identityDocument: {
              select: {
                personType: true,
                cpfCnpj: true,
                legalName: true,
                tradeName: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { requests };
  }

  async request(id: string) {
    const request = await this.prisma.rentalRequest.findUnique({
      where: { id },
      include: {
        equipment: {
          include: { category: true, supplierCompany: true, media: true },
        },
        rental: {
          include: {
            payment: true,
            payout: true,
            statusHistory: { orderBy: { createdAt: 'asc' } },
          },
        },
        clientAccount: {
          include: { identityDocument: true, profile: true },
        },
      },
    });
    if (!request) throw new NotFoundException('Solicitação não encontrada.');
    return { request };
  }

  async payments(status?: string) {
    const payments = await this.prisma.payment.findMany({
      where: status ? { status: status as any } : undefined,
      include: { rental: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { payments };
  }

  async payment(id: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        rental: {
          include: {
            equipment: { include: { supplierCompany: true, category: true } },
            request: {
              include: { clientAccount: { include: { identityDocument: true } } },
            },
          },
        },
      },
    });
    if (!payment) throw new NotFoundException('Pagamento não encontrado.');
    return { payment };
  }

  async payouts(status?: string) {
    const payouts = await this.prisma.payout.findMany({
      where: status ? { status: status as any } : undefined,
      include: { rental: true, supplierCompany: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { payouts };
  }

  async payout(id: string) {
    const payout = await this.prisma.payout.findUnique({
      where: { id },
      include: {
        rental: {
          include: {
            equipment: { include: { category: true } },
            request: {
              include: { clientAccount: { include: { identityDocument: true } } },
            },
            payment: true,
          },
        },
        supplierCompany: { include: { account: true } },
      },
    });
    if (!payout) throw new NotFoundException('Repasse não encontrado.');
    return { payout };
  }

  async moderateEquipment(id: string, status?: 'ACTIVE' | 'INACTIVE') {
    if (!status) throw new BadRequestException('Informe status.');
    const equipment = await this.prisma.equipment.update({
      where: { id },
      data: { status },
    });
    return { equipment };
  }

  async moderateCategory(id: string, active?: boolean) {
    if (active === undefined) throw new BadRequestException('Informe active.');
    const category = await this.prisma.equipmentCategory.update({
      where: { id },
      data: { active },
    });
    return { category };
  }

  async updateAccountStatus(
    id: string,
    status?: 'ACTIVE' | 'BLOCKED' | 'DELETED',
  ) {
    if (!status) throw new BadRequestException('Informe status.');
    const account = await this.prisma.account.update({
      where: { id },
      data: { status },
    });
    return { account };
  }
}
