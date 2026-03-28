import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  test('confirm converts hold and creates RENT_CONFIRMED when needed', async () => {
    const tx = {
      rental: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'rent1',
          status: 'PAYMENT_PENDING',
          clientAccountId: 'client1',
          supplierCompanyId: 'sup1',
          equipmentId: 'eq1',
          requestId: 'req1',
          startDateTime: new Date('2025-01-10T10:00:00.000Z'),
          endDateTime: new Date('2025-01-11T10:00:00.000Z'),
          payment: { id: 'pay1', status: 'PENDING' },
          request: { paymentDueAt: new Date('2025-01-10T12:00:00.000Z') },
          chatThread: null,
        }),
        update: jest.fn(),
      },
      availabilityBlock: {
        findFirst: jest.fn().mockResolvedValue(null),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        create: jest.fn(),
      },
      payment: { update: jest.fn() },
      rentalStatusHistory: { create: jest.fn() },
      chatThread: { upsert: jest.fn() },
      $queryRaw: jest.fn(),
    };

    const prisma = {
      $transaction: jest.fn(async (fn: any) => fn(tx)),
    } as any;

    const service = new PaymentsService(prisma);
    const result = await service.confirm(
      { accountId: 'client1', supplierCompanyId: null } as any,
      { rentalId: 'rent1' },
    );

    expect(result.ok).toBe(true);
    expect(tx.payment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'pay1' },
        data: expect.objectContaining({ status: 'PAID' }),
      }),
    );
    expect(tx.availabilityBlock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ type: 'RENT_CONFIRMED', originId: 'rent1' }),
      }),
    );
    expect(tx.chatThread.upsert).toHaveBeenCalled();
  });
});

