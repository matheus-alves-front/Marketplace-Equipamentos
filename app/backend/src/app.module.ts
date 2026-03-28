import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AppConfigModule } from './common/configs/app-config.module';
import { PrismaModule } from './common/prisma/prisma.module';
import { AuthCommonModule } from './common/auth/auth.module';
import { HealthController } from './common/http/health.controller';
import { AuthModule } from './modules/auth/auth.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { SupplierModule } from './modules/supplier/supplier.module';
import { MarketplaceModule } from './modules/marketplace/marketplace.module';
import { RentalsModule } from './modules/rentals/rentals.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ChatModule } from './modules/chat/chat.module';
import { DashboardsModule } from './modules/dashboards/dashboards.module';
import { AdminModule } from './modules/admin/admin.module';
import { FavoritesModule } from './modules/favorites/favorites.module';

@Module({
  imports: [
    AppConfigModule,
    PrismaModule,
    AuthCommonModule,
    ScheduleModule.forRoot(),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    AuthModule,
    CategoriesModule,
    SupplierModule,
    MarketplaceModule,
    RentalsModule,
    PaymentsModule,
    ChatModule,
    DashboardsModule,
    AdminModule,
    FavoritesModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
