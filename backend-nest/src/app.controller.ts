import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getRoot() {
    return { name: 'AI Kanban Board API', status: 'running' };
  }

  @Get('health')
  getHealth() {
    return { status: 'ok' };
  }
}
