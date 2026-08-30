import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  Req,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BoardAccessGuard } from '../boards/guards/board-access.guard';

interface AuthenticatedRequest {
  user: { id: string };
}

interface CreateTaskDto {
  column_id: string;
  title: string;
  description?: string;
  priority?: string;
  due_date?: string;
  assignee_id?: string;
}

interface UpdateTaskDto {
  title?: string;
  description?: string;
  priority?: string;
  due_date?: string;
  assignee_id?: string | null;
}

@Controller('boards/:boardId/tasks')
@UseGuards(JwtAuthGuard, BoardAccessGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  list(
    @Param('boardId') boardId: string,
    @Query('priority') priority?: string,
    @Query('assignee') assignee?: string,
    @Query('column') column?: string,
    @Query('q') q?: string,
  ): Promise<unknown> {
    return this.tasksService.listTasks(boardId, {
      priority,
      assignee,
      column,
      q,
    });
  }

  @Post()
  @HttpCode(201)
  create(
    @Param('boardId') boardId: string,
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateTaskDto,
  ): Promise<unknown> {
    return this.tasksService.createTask(boardId, req.user.id, dto);
  }

  @Patch(':taskId')
  update(
    @Param('boardId') boardId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
  ): Promise<unknown> {
    return this.tasksService.updateTask(boardId, taskId, dto);
  }

  @Patch(':taskId/move')
  move(
    @Param('boardId') boardId: string,
    @Param('taskId') taskId: string,
    @Req() req: AuthenticatedRequest,
    @Body() dto: { column_id: string; position: number },
  ): Promise<unknown> {
    return this.tasksService.moveTask(boardId, taskId, req.user.id, dto);
  }

  @Delete(':taskId')
  delete(
    @Param('boardId') boardId: string,
    @Param('taskId') taskId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<unknown> {
    return this.tasksService.deleteTask(boardId, taskId, req.user.id);
  }
}
