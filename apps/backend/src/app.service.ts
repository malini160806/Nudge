import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  health() {
    return { status: 'ok', service: 'nudge-backend', timestamp: new Date().toISOString() };
  }
}
