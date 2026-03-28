import { IsIn, IsOptional, IsString } from 'class-validator';

export class CreateEquipmentMediaDto {
  @IsIn(['PHOTO', 'VIDEO'])
  type!: 'PHOTO' | 'VIDEO';

  @IsOptional()
  @IsString()
  url?: string;
}
