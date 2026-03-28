import { IsOptional, IsString } from 'class-validator';

export class SupplierFinanceQueryDto {
  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;
}

