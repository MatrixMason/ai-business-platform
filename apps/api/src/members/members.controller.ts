import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { JwtPayload } from '../auth/auth.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../permissions/guards/permissions.guard.js';
import { RequirePermissions } from '../permissions/decorators/require-permissions.decorator.js';
import { FindUsersQueryDto } from '../users/dto/find-users-query.dto.js';
import { InviteMemberDto } from './dto/invite-member.dto.js';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto.js';
import { UpdateMemberStatusDto } from './dto/update-member-status.dto.js';
import { MembersService } from './members.service.js';

interface AuthenticatedRequest {
  user: JwtPayload;
}

@Controller('members')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get()
  @RequirePermissions('members.read')
  findAll(
    @Query() query: FindUsersQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.membersService.findAll(
      query,
      request.user.organizationId,
    );
  }

  @Get(':id')
  @RequirePermissions('members.read')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.membersService.findOne(
      id,
      request.user.organizationId,
    );
  }

  @Post()
  @RequirePermissions('members.invite')
  invite(
    @Body() dto: InviteMemberDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.membersService.invite(
      dto,
      request.user.organizationId,
      request.user.membershipId,
    );
  }

  @Patch(':id/role')
  @RequirePermissions('members.role.update')
  updateRole(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateMemberRoleDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.membersService.updateRole(
      id,
      dto,
      request.user.organizationId,
      request.user.membershipId,
    );
  }

  @Patch(':id/status')
  @RequirePermissions('members.status.update')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateMemberStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.membersService.updateStatus(
      id,
      dto,
      request.user.organizationId,
      request.user.membershipId,
    );
  }

  @Delete(':id')
  @RequirePermissions('members.remove')
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.membersService.remove(
      id,
      request.user.organizationId,
      request.user.membershipId,
    );
  }
}