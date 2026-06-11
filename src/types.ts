export type Priority = 'low' | 'medium' | 'high';
export type ReminderFrequency = 'daily' | 'weekly' | 'monthly';
export type TaskType = 'manual' | 'auto';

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
  type?: TaskType; // 任务类型
}

export interface AutoTask {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  executionFrequency: ReminderFrequency; // 执行频率
  executionTime: string; // 执行时间，格式 HH:mm
  startDate: string; // 开始执行日期
  endDate: string | null; // 结束执行日期，可选
  script: string; // 要执行的脚本
  scriptType: 'powershell' | 'batch' | 'node'; // 脚本类型
  enabled: boolean; // 是否启用
  lastExecuted: string | null; // 最后执行时间
  nextExecution: string | null; // 下次执行时间
  createdAt: string;
}
