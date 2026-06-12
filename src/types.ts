export type Priority = 'low' | 'medium' | 'high';
export type ReminderFrequency = 'daily' | 'weekly' | 'monthly';
export type TaskType = 'manual' | 'auto';
export type LogType = 'task_create' | 'task_edit' | 'task_delete' | 'task_complete' | 'task_remind' | 'auto_task_start' | 'auto_task_end' | 'auto_task_output' | 'log_view' | 'log_truncate';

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

export interface LogEntry {
  id: string;
  type: LogType;
  message: string;
  taskId?: string;
  taskTitle?: string;
  timestamp: string;
  isSystemLog: boolean; // 系统日志（日志查看/截断操作）不可删除
}
