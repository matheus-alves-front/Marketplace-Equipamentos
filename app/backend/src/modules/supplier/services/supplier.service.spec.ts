import { SupplierService } from './supplier.service';

describe('SupplierService', () => {
  test('approveRentalRequest creates SYSTEM_HOLD and sets paymentDueAt', async () => {
    const tx = {
      rentalRequest: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'req1',
          status: 'PENDING',
          supplierCompanyId: 'sup1',
          equipmentId: 'eq1',
          startDateTime: new Date('2025-01-10T10:00:00.000Z'),
          endDateTime: new Date('2025-01-11T10:00:00.000Z'),
          supplierCompany: { profileCompletionStatus: 'COMPLETE' },
          rental: { id: 'rent1' },
        }),
        update: jest.fn(),
      },
      rental: {
        update: jest.fn().mockResolvedValue({ id: 'rent1' }),
      },
      availabilityBlock: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
      },
      rentalStatusHistory: {
        create: jest.fn(),
      },
      $queryRaw: jest.fn(),
    };

    const prisma = {
      $transaction: jest.fn(async (fn: any) => fn(tx)),
    } as any;

    const config = { rentalPaymentDueMinutes: 60 } as any;
    const storage = {} as any;

    const service = new SupplierService(prisma, config, storage);

    const result = await service.approveRentalRequest(
      { accountId: 'acc1', supplierCompanyId: 'sup1' } as any,
      'req1',
    );

    expect(result.ok).toBe(true);
    expect(tx.availabilityBlock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          equipmentId: 'eq1',
          type: 'SYSTEM_HOLD',
          originId: 'req1',
        }),
      }),
    );
    expect(tx.rentalRequest.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'req1' },
        data: expect.objectContaining({
          status: 'APPROVED',
          paymentDueAt: expect.any(Date),
        }),
      }),
    );
  });
});

