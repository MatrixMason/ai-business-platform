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

const prisma = new PrismaClient({ adapter });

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
];

const rolePermissions: Record<string, string[]> = {
  OWNER: ['users.read'],
  ADMIN: ['users.read'],
  MANAGER: [],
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