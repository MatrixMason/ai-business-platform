import { IsEnum, IsOptional } from 'class-validator';

import { IntegrationStatus } from '../../generated/prisma/client.js';

export class FindIntegrationsQueryDto {
  @IsOptional()
  @IsEnum(IntegrationStatus)
  status?: IntegrationStatus;
}