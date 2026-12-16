import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { JwtPayload } from '../auth/auth.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RequirePermissions } from '../permissions/decorators/require-permissions.decorator.js';
import { PermissionsGuard } from '../permissions/guards/permissions.guard.js';
import { FindIntegrationsQueryDto } from './dto/find-integrations-query.dto.js';
import { IntegrationsService } from './integrations.service.js';

interface AuthenticatedRequest {
  user: JwtPayload;
}

@Controller('integrations')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class IntegrationsController {
  constructor(
    private readonly integrationsService: IntegrationsService,
  ) {}

  @Get()
  @RequirePermissions('integrations.read')
  findAll(
    @Query() query: FindIntegrationsQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.integrationsService.findAll(
      request.user.organizationId,
      query,
    );
  }

  @Get(':id')
  @RequirePermissions('integrations.read')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.integrationsService.findOne(
      id,
      request.user.organizationId,
    );
  }

  @Delete(':id')
  @RequirePermissions('integrations.manage')
  disconnect(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.integrationsService.disconnect(
      id,
      request.user.organizationId,
    );
  }
}