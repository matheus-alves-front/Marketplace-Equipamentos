import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Body,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { AvailabilityService } from '../services/availability.service';
import { CreateManualBlockDto } from '../dtos/create-manual-block.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPPLIER')
@Controller()
export class SupplierAvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Post('/supplier/equipments/:id/availability-blocks')
  createManualBlock(
    @CurrentUserDecorator() user: CurrentUser,
    @Param('id') equipmentId: string,
    @Body() dto: CreateManualBlockDto,
  ) {
    return this.availabilityService.createManualBlock(user, equipmentId, dto);
  }

  @Get('/supplier/equipments/:id/availability-blocks')
  listBlocks(
    @CurrentUserDecorator() user: CurrentUser,
    @Param('id') equipmentId: string,
  ) {
    return this.availabilityService.listEquipmentBlocksForSupplier(user, equipmentId);
  }

  @Delete('/supplier/availability-blocks/:blockId')
  deleteManualBlock(@CurrentUserDecorator() user: CurrentUser, @Param('blockId') blockId: string) {
    return this.availabilityService.deleteManualBlock(user, blockId);
  }
}

