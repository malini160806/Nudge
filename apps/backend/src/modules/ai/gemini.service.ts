import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import type { AppConfig } from '../../config/configuration.js';

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly client: GoogleGenerativeAI;
  private readonly modelName: string;

  constructor(private readonly config: ConfigService<AppConfig, true>) {
    const { apiKey, model } = this.config.get('gemini', { infer: true });
    this.client = new GoogleGenerativeAI(apiKey);
    this.modelName = model;
  }

  /**
   * Sends a system + user prompt pair to Gemini and returns the raw JSON text it produced.
   * Callers are responsible for parsing and Zod-validating the result — never trust it blindly.
   */
  async generateJson(systemInstruction: string, userPrompt: string): Promise<string> {
    const model = this.client.getGenerativeModel({
      model: this.modelName,
      systemInstruction,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    try {
      const result = await model.generateContent(userPrompt);
      return result.response.text();
    } catch (error) {
      this.logger.error('Gemini request failed', error as Error);
      throw error;
    }
  }
}
