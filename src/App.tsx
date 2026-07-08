import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Container,
  Typography,
  Box,
  Button,
  ButtonGroup,
  Menu,
  MenuItem,
  Snackbar,
  Alert,
  AppBar,
  Toolbar,
  Paper,
  Avatar,
  Tabs,
  Tab,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import TaskList from './TaskList';
import TaskForm from './TaskForm';
import AutoTaskList from './AutoTaskList';
import AutoTaskForm from './AutoTaskForm';
import LogViewer from './LogViewer';
import { Task, AutoTask, LogEntry } from './types';
import FileTextIcon from '@mui/icons-material/Description';

declare global {
  interface Window {
    electronAPI: {
      getTasks: () => Promise<Task[]>;
      saveTasks: (tasks: Task[]) => Promise<boolean>;
      getAutoTasks: () => Promise<AutoTask[]>;
      saveAutoTasks: (autoTasks: AutoTask[]) => Promise<boolean>;
      executeAutoTask: (autoTask: AutoTask) => Promise<boolean>;
      getAutoTaskExecutionHistory: (taskId: string) => Promise<any[]>;
      onReminderTriggered: (callback: (event: any, task: Task) => void) => void;
      onAutoTaskExecuted: (callback: (event: any, data: { taskId: string; result: any }) => void) => void;
      removeReminderListener: () => void;
      removeAutoTaskListener: () => void;
      // 日志 API
      getLogs: () => Promise<any[]>;
      truncateLogs: (keepCount: number) => Promise<{ removedCount: number; keptCount: number }>;
      getLogCounts: () => Promise<{ total: number; system: number }>;
      addLog: (type: string, message: string, taskId?: string, taskTitle?: string, isSystemLog?: boolean) => Promise<any>;
    };
  }
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`tabpanel-${index}`}
      aria-labelledby={`tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 2 }}>{children}</Box>}
    </div>
  );
}

const App: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [autoTasks, setAutoTasks] = useState<AutoTask[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showAutoTaskForm, setShowAutoTaskForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingAutoTask, setEditingAutoTask] = useState<AutoTask | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'expired'>('all');
  const [tabValue, setTabValue] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [actionMenuAnchor, setActionMenuAnchor] = useState<null | HTMLElement>(null);

  const refreshLogs = useCallback(async () => {
    try {
      const fetchedLogs = await window.electronAPI.getLogs();
      setLogs(fetchedLogs);
    } catch {
      setLogs([]);
    }
  }, []);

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

  const loadAutoTasks = useCallback(async () => {
    try {
      const storedAutoTasks = await window.electronAPI.getAutoTasks();
      setAutoTasks(storedAutoTasks);
    } catch (error) {
      console.error('加载自动任务失败:', error);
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

  const saveAutoTasks = useCallback(async (newAutoTasks: AutoTask[]) => {
    try {
      await window.electronAPI.saveAutoTasks(newAutoTasks);
      setAutoTasks(newAutoTasks);
    } catch (error) {
      console.error('保存自动任务失败:', error);
    }
  }, []);

  // 使用 ref 持有最新的 autoTasks，供事件回调读取，避免将 autoTasks 放进
  // 订阅 effect 的依赖数组而导致无限重渲染循环。
  const autoTasksRef = useRef<AutoTask[]>([]);
  useEffect(() => {
    autoTasksRef.current = autoTasks;
  }, [autoTasks]);

  useEffect(() => {
    loadTasks();
    loadAutoTasks();

    window.electronAPI.onReminderTriggered((_event, task: Task) => {
      window.electronAPI.addLog('task_remind', `任务提醒: ${task.title}`, task.id, task.title);
      setSnackbarMessage(`任务提醒：${task.title}`);
      setSnackbarSeverity('info');
      setSnackbarOpen(true);
      refreshLogs();
    });

    window.electronAPI.onAutoTaskExecuted((_event, data) => {
      const autoTask = autoTasksRef.current.find(t => t.id === data.taskId);
      if (autoTask) {
        window.electronAPI.addLog('auto_task_end',
          `自动任务执行${data.result.success ? '成功' : '失败'}: ${autoTask.title}`,
          autoTask.id,
          autoTask.title
        );
        if (data.result.output) {
          window.electronAPI.addLog('auto_task_output',
            `自动任务输出: ${data.result.output.substring(0, 200)}${data.result.output.length > 200 ? '...' : ''}`,
            autoTask.id,
            autoTask.title
          );
        }
        setSnackbarMessage(
          `自动任务${data.result.success ? '执行成功' : '执行失败'}：${autoTask.title}`
        );
        setSnackbarSeverity(data.result.success ? 'success' : 'error');
        setSnackbarOpen(true);
        loadAutoTasks();
        refreshLogs();
      }
    });

    return () => {
      window.electronAPI.removeReminderListener();
      window.electronAPI.removeAutoTaskListener();
    };
  }, [loadTasks, loadAutoTasks, refreshLogs]);

  const handleAddTask = () => {
    setEditingTask(null);
    setShowForm(true);
  };

  const handleAddAutoTask = () => {
    setEditingAutoTask(null);
    setShowAutoTaskForm(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setShowForm(true);
  };

  const handleEditAutoTask = (autoTask: AutoTask) => {
    setEditingAutoTask(autoTask);
    setShowAutoTaskForm(true);
  };

  const handleDeleteTask = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      window.electronAPI.addLog('task_delete', `删除任务: ${task.title}`, task.id, task.title);
    }
    const newTasks = tasks.filter((t) => t.id !== taskId);
    saveTasks(newTasks);
    setSnackbarMessage('任务已删除');
    setSnackbarSeverity('success');
    setSnackbarOpen(true);
    refreshLogs();
  };

  const handleDeleteAutoTask = (taskId: string) => {
    const task = autoTasks.find(t => t.id === taskId);
    if (task) {
      window.electronAPI.addLog('task_delete', `删除自动任务: ${task.title}`, task.id, task.title);
    }
    const newAutoTasks = autoTasks.filter((t) => t.id !== taskId);
    saveAutoTasks(newAutoTasks);
    setSnackbarMessage('自动任务已删除');
    setSnackbarSeverity('success');
    setSnackbarOpen(true);
    refreshLogs();
  };

  const handleToggleComplete = (taskId: string) => {
    const newTasks = tasks.map((t) => {
      if (t.id === taskId) {
        const newCompleted = !t.completed;
        if (newCompleted) {
          window.electronAPI.addLog('task_complete', `完成任务: ${t.title}`, t.id, t.title);
        }
        return { ...t, completed: newCompleted };
      }
      return t;
    });
    saveTasks(newTasks);
    refreshLogs();
  };

  const handleToggleAutoTaskEnabled = (taskId: string) => {
    const newAutoTasks = autoTasks.map((t) => {
      if (t.id === taskId) {
        const newEnabled = !t.enabled;
        window.electronAPI.addLog('task_edit', `自动任务${newEnabled ? '启用' : '禁用'}: ${t.title}`, t.id, t.title);
        return { ...t, enabled: newEnabled };
      }
      return t;
    });
    saveAutoTasks(newAutoTasks);
    setSnackbarMessage('自动任务状态已更新');
    setSnackbarSeverity('success');
    setSnackbarOpen(true);
    refreshLogs();
  };

  const handleSaveTask = (task: Task) => {
    let newTasks: Task[];
    if (editingTask) {
      window.electronAPI.addLog('task_edit', `编辑任务: ${task.title}`, task.id, task.title);
      newTasks = tasks.map((t) => (t.id === task.id ? task : t));
    } else {
      window.electronAPI.addLog('task_create', `创建任务: ${task.title}`, task.id, task.title);
      newTasks = [...tasks, task];
    }
    saveTasks(newTasks);
    setShowForm(false);
    setEditingTask(null);
    setSnackbarMessage(editingTask ? '任务已更新' : '任务已添加');
    setSnackbarSeverity('success');
    setSnackbarOpen(true);
    refreshLogs();
  };

  const handleSaveAutoTask = (autoTask: AutoTask) => {
    let newAutoTasks: AutoTask[];
    if (editingAutoTask) {
      window.electronAPI.addLog('task_edit', `编辑自动任务: ${autoTask.title}`, autoTask.id, autoTask.title);
      newAutoTasks = autoTasks.map((t) => (t.id === autoTask.id ? autoTask : t));
    } else {
      window.electronAPI.addLog('task_create', `创建自动任务: ${autoTask.title}`, autoTask.id, autoTask.title);
      newAutoTasks = [...autoTasks, autoTask];
    }
    saveAutoTasks(newAutoTasks);
    setShowAutoTaskForm(false);
    setEditingAutoTask(null);
    setSnackbarMessage(editingAutoTask ? '自动任务已更新' : '自动任务已添加');
    setSnackbarSeverity('success');
    setSnackbarOpen(true);
    refreshLogs();
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingTask(null);
  };

  const handleCancelAutoTaskForm = () => {
    setShowAutoTaskForm(false);
    setEditingAutoTask(null);
  };

  const handleExecuteAutoTask = async (autoTask: AutoTask) => {
    try {
      await window.electronAPI.executeAutoTask(autoTask);
      setSnackbarMessage('自动任务已开始执行');
      setSnackbarSeverity('info');
      setSnackbarOpen(true);
      loadAutoTasks();
    } catch (error) {
      setSnackbarMessage('自动任务执行失败');
      setSnackbarSeverity('error');
      setSnackbarOpen(true);
    }
  };

  const handleTestScript = async (script: string, scriptType: 'powershell' | 'batch' | 'node') => {
    try {
      const testAutoTask: AutoTask = {
        id: 'test',
        title: '测试脚本',
        description: '',
        priority: 'medium',
        executionFrequency: 'daily',
        executionTime: '09:00',
        startDate: new Date().toISOString(),
        endDate: null,
        script,
        scriptType,
        enabled: true,
        lastExecuted: null,
        nextExecution: null,
        createdAt: new Date().toISOString()
      };
      
      await window.electronAPI.executeAutoTask(testAutoTask);
      return { success: true };
    } catch (error) {
      return { success: false, error: String(error) };
    }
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
            我的提醒器
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ButtonGroup
              variant="contained"
              color={tabValue === 2 ? 'error' : 'secondary'}
            >
              <Button
                startIcon={tabValue === 2 ? <DeleteIcon /> : <AddIcon />}
                onClick={() => {
                  if (tabValue === 0) handleAddTask();
                  else if (tabValue === 1) handleAddAutoTask();
                }}
              >
                {tabValue === 0 ? '添加提醒事项' : tabValue === 1 ? '添加自动任务' : '截断日志'}
              </Button>
              <Button
                size="small"
                onClick={(e) => setActionMenuAnchor(e.currentTarget)}
              >
                <ArrowDropDownIcon />
              </Button>
            </ButtonGroup>
            <Menu
              anchorEl={actionMenuAnchor}
              open={Boolean(actionMenuAnchor)}
              onClose={() => setActionMenuAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
              <MenuItem onClick={() => { loadTasks(); loadAutoTasks(); setActionMenuAnchor(null); }}>
                <RefreshIcon fontSize="small" sx={{ mr: 1 }} /> 刷新
              </MenuItem>
              <MenuItem onClick={() => { handleAddTask(); setActionMenuAnchor(null); }}>
                <AddIcon fontSize="small" sx={{ mr: 1 }} /> 添加提醒事项
              </MenuItem>
              <MenuItem onClick={() => { handleAddAutoTask(); setActionMenuAnchor(null); }}>
                <AutoAwesomeIcon fontSize="small" sx={{ mr: 1 }} /> 添加自动任务
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      {/* 标签页 */}
      <Paper elevation={1} sx={{ mt: 2 }}>
        <Tabs
          value={tabValue}
          onChange={(_event, newValue) => setTabValue(newValue)}
          indicatorColor="primary"
          textColor="primary"
          centered
        >
          <Tab icon={<CheckCircleIcon />} label="提醒事项" />
          <Tab icon={<AutoAwesomeIcon />} label="自动任务" />
          <Tab icon={<FileTextIcon />} label="操作日志" />
        </Tabs>
      </Paper>

      {/* 主内容区 */}
      <Container maxWidth="md">
        <TabPanel value={tabValue} index={0}>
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
                {editingTask ? '编辑提醒事项' : '添加新提醒事项'}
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
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          {showAutoTaskForm && (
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
                {editingAutoTask ? '编辑自动任务' : '添加新自动任务'}
              </Typography>
              <AutoTaskForm
                autoTask={editingAutoTask}
                onSave={handleSaveAutoTask}
                onCancel={handleCancelAutoTaskForm}
                onTest={handleTestScript}
              />
            </Paper>
          )}

          <AutoTaskList
            autoTasks={autoTasks}
            onEdit={handleEditAutoTask}
            onDelete={handleDeleteAutoTask}
            onToggleEnabled={handleToggleAutoTaskEnabled}
            onExecute={handleExecuteAutoTask}
          />
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <LogViewer logs={logs} onRefresh={refreshLogs} />
        </TabPanel>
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