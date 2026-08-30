import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RealtimeService } from '../realtime/realtime.service';

type SqlParam = string | number | boolean | Date | null;

interface ColumnRow {
  id: string;
  board_id: string;
  title: string;
  position: number;
}

interface PositionRow {
  pos: number;
}

@Injectable()
export class ColumnsService {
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

  async createColumn(boardId: string, dto: { title: string }) {
    const title = (dto.title || '').trim();
    if (!title) throw new BadRequestException('Column title is required');

    const posRes = await this.queryRows<PositionRow>(
      'SELECT COALESCE(MAX(position), 0) + 1000 AS pos FROM columns WHERE board_id = $1',
      [boardId],
    );
    const rows = await this.queryRows<ColumnRow>(
      `INSERT INTO columns (board_id, title, position) VALUES ($1, $2, $3) RETURNING *`,
      [boardId, title, posRes[0]?.pos ?? 1000],
    );

    this.realtimeService.emitToBoard(boardId, 'column:created', rows[0]);
    return { column: rows[0] };
  }

  async updateColumn(
    boardId: string,
    columnId: string,
    dto: { title?: string; position?: number },
  ) {
    const { title, position } = dto;
    const rows = await this.queryRows<ColumnRow>(
      `UPDATE columns
          SET title = COALESCE($3, title),
              position = COALESCE($4, position)
        WHERE id = $1 AND board_id = $2
        RETURNING *`,
      [columnId, boardId, title ?? null, position ?? null],
    );

    if (!rows.length) throw new NotFoundException('Column not found');
    this.realtimeService.emitToBoard(boardId, 'column:updated', rows[0]);
    return { column: rows[0] };
  }

  async deleteColumn(boardId: string, columnId: string) {
    const rows = await this.queryRows<Pick<ColumnRow, 'id'>>(
      'DELETE FROM columns WHERE id = $1 AND board_id = $2 RETURNING id',
      [columnId, boardId],
    );

    if (!rows.length) throw new NotFoundException('Column not found');
    this.realtimeService.emitToBoard(boardId, 'column:deleted', {
      id: columnId,
    });
    return { success: true };
  }
}
