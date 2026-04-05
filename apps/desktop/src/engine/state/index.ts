import type { BaseMessage } from '@langchain/core/messages';

export interface WorkflowState {
  messages: BaseMessage[];
  lmCallCount: number;
  toolResults: Record<string, unknown>;
  currentStep: string;
}
