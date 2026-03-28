import { ExpirationScheduler } from './expiration.scheduler';

describe('ExpirationScheduler', () => {
  test('expires approved requests and removes SYSTEM_HOLD', async () => {
    const tx = {
      rentalRequest: { update: jest.fn() },
      rental: { update: jest.fn() },
      availabilityBlock: { deleteMany: jest.fn() },
      rentalStatusHistory: { create: jest.fn() },
    };

    const prisma = {
      rentalRequest: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'req1', rental: { id: 'rent1' } },
        ]),
      },
      $transaction: jest.fn(async (fn: any) => fn(tx)),
    } as any;

    const scheduler = new ExpirationScheduler(prisma);
    await scheduler.run();

    expect(prisma.rentalRequest.findMany).toHaveBeenCalled();
    expect(tx.rentalRequest.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'req1' },
        data: { status: 'EXPIRED' },
      }),
    );
    expect(tx.availabilityBlock.deleteMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { type: 'SYSTEM_HOLD', originId: 'req1' },
      }),
    );
  });
});

