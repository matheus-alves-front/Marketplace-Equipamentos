import { IsOptional, IsString } from 'class-validator';

export class MarketplaceCalendarQueryDto {
  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;
}

