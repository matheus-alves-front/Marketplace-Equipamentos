import { Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { ExpirationScheduler } from '../../rentals/schedulers/expiration.scheduler';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('/admin/jobs')
export class AdminJobsController {
  constructor(private readonly expiration: ExpirationScheduler) {}

  @Post('/expiration/run')
  async runExpirationOnce() {
    await this.expiration.run();
    return { ok: true };
  }
}

