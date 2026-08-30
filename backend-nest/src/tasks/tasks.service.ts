import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RealtimeService } from '../realtime/realtime.service';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
type Priority = (typeof PRIORITIES)[number];
type SqlParam = string | number | boolean | Date | null;

interface TaskRow {
  id: string;
  board_id: string;
  column_id: string;
  title: string;
  description: string | null;
  priority: string;
  due_date: string | null;
  assignee_id: string | null;
  position: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  assignee_name: string | null;
  assignee_email: string | null;
  assignee_avatar: string | null;
}

interface IdRow {
  id: string;
}

interface PositionRow {
  pos: string | number;
}

interface NameRow {
  name: string;
}

interface ColumnLookupRow {
  id: string;
}

interface MovePrevRow {
  column_id: string;
  title: string;
}

interface ColumnTitleRow {
  title: string;
}

interface DeleteTitleRow {
  title: string;
}

@Injectable()
export class TasksService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly realtimeService: RealtimeService,
  ) {}

  private async queryRows<TRow extends object>(
    sql: string,
    params: readonly SqlParam[] = [],
  ): Promise<TRow[]> {
    return this.dataSource.query(sql, [...params]);
  }

  private async fetchTask(taskId: string): Promise<TaskRow> {
    const rows = await this.queryRows<TaskRow>(
      `SELECT t.*,
              a.name AS assignee_name, a.email AS assignee_email, a.avatar_url AS assignee_avatar
         FROM tasks t
         LEFT JOIN users a ON a.id = t.assignee_id
        WHERE t.id = $1`,
      [taskId],
    );
    const task = rows[0];
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  private async ensureColumnInBoard(columnId: string, boardId: string) {
    const rows = await this.queryRows<ColumnLookupRow>(
      'SELECT id FROM columns WHERE id = $1 AND board_id = $2',
      [columnId, boardId],
    );
    if (!rows.length) {
      throw new BadRequestException('Column does not belong to this board');
    }
  }

  async listTasks(
    boardId: string,
    filters: {
      priority?: string;
      assignee?: string;
      column?: string;
      q?: string;
    },
  ) {
    const wheres = ['t.board_id = $1'];
    const params: SqlParam[] = [boardId];

    if (filters.priority) {
      params.push(filters.priority);
      wheres.push(`t.priority = $${params.length}`);
    }
    if (filters.assignee) {
      params.push(filters.assignee);
      wheres.push(`t.assignee_id = $${params.length}`);
    }
    if (filters.column) {
      params.push(filters.column);
      wheres.push(`t.column_id = $${params.length}`);
    }
    if (filters.q) {
      params.push(`%${filters.q}%`);
      wheres.push(
        `(t.title ILIKE $${params.length} OR t.description ILIKE $${params.length})`,
      );
    }

    const rows = await this.queryRows<TaskRow>(
      `SELECT t.*,
              a.name AS assignee_name, a.email AS assignee_email, a.avatar_url AS assignee_avatar
         FROM tasks t
         LEFT JOIN users a ON a.id = t.assignee_id
        WHERE ${wheres.join(' AND ')}
        ORDER BY t.position ASC`,
      params,
    );
    return { tasks: rows };
  }

  async createTask(
    boardId: string,
    userId: string,
    dto: {
      column_id: string;
      title: string;
      description?: string;
      priority?: string;
      due_date?: string;
      assignee_id?: string;
    },
  ) {
    const title = (dto.title || '').trim();
    const priority: Priority =
      dto.priority && PRIORITIES.includes(dto.priority as Priority)
        ? (dto.priority as Priority)
        : 'medium';

    if (!title) throw new BadRequestException('Task title is required');
    if (!dto.column_id) throw new BadRequestException('column_id is required');

    await this.ensureColumnInBoard(dto.column_id, boardId);

    const posRes = await this.queryRows<PositionRow>(
      'SELECT COALESCE(MAX(position), 0) + 1000 AS pos FROM tasks WHERE column_id = $1',
      [dto.column_id],
    );

    const insertRows = await this.queryRows<IdRow>(
      `INSERT INTO tasks (board_id, column_id, title, description, priority, due_date, assignee_id, position, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [
        boardId,
        dto.column_id,
        title,
        dto.description || null,
        priority,
        dto.due_date || null,
        dto.assignee_id || null,
        Number(posRes[0]?.pos || 0),
        userId,
      ],
    );

    const task = await this.fetchTask(insertRows[0].id);
    this.realtimeService.emitToBoard(boardId, 'task:created', task);

    const userRows = await this.queryRows<NameRow>(
      'SELECT name FROM users WHERE id = $1',
      [userId],
    );
    const userName = userRows[0]?.name || 'Someone';

    await this.realtimeService.logActivity({
      boardId,
      userId,
      action: 'task.created',
      message: `${userName} created "${task.title}"`,
      metadata: { taskId: task.id },
    });

    return { task };
  }

  async updateTask(
    boardId: string,
    taskId: string,
    dto: {
      title?: string;
      description?: string;
      priority?: string;
      due_date?: string;
      assignee_id?: string | null;
    },
  ) {
    if (
      dto.priority !== undefined &&
      !PRIORITIES.includes(dto.priority as Priority)
    ) {
      throw new BadRequestException('Invalid priority');
    }

    const rows = await this.queryRows<IdRow>(
      `UPDATE tasks
          SET title       = COALESCE($3, title),
              description = COALESCE($4, description),
              priority    = COALESCE($5, priority),
              due_date    = COALESCE($6, due_date),
              assignee_id = $7,
              updated_at  = now()
        WHERE id = $1 AND board_id = $2
        RETURNING id`,
      [
        taskId,
        boardId,
        dto.title ?? null,
        dto.description ?? null,
        dto.priority ?? null,
        dto.due_date ?? null,
        dto.assignee_id === undefined ? null : dto.assignee_id,
      ],
    );

    if (!rows.length) throw new NotFoundException('Task not found');

    const task = await this.fetchTask(taskId);
    this.realtimeService.emitToBoard(boardId, 'task:updated', task);
    return { task };
  }

  async moveTask(
    boardId: string,
    taskId: string,
    userId: string,
    dto: { column_id: string; position: number },
  ) {
    if (!dto.column_id || dto.position === undefined) {
      throw new BadRequestException('column_id and position are required');
    }
    await this.ensureColumnInBoard(dto.column_id, boardId);

    const prevRes = await this.queryRows<MovePrevRow>(
      `SELECT t.column_id, c.title FROM tasks t JOIN columns c ON c.id = t.column_id WHERE t.id = $1 AND t.board_id = $2`,
      [taskId, boardId],
    );
    if (!prevRes.length) throw new NotFoundException('Task not found');
    const movedColumns = prevRes[0].column_id !== dto.column_id;

    const rows = await this.queryRows<IdRow>(
      `UPDATE tasks
          SET column_id = $3, position = $4, updated_at = now()
        WHERE id = $1 AND board_id = $2
        RETURNING id`,
      [taskId, boardId, dto.column_id, dto.position],
    );

    if (!rows.length) throw new NotFoundException('Task not found');

    const task = await this.fetchTask(taskId);
    this.realtimeService.emitToBoard(boardId, 'task:moved', task);

    if (movedColumns) {
      const colRes = await this.queryRows<ColumnTitleRow>(
        'SELECT title FROM columns WHERE id = $1',
        [dto.column_id],
      );
      const userRows = await this.queryRows<NameRow>(
        'SELECT name FROM users WHERE id = $1',
        [userId],
      );
      const userName = userRows[0]?.name || 'Someone';

      await this.realtimeService.logActivity({
        boardId,
        userId,
        action: 'task.moved',
        message: `${userName} moved "${task.title}" to ${colRes[0].title}`,
        metadata: { taskId: task.id, columnId: dto.column_id },
      });
    }

    return { task };
  }

  async deleteTask(boardId: string, taskId: string, userId: string) {
    const rows = await this.queryRows<DeleteTitleRow>(
      'DELETE FROM tasks WHERE id = $1 AND board_id = $2 RETURNING title',
      [taskId, boardId],
    );

    if (!rows.length) throw new NotFoundException('Task not found');

    this.realtimeService.emitToBoard(boardId, 'task:deleted', { id: taskId });

    const userRows = await this.queryRows<NameRow>(
      'SELECT name FROM users WHERE id = $1',
      [userId],
    );
    const userName = userRows[0]?.name || 'Someone';

    await this.realtimeService.logActivity({
      boardId,
      userId,
      action: 'task.deleted',
      message: `${userName} deleted "${rows[0].title}"`,
      metadata: { taskId },
    });

    return { success: true };
  }
}
