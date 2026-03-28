import { IsIn } from 'class-validator';

export class ChooseRoleDto {
  @IsIn(['CLIENT', 'SUPPLIER'])
  role!: 'CLIENT' | 'SUPPLIER';
}
