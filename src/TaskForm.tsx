import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { Task, Priority, ReminderFrequency } from './types';

interface TaskFormProps {
  task: Task | null;
  onSave: (task: Task) => void;
  onCancel: () => void;
}

const TaskForm: React.FC<TaskFormProps> = ({ task, onSave, onCancel }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [reminderFrequency, setReminderFrequency] = useState<ReminderFrequency>('daily');
  const [reminderStartDate, setReminderStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setPriority(task.priority);
      setReminderFrequency(task.reminderFrequency);
      setReminderStartDate(task.reminderStartDate ? task.reminderStartDate.split('T')[0] : '');
      setDueDate(task.dueDate ? task.dueDate.split('T')[0] : '');
    } else {
      // 默认开始日期为今天
      setReminderStartDate(new Date().toISOString().split('T')[0]);
    }
  }, [task]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !reminderStartDate) return;

    const newTask: Task = {
      id: task?.id || Date.now().toString(),
      title: title.trim(),
      description: description.trim(),
      priority,
      reminderFrequency,
      reminderStartDate: new Date(reminderStartDate).toISOString(),
      dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      completed: task?.completed || false,
      createdAt: task?.createdAt || new Date().toISOString(),
    };

    onSave(newTask);
  };

  return (
    <form onSubmit={handleSubmit}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField
          label="任务标题"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          fullWidth
          placeholder="请输入任务标题"
        />
        <TextField
          label="任务描述"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          multiline
          rows={3}
          fullWidth
          placeholder="请输入任务描述（可选）"
        />
        <Box sx={{ display: 'flex', gap: 2 }}>
          <FormControl sx={{ flex: 1 }}>
            <InputLabel>优先级</InputLabel>
            <Select
              value={priority}
              label="优先级"
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              <MenuItem value="low">低</MenuItem>
              <MenuItem value="medium">中</MenuItem>
              <MenuItem value="high">高</MenuItem>
            </Select>
          </FormControl>
          <FormControl sx={{ flex: 1 }}>
            <InputLabel>提醒频率</InputLabel>
            <Select
              value={reminderFrequency}
              label="提醒频率"
              onChange={(e) => setReminderFrequency(e.target.value as ReminderFrequency)}
            >
              <MenuItem value="daily">每天</MenuItem>
              <MenuItem value="weekly">每周</MenuItem>
              <MenuItem value="monthly">每月</MenuItem>
            </Select>
          </FormControl>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField
            label="提醒开始日期"
            type="date"
            value={reminderStartDate}
            onChange={(e) => setReminderStartDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            required
            sx={{ flex: 1 }}
          />
          <TextField
            label="截止日期"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ flex: 1 }}
          />
        </Box>
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
          <Button 
            onClick={onCancel} 
            variant="outlined"
            sx={{ borderRadius: 2 }}
          >
            取消
          </Button>
          <Button 
            type="submit" 
            variant="contained"
            sx={{ borderRadius: 2 }}
          >
            {task ? '更新任务' : '保存任务'}
          </Button>
        </Box>
      </Box>
    </form>
  );
};

export default TaskForm;
