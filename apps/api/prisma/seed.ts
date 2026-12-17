import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({
  connectionString,
});

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const systemRoles = [
  {
    code: 'OWNER',
    name: 'Владелец',
    description: 'Полный контроль над организацией',
  },
  {
    code: 'ADMIN',
    name: 'Администратор',
    description: 'Управление сотрудниками и настройками организации',
  },
  {
    code: 'MANAGER',
    name: 'Менеджер',
    description: 'Работа с клиентами, сделками и диалогами',
  },
  {
    code: 'USER',
    name: 'Пользователь',
    description: 'Ограниченный доступ к рабочим функциям',
  },
];

const systemPermissions = [
  {
    code: 'users.read',
    name: 'Просмотр пользователей',
    description: 'Просмотр списка и карточек пользователей организации',
  },
  {
    code: 'members.read',
    name: 'Просмотр участников',
    description: 'Просмотр списка и карточек участников организации',
  },
  {
    code: 'members.invite',
    name: 'Приглашение участников',
    description: 'Добавление зарегистрированных пользователей в организацию',
  },
  {
    code: 'members.role.update',
    name: 'Изменение ролей участников',
    description: 'Изменение ролей участников организации',
  },
  {
    code: 'members.status.update',
    name: 'Изменение статусов участников',
    description: 'Изменение статусов членства в организации',
  },
  {
    code: 'members.remove',
    name: 'Удаление участников',
    description: 'Отзыв членства пользователя в организации',
  },
  {
  code: 'integrations.read',
  name: 'Показать интеграции',
  description: 'Показать интеграции организации',
  },
  {
  code: 'integrations.manage',
  name: 'Управление интеграциями',
  description: 'Подключение и отключение интеграций',
  },
  {
    code: 'customers.read',
    name: 'Просмотр клиентов',
    description: 'Просмотр списка и карточек клиентов организации',
  },
  {
    code: 'customers.create',
    name: 'Создание клиентов',
    description: 'Создание клиентов в организации',
  },
  {
    code: 'customers.update',
    name: 'Изменение клиентов',
    description: 'Изменение данных клиентов организации',
  },
  {
    code: 'customers.delete',
    name: 'Удаление клиентов',
    description: 'Удаление клиентов организации',
  },
  {
    code: 'leads.read',
    name: 'Просмотр лидов',
    description: 'Просмотр списка и карточек лидов организации',
  },
  {
    code: 'leads.create',
    name: 'Создание лидов',
    description: 'Создание лидов в организации',
  },
  {
    code: 'leads.update',
    name: 'Изменение лидов',
    description: 'Изменение данных и статусов лидов организации',
  },
  {
    code: 'leads.delete',
    name: 'Удаление лидов',
    description: 'Удаление лидов организации',
  },
  ];

const rolePermissions: Record<string, string[]> = {
  OWNER: [
    'users.read',
    'members.read',
    'members.invite',
    'members.role.update',
    'members.status.update',
    'members.remove',
    'integrations.read',
    'integrations.manage',
    'customers.read',
    'customers.create',
    'customers.update',
    'customers.delete',
    'leads.read',
    'leads.create',
    'leads.update',
    'leads.delete',
  ],
  ADMIN: [
    'users.read',
    'members.read',
    'members.invite',
    'members.role.update',
    'members.status.update',
    'members.remove',
    'integrations.read',
    'integrations.manage',
    'customers.read',
    'customers.create',
    'customers.update',
    'customers.delete',
    'leads.read',
    'leads.create',
    'leads.update',
    'leads.delete',
  ],
  MANAGER: [
    'customers.read',
    'customers.update',
    'leads.read',
    'leads.create',
    'leads.update',
  ],
  USER: [],
};

async function main() {
  // Создаём или обновляем системные роли.
  for (const role of systemRoles) {
    await prisma.role.upsert({
      where: {
        code: role.code,
      },
      create: {
        ...role,
        isSystem: true,
      },
      update: {
        name: role.name,
        description: role.description,
        isSystem: true,
      },
    });
  }
  // Создаём или обновляем permissions.
  for (const permission of systemPermissions) {
    await prisma.permission.upsert({
      where: {
        code: permission.code,
      },
      create: permission,
      update: {
        name: permission.name,
        description: permission.description,
      },
    });
  }

  // Назначаем permissions системным ролям.
  for (const [roleCode, permissionCodes] of Object.entries(rolePermissions)) {
    const role = await prisma.role.findUnique({
      where: {
        code: roleCode,
      },
      select: {
        id: true,
      },
    });

    if (!role) {
      throw new Error(`System role not found: ${roleCode}`);
    }

    for (const permissionCode of permissionCodes) {
      const permission = await prisma.permission.findUnique({
        where: {
          code: permissionCode,
        },
        select: {
          id: true,
        },
      });

      if (!permission) {
        throw new Error(`Permission not found: ${permissionCode}`);
      }

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        create: {
          roleId: role.id,
          permissionId: permission.id,
        },
        update: {},
      });
    }
  }

  console.log('System roles and permissions seeded successfully');
}

try {
  await main();
} catch (error) {
  console.error('Failed to seed database:', error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}