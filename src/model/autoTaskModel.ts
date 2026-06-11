import { AutoTask, ReminderFrequency } from '../types';

export interface AutoTaskModel {
  getAllAutoTasks(): AutoTask[];
  getAutoTaskById(id: string): AutoTask | undefined;
  addAutoTask(task: Omit<AutoTask, 'id' | 'createdAt' | 'lastExecuted' | 'nextExecution'>): AutoTask;
  updateAutoTask(id: string, updates: Partial<Omit<AutoTask, 'id' | 'createdAt'>>): AutoTask | null;
  deleteAutoTask(id: string): boolean;
  toggleAutoTaskEnabled(id: string): AutoTask | null;
  getEnabledAutoTasks(): AutoTask[];
  getPendingExecutionTasks(): AutoTask[];
  updateLastExecution(id: string, timestamp: string): AutoTask | null;
  calculateNextExecution(task: AutoTask): string | null;
}

export class AutoTaskStoreModel implements AutoTaskModel {
  private autoTasks: AutoTask[];
  private storageKey: string;

  constructor(storageKey: string = 'autoTasks') {
    this.storageKey = storageKey;
    this.autoTasks = this.loadAutoTasks();
  }

  private loadAutoTasks(): AutoTask[] {
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  private saveAutoTasks(): void {
    localStorage.setItem(this.storageKey, JSON.stringify(this.autoTasks));
  }

  getAllAutoTasks(): AutoTask[] {
    return [...this.autoTasks];
  }

  getAutoTaskById(id: string): AutoTask | undefined {
    return this.autoTasks.find(t => t.id === id);
  }

  addAutoTask(task: Omit<AutoTask, 'id' | 'createdAt' | 'lastExecuted' | 'nextExecution'>): AutoTask {
    const newTask: AutoTask = {
      ...task,
      id: this.generateId(),
      createdAt: new Date().toISOString(),
      lastExecuted: null,
      nextExecution: this.calculateNextExecutionForNewTask(task)
    };
    this.autoTasks.push(newTask);
    this.saveAutoTasks();
    return newTask;
  }

  updateAutoTask(id: string, updates: Partial<Omit<AutoTask, 'id' | 'createdAt'>>): AutoTask | null {
    const index = this.autoTasks.findIndex(t => t.id === id);
    if (index === -1) return null;

    this.autoTasks[index] = { ...this.autoTasks[index], ...updates };
    
    // 如果更新了执行频率或开始日期，重新计算下次执行时间
    if (updates.executionFrequency || updates.startDate) {
      this.autoTasks[index].nextExecution = this.calculateNextExecution(this.autoTasks[index]);
    }
    
    this.saveAutoTasks();
    return this.autoTasks[index];
  }

  deleteAutoTask(id: string): boolean {
    const initialLength = this.autoTasks.length;
    this.autoTasks = this.autoTasks.filter(t => t.id !== id);
    if (this.autoTasks.length !== initialLength) {
      this.saveAutoTasks();
      return true;
    }
    return false;
  }

  toggleAutoTaskEnabled(id: string): AutoTask | null {
    const task = this.getAutoTaskById(id);
    if (!task) return null;
    return this.updateAutoTask(id, { enabled: !task.enabled });
  }

  getEnabledAutoTasks(): AutoTask[] {
    return this.autoTasks.filter(t => t.enabled);
  }

  getPendingExecutionTasks(): AutoTask[] {
    const now = new Date();
    return this.autoTasks.filter(task => {
      if (!task.enabled) return false;
      if (!task.nextExecution) return false;

      const nextExec = new Date(task.nextExecution);
      return nextExec <= now;
    });
  }

  updateLastExecution(id: string, timestamp: string): AutoTask | null {
    const task = this.getAutoTaskById(id);
    if (!task) return null;

    const nextExecution = this.calculateNextExecution(task);
    return this.updateAutoTask(id, {
      lastExecuted: timestamp,
      nextExecution
    });
  }

  calculateNextExecution(task: AutoTask): string | null {
    if (!task.enabled) return null;

    const now = new Date();
    const startDate = new Date(task.startDate);
    const [hours, minutes] = (task.executionTime || '09:00').split(':').map(Number);

    const firstExec = new Date(startDate);
    firstExec.setHours(hours, minutes, 0, 0);

    if (firstExec > now) {
      return firstExec.toISOString();
    }

    if (task.endDate) {
      const endDate = new Date(task.endDate);
      endDate.setHours(23, 59, 59, 999);
      if (endDate < now) return null;
    }

    const lastExecuted = task.lastExecuted ? new Date(task.lastExecuted) : startDate;
    const nextDate = new Date(lastExecuted);
    nextDate.setHours(hours, minutes, 0, 0);

    if (nextDate <= lastExecuted) {
      const advanced = this.addPeriod(task.executionFrequency, nextDate);
      nextDate.setTime(advanced.getTime());
    }

    if (task.endDate) {
      const endDate = new Date(task.endDate);
      endDate.setHours(23, 59, 59, 999);
      if (nextDate > endDate) return null;
    }

    return nextDate.toISOString();
  }

  private calculateNextExecutionForNewTask(task: Omit<AutoTask, 'id' | 'createdAt' | 'lastExecuted' | 'nextExecution'>): string | null {
    if (!task.enabled) return null;

    const now = new Date();
    const startDate = new Date(task.startDate);
    const [hours, minutes] = (task.executionTime || '09:00').split(':').map(Number);

    const firstExec = new Date(startDate);
    firstExec.setHours(hours, minutes, 0, 0);

    if (firstExec > now) {
      return firstExec.toISOString();
    }

    const nextDate = new Date(now);
    nextDate.setHours(hours, minutes, 0, 0);

    if (nextDate <= now) {
      const advanced = this.addPeriod(task.executionFrequency, nextDate);
      return advanced.toISOString();
    }

    return nextDate.toISOString();
  }

  private addPeriod(frequency: ReminderFrequency, date: Date): Date {
    const result = new Date(date);
    
    switch (frequency) {
      case 'daily':
        result.setDate(result.getDate() + 1);
        break;
      case 'weekly':
        result.setDate(result.getDate() + 7);
        break;
      case 'monthly':
        result.setMonth(result.getMonth() + 1);
        break;
    }
    
    return result;
  }

  private generateId(): string {
    return `auto-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}