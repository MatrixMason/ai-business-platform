import type {
  IntegrationAccount,
  IntegrationContact,
  IntegrationDeal,
} from '../integration-provider.types.js';

export const MOCK_ACCOUNT: IntegrationAccount = {
  id: 'mock-account-001',
  name: 'Demo Company',
  domain: 'demo-company.mock-crm.local',
};

export const MOCK_CONTACTS: IntegrationContact[] = [
  {
    id: 'mock-contact-001',
    name: 'Иван Петров',
    firstName: 'Иван',
    lastName: 'Петров',
    email: 'ivan@example.com',
    phone: '+79990000001',
    companyName: 'ООО Ромашка',
    createdAt: new Date('2026-01-10T10:00:00.000Z'),
    updatedAt: new Date('2026-01-15T12:00:00.000Z'),
  },
  {
    id: 'mock-contact-002',
    name: 'Анна Смирнова',
    firstName: 'Анна',
    lastName: 'Смирнова',
    email: 'anna@example.com',
    phone: '+79990000002',
    companyName: 'ООО Вектор',
    createdAt: new Date('2026-01-11T10:00:00.000Z'),
    updatedAt: new Date('2026-01-16T12:00:00.000Z'),
  },
  {
    id: 'mock-contact-003',
    name: 'Сергей Иванов',
    firstName: 'Сергей',
    lastName: 'Иванов',
    email: 'sergey@example.com',
    phone: '+79990000003',
    companyName: null,
    createdAt: new Date('2026-01-12T10:00:00.000Z'),
    updatedAt: new Date('2026-01-17T12:00:00.000Z'),
  },
];

export const MOCK_DEALS: IntegrationDeal[] = [
  {
    id: 'mock-deal-001',
    name: 'Разработка корпоративного сайта',
    price: 250000,
    currency: 'RUB',
    status: 'WON',
    contactId: 'mock-contact-001',
    responsibleName: 'Алексей',
    createdAt: new Date('2026-01-13T10:00:00.000Z'),
    updatedAt: new Date('2026-01-18T12:00:00.000Z'),
  },
  {
    id: 'mock-deal-002',
    name: 'Внедрение CRM',
    price: 180000,
    currency: 'RUB',
    status: 'IN_PROGRESS',
    contactId: 'mock-contact-002',
    responsibleName: 'Мария',
    createdAt: new Date('2026-01-14T10:00:00.000Z'),
    updatedAt: new Date('2026-01-19T12:00:00.000Z'),
  },
  {
    id: 'mock-deal-003',
    name: 'Автоматизация продаж',
    price: 320000,
    currency: 'RUB',
    status: 'NEW',
    contactId: 'mock-contact-003',
    responsibleName: 'Алексей',
    createdAt: new Date('2026-01-15T10:00:00.000Z'),
    updatedAt: new Date('2026-01-20T12:00:00.000Z'),
  },
];
