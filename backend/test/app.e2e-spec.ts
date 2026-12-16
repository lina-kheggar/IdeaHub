import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types';

const TEST_DB_PATH = path.resolve(process.cwd(), 'e2e-test.db');
process.env.DATABASE_URL = `file:${TEST_DB_PATH}`;

import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';

describe('IdeaHub Business Rules (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  let memberToken = '';
  let otherMemberToken = '';
  let adminToken = '';
  let idea1Id = 0;
  let idea2Id = 0;
  let commentId = 0;

  beforeAll(async () => {
    if (fs.existsSync(TEST_DB_PATH)) {
      fs.unlinkSync(TEST_DB_PATH);
    }

    execSync('npx prisma db push --config prisma7.config.ts', {
      env: { ...process.env, DATABASE_URL: `file:${TEST_DB_PATH}` },
      stdio: 'pipe',
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);

    const passwordHash = await bcrypt.hash('admin1234', 10);
    await prisma.user.create({
      data: {
        username: 'admin',
        email: 'admin@ideahub.test',
        passwordHash,
        fullName: 'System Admin',
        role: 'ADMIN',
      },
    });
  }, 30000);

  afterAll(async () => {
    await app.close();
    if (fs.existsSync(TEST_DB_PATH)) {
      fs.unlinkSync(TEST_DB_PATH);
    }
  });

  it('BR01 & BR02: registers members only and enforces unique email/username', async () => {
    const res1 = await request(app.getHttpServer())
      .post('/users/register')
      .send({
        username: 'ahmed',
        email: 'ahmed@ideahub.test',
        password: 'password123',
        fullName: 'Ahmed Member',
        role: 'ADMIN',
      })
      .expect(201);

    expect(res1.body.role).toBe('MEMBER');

    await request(app.getHttpServer())
      .post('/users/register')
      .send({
        username: 'ahmed',
        email: 'other@ideahub.test',
        password: 'password123',
      })
      .expect(409);

    await request(app.getHttpServer())
      .post('/users/register')
      .send({
        username: 'sara',
        email: 'sara@ideahub.test',
        password: 'password123',
      })
      .expect(201);

    const loginAhmed = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'ahmed@ideahub.test', password: 'password123' })
      .expect(201);
    memberToken = loginAhmed.body.access_token;

    const loginSara = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'sara@ideahub.test', password: 'password123' })
      .expect(201);
    otherMemberToken = loginSara.body.access_token;

    const loginAdmin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@ideahub.test', password: 'admin1234' })
      .expect(201);
    adminToken = loginAdmin.body.access_token;
  });

  it('Profile: member can view and update username, fullName, bio, avatarUrl', async () => {
    const updated = await request(app.getHttpServer())
      .patch('/users/profile')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        username: 'ahmed_updated',
        fullName: 'Ahmed Updated',
        bio: 'CSCC builder',
        avatarUrl: 'https://example.com/avatar.png',
      })
      .expect(200);

    expect(updated.body.username).toBe('ahmed_updated');
    expect(updated.body.bio).toBe('CSCC builder');

    await request(app.getHttpServer())
      .patch('/users/profile')
      .set('Authorization', `Bearer ${otherMemberToken}`)
      .send({ username: 'ahmed_updated' })
      .expect(409);
  });

  it('BR03, BR04, BR05: new ideas start PENDING, hidden from public feed, unauthenticated cannot submit/vote/comment', async () => {
    await request(app.getHttpServer())
      .post('/ideas')
      .send({ title: 'NoAuth', description: 'Desc', category: 'Technology' })
      .expect(401);

    const created1 = await request(app.getHttpServer())
      .post('/ideas')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({
        title: 'Monthly Hackathon',
        description: 'Build cool projects monthly',
        category: 'Events',
      })
      .expect(201);
    idea1Id = created1.body.id;
    expect(created1.body.status).toBe('PENDING');

    const created2 = await request(app.getHttpServer())
      .post('/ideas')
      .set('Authorization', `Bearer ${otherMemberToken}`)
      .send({
        title: 'Linux Workshop',
        description: 'Learn Linux basics',
        category: 'Technology',
      })
      .expect(201);
    idea2Id = created2.body.id;

    // Public feed must not show pending ideas
    const feed = await request(app.getHttpServer()).get('/ideas').expect(200);
    expect(feed.body).toHaveLength(0);

    // Visitor cannot view pending idea details or comments
    await request(app.getHttpServer()).get(`/ideas/${idea1Id}`).expect(403);
    await request(app.getHttpServer()).get(`/comments/${idea1Id}`).expect(403);
  });

  it('BR09, BR12, BR13: admin pending list works, member denied admin actions, reject requires reason, rejected can be edited & resubmitted', async () => {
    await request(app.getHttpServer())
      .get('/ideas/pending')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    const pending = await request(app.getHttpServer())
      .get('/ideas/pending')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(pending.body.length).toBe(2);

    // BR12: reject requires reason
    await request(app.getHttpServer())
      .post(`/ideas/${idea2Id}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: '   ' })
      .expect(400);

    const rejected = await request(app.getHttpServer())
      .post(`/ideas/${idea2Id}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Needs syllabus outline' })
      .expect(201);
    expect(rejected.body.status).toBe('REJECTED');
    expect(rejected.body.rejectionReason).toBe('Needs syllabus outline');

    // BR13: author edits & resubmits -> back to PENDING
    const resubmitted = await request(app.getHttpServer())
      .patch(`/ideas/${idea2Id}`)
      .set('Authorization', `Bearer ${otherMemberToken}`)
      .send({ description: 'Learn Linux basics with hands-on syllabus' })
      .expect(200);
    expect(resubmitted.body.status).toBe('PENDING');
    expect(resubmitted.body.rejectionReason).toBeNull();
  });

  it('BR06, BR07, BR10, BR11: approve, vote once, withdraw vote, feature ordering, search/filter', async () => {
    // BR10: cannot feature pending idea
    await request(app.getHttpServer())
      .post(`/ideas/${idea1Id}/feature`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/ideas/${idea1Id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/ideas/${idea2Id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);

    // Vote on idea2 twice by member -> second is 409 (BR06)
    const v1 = await request(app.getHttpServer())
      .post(`/ideas/${idea2Id}/vote`)
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(201);
    expect(v1.body.voteCount).toBe(1);

    await request(app.getHttpServer())
      .post(`/ideas/${idea2Id}/vote`)
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(409);

    // Other member also votes for idea2 (2 votes)
    await request(app.getHttpServer())
      .post(`/ideas/${idea2Id}/vote`)
      .set('Authorization', `Bearer ${otherMemberToken}`)
      .expect(201);

    // Pin idea1 (0 votes) -> BR11: featured appears before regular even when sorting by popular
    await request(app.getHttpServer())
      .post(`/ideas/${idea1Id}/feature`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);

    const popularFeed = await request(app.getHttpServer())
      .get('/ideas?sort=popular')
      .expect(200);
    expect(popularFeed.body[0].id).toBe(idea1Id);
    expect(popularFeed.body[1].id).toBe(idea2Id);

    // Search & category filter
    const techFeed = await request(app.getHttpServer())
      .get('/ideas?category=Technology&search=Linux')
      .expect(200);
    expect(techFeed.body).toHaveLength(1);
    expect(techFeed.body[0].id).toBe(idea2Id);

    // BR07: withdraw vote
    const withdraw = await request(app.getHttpServer())
      .delete(`/ideas/${idea2Id}/vote`)
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(200);
    expect(withdraw.body.voteCount).toBe(1);
  });

  it('BR08, BR14, BR15: comments, admin moderation, editing published idea returns to pending, archive blocks votes/comments', async () => {
    const cRes = await request(app.getHttpServer())
      .post(`/comments/${idea1Id}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ content: 'Great idea!' })
      .expect(201);
    commentId = cRes.body.id;

    // BR08: other member cannot edit/delete member's comment
    await request(app.getHttpServer())
      .patch(`/comments/${commentId}`)
      .set('Authorization', `Bearer ${otherMemberToken}`)
      .send({ content: 'Hacked' })
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/comments/${commentId}`)
      .set('Authorization', `Bearer ${otherMemberToken}`)
      .expect(403);

    // BR08: admin CAN moderate (delete) comment
    await request(app.getHttpServer())
      .delete(`/comments/${commentId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    // BR14: editing published idea returns it to PENDING and removes from feed
    const edited = await request(app.getHttpServer())
      .patch(`/ideas/${idea1Id}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ title: 'Monthly Hackathon v2' })
      .expect(200);
    expect(edited.body.status).toBe('PENDING');

    const feedAfterEdit = await request(app.getHttpServer())
      .get('/ideas')
      .expect(200);
    expect(feedAfterEdit.body.find((i: any) => i.id === idea1Id)).toBeUndefined();

    // BR15: archive idea2 -> disappears from public feed and blocks votes & comments
    await request(app.getHttpServer())
      .post(`/ideas/${idea2Id}/archive`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);

    const feedAfterArchive = await request(app.getHttpServer())
      .get('/ideas')
      .expect(200);
    expect(feedAfterArchive.body).toHaveLength(0);

    await request(app.getHttpServer())
      .post(`/ideas/${idea2Id}/vote`)
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/comments/${idea2Id}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ content: 'Late comment' })
      .expect(403);

    // Author can delete own idea even if it had votes
    await request(app.getHttpServer())
      .delete(`/ideas/${idea2Id}`)
      .set('Authorization', `Bearer ${otherMemberToken}`)
      .expect(200);
  });
});
