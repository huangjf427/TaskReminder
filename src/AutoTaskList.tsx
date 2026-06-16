import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  IconButton,
  Chip,
  Switch,
  FormControlLabel,
  Grid,
  Divider,
  Tooltip
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import ScheduleIcon from '@mui/icons-material/Schedule';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { AutoTask } from './types';

interface AutoTaskListProps {
  autoTasks: AutoTask[];
  onEdit: (autoTask: AutoTask) => void;
  onDelete: (taskId: string) => void;
  onToggleEnabled: (taskId: string) => void;
  onExecute: (autoTask: AutoTask) => void;
}

const AutoTaskList: React.FC<AutoTaskListProps> = ({
  autoTasks,
  onEdit,
  onDelete,
  onToggleEnabled,
  onExecute
}) => {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'error';
      case 'medium':
        return 'warning';
      case 'low':
        return 'info';
      default:
        return 'default';
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'high':
        return '高';
      case 'medium':
        return '中';
      case 'low':
        return '低';
      default:
        return priority;
    }
  };

  const getFrequencyLabel = (frequency: string) => {
    switch (frequency) {
      case 'daily':
        return '每天';
      case 'weekly':
        return '每周';
      case 'monthly':
        return '每月';
      default:
        return frequency;
    }
  };

  const getScriptTypeLabel = (type: string) => {
    switch (type) {
      case 'powershell':
        return 'PowerShell';
      case 'batch':
        return 'Batch';
      case 'node':
        return 'Node.js';
      default:
        return type;
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '未设置';
    return new Date(dateString).toLocaleString('zh-CN');
  };

  const isTaskActive = (autoTask: AutoTask) => {
    if (!autoTask.enabled) return false;
    
    const now = new Date();
    const startDate = new Date(autoTask.startDate);
    
    if (startDate > now) return false;
    
    if (autoTask.endDate) {
      const endDate = new Date(autoTask.endDate);
      if (endDate < now) return false;
    }
    
    return true;
  };

  return (
    <Box>
      {autoTasks.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h6" color="text.secondary">
            暂无自动任务
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            点击"添加自动任务"创建您的第一个自动任务
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={2}>
          {autoTasks.map((autoTask) => (
            <Grid item xs={12} key={autoTask.id}>
              <Card 
                sx={{ 
                  borderLeft: 4, 
                  borderLeftColor: isTaskActive(autoTask) ? '#4CAF50' : '#9E9E9E',
                  opacity: isTaskActive(autoTask) ? 1 : 0.6
                }}
              >
                <CardContent>
                  <Grid container spacing={2} alignItems="center">
                    {/* 启用开关 */}
                    <Grid item xs={12} sm={1}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={autoTask.enabled}
                            onChange={() => onToggleEnabled(autoTask.id)}
                            color="primary"
                          />
                        }
                        label=""
                      />
                    </Grid>

                    {/* 任务信息 */}
                    <Grid item xs={12} sm={7}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Typography variant="h6" component="div">
                          {autoTasks.indexOf(autoTask) + 1}. {autoTask.title}
                        </Typography>
                        <Chip
                          label={getPriorityLabel(autoTask.priority)}
                          color={getPriorityColor(autoTask.priority) as any}
                          size="small"
                        />
                        <Chip
                          label={getFrequencyLabel(autoTask.executionFrequency)}
                          variant="outlined"
                          size="small"
                        />
                        <Chip
                          label={autoTask.executionTime || '09:00'}
                          variant="outlined"
                          size="small"
                          icon={<AccessTimeIcon />}
                        />
                        <Chip
                          label={getScriptTypeLabel(autoTask.scriptType)}
                          variant="outlined"
                          size="small"
                          icon={<ScheduleIcon />}
                        />
                      </Box>

                      {autoTask.description && (
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                          {autoTask.description}
                        </Typography>
                      )}

                      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                        <Typography variant="caption" color="text.secondary">
                          开始: {formatDate(autoTask.startDate)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          结束: {formatDate(autoTask.endDate)}
                        </Typography>
                        {autoTask.lastExecuted && (
                          <Typography variant="caption" color="text.secondary">
                            上次执行: {formatDate(autoTask.lastExecuted)}
                          </Typography>
                        )}
                        {autoTask.nextExecution && (
                          <Typography variant="caption" color="text.secondary">
                            下次执行: {formatDate(autoTask.nextExecution)}
                          </Typography>
                        )}
                      </Box>
                    </Grid>

                    {/* 操作按钮 */}
                    <Grid item xs={12} sm={4}>
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                        <Tooltip title="立即执行">
                          <IconButton
                            onClick={() => onExecute(autoTask)}
                            disabled={!autoTask.enabled}
                            color="success"
                          >
                            <PlayArrowIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="编辑">
                          <IconButton
                            onClick={() => onEdit(autoTask)}
                            color="primary"
                          >
                            <EditIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="删除">
                          <IconButton
                            onClick={() => onDelete(autoTask.id)}
                            color="error"
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Grid>
                  </Grid>

                  {/* 脚本预览 */}
                  <Divider sx={{ my: 2 }} />
                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      脚本预览:
                    </Typography>
                    <Box
                      sx={{
                        bgcolor: '#f5f5f5',
                        p: 1.5,
                        borderRadius: 1,
                        maxHeight: 100,
                        overflow: 'auto',
                        fontFamily: 'monospace',
                        fontSize: '0.875rem'
                      }}
                    >
                      <Typography variant="body2" component="pre" sx={{ whiteSpace: 'pre-wrap' }}>
                        {autoTask.script.substring(0, 200)}
                        {autoTask.script.length > 200 && '...'}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};

export default AutoTaskList;