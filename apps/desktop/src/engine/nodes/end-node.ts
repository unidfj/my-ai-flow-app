import type { WorkflowState } from '../state';

export function processEndNode(state: WorkflowState): WorkflowState {
  return {
    ...state,
    currentStep: 'end',
  };
}
