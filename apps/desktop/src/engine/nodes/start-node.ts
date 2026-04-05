import type { WorkflowState } from '../state';

export function processStartNode(state: WorkflowState): WorkflowState {
  return {
    ...state,
    currentStep: 'start',
  };
}
