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

contextBridge.exposeInMainWorld('electronAPI', {
  getTasks: (): Promise<Task[]> => ipcRenderer.invoke('get-tasks'),
  saveTasks: (tasks: Task[]): Promise<boolean> => ipcRenderer.invoke('save-tasks', tasks),
  onReminderTriggered: (callback: (event: IpcRendererEvent, task: Task) => void): void => {
    ipcRenderer.on('reminder-triggered', callback);
  },
  removeReminderListener: (): void => {
    ipcRenderer.removeAllListeners('reminder-triggered');
  },
});
