import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { CreateCategoryDto } from '../dtos/create-category.dto';
import { UpdateCategoryDto } from '../dtos/update-category.dto';

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const categories = await this.prisma.equipmentCategory.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
    });
    return { categories };
  }

  async create(dto: CreateCategoryDto) {
    const slug = slugify(dto.name);
    try {
      const category = await this.prisma.equipmentCategory.create({
        data: {
          name: dto.name.trim(),
          slug,
          active: dto.active ?? true,
        },
      });
      return { category };
    } catch (err: any) {
      if (err?.code === 'P2002') {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Categoria com esse slug já existe.',
        });
      }
      throw err;
    }
  }

  async update(id: string, dto: UpdateCategoryDto) {
    const existing = await this.prisma.equipmentCategory.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Categoria não encontrada.');

    const slug = dto.name ? slugify(dto.name) : undefined;
    try {
      const category = await this.prisma.equipmentCategory.update({
        where: { id },
        data: {
          name: dto.name?.trim(),
          slug,
          active: dto.active,
        },
      });
      return { category };
    } catch (err: any) {
      if (err?.code === 'P2002') {
        throw new ConflictException({
          error: 'CONFLICT',
          message: 'Categoria com esse slug já existe.',
        });
      }
      throw err;
    }
  }

  async deactivate(id: string) {
    const existing = await this.prisma.equipmentCategory.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Categoria não encontrada.');

    const category = await this.prisma.equipmentCategory.update({
      where: { id },
      data: { active: false },
    });
    return { category };
  }
}

