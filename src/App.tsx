import React, { useState, useEffect, useCallback } from 'react';
import {
  Container,
  Typography,
  Box,
  Button,
  IconButton,
  Snackbar,
  Alert,
  AppBar,
  Toolbar,
  Paper,
  Avatar,
} from '@mui/material';
import { Refresh as RefreshIcon, Add as AddIcon, CheckCircle as CheckCircleIcon } from '@mui/icons-material';
import TaskList from './TaskList';
import TaskForm from './TaskForm';
import { Task } from './types';

declare global {
  interface Window {
    electronAPI: {
      getTasks: () => Promise<Task[]>;
      saveTasks: (tasks: Task[]) => Promise<boolean>;
      onReminderTriggered: (callback: (event: any, task: Task) => void) => void;
      removeReminderListener: () => void;
    };
  }
}

const App: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'expired'>('all');
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState<'success' | 'info' | 'warning' | 'error'>('success');

  const loadTasks = useCallback(async () => {
    try {
      const storedTasks = await window.electronAPI.getTasks();
      setTasks(storedTasks);
    } catch (error) {
      console.error('加载任务失败:', error);
    }
  }, []);

  const saveTasks = useCallback(async (newTasks: Task[]) => {
    try {
      await window.electronAPI.saveTasks(newTasks);
      setTasks(newTasks);
    } catch (error) {
      console.error('保存任务失败:', error);
    }
  }, []);

  useEffect(() => {
    loadTasks();

    window.electronAPI.onReminderTriggered(( _event, task: Task) => {
      setSnackbarMessage(`任务提醒：${task.title}`);
      setSnackbarSeverity('info');
      setSnackbarOpen(true);
    });

    return () => {
      window.electronAPI.removeReminderListener();
    };
  }, [loadTasks]);

  const handleAddTask = () => {
    setEditingTask(null);
    setShowForm(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setShowForm(true);
  };

  const handleDeleteTask = (taskId: string) => {
    const newTasks = tasks.filter((t) => t.id !== taskId);
    saveTasks(newTasks);
    setSnackbarMessage('任务已删除');
    setSnackbarSeverity('success');
    setSnackbarOpen(true);
  };

  const handleToggleComplete = (taskId: string) => {
    const newTasks = tasks.map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    );
    saveTasks(newTasks);
  };

  const handleSaveTask = (task: Task) => {
    let newTasks: Task[];
    if (editingTask) {
      newTasks = tasks.map((t) => (t.id === task.id ? task : t));
    } else {
      newTasks = [...tasks, task];
    }
    saveTasks(newTasks);
    setShowForm(false);
    setEditingTask(null);
    setSnackbarMessage(editingTask ? '任务已更新' : '任务已添加');
    setSnackbarSeverity('success');
    setSnackbarOpen(true);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingTask(null);
  };

  const filteredTasks = tasks.filter((task) => {
    const now = new Date();
    const dueDate = task.dueDate ? new Date(task.dueDate) : null;
    const isExpired = dueDate && dueDate < now && !task.completed;

    switch (filter) {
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

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#F5F5F5' }}>
      {/* 顶部工具栏 */}
      <AppBar position="static" color="primary" elevation={2}>
        <Toolbar>
          <Avatar sx={{ bgcolor: 'secondary.main', mr: 2 }}>
            <CheckCircleIcon />
          </Avatar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            任务提醒器
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton 
              onClick={loadTasks} 
              color="inherit"
              sx={{ 
                bgcolor: 'rgba(255,255,255,0.1)',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
              }}
            >
              <RefreshIcon />
            </IconButton>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAddTask}
              sx={{ 
                ml: 2,
                bgcolor: 'secondary.main',
                '&:hover': { bgcolor: '#E64A19' }
              }}
            >
              添加任务
            </Button>
          </Box>
        </Toolbar>
      </AppBar>

      {/* 主内容区 */}
      <Container maxWidth="md" sx={{ py: 3 }}>
        {showForm && (
          <Paper 
            elevation={3} 
            sx={{ 
              p: 3, 
              mb: 3, 
              borderRadius: 2,
              animation: 'fadeIn 0.3s ease-in-out'
            }}
          >
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
              {editingTask ? '编辑任务' : '添加新任务'}
            </Typography>
            <TaskForm
              task={editingTask}
              onSave={handleSaveTask}
              onCancel={handleCancelForm}
            />
          </Paper>
        )}

        <TaskList
          tasks={filteredTasks}
          filter={filter}
          onFilterChange={setFilter}
          onToggleComplete={handleToggleComplete}
          onEdit={handleEditTask}
          onDelete={handleDeleteTask}
        />
      </Container>

      {/* 提示框 */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setSnackbarOpen(false)} 
          severity={snackbarSeverity} 
          sx={{ width: '100%' }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default App;
