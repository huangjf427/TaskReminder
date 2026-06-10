import { Task, ReminderFrequency } from './taskModel';

export interface ReminderConfig {
  checkInterval: number;
  defaultReminderTime: string;
}

export class ReminderModel {
  private tasks: Task[];
  private checkInterval: number;
  private defaultReminderTime: string;
  private reminderCallback: ((task: Task) => void) | null;
  private intervalId: ReturnType<typeof setInterval> | null;

  constructor(config: ReminderConfig = { checkInterval: 60000, defaultReminderTime: '09:00' }) {
    this.tasks = [];
    this.checkInterval = config.checkInterval;
    this.defaultReminderTime = config.defaultReminderTime;
    this.reminderCallback = null;
    this.intervalId = null;
  }

  setTasks(tasks: Task[]): void {
    this.tasks = tasks;
  }

  setReminderCallback(callback: (task: Task) => void): void {
    this.reminderCallback = callback;
  }

  start(): void {
    if (this.intervalId) {
      this.stop();
    }
    
    this.intervalId = setInterval(() => {
      this.checkReminders();
    }, this.checkInterval);
    
    this.checkReminders();
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  checkReminders(): void {
    const now = new Date();
    
    for (const task of this.tasks) {
      if (this.shouldTriggerReminder(task, now)) {
        this.triggerReminder(task);
      }
    }
  }

  shouldTriggerReminder(task: Task, now: Date): boolean {
    if (task.completed) return false;

    const startDate = new Date(task.reminderStartDate);
    if (startDate > now) return false;

    if (task.dueDate) {
      const dueDate = new Date(task.dueDate);
      if (dueDate < now) return false;
    }

    const [hours, minutes] = this.defaultReminderTime.split(':').map(Number);
    const reminderTime = new Date(now);
    reminderTime.setHours(hours, minutes, 0, 0);

    const timeDiff = Math.abs(now.getTime() - reminderTime.getTime());
    const withinWindow = timeDiff < this.checkInterval;

    if (!withinWindow) return false;

    return this.isReminderDay(task, now);
  }

  isReminderDay(task: Task, now: Date): boolean {
    const startDate = new Date(task.reminderStartDate);

    switch (task.reminderFrequency) {
      case 'daily':
        return now >= startDate;

      case 'weekly':
        const daysBetween = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        return daysBetween >= 0 && daysBetween % 7 === 0;

      case 'monthly':
        if (now.getFullYear() < startDate.getFullYear()) return false;
        
        const targetDay = startDate.getDate();
        const currentDay = now.getDate();
        
        if (now.getFullYear() === startDate.getFullYear()) {
          if (now.getMonth() < startDate.getMonth()) return false;
          if (now.getMonth() === startDate.getMonth()) {
            return currentDay >= targetDay;
          }
        }
        
        const monthsElapsed = (now.getFullYear() - startDate.getFullYear()) * 12 + 
                             (now.getMonth() - startDate.getMonth());
        
        if (monthsElapsed === 0) {
          return currentDay >= targetDay;
        }
        
        return currentDay >= targetDay;

      default:
        return false;
    }
  }

  private triggerReminder(task: Task): void {
    if (this.reminderCallback) {
      this.reminderCallback(task);
    }
  }

  calculateNextReminder(task: Task): Date | null {
    if (task.completed) return null;

    const now = new Date();
    const startDate = new Date(task.reminderStartDate);

    if (startDate > now) {
      return startDate;
    }

    if (task.dueDate) {
      const dueDate = new Date(task.dueDate);
      if (dueDate < now) return null;
    }

    const [hours, minutes] = this.defaultReminderTime.split(':').map(Number);
    
    let nextDate = new Date(now);
    nextDate.setHours(hours, minutes, 0, 0);

    if (nextDate <= now) {
      nextDate = this.addPeriod(task.reminderFrequency, nextDate);
    }

    return nextDate;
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
}