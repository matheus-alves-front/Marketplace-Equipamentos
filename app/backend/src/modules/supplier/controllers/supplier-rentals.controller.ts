import { Controller, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { SupplierService } from '../services/supplier.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPPLIER')
@Controller('/supplier/rentals')
export class SupplierRentalsController {
  constructor(private readonly supplierService: SupplierService) {}

  @Post('/:id/finish')
  finish(@CurrentUserDecorator() user: CurrentUser, @Param('id') rentalId: string) {
    return this.supplierService.finishRental(user, rentalId);
  }
}

