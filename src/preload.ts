import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';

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
  lastReminderDate?: string;
}

interface AutoTask {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
  frequency: 'once' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'cron';
  executeAt: string | null;
  executionTime: string;
  weekDays: number[];
  monthDay: number;
  cronExpression: string | null;
  startDate: string;
  endDate: string | null;
  actionType: 'notify' | 'execute' | 'both';
  notifyMessage: string;
  command: string;
  lastExecutedAt: string | null;
  createdAt: string;
}

interface AppLog {
  id: string;
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'success';
  category: 'task' | 'autoTask' | 'system' | 'reminder';
  message: string;
  detail: string;
  relatedId: string | null;
}

contextBridge.exposeInMainWorld('electronAPI', {
  // 普通任务
  getTasks: (): Promise<Task[]> => ipcRenderer.invoke('get-tasks'),
  saveTasks: (tasks: Task[]): Promise<boolean> => ipcRenderer.invoke('save-tasks', tasks),
  onReminderTriggered: (callback: (event: IpcRendererEvent, task: Task) => void): void => {
    ipcRenderer.on('reminder-triggered', callback);
  },
  removeReminderListener: (): void => {
    ipcRenderer.removeAllListeners('reminder-triggered');
  },
  // 自动任务
  getAutoTasks: (): Promise<AutoTask[]> => ipcRenderer.invoke('get-auto-tasks'),
  saveAutoTasks: (autoTasks: AutoTask[]): Promise<boolean> => ipcRenderer.invoke('save-auto-tasks', autoTasks),
  toggleAutoTask: (taskId: string): Promise<AutoTask | null> => ipcRenderer.invoke('toggle-auto-task', taskId),
  onAutoTaskTriggered: (callback: (event: IpcRendererEvent, task: AutoTask) => void): void => {
    ipcRenderer.on('auto-task-triggered', callback);
  },
  removeAutoTaskListener: (): void => {
    ipcRenderer.removeAllListeners('auto-task-triggered');
  },
  // 日志
  getLogs: (): Promise<AppLog[]> => ipcRenderer.invoke('get-logs'),
  clearLogs: (): Promise<boolean> => ipcRenderer.invoke('clear-logs'),
  clearLogsByCategory: (category: string): Promise<boolean> => ipcRenderer.invoke('clear-logs-by-category', category),
  searchLogs: (keyword: string): Promise<AppLog[]> => ipcRenderer.invoke('search-logs', keyword),
  onLogAdded: (callback: (event: IpcRendererEvent, log: AppLog) => void): void => {
    ipcRenderer.on('log-added', callback);
  },
  onLogsCleared: (callback: (event: IpcRendererEvent) => void): void => {
    ipcRenderer.on('logs-cleared', callback);
  },
  removeLogListeners: (): void => {
    ipcRenderer.removeAllListeners('log-added');
    ipcRenderer.removeAllListeners('logs-cleared');
  },
});
