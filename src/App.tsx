import React, { useState, useEffect, useCallback } from 'react';
import {
  Container,
  Typography,
  Box,
  Button,
  IconButton,
  Snackbar,
  Alert,
} from '@mui/material';
import { Refresh as RefreshIcon, Add as AddIcon } from '@mui/icons-material';
import TaskList from './TaskList';
import TaskForm from './TaskForm';
import { Task } from './types';

declare global {
  interface Window {
    electronAPI: {
      getTasks: () => Promise<Task[]>;
      saveTasks: (tasks: Task[]) => Promise<boolean>;
      getTimeUntilReminder: () => Promise<number>;
      onReminderTriggered: (callback: () => void) => void;
      removeReminderListener: () => void;
    };
  }
}

const App: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'expired'>('all');
  const [timeUntilReminder, setTimeUntilReminder] = useState(0);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  const loadTasks = useCallback(async () => {
    try {
      const storedTasks = await window.electronAPI.getTasks();
      setTasks(storedTasks);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    }
  }, []);

  const saveTasks = useCallback(async (newTasks: Task[]) => {
    try {
      await window.electronAPI.saveTasks(newTasks);
      setTasks(newTasks);
    } catch (error) {
      console.error('Failed to save tasks:', error);
    }
  }, []);

  useEffect(() => {
    loadTasks();

    const loadReminderTime = async () => {
      const interval = await window.electronAPI.getTimeUntilReminder();
      setTimeUntilReminder(interval);
    };
    loadReminderTime();

    window.electronAPI.onReminderTriggered(() => {
      setSnackbarMessage('Time to check your tasks!');
      setSnackbarOpen(true);
    });

    const timer = setInterval(() => {
      setTimeUntilReminder((prev) => Math.max(0, prev - 1000));
    }, 1000);

    return () => {
      window.electronAPI.removeReminderListener();
      clearInterval(timer);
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
    setSnackbarMessage('Task deleted');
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
    setSnackbarMessage(editingTask ? 'Task updated' : 'Task added');
    setSnackbarOpen(true);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingTask(null);
  };

  const formatTime = (ms: number): string => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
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
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" component="h1">
          Task Checklist
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Next reminder: {formatTime(timeUntilReminder)}
          </Typography>
          <IconButton onClick={loadTasks} color="primary">
            <RefreshIcon />
          </IconButton>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleAddTask}
          >
            Add Task
          </Button>
        </Box>
      </Box>

      {showForm && (
        <TaskForm
          task={editingTask}
          onSave={handleSaveTask}
          onCancel={handleCancelForm}
        />
      )}

      <TaskList
        tasks={filteredTasks}
        filter={filter}
        onFilterChange={setFilter}
        onToggleComplete={handleToggleComplete}
        onEdit={handleEditTask}
        onDelete={handleDeleteTask}
      />

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setSnackbarOpen(false)} severity="success">
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default App;
