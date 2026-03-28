import { Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { FavoritesService } from '../services/favorites.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CLIENT')
@Controller('/favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Get()
  list(@CurrentUserDecorator() user: CurrentUser) {
    return this.favoritesService.list(user);
  }

  @Post('/:equipmentId')
  add(
    @CurrentUserDecorator() user: CurrentUser,
    @Param('equipmentId') equipmentId: string,
  ) {
    return this.favoritesService.add(user, equipmentId);
  }

  @Delete('/:equipmentId')
  remove(
    @CurrentUserDecorator() user: CurrentUser,
    @Param('equipmentId') equipmentId: string,
  ) {
    return this.favoritesService.remove(user, equipmentId);
  }
}

