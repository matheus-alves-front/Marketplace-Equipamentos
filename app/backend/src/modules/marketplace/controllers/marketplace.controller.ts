import { Controller, Get, Param, Query } from '@nestjs/common';
import { MarketplaceService } from '../services/marketplace.service';
import { MarketplaceListQueryDto } from '../dtos/marketplace-list-query.dto';
import { MarketplaceCalendarQueryDto } from '../dtos/marketplace-calendar-query.dto';

@Controller('/marketplace/equipments')
export class MarketplaceController {
  constructor(private readonly marketplaceService: MarketplaceService) {}

  @Get()
  list(@Query() query: MarketplaceListQueryDto) {
    return this.marketplaceService.list(query);
  }

  @Get('/:id')
  detail(@Param('id') id: string) {
    return this.marketplaceService.detail(id);
  }

  @Get('/:id/calendar')
  calendar(@Param('id') id: string, @Query() query: MarketplaceCalendarQueryDto) {
    return this.marketplaceService.calendar(id, query);
  }
}

