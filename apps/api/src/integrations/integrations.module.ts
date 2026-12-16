import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsModule } from '../permissions/permissions.module.js';
import { IntegrationCryptoService } from './integration-crypto.service.js';
import { IntegrationsController } from './integrations.controller.js';
import { IntegrationsService } from './integrations.service.js';
import { MockCrmService } from './providers/mock/mock-crm.service.js';

@Module({
  imports: [AuthModule, PermissionsModule],
  controllers: [IntegrationsController],
  providers: [
    IntegrationsService,
    IntegrationCryptoService,
    JwtAuthGuard,
    MockCrmService,
  ],
  exports: [
    IntegrationsService,
    IntegrationCryptoService,
  ],
})
export class IntegrationsModule {}