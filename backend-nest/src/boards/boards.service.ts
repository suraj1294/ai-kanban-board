import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Board } from '../database/entities/board.entity';
import { BoardMember } from '../database/entities/board-member.entity';
import { BoardColumn } from '../database/entities/board-column.entity';
import { RealtimeService } from '../realtime/realtime.service';

type SqlParam = string | number | boolean | Date | null;

type BoardRole = 'owner' | 'admin' | 'member';

interface BoardRow {
  id: string;
  title: string;
  description: string | null;
  color: string;
  owner_id: string;
  created_at?: Date;
  updated_at?: Date;
  is_owner?: boolean;
  task_count?: string | number;
  member_count?: string | number;
}

interface ColumnRow {
  id: string;
  board_id: string;
  title: string;
  position: number;
}

interface TaskRow {
  id: string;
  board_id: string;
  column_id: string;
  title: string;
  description: string | null;
  priority: string;
  assignee_name?: string | null;
  assignee_email?: string | null;
  assignee_avatar?: string | null;
}

interface MemberRow {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  role: BoardRole;
  joined_at: Date;
}

interface ActivityRow {
  id: string;
  board_id: string;
  user_id: string | null;
  action: string;
  message: string;
  created_at: Date;
  user_name?: string | null;
  user_avatar?: string | null;
}

interface UserLookupRow {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
}

interface NameRow {
  name: string;
}

const DEFAULT_COLUMNS = ['Todo', 'In Progress', 'Review', 'Done'] as const;

@Injectable()
export class BoardsService {
  constructor(
    @InjectRepository(Board)
    private readonly boardRepo: Repository<Board>,
    @InjectRepository(BoardMember)
    private readonly boardMemberRepo: Repository<BoardMember>,
    @InjectRepository(BoardColumn)
    private readonly boardColumnRepo: Repository<BoardColumn>,
    private readonly dataSource: DataSource,
    private readonly realtimeService: RealtimeService,
  ) {}

  private async queryRows<TRow extends object>(
    sql: string,
    params: readonly SqlParam[] = [],
  ): Promise<TRow[]> {
    return this.dataSource.query(sql, [...params]);
  }

  async listBoards(userId: string) {
    const rows = await this.queryRows<BoardRow>(
      `SELECT b.*,
              b.owner_id = $1 AS is_owner,
              (SELECT COUNT(*) FROM tasks t WHERE t.board_id = b.id) AS task_count,
              (SELECT COUNT(*) FROM board_members m WHERE m.board_id = b.id) AS member_count
         FROM boards b
         LEFT JOIN board_members mm ON mm.board_id = b.id AND mm.user_id = $1
        WHERE b.owner_id = $1 OR mm.user_id = $1
        ORDER BY b.updated_at DESC`,
      [userId],
    );
    return { boards: rows };
  }

  async createBoard(
    userId: string,
    dto: { title: string; description?: string; color?: string },
  ) {
    const title = (dto.title || '').trim();
    const description = dto.description?.trim() || null;
    const color = dto.color || '#6366f1';

    if (!title) throw new BadRequestException('Board title is required');

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const rows = (await queryRunner.query(
        `INSERT INTO boards (title, description, color, owner_id)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [title, description, color, userId],
      )) as BoardRow[];
      const board = rows[0];

      if (!board) {
        throw new NotFoundException('Failed to create board');
      }

      await queryRunner.query(
        `INSERT INTO board_members (board_id, user_id, role) VALUES ($1, $2, 'owner')`,
        [board.id, userId],
      );

      for (let i = 0; i < DEFAULT_COLUMNS.length; i++) {
        await queryRunner.query(
          `INSERT INTO columns (board_id, title, position) VALUES ($1, $2, $3)`,
          [board.id, DEFAULT_COLUMNS[i], (i + 1) * 1000],
        );
      }

      await queryRunner.commitTransaction();
      return { board };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async getBoard(boardId: string) {
    const [boardRows, columns, tasks, members] = await Promise.all([
      this.queryRows<BoardRow>('SELECT * FROM boards WHERE id = $1', [boardId]),
      this.queryRows<ColumnRow>(
        'SELECT * FROM columns WHERE board_id = $1 ORDER BY position ASC',
        [boardId],
      ),
      this.queryRows<TaskRow>(
        `SELECT t.*,
                a.name AS assignee_name, a.email AS assignee_email, a.avatar_url AS assignee_avatar
           FROM tasks t
           LEFT JOIN users a ON a.id = t.assignee_id
          WHERE t.board_id = $1
          ORDER BY t.position ASC`,
        [boardId],
      ),
      this.queryRows<MemberRow>(
        `SELECT u.id, u.name, u.email, u.avatar_url, m.role, m.joined_at
           FROM board_members m
           JOIN users u ON u.id = m.user_id
          WHERE m.board_id = $1
          ORDER BY m.joined_at ASC`,
        [boardId],
      ),
    ]);

    const board = boardRows[0];
    return { board, columns, tasks, members };
  }

  async updateBoard(
    boardId: string,
    dto: { title?: string; description?: string; color?: string },
  ) {
    const { title, description, color } = dto;
    const rows = await this.queryRows<BoardRow>(
      `UPDATE boards
          SET title = COALESCE($2, title),
              description = COALESCE($3, description),
              color = COALESCE($4, color),
              updated_at = now()
        WHERE id = $1
        RETURNING *`,
      [boardId, title ?? null, description ?? null, color ?? null],
    );

    const board = rows[0];
    this.realtimeService.emitToBoard(boardId, 'board:updated', board);
    return { board };
  }

  async deleteBoard(boardId: string, role: string) {
    if (role !== 'owner') {
      throw new ForbiddenException('Only the owner can delete this board');
    }
    await this.dataSource.query('DELETE FROM boards WHERE id = $1', [boardId]);
    this.realtimeService.emitToBoard(boardId, 'board:deleted', { id: boardId });
    return { success: true };
  }

  async getActivity(boardId: string, limit = 30) {
    const maxLimit = Math.min(limit, 100);
    const rows = await this.queryRows<ActivityRow>(
      `SELECT act.*, u.name AS user_name, u.avatar_url AS user_avatar
         FROM activities act
         LEFT JOIN users u ON u.id = act.user_id
        WHERE act.board_id = $1
        ORDER BY act.created_at DESC
        LIMIT $2`,
      [boardId, maxLimit],
    );
    return { activities: rows };
  }

  async addMember(
    boardId: string,
    userId: string,
    requesterRole: string,
    dto: { email: string; role?: string },
  ) {
    if (requesterRole !== 'owner' && requesterRole !== 'admin') {
      throw new ForbiddenException('Only owners or admins can add members');
    }

    const email = (dto.email || '').trim().toLowerCase();
    if (!email) throw new BadRequestException('Member email is required');

    const userRows = await this.queryRows<UserLookupRow>(
      'SELECT id, name, email, avatar_url FROM users WHERE email = $1',
      [email],
    );
    const user = userRows[0];
    if (!user) throw new NotFoundException('No user found with that email');

    const role = dto.role === 'admin' ? 'admin' : 'member';
    await this.dataSource.query(
      `INSERT INTO board_members (board_id, user_id, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (board_id, user_id) DO UPDATE SET role = EXCLUDED.role`,
      [boardId, user.id, role],
    );

    // Get requester name for activity message
    const requesterRows = await this.queryRows<NameRow>(
      'SELECT name FROM users WHERE id = $1',
      [userId],
    );
    const requesterName = requesterRows[0]?.name || 'Someone';

    await this.realtimeService.logActivity({
      boardId,
      userId,
      action: 'member.added',
      message: `${requesterName} added ${user.name} to the board`,
      metadata: { memberId: user.id },
    });

    return { member: { ...user, role } };
  }

  async removeMember(
    boardId: string,
    targetUserId: string,
    requesterRole: string,
    ownerId: string,
  ) {
    if (requesterRole !== 'owner' && requesterRole !== 'admin') {
      throw new ForbiddenException('Only owners or admins can remove members');
    }
    if (targetUserId === ownerId) {
      throw new BadRequestException('Cannot remove the board owner');
    }
    await this.dataSource.query(
      'DELETE FROM board_members WHERE board_id = $1 AND user_id = $2',
      [boardId, targetUserId],
    );
    return { success: true };
  }
}
