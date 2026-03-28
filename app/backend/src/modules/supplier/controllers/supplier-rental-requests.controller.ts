import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { SupplierService } from '../services/supplier.service';
import { RejectRentalRequestDto } from '../dtos/reject-rental-request.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPPLIER')
@Controller('/supplier/rentals/requests')
export class SupplierRentalRequestsController {
  constructor(private readonly supplierService: SupplierService) {}

  @Get()
  list(@CurrentUserDecorator() user: CurrentUser) {
    return this.supplierService.listRentalRequests(user);
  }

  @Post('/:id/approve')
  approve(@CurrentUserDecorator() user: CurrentUser, @Param('id') requestId: string) {
    return this.supplierService.approveRentalRequest(user, requestId);
  }

  @Post('/:id/reject')
  reject(
    @CurrentUserDecorator() user: CurrentUser,
    @Param('id') requestId: string,
    @Body() dto: RejectRentalRequestDto,
  ) {
    return this.supplierService.rejectRentalRequest(user, requestId, dto);
  }
}

