import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsModule } from '../permissions/permissions.module.js';

import { LeadsController } from './leads.controller.js';
import { LeadsService } from './leads.service.js';

@Module({
  imports: [AuthModule, PermissionsModule],
  controllers: [LeadsController],
  providers: [LeadsService, JwtAuthGuard],
  exports: [LeadsService],
})
export class LeadsModule {}
