import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { PaymentsService } from '../services/payments.service';
import { InitiatePaymentDto } from '../dtos/initiate-payment.dto';
import { ConfirmPaymentDto } from '../dtos/confirm-payment.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CLIENT')
@Controller('/payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('/initiate')
  initiate(@CurrentUserDecorator() user: CurrentUser, @Body() dto: InitiatePaymentDto) {
    return this.paymentsService.initiate(user, dto);
  }

  @Post('/confirm')
  confirm(@CurrentUserDecorator() user: CurrentUser, @Body() dto: ConfirmPaymentDto) {
    return this.paymentsService.confirm(user, dto);
  }
}

