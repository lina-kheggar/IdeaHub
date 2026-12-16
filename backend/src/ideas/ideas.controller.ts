import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  Param,
  ParseIntPipe,
  Delete,
  Patch,
  Query,
} from '@nestjs/common';

import { IdeasService } from './ideas.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';

@Controller('ideas')
export class IdeasController {
  constructor(private ideasService: IdeasService) {}

  @Get()
  findAll(
    @Query('search') search?: string,
    @Query('category') category?: string,
    @Query('sort') sort?: string,
  ) {
    return this.ideasService.findAllApproved({ search, category, sort });
  }

  @Get('stats')
  getStats() {
    return this.ideasService.getStats();
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  findMyIdeas(@Request() req: any) {
    return this.ideasService.findMyIdeas(req.user.userId);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get('pending')
  findPending() {
    return this.ideasService.findPending();
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get('admin/all')
  findAllForAdmin(@Query('status') status?: string) {
    return this.ideasService.findAllForAdmin(status);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id')
  findOne(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.ideasService.findOne(id, req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(
    @Request() req: any,
    @Body()
    body: {
      title: string;
      description: string;
      category: string;
    },
  ) {
    return this.ideasService.create(req.user.userId, body);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Post(':id/approve')
  approve(@Param('id', ParseIntPipe) id: number) {
    return this.ideasService.approve(id);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Post(':id/reject')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { reason: string },
  ) {
    return this.ideasService.reject(id, body.reason);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Post(':id/archive')
  archive(@Param('id', ParseIntPipe) id: number) {
    return this.ideasService.archive(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/vote')
  vote(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.ideasService.vote(req.user.userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/vote')
  removeVote(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.ideasService.removeVote(req.user.userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.ideasService.remove(req.user.userId, req.user.role, id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      title?: string;
      description?: string;
      category?: string;
    },
  ) {
    return this.ideasService.update(req.user.userId, id, body);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Post(':id/feature')
  feature(@Param('id', ParseIntPipe) id: number) {
    return this.ideasService.feature(id);
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Delete(':id/feature')
  unfeature(@Param('id', ParseIntPipe) id: number) {
    return this.ideasService.unfeature(id);
  }
}
