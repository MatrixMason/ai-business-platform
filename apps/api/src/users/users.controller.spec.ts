import { UsersController } from './users.controller.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UsersService } from './users.service.js';

describe('UsersController', () => {
  const usersService = {
    findAll: vi.fn(),
    findOne: vi.fn(),
  };
  const controller = new UsersController(
    usersService as unknown as UsersService,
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

  it('requires the JWT guard for all user routes', () => {
    expect(Reflect.getMetadata('__guards__', UsersController)).toContain(
      JwtAuthGuard,
    );
  });

  it('passes the authenticated organization to the list service', async () => {
    const query = { page: 1, limit: 20 };

    await controller.findAll(query, request);

    expect(usersService.findAll).toHaveBeenCalledWith(query, 'organization-id');
  });

  it('passes the authenticated organization to the detail service', async () => {
    await controller.findOne('user-id', request);

    expect(usersService.findOne).toHaveBeenCalledWith(
      'user-id',
      'organization-id',
    );
  });
});
