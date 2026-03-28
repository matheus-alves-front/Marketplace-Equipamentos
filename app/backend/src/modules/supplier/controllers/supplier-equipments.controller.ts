import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { CurrentUserDecorator } from '../../../common/auth/current-user.decorator';
import type { CurrentUser } from '../../../common/auth/auth.types';
import { CreateEquipmentDto } from '../dtos/create-equipment.dto';
import { UpdateEquipmentDto } from '../dtos/update-equipment.dto';
import { SupplierService } from '../services/supplier.service';
import { CreateEquipmentMediaDto } from '../dtos/create-equipment-media.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPPLIER')
@Controller('/supplier/equipments')
export class SupplierEquipmentsController {
  constructor(private readonly supplierService: SupplierService) {}

  @Post()
  create(@CurrentUserDecorator() user: CurrentUser, @Body() dto: CreateEquipmentDto) {
    return this.supplierService.createEquipment(user, dto);
  }

  @Get()
  list(@CurrentUserDecorator() user: CurrentUser) {
    return this.supplierService.listEquipments(user);
  }

  @Get('/:id')
  get(@CurrentUserDecorator() user: CurrentUser, @Param('id') id: string) {
    return this.supplierService.getEquipment(user, id);
  }

  @Patch('/:id')
  update(
    @CurrentUserDecorator() user: CurrentUser,
    @Param('id') id: string,
    @Body() dto: UpdateEquipmentDto,
  ) {
    return this.supplierService.updateEquipment(user, id, dto);
  }

  @Delete('/:id')
  remove(@CurrentUserDecorator() user: CurrentUser, @Param('id') id: string) {
    return this.supplierService.removeEquipment(user, id);
  }

  @UseInterceptors(FileInterceptor('file'))
  @Post('/:id/media')
  addMedia(
    @CurrentUserDecorator() user: CurrentUser,
    @Param('id') id: string,
    @Body() dto: CreateEquipmentMediaDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.supplierService.addEquipmentMedia(user, id, dto, file);
  }

  @Delete('/:id/media/:mediaId')
  deleteMedia(
    @CurrentUserDecorator() user: CurrentUser,
    @Param('id') id: string,
    @Param('mediaId') mediaId: string,
  ) {
    return this.supplierService.deleteEquipmentMedia(user, id, mediaId);
  }
}

