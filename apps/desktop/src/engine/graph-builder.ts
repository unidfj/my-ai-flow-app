import type { WorkflowData } from '../types/nodes';
import { processConditionNode } from './nodes/condition-node';
import { processEndNode } from './nodes/end-node';
import { processLLMNode } from './nodes/llm-node';
import { processStartNode } from './nodes/start-node';
import { processToolNode } from './nodes/tool-node';
import type { WorkflowState } from './state';

interface CompiledWorkflow {
  invoke: (
    initialState: WorkflowState,
  ) => Promise<{ state: WorkflowState; trace: string[] }>;
}

function findStartNodeId(workflowData: WorkflowData): string | undefined {
  return (
    workflowData.nodes.find((node) => node.type === 'start')?.id ??
    workflowData.nodes[0]?.id
  );
}

function pickNextNodeId(
  workflowData: WorkflowData,
  currentNodeId: string,
  conditionResult?: boolean,
): string | undefined {
  const outgoing = workflowData.edges.filter((edge) => edge.source === currentNodeId);
  if (outgoing.length === 0) {
    return undefined;
  }

  if (typeof conditionResult === 'boolean') {
    const conditional = outgoing.find(
      (edge) => edge.condition === String(conditionResult),
    );
    if (conditional) {
      return conditional.target;
    }
  }

  return outgoing[0].target;
}

export function buildWorkflowGraph(workflowData: WorkflowData): CompiledWorkflow {
  return {
    invoke: async (initialState: WorkflowState) => {
      let state = initialState;
      let currentId = findStartNodeId(workflowData);
      const visited = new Set<string>();
      const trace: string[] = [];

      while (currentId) {
        if (visited.has(currentId)) {
          break;
        }
        visited.add(currentId);
        trace.push(currentId);

        const currentNode = workflowData.nodes.find((node) => node.id === currentId);
        if (!currentNode) {
          break;
        }

        switch (currentNode.type) {
          case 'start':
            state = processStartNode(state);
            break;
          case 'llm':
            state = await processLLMNode(
              state,
              String(currentNode.config.prompt ?? '请执行当前工作流步骤。'),
              currentNode.config.model
                ? String(currentNode.config.model)
                : undefined,
            );
            break;
          case 'tool':
            state = await processToolNode(
              state,
              String(currentNode.config.expression ?? '1+2*3'),
            );
            break;
          case 'condition':
            state = processConditionNode(
              state,
              String(currentNode.config.expression ?? 'calculator > 5'),
            );
            break;
          case 'end':
            state = processEndNode(state);
            return { state, trace };
          default:
            break;
        }

        const conditionResult =
          currentNode.type === 'condition'
            ? Boolean(state.toolResults.condition)
            : undefined;
        currentId = pickNextNodeId(workflowData, currentId, conditionResult);
      }

      return { state, trace };
    },
  };
}
