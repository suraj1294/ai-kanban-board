import {
  Injectable,
  CanActivate,
  ExecutionContext,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Request } from 'express';
import { DataSource } from 'typeorm';
import { BoardUser, JwtPayload } from '../../common/interfaces';

interface BoardAccessRow {
  id: string;
  owner_id: string;
  role: 'admin' | 'member' | null;
}

interface BoardAccessRequest extends Request<
  { boardId?: string },
  unknown,
  { board_id?: string },
  { board_id?: string }
> {
  user?: JwtPayload;
  board?: BoardUser;
}

@Injectable()
export class BoardAccessGuard implements CanActivate {
  constructor(private readonly dataSource: DataSource) {}

  private async queryRows<TRow extends object>(
    sql: string,
    params: readonly (string | number | boolean | Date | null)[] = [],
  ): Promise<TRow[]> {
    return this.dataSource.query(sql, [...params]);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<BoardAccessRequest>();
    const boardId =
      request.params.boardId ??
      (typeof request.body?.board_id === 'string'
        ? request.body.board_id
        : undefined) ??
      (typeof request.query.board_id === 'string'
        ? request.query.board_id
        : undefined);

    if (!boardId) throw new BadRequestException('board id is required');
    if (!request.user?.id) {
      throw new ForbiddenException('Authenticated user is required');
    }

    const rows = await this.queryRows<BoardAccessRow>(
      `SELECT b.id, b.owner_id, m.role
         FROM boards b
         LEFT JOIN board_members m
           ON m.board_id = b.id AND m.user_id = $2
        WHERE b.id = $1`,
      [boardId, request.user.id],
    );

    const board = rows[0];
    if (!board) throw new NotFoundException('Board not found');

    const isOwner = board.owner_id === request.user.id;
    if (!isOwner && !board.role) {
      throw new ForbiddenException('You do not have access to this board');
    }

    request.board = {
      id: board.id,
      owner_id: board.owner_id,
      role: isOwner ? 'owner' : (board.role ?? 'member'),
    };

    return true;
  }
}
