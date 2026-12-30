import { ModuleRepository } from '../repositories/moduleRepository';
import { TopicRepository } from '../repositories/topicRepository';

import type {
  CreateTopicInput,
  LocalTopic,
} from '../repositories/topicRepository';

export class TopicService {
  private readonly modules: ModuleRepository;
  private readonly topics: TopicRepository;

  constructor(
    modules: ModuleRepository,
    topics: TopicRepository
  ) {
    this.modules = modules;
    this.topics = topics;
  }

  async createTopic(input: CreateTopicInput): Promise<LocalTopic> {
    const module = await this.modules.findById(input.moduleId);

    if (!module || module.archivedAt !== null) {
      throw new Error(
        'Cannot create a topic under a module that does not exist or is archived.'
      );
    }

    return this.topics.create(input);
  }

  async getModuleTopics(moduleId: string): Promise<LocalTopic[]> {
    const module = await this.modules.findById(moduleId);

    if (!module || module.archivedAt !== null) {
      throw new Error('Module not found or archived.');
    }

    return this.topics.listByModule(moduleId);
  }
}
