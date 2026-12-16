import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class IdeasService {
  constructor(private prisma: PrismaService) {}

  async create(
    userId: number,
    data: {
      title: string;
      description: string;
      category: string;
    },
  ) {
    const title = data.title?.trim();
    const description = data.description?.trim();
    const category = data.category?.trim();

    if (!title || !description || !category) {
      throw new BadRequestException(
        'Title, description and category are required',
      );
    }

    return this.prisma.idea.create({
      data: {
        title,
        description,
        category,
        userId,
        status: 'PENDING',
      },
    });
  }

  async getStats() {
    const [ideasCount, votesCount, contributorsCount] = await Promise.all([
      this.prisma.idea.count({ where: { status: 'APPROVED' } }),
      this.prisma.vote.count({ where: { idea: { status: 'APPROVED' } } }),
      this.prisma.user.count(),
    ]);

    return {
      ideasCount,
      votesCount,
      contributorsCount,
    };
  }

  async findOne(
    ideaId: number,
    user?: { userId: number; role: string } | null,
  ) {
    const idea = await this.prisma.idea.findUnique({
      where: { id: ideaId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
            avatarUrl: true,
          },
        },
        _count: {
          select: {
            votes: true,
            comments: true,
          },
        },
      },
    });

    if (!idea) {
      throw new NotFoundException('Idea not found');
    }

    if (
      idea.status !== 'APPROVED' &&
      (!user || (idea.userId !== user.userId && user.role !== 'ADMIN'))
    ) {
      throw new ForbiddenException('You cannot view this idea');
    }

    let hasVoted = false;
    if (user?.userId) {
      const existingVote = await this.prisma.vote.findUnique({
        where: {
          userId_ideaId: {
            userId: user.userId,
            ideaId,
          },
        },
      });
      hasVoted = Boolean(existingVote);
    }

    return {
      ...idea,
      hasVoted,
    };
  }

  async findAllApproved(params?: {
    search?: string;
    category?: string;
    sort?: string;
  }) {
    const search = params?.search?.trim();
    const category = params?.category?.trim();
    const sort = params?.sort === 'popular' ? 'popular' : 'recent';

    const where: any = {
      status: 'APPROVED',
    };

    if (category && category.toLowerCase() !== 'all') {
      where.category = category;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const orderBy: any[] = [{ isFeatured: 'desc' }];
    if (sort === 'popular') {
      orderBy.push(
        { votes: { _count: 'desc' } },
        { publishedAt: 'desc' },
        { createdAt: 'desc' },
      );
    } else {
      orderBy.push({ publishedAt: 'desc' }, { createdAt: 'desc' });
    }

    return this.prisma.idea.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
            avatarUrl: true,
          },
        },
        _count: {
          select: {
            votes: true,
            comments: true,
          },
        },
      },
      orderBy,
    });
  }

  async findMyIdeas(userId: number) {
    return this.prisma.idea.findMany({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
            avatarUrl: true,
          },
        },
        _count: {
          select: {
            votes: true,
            comments: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPending() {
    return this.prisma.idea.findMany({
      where: { status: 'PENDING' },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
            avatarUrl: true,
          },
        },
        _count: {
          select: {
            votes: true,
            comments: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAllForAdmin(status?: string) {
    const normalizedStatus = status?.trim().toUpperCase();
    return this.prisma.idea.findMany({
      where: normalizedStatus ? { status: normalizedStatus } : undefined,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            fullName: true,
            avatarUrl: true,
          },
        },
        _count: {
          select: {
            votes: true,
            comments: true,
          },
        },
      },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async approve(id: number) {
    const idea = await this.prisma.idea.findUnique({ where: { id } });
    if (!idea) {
      throw new NotFoundException('Idea not found');
    }

    return this.prisma.idea.update({
      where: { id },
      data: {
        status: 'APPROVED',
        publishedAt: new Date(),
        rejectionReason: null,
      },
    });
  }

  async reject(id: number, reason: string) {
    if (!reason || !reason.trim()) {
      throw new BadRequestException('A rejection reason is required');
    }

    const idea = await this.prisma.idea.findUnique({
      where: { id },
    });

    if (!idea) {
      throw new NotFoundException('Idea not found');
    }

    return this.prisma.idea.update({
      where: { id },
      data: {
        status: 'REJECTED',
        rejectionReason: reason.trim(),
        isFeatured: false,
        publishedAt: null,
      },
    });
  }

  async archive(id: number) {
    const idea = await this.prisma.idea.findUnique({
      where: { id },
    });

    if (!idea) {
      throw new NotFoundException('Idea not found');
    }

    return this.prisma.idea.update({
      where: { id },
      data: {
        status: 'ARCHIVED',
        isFeatured: false,
      },
    });
  }

  async vote(userId: number, ideaId: number) {
    const idea = await this.prisma.idea.findUnique({
      where: { id: ideaId },
    });

    if (!idea) {
      throw new NotFoundException('Idea not found');
    }

    if (idea.status !== 'APPROVED') {
      throw new ForbiddenException('You can only vote for approved ideas');
    }

    const existingVote = await this.prisma.vote.findUnique({
      where: {
        userId_ideaId: {
          userId,
          ideaId,
        },
      },
    });

    if (existingVote) {
      throw new ConflictException('You already voted for this idea');
    }

    await this.prisma.vote.create({
      data: {
        userId,
        ideaId,
      },
    });

    const voteCount = await this.prisma.vote.count({ where: { ideaId } });
    return { voted: true, voteCount };
  }

  async removeVote(userId: number, ideaId: number) {
    const existingVote = await this.prisma.vote.findUnique({
      where: {
        userId_ideaId: {
          userId,
          ideaId,
        },
      },
    });

    if (!existingVote) {
      throw new NotFoundException('Vote not found');
    }

    await this.prisma.vote.delete({
      where: {
        userId_ideaId: {
          userId,
          ideaId,
        },
      },
    });

    const voteCount = await this.prisma.vote.count({ where: { ideaId } });
    return { voted: false, voteCount };
  }

  async update(
    userId: number,
    ideaId: number,
    data: {
      title?: string;
      description?: string;
      category?: string;
    },
  ) {
    const idea = await this.prisma.idea.findUnique({
      where: { id: ideaId },
    });

    if (!idea) {
      throw new NotFoundException('Idea not found');
    }

    if (idea.userId !== userId) {
      throw new ForbiddenException('You can only edit your own ideas');
    }

    const updateFields: {
      title?: string;
      description?: string;
      category?: string;
    } = {};

    if (data.title !== undefined) {
      const title = data.title.trim();
      if (!title) throw new BadRequestException('Title cannot be empty');
      updateFields.title = title;
    }

    if (data.description !== undefined) {
      const description = data.description.trim();
      if (!description) {
        throw new BadRequestException('Description cannot be empty');
      }
      updateFields.description = description;
    }

    if (data.category !== undefined) {
      const category = data.category.trim();
      if (!category) throw new BadRequestException('Category cannot be empty');
      updateFields.category = category;
    }

    return this.prisma.idea.update({
      where: { id: ideaId },
      data: {
        ...updateFields,
        status: 'PENDING',
        publishedAt: null,
        isFeatured: false,
        rejectionReason: null,
      },
    });
  }

  async remove(userId: number, userRole: string, ideaId: number) {
    const idea = await this.prisma.idea.findUnique({
      where: { id: ideaId },
    });

    if (!idea) {
      throw new NotFoundException('Idea not found');
    }

    if (idea.userId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenException('You can only delete your own ideas');
    }

    const [, , deletedIdea] = await this.prisma.$transaction([
      this.prisma.vote.deleteMany({ where: { ideaId } }),
      this.prisma.comment.deleteMany({ where: { ideaId } }),
      this.prisma.idea.delete({ where: { id: ideaId } }),
    ]);

    return deletedIdea;
  }

  async feature(id: number) {
    const idea = await this.prisma.idea.findUnique({
      where: { id },
    });

    if (!idea) {
      throw new NotFoundException('Idea not found');
    }

    if (idea.status !== 'APPROVED') {
      throw new ForbiddenException('Only approved ideas can be featured');
    }

    return this.prisma.idea.update({
      where: { id },
      data: { isFeatured: true },
    });
  }

  async unfeature(id: number) {
    const idea = await this.prisma.idea.findUnique({
      where: { id },
    });

    if (!idea) {
      throw new NotFoundException('Idea not found');
    }

    return this.prisma.idea.update({
      where: { id },
      data: { isFeatured: false },
    });
  }
}
