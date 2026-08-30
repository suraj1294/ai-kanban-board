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
  Req,
  HttpCode,
} from '@nestjs/common';
import { Request } from 'express';
import { BoardsService } from './boards.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BoardAccessGuard } from './guards/board-access.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { BoardUser, JwtPayload } from '../common/interfaces';

interface BoardRequest extends Request {
  user: JwtPayload;
  board: BoardUser;
}

interface BoardPayloadDto {
  title: string;
  description?: string;
  color?: string;
}

interface BoardUpdateDto {
  title?: string;
  description?: string;
  color?: string;
}

interface AddMemberDto {
  email: string;
  role?: string;
}

@Controller('boards')
@UseGuards(JwtAuthGuard)
export class BoardsController {
  constructor(private readonly boardsService: BoardsService) {}

  @Get()
  list(@CurrentUser('id') userId: string): Promise<{ boards: unknown[] }> {
    return this.boardsService.listBoards(userId);
  }

  @Post()
  @HttpCode(201)
  create(
    @CurrentUser('id') userId: string,
    @Body() dto: BoardPayloadDto,
  ): Promise<{ board: unknown }> {
    return this.boardsService.createBoard(userId, dto);
  }

  @Get(':boardId')
  @UseGuards(BoardAccessGuard)
  async getBoard(
    @Param('boardId') boardId: string,
    @CurrentUser('id') _userId: string,
    @Req() req: BoardRequest,
  ): Promise<{
    board: unknown;
    columns: unknown[];
    tasks: unknown[];
    members: unknown[];
    role: BoardUser['role'];
  }> {
    const result = await this.boardsService.getBoard(boardId);
    return { ...result, role: req.board.role };
  }

  @Patch(':boardId')
  @UseGuards(BoardAccessGuard)
  update(
    @Param('boardId') boardId: string,
    @Body() dto: BoardUpdateDto,
  ): Promise<{ board: unknown }> {
    return this.boardsService.updateBoard(boardId, dto);
  }

  @Delete(':boardId')
  @UseGuards(BoardAccessGuard)
  delete(
    @Param('boardId') boardId: string,
    @Req() req: BoardRequest,
  ): Promise<{ success: boolean }> {
    return this.boardsService.deleteBoard(boardId, req.board.role);
  }

  @Get(':boardId/activity')
  @UseGuards(BoardAccessGuard)
  activity(
    @Param('boardId') boardId: string,
    @Query('limit') limit?: string,
  ): Promise<{ activities: unknown[] }> {
    return this.boardsService.getActivity(boardId, parseInt(limit || '30', 10));
  }

  @Post(':boardId/members')
  @HttpCode(201)
  @UseGuards(BoardAccessGuard)
  addMember(
    @Param('boardId') boardId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: AddMemberDto,
    @Req() req: BoardRequest,
  ): Promise<{ member: unknown }> {
    return this.boardsService.addMember(boardId, user.id, req.board.role, dto);
  }

  @Delete(':boardId/members/:userId')
  @UseGuards(BoardAccessGuard)
  removeMember(
    @Param('boardId') boardId: string,
    @Param('userId') targetUserId: string,
    @Req() req: BoardRequest,
  ): Promise<{ success: boolean }> {
    return this.boardsService.removeMember(
      boardId,
      targetUserId,
      req.board.role,
      req.board.owner_id,
    );
  }
}
