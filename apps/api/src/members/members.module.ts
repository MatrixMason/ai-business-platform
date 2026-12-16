import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsModule } from '../permissions/permissions.module.js';
import { MembersController } from './members.controller.js';
import { MembersService } from './members.service.js';

@Module({
  imports: [AuthModule, PermissionsModule],
  controllers: [MembersController],
  providers: [MembersService, JwtAuthGuard],
  exports: [MembersService],
})
export class MembersModule {}
