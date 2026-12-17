import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CustomersController } from './customers.controller.js';
import { CustomersService } from './customers.service.js';

describe('CustomersController', () => {
  const customersService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  const controller = new CustomersController(
    customersService as unknown as CustomersService,
  );

  const request = {
    user: {
      sub: 'user-id',
      organizationId: 'organization-id',
      membershipId: 'membership-id',
      role: 'OWNER',
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('requires the JWT guard for all customer routes', () => {
    expect(
      Reflect.getMetadata('__guards__', CustomersController),
    ).toContain(JwtAuthGuard);
  });

  it('passes the authenticated organization when creating a customer', async () => {
    const dto = { name: 'Alex' };

    await controller.create(dto, request);

    expect(customersService.create).toHaveBeenCalledWith(
      dto,
      'organization-id',
    );
  });

  it('passes the authenticated organization when listing customers', async () => {
    const query = { page: 1, limit: 20 };

    await controller.findAll(query, request);

    expect(customersService.findAll).toHaveBeenCalledWith(
      query,
      'organization-id',
    );
  });

  it('passes the authenticated organization when finding a customer', async () => {
    await controller.findOne('customer-id', request);

    expect(customersService.findOne).toHaveBeenCalledWith(
      'customer-id',
      'organization-id',
    );
  });

  it('passes the authenticated organization when updating a customer', async () => {
    const dto = { name: 'Updated name' };

    await controller.update('customer-id', dto, request);

    expect(customersService.update).toHaveBeenCalledWith(
      'customer-id',
      dto,
      'organization-id',
    );
  });

  it('passes the authenticated organization when deleting a customer', async () => {
    await controller.remove('customer-id', request);

    expect(customersService.remove).toHaveBeenCalledWith(
      'customer-id',
      'organization-id',
    );
  });
});