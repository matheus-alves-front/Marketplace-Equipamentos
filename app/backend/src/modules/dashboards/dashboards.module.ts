import { Module } from '@nestjs/common';
import { SupplierDashboardController } from './controllers/supplier-dashboard.controller';
import { ClientDashboardController } from './controllers/client-dashboard.controller';
import { SupplierFinanceController } from './controllers/supplier-finance.controller';
import { DashboardsService } from './services/dashboards.service';

@Module({
  controllers: [
    SupplierDashboardController,
    SupplierFinanceController,
    ClientDashboardController,
  ],
  providers: [DashboardsService],
})
export class DashboardsModule {}

