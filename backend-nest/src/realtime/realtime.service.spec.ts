import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Server } from 'socket.io';
import { RealtimeService } from './realtime.service';
import { Activity } from '../database/entities/activity.entity';

describe('RealtimeService', () => {
  let service: RealtimeService;
  let mockServer: { to: jest.Mock; emit: jest.Mock };

  beforeEach(async () => {
    mockServer = {
      to: jest.fn().mockReturnThis(),
      emit: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RealtimeService,
        {
          provide: getRepositoryToken(Activity),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: {
            query: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<RealtimeService>(RealtimeService);
  });

  it('should set server and emit to board', () => {
    service.setServer(mockServer as unknown as Server);
    service.emitToBoard('board-1', 'test:event', { foo: 'bar' });

    expect(mockServer.to).toHaveBeenCalledWith('board:board-1');
    expect(mockServer.emit).toHaveBeenCalledWith('test:event', { foo: 'bar' });
  });

  it('should return correct board room name', () => {
    expect(service.boardRoom('abc')).toBe('board:abc');
  });

  it('should do nothing if server not set', () => {
    expect(() => service.emitToBoard('x', 'e', {})).not.toThrow();
  });
});
