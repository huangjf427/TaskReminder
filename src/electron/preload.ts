import { contextBridge, ipcRenderer } from 'electron';

interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  reminderFrequency: 'daily' | 'weekly' | 'monthly';
  reminderStartDate: string;
  dueDate: string | null;
  completed: boolean;
  createdAt: string;
  type?: 'manual' | 'auto';
}

interface AutoTask {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  executionFrequency: 'daily' | 'weekly' | 'monthly';
  executionTime: string; // HH:mm
  startDate: string;
  endDate: string | null;
  script: string;
  scriptType: 'powershell' | 'batch' | 'node';
  enabled: boolean;
  lastExecuted: string | null;
  nextExecution: string | null;
  createdAt: string;
}

contextBridge.exposeInMainWorld('electronAPI', {
  // 手动任务 API
  getTasks: (): Promise<Task[]> => ipcRenderer.invoke('get-tasks'),
  saveTasks: (tasks: Task[]): Promise<boolean> => ipcRenderer.invoke('save-tasks', tasks),
  
  // 自动任务 API
  getAutoTasks: (): Promise<AutoTask[]> => ipcRenderer.invoke('get-auto-tasks'),
  saveAutoTasks: (autoTasks: AutoTask[]): Promise<boolean> => ipcRenderer.invoke('save-auto-tasks', autoTasks),
  executeAutoTask: (autoTask: AutoTask): Promise<boolean> => ipcRenderer.invoke('execute-auto-task', autoTask),
  getAutoTaskExecutionHistory: (taskId: string): Promise<any[]> => ipcRenderer.invoke('get-auto-task-execution-history', taskId),
  
  // 事件监听
  onReminderTriggered: (callback: (event: any, task: Task) => void): void => {
    ipcRenderer.on('reminder-triggered', callback);
  },
  onAutoTaskExecuted: (callback: (event: any, data: { taskId: string; result: any }) => void): void => {
    ipcRenderer.on('auto-task-executed', callback);
  },
  removeReminderListener: (): void => {
    ipcRenderer.removeAllListeners('reminder-triggered');
  },
  removeAutoTaskListener: (): void => {
    ipcRenderer.removeAllListeners('auto-task-executed');
  },
});