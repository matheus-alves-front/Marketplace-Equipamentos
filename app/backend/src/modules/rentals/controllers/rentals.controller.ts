import { Controller, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { RentalsService } from '../services/rentals.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CLIENT')
@Controller('/rentals')
export class RentalsController {
  constructor(private readonly rentalsService: RentalsService) {}

  @Post('/:id/cancel')
  cancel(@CurrentUserDecorator() user: CurrentUser, @Param('id') rentalId: string) {
    return this.rentalsService.cancelPaymentPending(user, rentalId);
  }
}

