import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { JwtPayload } from '../../common/interfaces';
import { extractTokenFromRequest, getAuthCookieName } from '../auth-cookie';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly configService: ConfigService) {
    super();
  }

  handleRequest<TUser = JwtPayload>(
    err: Error | null,
    user: TUser | false | null,
    _info: unknown,
    context: ExecutionContext,
  ): TUser {
    if (user) return user;

    const request = context.switchToHttp().getRequest<Request>();
    const token = extractTokenFromRequest(
      request,
      getAuthCookieName(this.configService),
    );

    if (!token) {
      throw new UnauthorizedException('Missing authentication token');
    }

    if (err) {
      throw err;
    }

    throw new UnauthorizedException('Invalid or expired token');
  }
}
