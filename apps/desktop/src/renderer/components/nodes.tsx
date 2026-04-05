import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import type { NodeData, WorkflowNode } from '../../types/nodes';

function BaseNode({
  data,
  toneClass,
  showTarget = true,
  showSource = true,
}: {
  data: NodeData;
  toneClass: string;
  showTarget?: boolean;
  showSource?: boolean;
}) {
  return (
    <div
      className={`min-w-[180px] rounded-xl border bg-white p-3 shadow ${toneClass} ${
        data.active ? 'ring-2 ring-offset-2 ring-sky-400' : ''
      }`}
    >
      {showTarget ? <Handle type="target" position={Position.Top} /> : null}
      <div className="text-sm font-semibold">{data.label}</div>
      {data.description ? (
        <div className="mt-1 text-xs text-slate-500">{data.description}</div>
      ) : null}
      {showSource ? <Handle type="source" position={Position.Bottom} /> : null}
    </div>
  );
}

export function StartNode({ data }: NodeProps<WorkflowNode>) {
  return (
    <BaseNode
      data={data as NodeData}
      toneClass="border-emerald-300"
      showTarget={false}
    />
  );
}

export function LLMNode({ data }: NodeProps<WorkflowNode>) {
  return <BaseNode data={data as NodeData} toneClass="border-sky-300" />;
}

export function ToolNode({ data }: NodeProps<WorkflowNode>) {
  return <BaseNode data={data as NodeData} toneClass="border-amber-300" />;
}

export function ConditionNode({ data }: NodeProps<WorkflowNode>) {
  return <BaseNode data={data as NodeData} toneClass="border-violet-300" />;
}

export function EndNode({ data }: NodeProps<WorkflowNode>) {
  return (
    <BaseNode
      data={data as NodeData}
      toneClass="border-rose-300"
      showSource={false}
    />
  );
}
