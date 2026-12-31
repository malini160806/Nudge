import { Module } from '@nestjs/common';
import { GeminiService } from './gemini.service.js';
import { LocalExtractionService } from './local-extraction.service.js';
import { ExtractionPipelineService } from './extraction-pipeline.service.js';
import { TaskExecutorService } from './task-executor.service.js';
import { TasksModule } from '../tasks/tasks.module.js';
import { CategoriesModule } from '../categories/categories.module.js';

@Module({
  imports: [TasksModule, CategoriesModule],
  providers: [GeminiService, LocalExtractionService, ExtractionPipelineService, TaskExecutorService],
  exports: [ExtractionPipelineService, TaskExecutorService],
})
export class AiModule {}
