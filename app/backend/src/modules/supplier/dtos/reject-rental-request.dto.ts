import { IsOptional, IsString, MaxLength } from 'class-validator';

export class RejectRentalRequestDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  rejectedReason?: string;
}

