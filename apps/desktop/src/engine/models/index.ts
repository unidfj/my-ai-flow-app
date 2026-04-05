import { ChatOllama } from '@langchain/ollama';

export function createOllamaModel(modelName?: string) {
  return new ChatOllama({
    model: modelName ?? process.env.OLLAMA_MODEL ?? 'deepseek-r1:8b',
    temperature: 0.7,
  });
}

export const model = createOllamaModel();
