import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { AdminService } from '../services/admin.service';
import { CreateCategoryDto } from '../../categories/dtos/create-category.dto';
import { UpdateCategoryDto } from '../../categories/dtos/update-category.dto';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('/admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('/accounts')
  accounts(@Query('q') q?: string) {
    return this.adminService.accounts(q);
  }

  @Get('/dashboard')
  dashboard() {
    return this.adminService.dashboard();
  }

  @Get('/suppliers')
  suppliers(@Query('q') q?: string) {
    return this.adminService.suppliers(q);
  }

  @Get('/equipments')
  equipments(@Query('q') q?: string) {
    return this.adminService.equipments(q);
  }

  @Get('/rentals')
  rentals(@Query('status') status?: string) {
    return this.adminService.rentals(status);
  }

  @Get('/requests')
  requests(@Query('status') status?: string) {
    return this.adminService.requests(status);
  }

  @Get('/payments')
  payments(@Query('status') status?: string) {
    return this.adminService.payments(status);
  }

  @Get('/payouts')
  payouts(@Query('status') status?: string) {
    return this.adminService.payouts(status);
  }

  @Get('/categories')
  categories(@Query('q') q?: string) {
    return this.adminService.categories(q);
  }

  @Post('/categories')
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.adminService.createCategory(dto);
  }

  @Get('/accounts/:id')
  account(@Param('id') id: string) {
    return this.adminService.account(id);
  }

  @Get('/suppliers/:id')
  supplier(@Param('id') id: string) {
    return this.adminService.supplier(id);
  }

  @Get('/equipments/:id')
  equipment(@Param('id') id: string) {
    return this.adminService.equipment(id);
  }

  @Get('/rentals/:id')
  rental(@Param('id') id: string) {
    return this.adminService.rental(id);
  }

  @Get('/requests/:id')
  request(@Param('id') id: string) {
    return this.adminService.request(id);
  }

  @Get('/payments/:id')
  payment(@Param('id') id: string) {
    return this.adminService.payment(id);
  }

  @Get('/payouts/:id')
  payout(@Param('id') id: string) {
    return this.adminService.payout(id);
  }

  @Patch('/equipments/:id')
  moderateEquipment(@Param('id') id: string, @Body() body: { status?: 'ACTIVE' | 'INACTIVE' }) {
    return this.adminService.moderateEquipment(id, body.status);
  }

  @Patch('/categories/:id')
  updateCategory(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.adminService.updateCategory(id, dto);
  }

  @Patch('/accounts/:id')
  updateAccountStatus(
    @Param('id') id: string,
    @Body() body: { status?: 'ACTIVE' | 'BLOCKED' | 'DELETED' },
  ) {
    return this.adminService.updateAccountStatus(id, body.status);
  }
}
