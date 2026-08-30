import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Server } from 'socket.io';
import { Activity } from '../database/entities/activity.entity';

type SqlParam = string | number | boolean | Date | null;

interface AccessRow {
  '?column?': number;
}

@Injectable()
export class RealtimeService {
  private io: Server | null = null;

  constructor(
    @InjectRepository(Activity)
    private readonly activityRepo: Repository<Activity>,
    private readonly dataSource: DataSource,
  ) {}

  setServer(server: Server) {
    this.io = server;
  }

  boardRoom(boardId: string): string {
    return `board:${boardId}`;
  }

  emitToBoard(boardId: string, event: string, payload: unknown) {
    if (this.io) {
      this.io.to(this.boardRoom(boardId)).emit(event, payload);
    }
  }

  async logActivity({
    boardId,
    userId,
    action,
    message,
    metadata,
  }: {
    boardId: string;
    userId: string | null;
    action: string;
    message: string;
    metadata?: Record<string, unknown> | null;
  }) {
    const activity = this.activityRepo.create({
      boardId,
      userId: userId || null,
      action,
      message,
      metadata: metadata || null,
    });
    const saved = await this.activityRepo.save(activity);

    const payload = {
      id: saved.id,
      board_id: saved.boardId,
      user_id: saved.userId,
      action: saved.action,
      message: saved.message,
      metadata: saved.metadata,
      created_at: saved.createdAt,
    };

    this.emitToBoard(boardId, 'activity:new', payload);
    return saved;
  }

  private async queryRows<TRow extends object>(
    sql: string,
    params: readonly SqlParam[] = [],
  ): Promise<TRow[]> {
    return this.dataSource.query(sql, [...params]);
  }

  async userCanAccessBoard(userId: string, boardId: string): Promise<boolean> {
    const rows = await this.queryRows<AccessRow>(
      `SELECT 1 FROM boards b
         LEFT JOIN board_members m ON m.board_id = b.id AND m.user_id = $2
        WHERE b.id = $1 AND (b.owner_id = $2 OR m.user_id = $2)`,
      [boardId, userId],
    );
    return rows.length > 0;
  }
}
