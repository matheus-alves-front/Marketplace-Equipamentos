import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { SupplierService } from '../services/supplier.service';
import { UpdateSupplierProfileDto } from '../dtos/update-supplier-profile.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPPLIER')
@Controller('/supplier/profile')
export class SupplierProfileController {
  constructor(private readonly supplierService: SupplierService) {}

  @Get()
  get(@CurrentUserDecorator() user: CurrentUser) {
    return this.supplierService.getProfile(user);
  }

  @Put()
  update(
    @CurrentUserDecorator() user: CurrentUser,
    @Body() dto: UpdateSupplierProfileDto,
  ) {
    return this.supplierService.updateProfile(user, dto);
  }
}

