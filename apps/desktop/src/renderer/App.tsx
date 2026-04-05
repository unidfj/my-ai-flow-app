import { useCallback, useMemo, useState } from 'react';
import { FlowEditor } from './components/FlowEditor';
import { DecathlonBikeAssistant } from './components/DecathlonBikeAssistant';
import { exportToLangGraph } from '../utils/export-graph';
import type { ExecuteResult, WorkflowEdge, WorkflowNode } from '../types/nodes';

const EXECUTE_TIMEOUT_MS = 90_000;
const HIGHLIGHT_INTERVAL_MS = 500;

function App() {
  const hasDesktopApi =
    typeof window !== 'undefined' && Boolean(window.miaomiaoAPI);
  const [nodes, setNodes] = useState<WorkflowNode[]>([]);
  const [edges, setEdges] = useState<WorkflowEdge[]>([]);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExecuteResult | null>(null);
  const [highlightNodeIds, setHighlightNodeIds] = useState<string[]>([]);
  const [statusText, setStatusText] = useState(
    hasDesktopApi ? '空闲' : '浏览器预览模式（IPC 不可用）',
  );

  const handleGraphChange = useCallback(
    (nextNodes: WorkflowNode[], nextEdges: WorkflowEdge[]) => {
      setNodes((prev) => (prev === nextNodes ? prev : nextNodes));
      setEdges((prev) => (prev === nextEdges ? prev : nextEdges));
    },
    [],
  );

  const workflowData = useMemo(() => exportToLangGraph(nodes, edges), [nodes, edges]);

  const playTraceHighlight = useCallback(async (trace: string[]) => {
    for (const nodeId of trace) {
      setHighlightNodeIds([nodeId]);
      await new Promise((resolve) => {
        setTimeout(resolve, HIGHLIGHT_INTERVAL_MS);
      });
    }
    setHighlightNodeIds([]);
  }, []);

  const handleExecute = async () => {
    setRunning(true);
    setHighlightNodeIds([]);
    setStatusText('执行中...');
    try {
      if (!window.miaomiaoAPI) {
        throw new Error(
          '渲染进程中未检测到 miaomiaoAPI。请在 Electron 窗口中运行，不要在浏览器标签页中执行。',
        );
      }

      window.miaomiaoAPI.sayHello();
      const executeResult = (await Promise.race([
        window.miaomiaoAPI.executeWorkflow(workflowData),
        new Promise<ExecuteResult>((_resolve, reject) => {
          setTimeout(() => {
            reject(
              new Error(`工作流执行超时（${EXECUTE_TIMEOUT_MS / 1000} 秒）。`),
            );
          }, EXECUTE_TIMEOUT_MS);
        }),
      ])) as ExecuteResult;

      setResult(executeResult);
      setStatusText(executeResult.success ? '完成' : '失败');
      if (executeResult.success && executeResult.result?.trace?.length) {
        void playTraceHighlight(executeResult.result.trace);
      }
    } catch (error) {
      const err = error as Error;
      setResult({
        success: false,
        error: err.message,
        stack: err.stack,
      });
      setStatusText('失败');
    } finally {
      setRunning(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-900">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        <header className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h1 className="text-2xl font-bold">AI 工作流 + 门店单车推荐</h1>
          <p className="mt-1 text-sm text-slate-500">
            Electron + React + XYFlow + LangChain/LangGraph
          </p>
        </header>

        <DecathlonBikeAssistant />

        <FlowEditor
          onGraphChange={handleGraphChange}
          highlightNodeIds={highlightNodeIds}
        />

        <section className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <button
            type="button"
            onClick={handleExecute}
            disabled={running || !hasDesktopApi}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {running
              ? '执行中...'
              : hasDesktopApi
                ? '执行工作流'
                : '请在 Electron 中打开'}
          </button>
          <div className="text-xs text-slate-500">
            节点：{workflowData.nodes.length} / 连线：{workflowData.edges.length}
          </div>
          <div className="text-xs text-slate-500">状态：{statusText}</div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-2 text-sm font-semibold">执行结果</h2>
          <pre className="max-h-80 overflow-auto rounded bg-slate-900 p-3 text-xs text-slate-100">
            {JSON.stringify(result ?? { message: '尚未执行' }, null, 2)}
          </pre>
        </section>
      </div>
    </main>
  );
}

export default App;
