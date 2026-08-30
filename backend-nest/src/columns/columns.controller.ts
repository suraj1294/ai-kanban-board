import {
  Controller,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
} from '@nestjs/common';
import { ColumnsService } from './columns.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BoardAccessGuard } from '../boards/guards/board-access.guard';

@Controller('boards/:boardId/columns')
@UseGuards(JwtAuthGuard, BoardAccessGuard)
export class ColumnsController {
  constructor(private readonly columnsService: ColumnsService) {}

  @Post()
  @HttpCode(201)
  create(
    @Param('boardId') boardId: string,
    @Body() dto: { title: string },
  ): Promise<{ column: unknown }> {
    return this.columnsService.createColumn(boardId, dto);
  }

  @Patch(':columnId')
  update(
    @Param('boardId') boardId: string,
    @Param('columnId') columnId: string,
    @Body() dto: { title?: string; position?: number },
  ): Promise<{ column: unknown }> {
    return this.columnsService.updateColumn(boardId, columnId, dto);
  }

  @Delete(':columnId')
  delete(
    @Param('boardId') boardId: string,
    @Param('columnId') columnId: string,
  ): Promise<{ success: boolean }> {
    return this.columnsService.deleteColumn(boardId, columnId);
  }
}
