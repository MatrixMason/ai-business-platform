import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { LeadsController } from './leads.controller.js';
import { LeadsService } from './leads.service.js';

describe('LeadsController', () => {
  const leadsService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  const controller = new LeadsController(
    leadsService as unknown as LeadsService,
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

  it('requires the JWT guard for all lead routes', () => {
    expect(
      Reflect.getMetadata('__guards__', LeadsController),
    ).toContain(JwtAuthGuard);
  });

  it('passes the authenticated organization when creating a lead', async () => {
    const dto = { title: 'Website inquiry' };

    await controller.create(dto, request);

    expect(leadsService.create).toHaveBeenCalledWith(
      dto,
      'organization-id',
    );
  });

  it('passes the authenticated organization when listing leads', async () => {
    const query = { page: 1, limit: 20 };

    await controller.findAll(query, request);

    expect(leadsService.findAll).toHaveBeenCalledWith(
      query,
      'organization-id',
    );
  });

  it('passes the authenticated organization when finding a lead', async () => {
    await controller.findOne('lead-id', request);

    expect(leadsService.findOne).toHaveBeenCalledWith(
      'lead-id',
      'organization-id',
    );
  });

  it('passes the authenticated organization when updating a lead', async () => {
    const dto = { title: 'Updated lead' };

    await controller.update('lead-id', dto, request);

    expect(leadsService.update).toHaveBeenCalledWith(
      'lead-id',
      dto,
      'organization-id',
    );
  });

  it('passes the authenticated organization when deleting a lead', async () => {
    await controller.remove('lead-id', request);

    expect(leadsService.remove).toHaveBeenCalledWith(
      'lead-id',
      'organization-id',
    );
  });
});
