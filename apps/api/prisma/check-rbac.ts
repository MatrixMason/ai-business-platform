import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  const roles = await prisma.role.findMany({
    where: {
      code: {
        in: ['OWNER', 'ADMIN', 'MANAGER', 'USER'],
      },
    },
    orderBy: {
      code: 'asc',
    },
    select: {
      code: true,
      permissions: {
        select: {
          permission: {
            select: {
              code: true,
            },
          },
        },
      },
    },
  });

  console.log(
    JSON.stringify(
      roles.map((role) => ({
        role: role.code,
        permissions: role.permissions.map(
          (item) => item.permission.code,
        ),
      })),
      null,
      2,
    ),
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });