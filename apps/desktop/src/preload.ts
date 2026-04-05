import { contextBridge, ipcRenderer } from 'electron';
import type { WorkflowData } from './types/nodes';

contextBridge.exposeInMainWorld('miaomiaoAPI', {
  sayHello: () => ipcRenderer.send('say-hello'),
  executeWorkflow: (workflowData: WorkflowData) =>
    ipcRenderer.invoke('execute-workflow', workflowData),
});
