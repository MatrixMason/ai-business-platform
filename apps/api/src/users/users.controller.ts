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

interface AuthenticatedRequest {
  user: JwtPayload;
}

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll(
    @Query() query: FindUsersQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.findAll(query, request.user.organizationId);
  }

  @Get(':id')
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.findOne(id, request.user.organizationId);
  }
}
