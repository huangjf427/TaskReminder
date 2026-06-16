import React from 'react';
import {
  Box,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Checkbox,
  IconButton,
  Chip,
  Paper,
  ToggleButtonGroup,
  ToggleButton,
  Typography,
  Divider,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import WarningIcon from '@mui/icons-material/Warning';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import { Task, Priority, ReminderFrequency } from './types';

interface TaskListProps {
  tasks: Task[];
  filter: 'all' | 'active' | 'completed' | 'expired';
  onFilterChange: (filter: 'all' | 'active' | 'completed' | 'expired') => void;
  onToggleComplete: (taskId: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
}

const priorityColors: Record<Priority, 'default' | 'primary' | 'secondary' | 'error'> = {
  low: 'default',
  medium: 'primary',
  high: 'error',
};

const priorityLabels: Record<Priority, string> = {
  low: '低',
  medium: '中',
  high: '高',
};

const frequencyLabels: Record<ReminderFrequency, string> = {
  daily: '每天',
  weekly: '每周',
  monthly: '每月',
};

const TaskList: React.FC<TaskListProps> = ({
  tasks,
  filter,
  onFilterChange,
  onToggleComplete,
  onEdit,
  onDelete,
}) => {
  const isExpired = (task: Task): boolean => {
    if (!task.dueDate || task.completed) return false;
    return new Date(task.dueDate) < new Date();
  };

  return (
    <Box>
      {/* 筛选按钮 */}
      <Box sx={{ mb: 2 }}>
        <ToggleButtonGroup
          value={filter}
          exclusive
          onChange={(_, value) => value && onFilterChange(value)}
          size="small"
          sx={{
            bgcolor: 'background.paper',
            borderRadius: 2,
            boxShadow: 1,
            '& .MuiToggleButton-root': {
              px: 3,
              py: 1,
              fontSize: '0.875rem',
            }
          }}
        >
          <ToggleButton value="all">全部</ToggleButton>
          <ToggleButton value="active">进行中</ToggleButton>
          <ToggleButton value="completed">已完成</ToggleButton>
          <ToggleButton value="expired">已过期</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {/* 事项列表 */}
      <Paper 
        elevation={2} 
        sx={{ 
          borderRadius: 2,
          overflow: 'hidden',
          boxShadow: 1
        }}
      >
        {tasks.length === 0 ? (
          <Box sx={{ py: 8, textAlign: 'center' }}>
            <Typography variant="body1" color="text.secondary">
              暂无事项
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              点击"添加事项"按钮创建新事项
            </Typography>
          </Box>
        ) : (
          <List sx={{ '& .MuiListItem-root': { py: 2 } }}>
            {tasks.map((task, index) => {
              const expired = isExpired(task);
              return (
                <React.Fragment key={task.id}>
                  {index > 0 && <Divider variant="inset" component="li" />}
                  <ListItem
                    sx={{
                      opacity: task.completed ? 0.7 : 1,
                      backgroundColor: expired 
                        ? 'rgba(255, 87, 34, 0.05)' 
                        : task.completed 
                          ? 'rgba(76, 175, 80, 0.05)' 
                          : 'transparent',
                      borderLeft: expired 
                        ? '4px solid #ff5722' 
                        : task.completed 
                          ? '4px solid #4caf50' 
                          : '4px solid transparent',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        backgroundColor: 'rgba(0, 0, 0, 0.02)',
                      }
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 56 }}>
                      <Checkbox
                        checked={task.completed}
                        onChange={() => onToggleComplete(task.id)}
                        color="success"
                        size="medium"
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                          <Typography
                            variant="subtitle1"
                            component="span"
                            sx={{
                              fontWeight: 'medium',
                              textDecoration: task.completed ? 'line-through' : 'none',
                              color: task.completed ? '#9e9e9e' : 'inherit',
                              flex: 1,
                            }}
                          >
                            {index + 1}. {task.title}
                          </Typography>
                          {expired && (
                            <WarningIcon color="error" sx={{ fontSize: 20 }} />
                          )}
                          <Chip
                            label={priorityLabels[task.priority]}
                            color={priorityColors[task.priority]}
                            size="small"
                            sx={{ fontSize: '0.75rem', height: 22 }}
                          />
                          <Chip
                            label={frequencyLabels[task.reminderFrequency]}
                            variant="outlined"
                            size="small"
                            sx={{ fontSize: '0.75rem', height: 22 }}
                          />
                        </Box>
                      }
                      secondary={
                        <Box sx={{ mt: 1, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                          {task.description && (
                            <Typography 
                              variant="body2" 
                              color="text.secondary"
                              sx={{ 
                                textDecoration: task.completed ? 'line-through' : 'none',
                                flex: 1,
                              }}
                            >
                              {task.description}
                            </Typography>
                          )}
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <AccessTimeIcon fontSize="small" color="action" />
                            <Typography variant="caption" color="text.secondary">
                              提醒: {frequencyLabels[task.reminderFrequency]}
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <CalendarTodayIcon fontSize="small" color="action" />
                            <Typography 
                              variant="caption" 
                              color={expired ? 'error' : 'text.secondary'}
                            >
                              截止: {task.dueDate ? new Date(task.dueDate).toLocaleDateString('zh-CN') : '无'}
                            </Typography>
                          </Box>
                        </Box>
                      }
                    />
                    <Box sx={{ display: 'flex' }}>
                      <IconButton
                        edge="end"
                        onClick={() => onEdit(task)}
                        color="primary"
                        size="small"
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        edge="end"
                        onClick={() => onDelete(task.id)}
                        color="error"
                        size="small"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </ListItem>
                </React.Fragment>
              );
            })}
          </List>
        )}
      </Paper>
    </Box>
  );
};

export default TaskList;
