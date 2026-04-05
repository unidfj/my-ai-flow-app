import type { WorkflowState } from '../state';

export function processConditionNode(
  state: WorkflowState,
  expression = 'calculator > 5',
): WorkflowState {
  const calculatorValue = Number(state.toolResults.calculator ?? 0);
  const passed =
    expression === 'calculator > 5'
      ? calculatorValue > 5
      : Boolean(state.toolResults.calculator);

  return {
    ...state,
    toolResults: {
      ...state.toolResults,
      condition: passed,
    },
    currentStep: 'condition',
  };
}
