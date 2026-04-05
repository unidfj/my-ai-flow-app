import { HumanMessage } from '@langchain/core/messages';
import { createOllamaModel } from '../models';
import type { WorkflowState } from '../state';

export async function processLLMNode(
  state: WorkflowState,
  prompt = '请总结当前工作流上下文。',
  modelName?: string,
): Promise<WorkflowState> {
  const runtimeModel = createOllamaModel(modelName);
  const inputMessages =
    state.messages.length > 0 ? state.messages : [new HumanMessage(prompt)];
  const response = await runtimeModel.invoke(inputMessages);

  return {
    ...state,
    messages: [...state.messages, response],
    lmCallCount: state.lmCallCount + 1,
    currentStep: 'llm',
  };
}
