import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './env.schema';

@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  get nodeEnv() {
    return this.config.get('NODE_ENV');
  }

  get port() {
    return this.config.get('PORT');
  }

  get databaseUrl() {
    return this.config.get('DATABASE_URL');
  }

  get jwtSecret() {
    return this.config.get('JWT_SECRET');
  }

  get jwtExpiresIn() {
    return this.config.get('JWT_EXPIRES_IN');
  }

  get authCookieName() {
    return this.config.get('AUTH_COOKIE_NAME');
  }

  get authCookieSecure() {
    return this.config.get('AUTH_COOKIE_SECURE');
  }

  get authCookieDomain() {
    return this.config.get('AUTH_COOKIE_DOMAIN');
  }

  get authCookieSameSite() {
    return this.config.get('AUTH_COOKIE_SAMESITE');
  }

  get rentalPaymentDueMinutes() {
    return this.config.get('RENTAL_PAYMENT_DUE_MINUTES');
  }

  get platformFeeBps() {
    return this.config.get('PLATFORM_FEE_BPS');
  }

  get adminEmails(): Set<string> {
    const raw = this.config.get('ADMIN_EMAILS');
    if (!raw) return new Set();
    return new Set(
      raw
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    );
  }

  get chatBlockContacts() {
    return this.config.get('CHAT_BLOCK_CONTACTS');
  }

  get webOrigins(): string[] {
    const raw = this.config.get('WEB_ORIGINS');
    if (!raw) return ['http://localhost:3001', 'http://localhost:3002'];
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
}
