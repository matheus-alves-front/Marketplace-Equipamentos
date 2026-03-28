import { Module } from '@nestjs/common';
import { RentalRequestsController } from './controllers/rental-requests.controller';
import { RentalsController } from './controllers/rentals.controller';
import { RentalsService } from './services/rentals.service';
import { ExpirationScheduler } from './schedulers/expiration.scheduler';
import { LifecycleScheduler } from './schedulers/lifecycle.scheduler';
import { SupplierModule } from '../supplier/supplier.module';

@Module({
  imports: [SupplierModule],
  controllers: [RentalRequestsController, RentalsController],
  providers: [RentalsService, ExpirationScheduler, LifecycleScheduler],
  exports: [RentalsService, ExpirationScheduler],
})
export class RentalsModule {}
