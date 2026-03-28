import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfigService } from '../configs/app-config.service';
import type { CurrentUser } from './auth.types';

type JwtPayload = {
  sub: string;
};

function cookieExtractor(req: Request, cookieName: string) {
  const value = (req as any)?.cookies?.[cookieName];
  return typeof value === 'string' ? value : null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => cookieExtractor(req, config.authCookieName),
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: config.jwtSecret,
    });
  }

  async validate(payload: JwtPayload): Promise<CurrentUser> {
    const accountId = payload.sub;
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      include: { profile: true, supplierCompany: true },
    });
    if (!account) throw new UnauthorizedException('Sessão inválida.');

    const isAdmin = this.config.adminEmails.has(account.email.toLowerCase());

    return {
      accountId: account.id,
      email: account.email,
      role: account.profile?.role ?? null,
      isAdmin,
      supplierCompanyId: account.supplierCompany?.id ?? null,
    };
  }
}

