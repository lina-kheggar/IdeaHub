import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Request,
  Patch,
  Delete,
} from '@nestjs/common';

import { CommentsService } from './comments.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';

@Controller('comments')
export class CommentsController {
  constructor(private commentsService: CommentsService) {}

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get('admin/all')
  findAllForAdmin() {
    return this.commentsService.findAllForAdmin();
  }

  @UseGuards(JwtAuthGuard)
  @Post(':ideaId')
  create(
    @Request() req: any,
    @Param('ideaId', ParseIntPipe) ideaId: number,
    @Body() body: { content: string },
  ) {
    return this.commentsService.create(
      req.user.userId,
      ideaId,
      body.content,
    );
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get(':ideaId')
  findByIdea(
    @Request() req: any,
    @Param('ideaId', ParseIntPipe) ideaId: number,
  ) {
    return this.commentsService.findByIdea(ideaId, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { content: string },
  ) {
    return this.commentsService.update(
      req.user.userId,
      id,
      body.content,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.commentsService.remove(req.user.userId, req.user.role, id);
  }
}
