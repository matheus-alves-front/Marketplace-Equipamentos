import { AvailabilityService } from './modules/supplier/services/availability.service';
import { RentalsService } from './modules/rentals/services/rentals.service';
import { SupplierService } from './modules/supplier/services/supplier.service';
import { PaymentsService } from './modules/payments/services/payments.service';
import { ChatService } from './modules/chat/services/chat.service';

class InMemoryPrisma {
  supplierCompanies = new Map<string, any>();
  equipments = new Map<string, any>();
  availabilityBlocks: any[] = [];
  rentalRequests = new Map<string, any>();
  rentals = new Map<string, any>();
  payments = new Map<string, any>();
  chatThreads = new Map<string, any>();
  payouts = new Map<string, any>();

  equipment: any = {};
  availabilityBlock: any = {};
  rentalRequest: any = {};
  rental: any = {};
  rentalStatusHistory: any = {};
  payment: any = {};
  chatThread: any = {};
  payout: any = {};

  $queryRaw = async () => null;

  $transaction = async (fn: any) => fn(this);

  constructor() {
    this.rentalStatusHistory.create = async () => ({ ok: true });

    this.equipment.findUnique = async ({ where, include }: any) => {
      const eq = this.equipments.get(where.id);
      if (!eq) return null;
      return include?.supplierCompany
        ? { ...eq, supplierCompany: this.supplierCompanies.get(eq.supplierCompanyId) }
        : eq;
    };

    this.equipment.findFirst = async ({ where }: any) => {
      const eq = this.equipments.get(where.id);
      if (!eq) return null;
      if (where.supplierCompanyId && eq.supplierCompanyId !== where.supplierCompanyId)
        return null;
      return eq;
    };

    this.availabilityBlock.findFirst = async ({ where }: any) => {
      const blocks = this.availabilityBlocks.filter((b) => b.equipmentId === where.equipmentId);
      return (
        blocks.find((b) => {
          if (where.type && b.type !== where.type) return false;
          if (where.originId && b.originId !== where.originId) return false;
          if (where.NOT && b.type === where.NOT.type && b.originId === where.NOT.originId)
            return false;

          const startLt = where.startDateTime?.lt;
          const endGt = where.endDateTime?.gt;
          if (startLt && !(b.startDateTime < startLt)) return false;
          if (endGt && !(b.endDateTime > endGt)) return false;
          return true;
        }) ?? null
      );
    };

    this.availabilityBlock.create = async ({ data }: any) => {
      const block = { id: `block_${this.availabilityBlocks.length + 1}`, createdAt: new Date(), ...data };
      this.availabilityBlocks.push(block);
      return block;
    };

    this.availabilityBlock.updateMany = async ({ where, data }: any) => {
      let count = 0;
      this.availabilityBlocks = this.availabilityBlocks.map((b) => {
        if (where.type && b.type !== where.type) return b;
        if (where.originId && b.originId !== where.originId) return b;
        count += 1;
        return { ...b, ...data };
      });
      return { count };
    };

    this.availabilityBlock.deleteMany = async ({ where }: any) => {
      const before = this.availabilityBlocks.length;
      this.availabilityBlocks = this.availabilityBlocks.filter((b) => {
        if (where.type && b.type !== where.type) return true;
        if (where.originId && b.originId !== where.originId) return true;
        return false;
      });
      return { count: before - this.availabilityBlocks.length };
    };

    this.rentalRequest.create = async ({ data }: any) => {
      const id = `req_${this.rentalRequests.size + 1}`;
      const request = { id, createdAt: new Date(), updatedAt: new Date(), ...data };
      this.rentalRequests.set(id, request);
      return request;
    };

    this.rentalRequest.findUnique = async ({ where, include }: any) => {
      const req = this.rentalRequests.get(where.id);
      if (!req) return null;
      const rental = [...this.rentals.values()].find((r) => r.requestId === req.id) ?? null;
      const supplierCompany = this.supplierCompanies.get(req.supplierCompanyId);
      const equipment = this.equipments.get(req.equipmentId);
      return {
        ...req,
        ...(include?.rental ? { rental } : {}),
        ...(include?.supplierCompany ? { supplierCompany } : {}),
        ...(include?.equipment ? { equipment } : {}),
      };
    };

    this.rentalRequest.update = async ({ where, data }: any) => {
      const req = this.rentalRequests.get(where.id);
      if (!req) throw new Error('not found');
      const updated = { ...req, ...data, updatedAt: new Date() };
      this.rentalRequests.set(where.id, updated);
      return updated;
    };

    this.rental.create = async ({ data }: any) => {
      const id = `rent_${this.rentals.size + 1}`;
      const rental = { id, createdAt: new Date(), updatedAt: new Date(), ...data };
      this.rentals.set(id, rental);
      return rental;
    };

    this.rental.findFirst = async ({ where, include }: any) => {
      const rental = [...this.rentals.values()].find((r) => {
        if (where.id && r.id !== where.id) return false;
        if (where.clientAccountId && r.clientAccountId !== where.clientAccountId) return false;
        if (where.status && r.status !== where.status) return false;
        return true;
      });
      if (!rental) return null;
      const payment = this.payments.get(rental.id) ?? null;
      const thread = this.chatThreads.get(rental.id) ?? null;
      const request = this.rentalRequests.get(rental.requestId) ?? null;
      return {
        ...rental,
        ...(include?.payment ? { payment } : {}),
        ...(include?.chatThread ? { chatThread: thread } : {}),
        ...(include?.request ? { request } : {}),
      };
    };

    this.rental.findUnique = async ({ where, include }: any) => {
      const rental = this.rentals.get(where.id);
      if (!rental) return null;
      const payment = this.payments.get(rental.id) ?? null;
      const thread = this.chatThreads.get(rental.id) ?? null;
      return {
        ...rental,
        ...(include?.payment ? { payment } : {}),
        ...(include?.chatThread ? { chatThread: thread } : {}),
      };
    };

    this.rental.update = async ({ where, data }: any) => {
      const rental = this.rentals.get(where.id);
      if (!rental) throw new Error('not found');
      const updated = { ...rental, ...data, updatedAt: new Date() };
      this.rentals.set(where.id, updated);
      return updated;
    };

    this.payment.upsert = async ({ where, create, update }: any) => {
      const existing = this.payments.get(where.rentalId);
      if (!existing) {
        const payment = { id: `pay_${this.payments.size + 1}`, createdAt: new Date(), updatedAt: new Date(), ...create };
        this.payments.set(where.rentalId, payment);
        return payment;
      }
      const next = { ...existing, ...update, updatedAt: new Date() };
      this.payments.set(where.rentalId, next);
      return next;
    };

    this.payment.update = async ({ where, data }: any) => {
      const payment = [...this.payments.values()].find((p) => p.id === where.id);
      if (!payment) throw new Error('not found');
      const rentalId = payment.rentalId;
      const updated = { ...payment, ...data, updatedAt: new Date() };
      this.payments.set(rentalId, updated);
      return updated;
    };

    this.chatThread.upsert = async ({ where, create, update }: any) => {
      const existing = this.chatThreads.get(where.rentalId);
      if (!existing) {
        const thread = { id: `thread_${this.chatThreads.size + 1}`, createdAt: new Date(), updatedAt: new Date(), ...create };
        this.chatThreads.set(where.rentalId, thread);
        return thread;
      }
      const next = { ...existing, ...update, updatedAt: new Date() };
      this.chatThreads.set(where.rentalId, next);
      return next;
    };

    this.chatThread.findUnique = async ({ where }: any) => {
      if (where.rentalId) return this.chatThreads.get(where.rentalId) ?? null;
      const thread = [...this.chatThreads.values()].find((t) => t.id === where.id);
      return thread ?? null;
    };

    this.chatThread.update = async ({ where, data }: any) => {
      const current = [...this.chatThreads.values()].find((t) => t.id === where.id);
      if (!current) throw new Error('not found');
      const next = { ...current, ...data, updatedAt: new Date() };
      this.chatThreads.set(next.rentalId, next);
      return next;
    };

    this.payout.create = async ({ data }: any) => {
      const payout = { id: `payout_${this.payouts.size + 1}`, createdAt: new Date(), updatedAt: new Date(), ...data };
      this.payouts.set(data.rentalId, payout);
      return payout;
    };
  }
}

describe('MVP flow (service integration)', () => {
  test('request -> approve -> pay -> chat -> finish', async () => {
    const prisma = new InMemoryPrisma() as any;
    prisma.supplierCompanies.set('sup1', { id: 'sup1', profileCompletionStatus: 'COMPLETE' });
    prisma.equipments.set('eq1', {
      id: 'eq1',
      supplierCompanyId: 'sup1',
      supplierCompany: prisma.supplierCompanies.get('sup1'),
      status: 'ACTIVE',
      minPhotosOk: true,
      dailyPrice: 10000,
      region: 'SP',
    });

    const availability = new AvailabilityService(prisma);
    const config = { platformFeeBps: 1000, rentalPaymentDueMinutes: 60, chatBlockContacts: false } as any;

    const rentalsService = new RentalsService(prisma, config, availability);
    const supplierService = new SupplierService(prisma, config, {} as any);
    const paymentsService = new PaymentsService(prisma);
    const chatService = new ChatService(prisma, config, {} as any);

    const clientUser = { accountId: 'client1', supplierCompanyId: null } as any;
    const supplierUser = { accountId: 'supAcc1', supplierCompanyId: 'sup1' } as any;

    const { request, rental } = await rentalsService.createRequest(clientUser, {
      equipmentId: 'eq1',
      startDateTime: '2025-01-10T10:00:00.000Z',
      endDateTime: '2025-01-11T10:00:00.000Z',
      notes: 'ok',
    } as any);

    expect(request.status).toBe('PENDING');
    expect(rental.status).toBe('AWAITING_APPROVAL');

    await supplierService.approveRentalRequest(supplierUser, request.id);
    const rentalAfterApprove = prisma.rentals.get(rental.id);
    expect(rentalAfterApprove.status).toBe('PAYMENT_PENDING');

    await paymentsService.initiate(clientUser, { rentalId: rental.id, method: 'PIX' } as any);
    await paymentsService.confirm(clientUser, { rentalId: rental.id } as any);

    const rentalAfterPay = prisma.rentals.get(rental.id);
    expect(rentalAfterPay.status).toBe('CONFIRMED');

    const thread = await chatService.getThreadByRental(clientUser, rental.id);
    expect(thread.thread.status).toBe('OPEN');

    prisma.rentals.set(rental.id, { ...rentalAfterPay, status: 'IN_PROGRESS' });
    await supplierService.finishRental(supplierUser, rental.id);

    const finished = prisma.rentals.get(rental.id);
    expect(finished.status).toBe('FINISHED');
    expect(prisma.payouts.get(rental.id)).toBeTruthy();
  });
});
