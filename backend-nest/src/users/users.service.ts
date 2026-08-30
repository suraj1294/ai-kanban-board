import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { User } from '../database/entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async search(q: string) {
    const query = (q || '').trim();
    if (query.length < 2) {
      return { users: [] };
    }

    const users = await this.userRepo.find({
      where: [{ name: ILike(`%${query}%`) }, { email: ILike(`%${query}%`) }],
      select: { id: true, name: true, email: true, avatarUrl: true },
      order: { name: 'ASC' },
      take: 10,
    });

    return {
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        avatar_url: u.avatarUrl,
      })),
    };
  }
}
