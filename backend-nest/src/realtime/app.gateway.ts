import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { RealtimeService } from './realtime.service';
import { JwtPayload } from '../common/interfaces';
import {
  extractTokenFromRequest,
  getAuthCookieName,
} from '../auth/auth-cookie';

interface AuthenticatedSocket extends Socket {
  data: {
    user?: JwtPayload;
  };
}

@WebSocketGateway({
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
})
export class AppGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly realtimeService: RealtimeService,
  ) {}

  afterInit(server: Server) {
    const cookieName = getAuthCookieName(this.configService);

    server.use((socket: AuthenticatedSocket, next) => {
      try {
        const token =
          extractTokenFromRequest(
            { headers: socket.handshake.headers },
            cookieName,
          ) ||
          (typeof socket.handshake.auth?.token === 'string'
            ? socket.handshake.auth.token
            : null);

        if (!token) {
          return next(new Error('Authentication required'));
        }

        const decoded = this.jwtService.verify<JwtPayload>(token);
        socket.data.user = {
          id: decoded.id,
          name: decoded.name,
          email: decoded.email,
        };
        next();
      } catch {
        next(new Error('Invalid token'));
      }
    });

    this.realtimeService.setServer(server);
  }

  handleConnection(client: AuthenticatedSocket) {
    client.on('disconnecting', () => {
      const user = client.data?.user;
      if (!user) return;
      for (const room of client.rooms) {
        if (room === client.id) continue;
        client.to(room).emit('presence:leave', {
          user: { id: user.id, name: user.name },
        });
      }
    });
  }

  handleDisconnect() {
    // Cleanup handled in 'disconnecting' above
  }

  @SubscribeMessage('board:join')
  async handleBoardJoin(client: AuthenticatedSocket, boardId: string) {
    try {
      const user = client.data?.user;
      if (!user) return { ok: false, error: 'Authentication required' };
      if (!boardId) return { ok: false, error: 'Board ID is required' };

      const hasAccess = await this.realtimeService.userCanAccessBoard(
        user.id,
        boardId,
      );
      if (!hasAccess) return { ok: false, error: 'No access to this board' };

      const room = this.realtimeService.boardRoom(boardId);
      await client.join(room);

      client.to(room).emit('presence:join', {
        user: { id: user.id, name: user.name },
        boardId,
      });

      const sockets = (await this.server.in(room).fetchSockets()) as Array<{
        data: { user?: JwtPayload };
      }>;
      const seen = new Set([user.id]);
      const viewers: { id: string; name: string }[] = [];
      for (const s of sockets) {
        const viewer = s.data.user;
        if (!viewer || seen.has(viewer.id)) continue;
        seen.add(viewer.id);
        viewers.push({ id: viewer.id, name: viewer.name });
      }
      client.emit('presence:sync', { boardId, users: viewers });

      return { ok: true };
    } catch {
      return { ok: false, error: 'Failed to join board' };
    }
  }

  @SubscribeMessage('board:leave')
  async handleBoardLeave(client: AuthenticatedSocket, boardId: string) {
    const user = client.data?.user;
    if (!user) return;
    await client.leave(this.realtimeService.boardRoom(boardId));
    client.to(this.realtimeService.boardRoom(boardId)).emit('presence:leave', {
      user: { id: user.id, name: user.name },
      boardId,
    });
  }

  @SubscribeMessage('presence:cursor')
  handleCursor(
    client: AuthenticatedSocket,
    payload: { boardId: string; x: number; y: number },
  ) {
    const user = client.data?.user;
    if (!user || !payload?.boardId) return;
    client
      .to(this.realtimeService.boardRoom(payload.boardId))
      .emit('presence:cursor', {
        user: { id: user.id, name: user.name },
        x: payload.x,
        y: payload.y,
      });
  }
}
