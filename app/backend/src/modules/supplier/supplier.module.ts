import { Module } from '@nestjs/common';
import { SupplierProfileController } from './controllers/supplier-profile.controller';
import { SupplierEquipmentsController } from './controllers/supplier-equipments.controller';
import { SupplierAvailabilityController } from './controllers/supplier-availability.controller';
import { SupplierRentalRequestsController } from './controllers/supplier-rental-requests.controller';
import { SupplierRentalsController } from './controllers/supplier-rentals.controller';
import { SupplierService } from './services/supplier.service';
import { AvailabilityService } from './services/availability.service';
import { StorageService } from './services/storage.service';

@Module({
  controllers: [
    SupplierProfileController,
    SupplierEquipmentsController,
    SupplierAvailabilityController,
    SupplierRentalRequestsController,
    SupplierRentalsController,
  ],
  providers: [SupplierService, AvailabilityService, StorageService],
  exports: [AvailabilityService, StorageService],
})
export class SupplierModule {}

