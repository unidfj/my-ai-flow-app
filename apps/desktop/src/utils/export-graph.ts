import type { WorkflowData, WorkflowEdge, WorkflowNode } from '../types/nodes';

export function exportToLangGraph(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
): WorkflowData {
  return {
    nodes: nodes.map((node) => ({
      id: node.id,
      type: node.type,
      config: node.data?.config ?? {},
      position: node.position,
    })),
    edges: edges.map((edge) => ({
      source: edge.source,
      target: edge.target,
      condition: edge.data?.condition ?? null,
      targetMap: edge.data?.targetMap,
    })),
    metadata: {
      exportTime: new Date().toISOString(),
      version: '1.0.0',
    },
  };
}
