import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BoardsController } from './boards.controller';
import { BoardsService } from './boards.service';
import { BoardAccessGuard } from './guards/board-access.guard';
import { Board } from '../database/entities/board.entity';
import { BoardMember } from '../database/entities/board-member.entity';
import { BoardColumn } from '../database/entities/board-column.entity';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Board, BoardMember, BoardColumn]),
    RealtimeModule,
  ],
  controllers: [BoardsController],
  providers: [BoardsService, BoardAccessGuard],
})
export class BoardsModule {}
