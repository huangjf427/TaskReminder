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
} from '@mui/material';
import { Edit as EditIcon, Delete as DeleteIcon, Warning as WarningIcon } from '@mui/icons-material';
import { Task, Priority } from './types';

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
  low: 'Low',
  medium: 'Medium',
  high: 'High',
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
      <Box sx={{ mb: 2 }}>
        <ToggleButtonGroup
          value={filter}
          exclusive
          onChange={(_, value) => value && onFilterChange(value)}
          size="small"
        >
          <ToggleButton value="all">All</ToggleButton>
          <ToggleButton value="active">Active</ToggleButton>
          <ToggleButton value="completed">Completed</ToggleButton>
          <ToggleButton value="expired">Expired</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Paper elevation={1}>
        <List>
          {tasks.length === 0 ? (
            <ListItem>
              <ListItemText
                primary="No tasks"
                secondary="Click Add Task button to create a new task"
                sx={{ textAlign: 'center' }}
              />
            </ListItem>
          ) : (
            tasks.map((task) => {
              const expired = isExpired(task);
              return (
                <ListItem
                  key={task.id}
                  divider
                  sx={{
                    opacity: task.completed ? 0.7 : 1,
                    backgroundColor: expired ? 'rgba(255, 87, 34, 0.1)' : 'transparent',
                  }}
                >
                  <ListItemIcon>
                    <Checkbox
                      checked={task.completed}
                      onChange={() => onToggleComplete(task.id)}
                      color="success"
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <span
                          style={{
                            textDecoration: task.completed ? 'line-through' : 'none',
                            color: task.completed ? '#9e9e9e' : 'inherit',
                          }}
                        >
                          {task.title}
                        </span>
                        {expired && (
                          <WarningIcon color="error" sx={{ fontSize: 18 }} />
                        )}
                        <Chip
                          label={priorityLabels[task.priority]}
                          color={priorityColors[task.priority]}
                          size="small"
                          sx={{ ml: 1 }}
                        />
                      </Box>
                    }
                    secondary={
                      <>
                        {task.description && (
                          <span style={{ display: 'block', marginBlockEnd: 4 }}>
                            {task.description}
                          </span>
                        )}
                        {task.dueDate && (
                          <span style={{ color: expired ? '#ff5722' : '#757575' }}>
                            Due: {new Date(task.dueDate).toLocaleDateString('en-US')}
                          </span>
                        )}
                      </>
                    }
                  />
                  <IconButton
                    edge="end"
                    onClick={() => onEdit(task)}
                    sx={{ mr: 1 }}
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton edge="end" onClick={() => onDelete(task.id)} color="error">
                    <DeleteIcon />
                  </IconButton>
                </ListItem>
              );
            })
          )}
        </List>
      </Paper>
    </Box>
  );
};

export default TaskList;
