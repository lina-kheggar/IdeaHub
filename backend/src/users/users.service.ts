import {
  Injectable,
  ConflictException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async register(data: {
    username: string;
    email: string;
    password: string;
    fullName?: string;
  }) {
    const username = data.username?.trim();
    const email = data.email?.trim();
    const password = data.password;
    const fullName = data.fullName?.trim();

    if (!username || !email || !password) {
      throw new BadRequestException(
        'Username, email and password are required',
      );
    }

    if (password.length < 6) {
      throw new BadRequestException(
        'Password must be at least 6 characters long',
      );
    }

    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (existingUser) {
      throw new ConflictException('Username or email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
        fullName: fullName || null,
        role: 'MEMBER',
      },
    });

    const { passwordHash: _hiddenPassword, ...result } = user;

    return result;
  }

  async getProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        bio: true,
        avatarUrl: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateProfile(
    userId: number,
    data: {
      username?: string;
      fullName?: string;
      bio?: string;
      avatarUrl?: string;
    },
  ) {
    const updateData: {
      username?: string;
      fullName?: string | null;
      bio?: string | null;
      avatarUrl?: string | null;
    } = {};

    if (data.username !== undefined) {
      const trimmedUsername = data.username.trim();
      if (!trimmedUsername) {
        throw new BadRequestException('Username cannot be empty');
      }

      const existing = await this.prisma.user.findFirst({
        where: {
          username: trimmedUsername,
          NOT: { id: userId },
        },
      });

      if (existing) {
        throw new ConflictException('Username already exists');
      }

      updateData.username = trimmedUsername;
    }

    if (data.fullName !== undefined) {
      updateData.fullName = data.fullName.trim() || null;
    }

    if (data.bio !== undefined) {
      updateData.bio = data.bio.trim() || null;
    }

    if (data.avatarUrl !== undefined) {
      updateData.avatarUrl = data.avatarUrl.trim() || null;
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        bio: true,
        avatarUrl: true,
        role: true,
        createdAt: true,
      },
    });
  }
}
