export type Priority = 'low' | 'medium' | 'high';
export type ReminderFrequency = 'daily' | 'weekly' | 'monthly';

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  reminderFrequency: ReminderFrequency;
  reminderStartDate: string; // ISO date string
  dueDate: string | null; // ISO date string, optional
  completed: boolean;
  createdAt: string;
}
