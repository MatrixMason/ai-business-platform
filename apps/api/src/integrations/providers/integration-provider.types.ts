export type IntegrationProviderCode = 'MOCK' | 'AMOCRM';

export interface IntegrationProviderContext {
  organizationId: string;
  integrationId: string;
  accountDomain?: string;
  accessToken?: string;
}

export interface IntegrationPagination {
  page: number;
  limit: number;
}

export interface IntegrationListResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}

export interface IntegrationAccount {
  id: string;
  name: string;
  domain: string;
}

export interface IntegrationContact {
  id: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  companyName: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IntegrationDeal {
  id: string;
  name: string;
  price: number;
  currency: string;
  status: string;
  contactId: string | null;
  responsibleName: string | null;
  createdAt: Date;
  updatedAt: Date;
}
