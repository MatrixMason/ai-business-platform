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

import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { FindCustomersQueryDto } from './dto/find-customers-query.dto.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';
import { CustomersService } from './customers.service.js';

interface AuthenticatedRequest {
  user: JwtPayload;
}

@Controller('customers')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @RequirePermissions('customers.create')
  create(
    @Body() dto: CreateCustomerDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.customersService.create(dto, request.user.organizationId);
  }

  @Get()
  @RequirePermissions('customers.read')
  findAll(
    @Query() query: FindCustomersQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.customersService.findAll(query, request.user.organizationId);
  }

  @Get(':id')
  @RequirePermissions('customers.read')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.customersService.findOne(id, request.user.organizationId);
  }

  @Patch(':id')
  @RequirePermissions('customers.update')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateCustomerDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.customersService.update(
      id,
      dto,
      request.user.organizationId,
    );
  }

  @Delete(':id')
  @RequirePermissions('customers.delete')
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.customersService.remove(id, request.user.organizationId);
  }
}