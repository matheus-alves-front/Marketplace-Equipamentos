import {
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { ChooseRoleDto } from '../dtos/choose-role.dto';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async chooseRole(user: CurrentUser, dto: ChooseRoleDto) {
    if (user.role) {
      throw new ConflictException({
        error: 'CONFLICT',
        message: 'Perfil já definido no MVP.',
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const existingProfile = await tx.profile.findUnique({
        where: { accountId: user.accountId },
        select: { id: true },
      });
      if (existingProfile) {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Perfil já definido no MVP.',
        });
      }

      if (dto.role === 'SUPPLIER') {
        const supplierCompany = await tx.supplierCompany.findUnique({
          where: { accountId: user.accountId },
          select: { id: true },
        });
        if (supplierCompany) {
          throw new ConflictException({
            error: 'CONFLICT',
            message: 'Fornecedor já existe para esta conta.',
          });
        }
      }

      const profile = await tx.profile.create({
        data: { accountId: user.accountId, role: dto.role },
      });

      if (dto.role === 'SUPPLIER') {
        await tx.supplierCompany.create({
          data: {
            accountId: user.accountId,
            profileCompletionStatus: 'INCOMPLETE',
          },
        });
      }

      return { profile };
    });
  }
}
