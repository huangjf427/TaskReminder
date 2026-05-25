import { contextBridge, ipcRenderer } from 'electron';

interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  dueDate: string | null;
  completed: boolean;
  createdAt: string;
}

contextBridge.exposeInMainWorld('electronAPI', {
  getTasks: (): Promise<Task[]> => ipcRenderer.invoke('get-tasks'),
  saveTasks: (tasks: Task[]): Promise<boolean> => ipcRenderer.invoke('save-tasks', tasks),
  getTimeUntilReminder: (): Promise<number> => ipcRenderer.invoke('get-time-until-reminder'),
  onReminderTriggered: (callback: () => void): void => {
    ipcRenderer.on('reminder-triggered', callback);
  },
  removeReminderListener: (): void => {
    ipcRenderer.removeAllListeners('reminder-triggered');
  },
});
