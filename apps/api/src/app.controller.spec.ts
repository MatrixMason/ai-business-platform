import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { PrismaService } from './prisma/prisma.service.js';

describe('AppController', () => {
  let appController: AppController;
  const prisma = {
    $queryRaw: vi.fn(),
  };

  beforeEach(async () => {
    prisma.$queryRaw.mockReset();

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('reports that the API is running', () => {
      expect(appController.getHello()).toBe(
        'AI Business Platform API is running!',
      );
    });
  });

  describe('database health', () => {
    it('returns the database details from Prisma', async () => {
      prisma.$queryRaw.mockResolvedValue([
        { current_database: 'ai_business_platform', current_user: 'postgres' },
      ]);

      await expect(appController.checkDatabase()).resolves.toEqual({
        status: 'ok',
        database: 'ai_business_platform',
        user: 'postgres',
        timestamp: expect.any(String),
      });
      expect(prisma.$queryRaw).toHaveBeenCalledOnce();
    });
  });
});
