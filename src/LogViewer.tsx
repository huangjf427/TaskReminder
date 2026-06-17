import { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Paper, 
  Chip, 
  Button, 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions,
  TextField,
  CircularProgress,
  Tooltip,
  IconButton
} from '@mui/material';
import RefreshCwIcon from '@mui/icons-material/Refresh';
import Trash2Icon from '@mui/icons-material/Delete';
import { LogEntry, LogType } from './types';
import { 
  getLogTypeLabel,
  getLogTypeColor,
  addLog
} from './model/logModel';

interface LogViewerProps {
  logs: LogEntry[];
  onRefresh: () => void;
}

export default function LogViewer({ logs, onRefresh }: LogViewerProps) {
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<LogType | 'all'>('all');
  const [searchText, setSearchText] = useState('');
  const [showTruncateDialog, setShowTruncateDialog] = useState(false);
  const [truncateCount, setTruncateCount] = useState(1000);
  const [logCount, setLogCount] = useState(0);
  const [systemLogCount, setSystemLogCount] = useState(0);

  const refreshView = async () => {
    setLoading(true);
    try {
      const counts = await window.electronAPI.getLogCounts();
      setLogCount(counts.total);
      setSystemLogCount(counts.system);
    } catch {
      setLogCount(0);
      setSystemLogCount(0);
    }
    onRefresh();
    setLoading(false);
  };

  useEffect(() => {
    addLog('log_view', '查看日志列表', undefined, undefined, true);
    refreshView();
  }, []);

  const handleTruncate = async () => {
    try {
      await window.electronAPI.truncateLogs(truncateCount);
      refreshView();
    } catch (error) {
      console.error('截断日志失败:', error);
    }
    setShowTruncateDialog(false);
  };

  const handleFilterChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setFilterType(event.target.value as LogType | 'all');
  };

  const filteredLogs = logs.filter(log => {
    const matchesType = filterType === 'all' || log.type === filterType;
    const matchesSearch = searchText === '' || 
      log.message.toLowerCase().includes(searchText.toLowerCase()) ||
      log.taskTitle?.toLowerCase().includes(searchText.toLowerCase());
    return matchesType && matchesSearch;
  });

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const logTypes: (LogType | 'all')[] = ['all', 'task_create', 'task_edit', 'task_delete', 'task_complete', 'task_remind', 'auto_task_start', 'auto_task_end', 'auto_task_output', 'log_view', 'log_truncate'];

  return (
    <Box sx={{ p: 3, maxHeight: 'calc(100vh - 64px)', overflow: 'auto' }}>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" component="h2" sx={{ mb: 1 }}>
            日志查看
          </Typography>
          <Typography variant="body2" color="text.secondary">
            共 {logCount} 条日志（系统日志 {systemLogCount} 条）
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <IconButton onClick={refreshView} color="primary" title="刷新日志">
            <RefreshCwIcon />
          </IconButton>
          <Button
            variant="contained"
            color="error"
            startIcon={<Trash2Icon />}
            onClick={() => setShowTruncateDialog(true)}
          >
            截断日志
          </Button>
        </Box>
      </Box>

      <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          label="搜索日志"
          variant="outlined"
          size="small"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          sx={{ width: 250 }}
        />
        <Box sx={{ minWidth: 180 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            日志类型筛选
          </Typography>
          <select
            value={filterType}
            onChange={handleFilterChange}
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #e0e0e0',
              fontSize: '14px'
            }}
          >
            {logTypes.map(type => (
              <option key={type} value={type}>
                {type === 'all' ? '全部' : getLogTypeLabel(type)}
              </option>
            ))}
          </select>
        </Box>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
          <CircularProgress />
        </Box>
      ) : filteredLogs.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 10 }}>
          <Typography variant="h6" color="text.secondary">
            暂无日志记录
          </Typography>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {filteredLogs.map(log => (
            <Paper
              key={log.id}
              sx={{ 
                p: 3, 
                position: 'relative',
                borderLeft: `3px solid ${getLogTypeColor(log.type)}`,
                backgroundColor: log.isSystemLog ? '#fafafa' : '#ffffff'
              }}
            >
              {log.isSystemLog && (
                <Chip
                  label="系统日志"
                  size="small"
                  sx={{ 
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    backgroundColor: '#fecaca',
                    color: '#991b1b'
                  }}
                />
              )}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                <Chip
                  label={getLogTypeLabel(log.type)}
                  size="small"
                  sx={{ backgroundColor: getLogTypeColor(log.type) + '20', color: getLogTypeColor(log.type) }}
                />
                {log.taskTitle && (
                  <Tooltip title={`任务ID: ${log.taskId}`}>
                    <Chip label={log.taskTitle} size="small" variant="outlined" />
                  </Tooltip>
                )}
              </Box>
              <Typography variant="body1" sx={{ mb: 1 }}>
                {log.message}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {formatTimestamp(log.timestamp)}
              </Typography>
            </Paper>
          ))}
        </Box>
      )}

      <Dialog open={showTruncateDialog} onClose={() => setShowTruncateDialog(false)}>
        <DialogTitle>截断日志</DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 2 }}>
            日志截断将保留指定数量的最新用户日志，系统日志（日志查看/截断操作）不会被删除。
          </Typography>
          <TextField
            label="保留日志数量"
            type="number"
            value={truncateCount}
            onChange={(e) => setTruncateCount(Math.max(100, parseInt(e.target.value) || 1000))}
            fullWidth
            sx={{ mb: 2 }}
          />
          <Typography variant="body2" color="text.secondary">
            当前日志总数: {logCount}（系统日志 {systemLogCount} 条不会被删除）
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowTruncateDialog(false)}>取消</Button>
          <Button onClick={handleTruncate} color="error">确认截断</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
