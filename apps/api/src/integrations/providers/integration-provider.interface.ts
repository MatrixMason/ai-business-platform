
import type {
  IntegrationAccount,
  IntegrationContact,
  IntegrationDeal,
  IntegrationListResult,
  IntegrationPagination,
  IntegrationProviderCode,
  IntegrationProviderContext,
} from './integration-provider.types.js';

export interface IntegrationProvider {
  readonly code: IntegrationProviderCode;

  getAccountInfo(
    context: IntegrationProviderContext,
  ): Promise<IntegrationAccount>;

  getContacts(
    context: IntegrationProviderContext,
    pagination: IntegrationPagination,
  ): Promise<IntegrationListResult<IntegrationContact>>;

  getDeals(
    context: IntegrationProviderContext,
    pagination: IntegrationPagination,
  ): Promise<IntegrationListResult<IntegrationDeal>>;
}
