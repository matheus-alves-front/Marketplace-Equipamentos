import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { PaymentsService } from '../services/payments.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CLIENT')
@Controller('/checkout')
export class CheckoutController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('/:rentalId')
  getCheckout(@CurrentUserDecorator() user: CurrentUser, @Param('rentalId') rentalId: string) {
    return this.paymentsService.getCheckout(user, rentalId);
  }
}

