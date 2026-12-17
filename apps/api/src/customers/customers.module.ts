import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsModule } from '../permissions/permissions.module.js';

import { CustomersController } from './customers.controller.js';
import { CustomersService } from './customers.service.js';

@Module({
  imports: [AuthModule, PermissionsModule],
  controllers: [CustomersController],
  providers: [CustomersService, JwtAuthGuard],
  exports: [CustomersService],
})
export class CustomersModule {}