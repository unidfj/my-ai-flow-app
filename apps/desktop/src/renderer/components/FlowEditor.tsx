import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ReactFlow,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  Controls,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from '@xyflow/react';
import type { NodeType, WorkflowEdge, WorkflowNode } from '../../types/nodes';
import { ConditionNode, EndNode, LLMNode, StartNode, ToolNode } from './nodes';

const initialNodes: WorkflowNode[] = [
  {
    id: 'start-1',
    type: 'start',
    data: { label: '开始', description: '流程入口节点' },
    position: { x: 80, y: 140 },
  },
  {
    id: 'llm-1',
    type: 'llm',
    data: {
      label: '大模型',
      description: '调用本地模型',
      config: { prompt: '请总结当前工作流。', model: 'deepseek-r1:8b' },
    },
    position: { x: 340, y: 140 },
  },
  {
    id: 'tool-1',
    type: 'tool',
    data: {
      label: '工具',
      description: '执行计算器工具',
      config: { expression: '1+2*3' },
    },
    position: { x: 620, y: 140 },
  },
  {
    id: 'end-1',
    type: 'end',
    data: { label: '结束', description: '流程结束节点' },
    position: { x: 900, y: 140 },
  },
];

const initialEdges: WorkflowEdge[] = [
  { id: 'e-start-llm', source: 'start-1', target: 'llm-1' },
  { id: 'e-llm-tool', source: 'llm-1', target: 'tool-1' },
  { id: 'e-tool-end', source: 'tool-1', target: 'end-1' },
];

const nodeTypes = {
  start: StartNode,
  llm: LLMNode,
  tool: ToolNode,
  condition: ConditionNode,
  end: EndNode,
};

function makeNode(type: NodeType, index: number): WorkflowNode {
  const id = `${type}-${Date.now()}-${index}`;
  const baseX = 120 + index * 30;
  const baseY = 200 + index * 10;
  const defaults: Record<
    NodeType,
    { label: string; description: string; config?: Record<string, unknown> }
  > = {
    start: { label: '开始', description: '流程入口节点' },
    llm: {
      label: '大模型',
      description: '调用本地模型',
      config: { prompt: '请总结当前工作流。', model: 'deepseek-r1:8b' },
    },
    tool: {
      label: '工具',
      description: '执行计算器',
      config: { expression: '1+2*3' },
    },
    condition: {
      label: '条件',
      description: '条件分支判断',
      config: { expression: 'calculator > 5' },
    },
    end: { label: '结束', description: '流程结束节点' },
  };

  return {
    id,
    type,
    data: defaults[type],
    position: { x: baseX, y: baseY },
  };
}

export function FlowEditor({
  onGraphChange,
  highlightNodeIds = [],
}: {
  onGraphChange?: (nodes: WorkflowNode[], edges: WorkflowEdge[]) => void;
  highlightNodeIds?: string[];
}) {
  const [nodes, setNodes] = useState<WorkflowNode[]>(initialNodes);
  const [edges, setEdges] = useState<WorkflowEdge[]>(initialEdges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nodesRef = useRef<WorkflowNode[]>(initialNodes);
  const edgesRef = useRef<WorkflowEdge[]>(initialEdges);

  const commitNodes = useCallback(
    (nextNodes: WorkflowNode[]) => {
      nodesRef.current = nextNodes;
      setNodes(nextNodes);
      onGraphChange?.(nextNodes, edgesRef.current);
    },
    [onGraphChange],
  );

  const commitEdges = useCallback(
    (nextEdges: WorkflowEdge[]) => {
      edgesRef.current = nextEdges;
      setEdges(nextEdges);
      onGraphChange?.(nodesRef.current, nextEdges);
    },
    [onGraphChange],
  );

  const onNodesChange = useCallback(
    (changes: NodeChange<WorkflowNode>[]) => {
      const nextNodes = applyNodeChanges(changes, nodesRef.current) as WorkflowNode[];
      commitNodes(nextNodes);
    },
    [commitNodes],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange<WorkflowEdge>[]) => {
      const nextEdges = applyEdgeChanges(changes, edgesRef.current) as WorkflowEdge[];
      commitEdges(nextEdges);
    },
    [commitEdges],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      const nextEdges = addEdge(
        {
          ...connection,
          id: `e-${connection.source}-${connection.target}-${Date.now()}`,
        },
        edgesRef.current,
      ) as WorkflowEdge[];
      commitEdges(nextEdges);
    },
    [commitEdges],
  );

  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  const displayNodes = useMemo(
    () =>
      nodes.map((node) => ({
        ...node,
        data: {
          ...node.data,
          active: highlightNodeIds.includes(node.id),
        },
      })),
    [nodes, highlightNodeIds],
  );

  const addNode = (type: NodeType) => {
    const nextNodes = [...nodesRef.current, makeNode(type, nodesRef.current.length + 1)];
    commitNodes(nextNodes);
  };

  const deleteSelectedNode = () => {
    if (!selectedNodeId) return;
    const nextNodes = nodesRef.current.filter((node) => node.id !== selectedNodeId);
    const nextEdges = edgesRef.current.filter(
      (edge) => edge.source !== selectedNodeId && edge.target !== selectedNodeId,
    );
    nodesRef.current = nextNodes;
    edgesRef.current = nextEdges;
    setNodes(nextNodes);
    setEdges(nextEdges);
    onGraphChange?.(nextNodes, nextEdges);
    setSelectedNodeId(null);
  };

  const saveFlowToFile = () => {
    const payload = JSON.stringify({ nodes, edges }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workflow.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadFlowFromFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          nodes: WorkflowNode[];
          edges: WorkflowEdge[];
        };
        if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
          throw new Error('工作流文件格式不正确。');
        }
        nodesRef.current = parsed.nodes;
        edgesRef.current = parsed.edges;
        setNodes(parsed.nodes);
        setEdges(parsed.edges);
        onGraphChange?.(parsed.nodes, parsed.edges);
        setSelectedNodeId(null);
      } catch (error) {
        console.error('[flow-editor] failed to load workflow:', error);
      }
    };
    reader.readAsText(file);
  };

  const updateSelectedLlmConfig = (key: 'prompt' | 'model', value: string) => {
    if (!selectedNodeId) return;
    const nextNodes = nodesRef.current.map((node) =>
      node.id === selectedNodeId
        ? {
            ...node,
            data: {
              ...node.data,
              config: {
                ...(node.data.config ?? {}),
                [key]: value,
              },
            },
          }
        : node,
    );
    commitNodes(nextNodes);
  };

  const canvasClassName = useMemo(
    () => 'h-[62vh] w-full rounded-xl border border-slate-200 bg-slate-50',
    [],
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => addNode('llm')}
          className="rounded border border-slate-300 px-3 py-1 text-xs"
        >
          + 大模型
        </button>
        <button
          type="button"
          onClick={() => addNode('tool')}
          className="rounded border border-slate-300 px-3 py-1 text-xs"
        >
          + 工具
        </button>
        <button
          type="button"
          onClick={() => addNode('condition')}
          className="rounded border border-slate-300 px-3 py-1 text-xs"
        >
          + 条件
        </button>
        <button
          type="button"
          onClick={deleteSelectedNode}
          disabled={!selectedNodeId}
          className="rounded border border-rose-300 px-3 py-1 text-xs text-rose-700 disabled:opacity-50"
        >
          删除选中节点
        </button>
        <button
          type="button"
          onClick={saveFlowToFile}
          className="rounded border border-slate-300 px-3 py-1 text-xs"
        >
          保存 JSON
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="rounded border border-slate-300 px-3 py-1 text-xs"
        >
          加载 JSON
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) loadFlowFromFile(file);
            event.currentTarget.value = '';
          }}
        />
      </div>

      {selectedNode?.type === 'llm' ? (
        <div className="mb-3 grid grid-cols-1 gap-2 rounded border border-sky-200 bg-sky-50 p-3 text-xs md:grid-cols-2">
          <label className="flex flex-col gap-1">
            提示词
            <input
              value={String(selectedNode.data.config?.prompt ?? '')}
              onChange={(event) =>
                updateSelectedLlmConfig('prompt', event.target.value)
              }
              className="rounded border border-slate-300 px-2 py-1 text-xs"
            />
          </label>
          <label className="flex flex-col gap-1">
            模型名
            <input
              value={String(selectedNode.data.config?.model ?? '')}
              onChange={(event) => updateSelectedLlmConfig('model', event.target.value)}
              className="rounded border border-slate-300 px-2 py-1 text-xs"
            />
          </label>
        </div>
      ) : null}

      <div className={canvasClassName}>
        <ReactFlow
          nodes={displayNodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onSelectionChange={({ nodes: selectedNodes }) =>
            setSelectedNodeId((prev) => {
              const next = selectedNodes[0]?.id ?? null;
              return prev === next ? prev : next;
            })
          }
          fitView
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>
    </section>
  );
}
