import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { DashboardsService } from '../services/dashboards.service';
import { SupplierFinanceQueryDto } from '../dtos/supplier-finance-query.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPPLIER')
@Controller('/supplier/finance')
export class SupplierFinanceController {
  constructor(private readonly dashboardsService: DashboardsService) {}

  @Get()
  get(@CurrentUserDecorator() user: CurrentUser, @Query() query: SupplierFinanceQueryDto) {
    return this.dashboardsService.supplierFinance(user, query);
  }
}

