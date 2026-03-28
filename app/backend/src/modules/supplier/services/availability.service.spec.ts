import { ConflictException } from '@nestjs/common';
import { AvailabilityService } from './availability.service';

describe('AvailabilityService', () => {
  test('isEquipmentAvailable returns true when no overlap', async () => {
    const prisma = {
      availabilityBlock: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    } as any;

    const service = new AvailabilityService(prisma);
    const ok = await service.isEquipmentAvailable(
      'eq1',
      new Date('2025-01-01T10:00:00.000Z'),
      new Date('2025-01-02T10:00:00.000Z'),
    );

    expect(ok).toBe(true);
    expect(prisma.availabilityBlock.findFirst).toHaveBeenCalled();
  });

  test('isEquipmentAvailable returns false when overlap exists', async () => {
    const prisma = {
      availabilityBlock: {
        findFirst: jest.fn().mockResolvedValue({ id: 'block1' }),
      },
    } as any;

    const service = new AvailabilityService(prisma);
    const ok = await service.isEquipmentAvailable(
      'eq1',
      new Date('2025-01-01T10:00:00.000Z'),
      new Date('2025-01-02T10:00:00.000Z'),
    );

    expect(ok).toBe(false);
  });

  test('createManualBlock throws 409 when not available', async () => {
    const prisma = {
      equipment: {
        findFirst: jest.fn().mockResolvedValue({ id: 'eq1' }),
      },
      availabilityBlock: {
        findFirst: jest.fn().mockResolvedValue({ id: 'block1' }),
        create: jest.fn(),
      },
    } as any;

    const service = new AvailabilityService(prisma);
    await expect(
      service.createManualBlock(
        { accountId: 'a1', supplierCompanyId: 's1' } as any,
        'eq1',
        {
          startDateTime: '2025-01-01T10:00:00.000Z',
          endDateTime: '2025-01-02T10:00:00.000Z',
        } as any,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});

