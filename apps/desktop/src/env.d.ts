import type { ExecuteResult, WorkflowData } from './types/nodes';

declare global {
  interface Window {
    miaomiaoAPI: {
      sayHello: () => void;
      executeWorkflow: (workflowData: WorkflowData) => Promise<ExecuteResult>;
    };
  }
}

export {};
