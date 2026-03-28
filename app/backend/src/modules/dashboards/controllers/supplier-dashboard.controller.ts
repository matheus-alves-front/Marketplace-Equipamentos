import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { DashboardsService } from '../services/dashboards.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPPLIER')
@Controller('/supplier/dashboard')
export class SupplierDashboardController {
  constructor(private readonly dashboardsService: DashboardsService) {}

  @Get()
  get(@CurrentUserDecorator() user: CurrentUser) {
    return this.dashboardsService.supplierDashboard(user);
  }
}

