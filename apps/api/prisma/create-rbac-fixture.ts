
import 'dotenv/config';

import { randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const testPassword = 'RbacTest_2026!';
const suffix = randomUUID().slice(0, 8);

async function main() {
  const roleCodes = ['OWNER', 'ADMIN', 'MANAGER', 'USER'];

  const roles = await prisma.role.findMany({
    where: { code: { in: roleCodes } },
    select: { id: true, code: true },
  });

  if (roles.length !== roleCodes.length) {
    throw new Error('Not all required system roles exist');
  }

  const roleMap = new Map(roles.map((role) => [role.code, role.id]));

  const passwordHash = await argon2.hash(testPassword);

  const result = await prisma.$transaction(async (tx) => {
    const organization = await tx.organization.create({
      data: {
        name: `RBAC Test ${suffix}`,
        slug: `rbac-test-${suffix}`,
      },
    });

    const accounts = [];

    for (const roleCode of roleCodes) {
      const email = `rbac-${roleCode.toLowerCase()}-${suffix}@example.test`;

      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          firstName: `Test ${roleCode}`,
        },
      });

      const membership = await tx.organizationMember.create({
        data: {
          organizationId: organization.id,
          userId: user.id,
          roleId: roleMap.get(roleCode)!,
          status: 'ACTIVE',
          joinedAt: new Date(),
        },
      });

      accounts.push({
        role: roleCode,
        email,
        membershipId: membership.id,
      });
    }

    return {
      organizationId: organization.id,
      organizationName: organization.name,
      accounts,
    };
  });

  console.log(
    JSON.stringify(
      {
        ...result,
        password: testPassword,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error: unknown) => {
    console.error('Failed to create RBAC fixture:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
