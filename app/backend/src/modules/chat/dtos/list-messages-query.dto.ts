import { Transform } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';

export class ListMessagesQueryDto {
  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  limit?: number;
}

