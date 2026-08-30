import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../database/entities/user.entity';
import { JwtPayload } from '../../common/interfaces/jwt-payload.interface';
import { extractTokenFromRequest, getAuthCookieName } from '../auth-cookie';
import type { Request } from 'express';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {
    const cookieName = getAuthCookieName(configService);

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request) =>
          request
            ? extractTokenFromRequest(
                request as Pick<Request, 'headers'> & {
                  cookies?: Record<string, unknown>;
                },
                cookieName,
              )
            : null,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      secretOrKey: configService.get<string>('JWT_SECRET')!,
    });
  }

  async validate(
    payload: JwtPayload,
  ): Promise<{ id: string; email: string; name: string }> {
    const user = await this.userRepo.findOne({
      where: { id: payload.id },
      select: { id: true, email: true, name: true },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid or expired token');
    }
    return { id: user.id, email: user.email, name: user.name };
  }
}
