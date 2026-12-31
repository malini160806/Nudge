import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

// Generated once per process start, not per request — lets you confirm two
// requests are hitting the same running instance (or that a restart actually
// took effect) instead of a stale leftover process on the same port.
const BOOT_ID = randomUUID();
const STARTED_AT = new Date().toISOString();

@Injectable()
export class AppService {
  health() {
    return {
      status: 'ok',
      service: 'nudge-backend',
      timestamp: new Date().toISOString(),
      bootId: BOOT_ID,
      pid: process.pid,
      startedAt: STARTED_AT,
    };
  }
}
