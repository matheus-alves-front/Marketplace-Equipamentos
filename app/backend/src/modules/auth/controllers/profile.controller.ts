import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { ChooseRoleDto } from '../dtos/choose-role.dto';
import { ProfileService } from '../services/profile.service';

@UseGuards(JwtAuthGuard)
@Controller('/profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Post('/choose-role')
  chooseRole(@CurrentUserDecorator() user: CurrentUser, @Body() dto: ChooseRoleDto) {
    return this.profileService.chooseRole(user, dto);
  }
}

