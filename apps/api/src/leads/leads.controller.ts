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

import { CreateLeadDto } from './dto/create-lead.dto.js';
import { FindLeadsQueryDto } from './dto/find-leads-query.dto.js';
import { UpdateLeadDto } from './dto/update-lead.dto.js';
import { LeadsService } from './leads.service.js';

interface AuthenticatedRequest {
  user: JwtPayload;
}

@Controller('leads')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post()
  @RequirePermissions('leads.create')
  create(
    @Body() dto: CreateLeadDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.leadsService.create(dto, request.user.organizationId);
  }

  @Get()
  @RequirePermissions('leads.read')
  findAll(
    @Query() query: FindLeadsQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.leadsService.findAll(query, request.user.organizationId);
  }

  @Get(':id')
  @RequirePermissions('leads.read')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.leadsService.findOne(id, request.user.organizationId);
  }

  @Patch(':id')
  @RequirePermissions('leads.update')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateLeadDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.leadsService.update(
      id,
      dto,
      request.user.organizationId,
    );
  }

  @Delete(':id')
  @RequirePermissions('leads.delete')
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.leadsService.remove(id, request.user.organizationId);
  }
}
