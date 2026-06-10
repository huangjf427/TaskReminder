export type Priority = 'low' | 'medium' | 'high';
export type ReminderFrequency = 'daily' | 'weekly' | 'monthly';

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  reminderFrequency: ReminderFrequency;
  reminderStartDate: string;
  dueDate: string | null;
  completed: boolean;
  createdAt: string;
}

export interface TaskModel {
  getAllTasks(): Task[];
  getTaskById(id: string): Task | undefined;
  addTask(task: Omit<Task, 'id' | 'createdAt'>): Task;
  updateTask(id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>): Task | null;
  deleteTask(id: string): boolean;
  toggleTaskComplete(id: string): Task | null;
  getTasksByStatus(status: 'all' | 'active' | 'completed' | 'expired'): Task[];
  getPendingReminders(): Task[];
}

export class TaskStoreModel implements TaskModel {
  private tasks: Task[];
  private storageKey: string;

  constructor(storageKey: string = 'tasks') {
    this.storageKey = storageKey;
    this.tasks = this.loadTasks();
  }

  private loadTasks(): Task[] {
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  private saveTasks(): void {
    localStorage.setItem(this.storageKey, JSON.stringify(this.tasks));
  }

  getAllTasks(): Task[] {
    return [...this.tasks];
  }

  getTaskById(id: string): Task | undefined {
    return this.tasks.find(t => t.id === id);
  }

  addTask(task: Omit<Task, 'id' | 'createdAt'>): Task {
    const newTask: Task = {
      ...task,
      id: this.generateId(),
      createdAt: new Date().toISOString()
    };
    this.tasks.push(newTask);
    this.saveTasks();
    return newTask;
  }

  updateTask(id: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>): Task | null {
    const index = this.tasks.findIndex(t => t.id === id);
    if (index === -1) return null;

    this.tasks[index] = { ...this.tasks[index], ...updates };
    this.saveTasks();
    return this.tasks[index];
  }

  deleteTask(id: string): boolean {
    const initialLength = this.tasks.length;
    this.tasks = this.tasks.filter(t => t.id !== id);
    if (this.tasks.length !== initialLength) {
      this.saveTasks();
      return true;
    }
    return false;
  }

  toggleTaskComplete(id: string): Task | null {
    const task = this.getTaskById(id);
    if (!task) return null;
    return this.updateTask(id, { completed: !task.completed });
  }

  getTasksByStatus(status: 'all' | 'active' | 'completed' | 'expired'): Task[] {
    const now = new Date();
    return this.tasks.filter(task => {
      const dueDate = task.dueDate ? new Date(task.dueDate) : null;
      const isExpired = dueDate && dueDate < now && !task.completed;

      switch (status) {
        case 'active':
          return !task.completed && !isExpired;
        case 'completed':
          return task.completed;
        case 'expired':
          return isExpired;
        default:
          return true;
      }
    });
  }

  getPendingReminders(): Task[] {
    const now = new Date();
    return this.tasks.filter(task => {
      if (task.completed) return false;

      const startDate = new Date(task.reminderStartDate);
      if (startDate > now) return false;

      if (task.dueDate) {
        const due = new Date(task.dueDate);
        if (due < now) return false;
      }

      return this.shouldRemind(task, now);
    });
  }

  shouldRemind(task: Task, now: Date): boolean {
    const startDate = new Date(task.reminderStartDate);
    
    switch (task.reminderFrequency) {
      case 'daily':
        return now >= startDate;
      case 'weekly':
        const daysDiff = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        return daysDiff >= 0 && daysDiff % 7 === 0;
      case 'monthly':
        if (now.getFullYear() < startDate.getFullYear()) return false;
        if (now.getFullYear() === startDate.getFullYear()) {
          if (now.getMonth() < startDate.getMonth()) return false;
          if (now.getMonth() === startDate.getMonth()) {
            return now.getDate() >= startDate.getDate();
          }
        }
        const monthsDiff = (now.getFullYear() - startDate.getFullYear()) * 12 + 
                          (now.getMonth() - startDate.getMonth());
        return monthsDiff >= 1 || (monthsDiff === 0 && now.getDate() >= startDate.getDate());
      default:
        return false;
    }
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}