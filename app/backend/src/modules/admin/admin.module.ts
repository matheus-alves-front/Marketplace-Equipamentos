import { Module } from '@nestjs/common';
import { AdminController } from './controllers/admin.controller';
import { AdminJobsController } from './controllers/admin-jobs.controller';
import { AdminService } from './services/admin.service';
import { RentalsModule } from '../rentals/rentals.module';
import { CategoriesModule } from '../categories/categories.module';

@Module({
  imports: [RentalsModule, CategoriesModule],
  controllers: [AdminController, AdminJobsController],
  providers: [AdminService],
})
export class AdminModule {}
