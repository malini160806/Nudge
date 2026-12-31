import { NestFactory } from '@nestjs/core';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  const allowedOrigins = (process.env.CORS_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      // No Origin header (curl, server-to-server, same-origin) — allow.
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`), false);
      }
    },
    credentials: true,
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  // So PrismaService.onModuleDestroy (and other OnModuleDestroy hooks) actually
  // runs on SIGINT/SIGTERM instead of the process dying with connections open.
  app.enableShutdownHooks();

  // Bind all interfaces, not just loopback, so devices on the same LAN
  // (a phone testing the mobile app, for instance) can reach this server.
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
await bootstrap();
