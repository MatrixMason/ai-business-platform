import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { JwtPayload } from '../auth/auth.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { FindUsersQueryDto } from './dto/find-users-query.dto.js';
import { UsersService } from './users.service.js';

import { PermissionsGuard } from '../permissions/guards/permissions.guard.js';
import { RequirePermissions } from '../permissions/decorators/require-permissions.decorator.js';

interface AuthenticatedRequest {
  user: JwtPayload;
}

@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions('users.read')
  findAll(
    @Query() query: FindUsersQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.findAll(query, request.user.organizationId);
  }

  @Get(':id')
  @RequirePermissions('users.read')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.findOne(id, request.user.organizationId);
  }
}
