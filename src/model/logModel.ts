import { LogEntry, LogType } from '../types';

let logs: LogEntry[] = [];
let storeProvider: (() => any) | null = null;

export function setStoreProvider(provider: () => any): void {
  storeProvider = provider;
}

function getStore(): any | null {
  return storeProvider ? storeProvider() : null;
}

function persistLogs(): void {
  const store = getStore();
  if (store) {
    store.set('logs', logs);
  }
}

function loadLogsFromStore(): void {
  const store = getStore();
  if (store) {
    const stored = store.get('logs');
    if (Array.isArray(stored)) {
      logs = stored;
    }
  }
}

export function initLogs(): void {
  loadLogsFromStore();
}

export function addLog(type: LogType, message: string, taskId?: string, taskTitle?: string, isSystemLog: boolean = false): LogEntry {
  const logEntry: LogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type,
    message,
    taskId,
    taskTitle,
    timestamp: new Date().toISOString(),
    isSystemLog
  };
  logs.push(logEntry);
  persistLogs();
  return logEntry;
}

export function getLogs(): LogEntry[] {
  return [...logs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function getLogsByTaskId(taskId: string): LogEntry[] {
  return logs.filter(log => log.taskId === taskId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function getLogsByType(type: LogType): LogEntry[] {
  return logs.filter(log => log.type === type)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function truncateLogs(keepRecentCount: number = 1000): { removedCount: number; keptCount: number } {
  const systemLogs = logs.filter(log => log.isSystemLog);
  const userLogs = logs.filter(log => !log.isSystemLog);
  
  const sortedUserLogs = [...userLogs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  const keptUserLogs = sortedUserLogs.slice(0, keepRecentCount);
  
  const removedCount = userLogs.length - keptUserLogs.length;
  logs = [...systemLogs, ...keptUserLogs];
  
  addLog('log_truncate', `日志已截断，保留最近 ${keepRecentCount} 条用户日志，删除 ${removedCount} 条`, undefined, undefined, true);
  
  return { removedCount, keptCount: logs.length };
}

export function getLogCount(): number {
  return logs.length;
}

export function getSystemLogCount(): number {
  return logs.filter(log => log.isSystemLog).length;
}

export function getLogTypeLabel(type: LogType): string {
  const labels: Record<LogType, string> = {
    task_create: '任务创建',
    task_edit: '任务编辑',
    task_delete: '任务删除',
    task_complete: '任务完成',
    task_remind: '任务提醒',
    auto_task_start: '自动任务开始',
    auto_task_end: '自动任务结束',
    auto_task_output: '自动任务输出',
    log_view: '日志查看',
    log_truncate: '日志截断'
  };
  return labels[type] || type;
}

export function getLogTypeColor(type: LogType): string {
  const colors: Record<LogType, string> = {
    task_create: '#22c55e',
    task_edit: '#3b82f6',
    task_delete: '#ef4444',
    task_complete: '#84cc16',
    task_remind: '#f59e0b',
    auto_task_start: '#06b6d4',
    auto_task_end: '#8b5cf6',
    auto_task_output: '#6b7280',
    log_view: '#ec4899',
    log_truncate: '#dc2626'
  };
  return colors[type] || '#6b7280';
}
