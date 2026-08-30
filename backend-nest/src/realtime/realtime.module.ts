import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppGateway } from './app.gateway';
import { RealtimeService } from './realtime.service';
import { Activity } from '../database/entities/activity.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Activity]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
      }),
    }),
  ],
  providers: [AppGateway, RealtimeService],
  exports: [RealtimeService],
})
export class RealtimeModule {}
