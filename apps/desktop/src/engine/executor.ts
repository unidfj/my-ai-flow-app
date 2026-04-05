import type { ExecuteResult, WorkflowData } from '../types/nodes';
import { buildWorkflowGraph } from './graph-builder';
import type { WorkflowState } from './state';

export async function executeWorkflow(
  workflowData: WorkflowData,
): Promise<ExecuteResult> {
  try {
    const graph = buildWorkflowGraph(workflowData);
    const initialState: WorkflowState = {
      messages: [],
      lmCallCount: 0,
      toolResults: {},
      currentStep: 'start',
    };

    const startTime = performance.now();
    const { state, trace } = await graph.invoke(initialState);
    const endTime = performance.now();

    return {
      success: true,
      result: {
        state,
        trace,
      },
      executionTime: endTime - startTime,
      stats: {
        lmCalls: state.lmCallCount,
        toolCalls: Object.keys(state.toolResults).length,
        totalSteps: trace.length,
      },
    };
  } catch (error) {
    const errorObject = error as Error;
    return {
      success: false,
      error: errorObject.message,
      stack: errorObject.stack,
    };
  }
}
