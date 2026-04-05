import type { WorkflowState } from '../state';

function isSafeExpression(expression: string): boolean {
  return /^[0-9+\-*/().\s]+$/.test(expression);
}

function evaluateExpression(expression: string): number {
  if (!isSafeExpression(expression)) {
    throw new Error('Unsafe expression.');
  }
  const value = Function(`"use strict"; return (${expression})`)();
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new Error('Expression did not evaluate to a valid number.');
  }
  return value;
}

export async function processToolNode(
  state: WorkflowState,
  expression = '1+2*3',
): Promise<WorkflowState> {
  const result = evaluateExpression(expression);

  return {
    ...state,
    toolResults: {
      ...state.toolResults,
      calculator: result,
    },
    currentStep: 'tool',
  };
}
