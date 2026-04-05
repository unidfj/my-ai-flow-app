import type { Edge, Node } from '@xyflow/react';

export type NodeType = 'start' | 'llm' | 'tool' | 'condition' | 'end';

export interface NodeData {
  [key: string]: unknown;
  label: string;
  description?: string;
  config?: Record<string, unknown>;
  active?: boolean;
}

export interface EdgeData {
  [key: string]: unknown;
  condition?: string | null;
  targetMap?: Record<string, string>;
}

export type WorkflowNode = Node<NodeData, NodeType>;
export type WorkflowEdge = Edge<EdgeData>;

export interface ExportedWorkflowNode {
  id: string;
  type: NodeType;
  config: Record<string, unknown>;
  position: { x: number; y: number };
}

export interface ExportedWorkflowEdge {
  source: string;
  target: string;
  condition: string | null;
  targetMap?: Record<string, string>;
}

export interface WorkflowData {
  nodes: ExportedWorkflowNode[];
  edges: ExportedWorkflowEdge[];
  metadata: {
    exportTime: string;
    version: string;
  };
}

export interface ExecuteStats {
  lmCalls: number;
  toolCalls: number;
  totalSteps: number;
}

export interface ExecuteResult {
  success: boolean;
  result?: {
    state: unknown;
    trace: string[];
  };
  executionTime?: number;
  stats?: ExecuteStats;
  error?: string;
  stack?: string;
}
