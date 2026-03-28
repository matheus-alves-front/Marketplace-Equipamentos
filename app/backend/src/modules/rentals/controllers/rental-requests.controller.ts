import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { RentalsService } from '../services/rentals.service';
import { CreateRentalRequestDto } from '../dtos/create-rental-request.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CLIENT')
@Controller('/rentals/requests')
export class RentalRequestsController {
  constructor(private readonly rentalsService: RentalsService) {}

  @Post()
  create(@CurrentUserDecorator() user: CurrentUser, @Body() dto: CreateRentalRequestDto) {
    return this.rentalsService.createRequest(user, dto);
  }

  @Get('/me')
  listMe(@CurrentUserDecorator() user: CurrentUser) {
    return this.rentalsService.listMyRequests(user);
  }

  @Get('/:id')
  get(@CurrentUserDecorator() user: CurrentUser, @Param('id') id: string) {
    return this.rentalsService.getRequest(user, id);
  }
}

