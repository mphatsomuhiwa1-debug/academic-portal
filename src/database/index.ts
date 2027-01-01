
import { SQLiteConnection } from './connection';

import { ModuleRepository } from './repositories/moduleRepository';
import { TopicRepository } from './repositories/topicRepository';
import { AssessmentRepository } from './repositories/assessmentRepository';

import { TopicService } from './services/topicService';

export class StudyHubDatabase {
  readonly connection: SQLiteConnection;

  readonly modules: ModuleRepository;
  readonly topics: TopicRepository;
  readonly assessments: AssessmentRepository;

  readonly topicService: TopicService;

  constructor() {
    this.connection = new SQLiteConnection();

    this.modules = new ModuleRepository(this.connection);
    this.topics = new TopicRepository(this.connection);
    this.assessments = new AssessmentRepository(this.connection);

    this.topicService = new TopicService(
      this.modules,
      this.topics,
    );
  }

  async initialise(): Promise<void> {
    await this.connection.ready();
  }

  async close(): Promise<void> {
    this.connection.terminate();
  }
}

export const studyHubDatabase = new StudyHubDatabase();
