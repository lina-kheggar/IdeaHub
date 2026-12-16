import { Test, TestingModule } from '@nestjs/testing';
import { IdeasController } from './ideas.controller';
import { IdeasService } from './ideas.service';

describe('IdeasController', () => {
  let controller: IdeasController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [IdeasController],
      providers: [
        {
          provide: IdeasService,
          useValue: {
            findAllApproved: jest.fn(),
            getStats: jest.fn(),
            findMyIdeas: jest.fn(),
            findPending: jest.fn(),
            findAllForAdmin: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            approve: jest.fn(),
            reject: jest.fn(),
            archive: jest.fn(),
            vote: jest.fn(),
            removeVote: jest.fn(),
            remove: jest.fn(),
            update: jest.fn(),
            feature: jest.fn(),
            unfeature: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<IdeasController>(IdeasController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
