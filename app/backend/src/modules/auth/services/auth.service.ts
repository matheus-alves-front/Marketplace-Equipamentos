import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { PasswordService } from '../../../common/auth/password.service';
import { AppConfigService } from '../../../common/configs/app-config.service';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { LoginDto } from '../dtos/login.dto';
import { RegisterDto } from '../dtos/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly password: PasswordService,
    private readonly jwt: JwtService,
    private readonly config: AppConfigService,
  ) {}

  async register(dto: RegisterDto) {
    if (dto.password !== dto.passwordConfirmation) {
      throw new BadRequestException({
        error: 'BAD_REQUEST',
        message: 'As senhas não conferem.',
      });
    }

    const email = dto.email.toLowerCase().trim();
    const cpfCnpj = dto.cpfCnpj.trim();

    const passwordHash = await this.password.hash(dto.password);

    try {
      const account = await this.prisma.account.create({
        data: {
          email,
          passwordHash,
          status: 'ACTIVE',
          identityDocument: {
            create: {
              personType: dto.personType,
              cpfCnpj,
              legalName: dto.legalName.trim(),
              tradeName: dto.tradeName?.trim() || null,
            },
          },
        },
        select: { id: true, email: true, createdAt: true },
      });

      return { account };
    } catch (err: any) {
      if (err?.code === 'P2002') {
        const target = err?.meta?.target?.join?.(',') ?? 'campo';
        throw new ConflictException({
          error: 'CONFLICT',
          message: `Já existe um registro com o mesmo ${target}.`,
        });
      }
      throw err;
    }
  }

  async login(dto: LoginDto, res: Response) {
    const email = dto.email.toLowerCase().trim();
    const account = await this.prisma.account.findUnique({
      where: { email },
      include: { profile: true },
    });
    if (!account) throw new UnauthorizedException('Credenciais inválidas.');
    if (account.status !== 'ACTIVE')
      throw new UnauthorizedException('Conta bloqueada.');

    const ok = await this.password.verify(dto.password, account.passwordHash);
    if (!ok) throw new UnauthorizedException('Credenciais inválidas.');

    await this.prisma.account.update({
      where: { id: account.id },
      data: { lastLoginAt: new Date() },
    });

    const token = await this.jwt.signAsync({ sub: account.id });

    res.cookie(this.config.authCookieName, token, {
      httpOnly: true,
      secure: this.config.authCookieSecure,
      sameSite: this.config.authCookieSameSite,
      domain: this.config.authCookieDomain,
      path: '/',
    });

    return {
      ok: true,
      account: {
        id: account.id,
        email: account.email,
        role: account.profile?.role ?? null,
      },
    };
  }

  async me(user: CurrentUser) {
    const account = await this.prisma.account.findUnique({
      where: { id: user.accountId },
      include: { profile: true, identityDocument: true, supplierCompany: true },
    });
    if (!account) throw new UnauthorizedException('Sessão inválida.');

    return {
      account: {
        id: account.id,
        email: account.email,
        status: account.status,
        role: account.profile?.role ?? null,
        isAdmin: user.isAdmin,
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
              profileCompletionStatus:
                account.supplierCompany.profileCompletionStatus,
            }
          : null,
      },
    };
  }
}
