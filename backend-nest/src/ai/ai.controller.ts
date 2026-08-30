import {
  Controller,
  Post,
  Body,
  Param,
  UseGuards,
  HttpCode,
  Req,
  HttpException,
} from '@nestjs/common';
import { AiService } from './ai.service';
import type { AiTask, BoardSummary } from './ai.types';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BoardAccessGuard } from '../boards/guards/board-access.guard';
import { Request } from 'express';
import { DataSource } from 'typeorm';
import { RealtimeService } from '../realtime/realtime.service';
import { JwtPayload } from '../common/interfaces';

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  priority: string;
  column_id: string;
  assignee_name?: string | null;
  assignee_email?: string | null;
  assignee_avatar?: string | null;
}

interface IdRow {
  id: string;
}

interface NameRow {
  name: string;
}

interface PositionRow {
  pos: number | string;
}

interface BoardTitleRow {
  title: string;
}

interface ColumnSummaryRow {
  id: string;
  title: string;
}

interface TaskSummaryRow {
  column_id: string;
  title: string;
  priority: string;
}

interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}

@Controller('boards/:boardId/ai')
@UseGuards(JwtAuthGuard, BoardAccessGuard)
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly dataSource: DataSource,
    private readonly realtimeService: RealtimeService,
  ) {}

  private async fetchTask(taskId: string): Promise<TaskRow | null> {
    const rows = await this.dataSource.query<TaskRow[]>(
      `SELECT t.*,
              a.name AS assignee_name, a.email AS assignee_email, a.avatar_url AS assignee_avatar
         FROM tasks t
         LEFT JOIN users a ON a.id = t.assignee_id
        WHERE t.id = $1`,
      [taskId],
    );
    return rows[0];
  }

  @Post('generate-tasks')
  @HttpCode(201)
  async generateTasks(
    @Param('boardId') boardId: string,
    @Req() req: AuthenticatedRequest,
    @Body() dto: { goal?: string; count?: number; column_id?: string },
  ): Promise<
    | { tasks: AiTask[]; persisted: false }
    | { tasks: TaskRow[]; persisted: true }
  > {
    const goal = (dto.goal || '').trim();
    if (!goal) throw new HttpException('A project goal is required', 400);
    const count = Math.min(
      Math.max(parseInt(String(dto.count), 10) || 6, 1),
      15,
    );

    const suggestions = await this.aiService.generateTasks(goal, count);

    if (!dto.column_id) {
      return { tasks: suggestions, persisted: false };
    }

    // Verify column belongs to board
    const colRes = await this.dataSource.query<IdRow[]>(
      'SELECT id FROM columns WHERE id = $1 AND board_id = $2',
      [dto.column_id, boardId],
    );
    if (!colRes.length)
      throw new HttpException('column_id does not belong to this board', 400);

    const baseRes = await this.dataSource.query<PositionRow[]>(
      'SELECT COALESCE(MAX(position), 0) AS pos FROM tasks WHERE column_id = $1',
      [dto.column_id],
    );
    let pos = Number(baseRes[0].pos);
    const created: TaskRow[] = [];

    const userRows = await this.dataSource.query<NameRow[]>(
      'SELECT name FROM users WHERE id = $1',
      [req.user.id],
    );
    const userName = userRows[0]?.name || 'Someone';

    for (const s of suggestions) {
      pos += 1000;
      const insertRows = await this.dataSource.query<IdRow[]>(
        `INSERT INTO tasks (board_id, column_id, title, description, priority, position, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [
          boardId,
          dto.column_id,
          s.title,
          s.description,
          s.priority,
          pos,
          req.user.id,
        ],
      );
      const task = await this.fetchTask(insertRows[0].id);
      if (!task) {
        throw new HttpException('Failed to load created task', 500);
      }
      created.push(task);
      this.realtimeService.emitToBoard(boardId, 'task:created', task);
    }

    await this.realtimeService.logActivity({
      boardId,
      userId: req.user.id,
      action: 'ai.generated_tasks',
      message: `${userName} generated ${created.length} tasks with AI`,
      metadata: { goal, count: created.length },
    });

    return { tasks: created, persisted: true };
  }

  @Post('breakdown')
  async breakdownTask(
    @Param('boardId') boardId: string,
    @Body()
    dto: {
      taskId?: string;
      title?: string;
      description?: string;
      count?: number;
    },
  ): Promise<{ subtasks: AiTask[] }> {
    let { title, description } = dto;
    const count = Math.min(
      Math.max(parseInt(String(dto.count), 10) || 5, 1),
      12,
    );

    if (dto.taskId) {
      const rows = await this.dataSource.query<
        Array<{ title: string; description: string | null }>
      >(
        'SELECT title, description FROM tasks WHERE id = $1 AND board_id = $2',
        [dto.taskId, boardId],
      );
      if (!rows.length) throw new HttpException('Task not found', 404);
      title = rows[0].title;
      description = rows[0].description ?? undefined;
    }

    if (!title)
      throw new HttpException('A task title (or taskId) is required', 400);
    const subtasks = await this.aiService.breakdownTask(
      title,
      description,
      count,
    );
    return { subtasks };
  }

  @Post('summary')
  async summarizeBoard(
    @Param('boardId') boardId: string,
  ): Promise<{ summary: BoardSummary }> {
    const [boardRes, colsRes, tasksRes] = await Promise.all([
      this.dataSource.query<BoardTitleRow[]>(
        'SELECT title FROM boards WHERE id = $1',
        [boardId],
      ),
      this.dataSource.query<ColumnSummaryRow[]>(
        'SELECT id, title FROM columns WHERE board_id = $1 ORDER BY position ASC',
        [boardId],
      ),
      this.dataSource.query<TaskSummaryRow[]>(
        'SELECT column_id, title, priority FROM tasks WHERE board_id = $1',
        [boardId],
      ),
    ]);

    const columns = colsRes.map((c) => ({
      title: c.title,
      tasks: tasksRes.filter((t) => t.column_id === c.id),
    }));

    const boardTitle = boardRes[0]?.title ?? 'Board';
    const summary = await this.aiService.summarizeBoard(boardTitle, columns);
    return { summary };
  }
}
