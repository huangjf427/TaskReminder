import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Typography,
  Grid,
  Switch,
  FormControlLabel,
  Alert,
  Divider,
  SelectChangeEvent
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import { AutoTask } from './types';

interface AutoTaskFormProps {
  autoTask: AutoTask | undefined | null;
  onSave: (autoTask: AutoTask) => void;
  onCancel: () => void;
  onTest?: (script: string, scriptType: 'powershell' | 'batch' | 'node') => Promise<any>;
}

const AutoTaskForm: React.FC<AutoTaskFormProps> = ({ autoTask, onSave, onCancel, onTest }) => {
  const [formData, setFormData] = useState<Partial<AutoTask>>({
    title: '',
    description: '',
    priority: 'medium',
    executionFrequency: 'daily',
    executionTime: '09:00',
    startDate: new Date().toISOString().split('T')[0],
    endDate: null,
    script: '',
    scriptType: 'powershell',
    enabled: true
  });
  const [testResult, setTestResult] = useState<any>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (autoTask) {
      setFormData({
        ...autoTask,
        executionTime: autoTask.executionTime || '09:00',
        startDate: autoTask.startDate.split('T')[0],
        endDate: autoTask.endDate ? autoTask.endDate.split('T')[0] : null
      });
    }
  }, [autoTask]);

  const handleInputChange = (field: keyof AutoTask) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [field]: event.target.value });
  };

  const handleSelectChange = (field: keyof AutoTask) => (
    event: SelectChangeEvent
  ) => {
    setFormData({ ...formData, [field]: event.target.value });
  };

  const handleSwitchChange = (field: keyof AutoTask) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData({ ...formData, [field]: event.target.checked });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    
    if (!formData.title || !formData.script) {
      alert('请填写标题和脚本内容');
      return;
    }

    const autoTaskData: AutoTask = {
      id: autoTask?.id || `auto-${Date.now()}`,
      title: formData.title!,
      description: formData.description || '',
      priority: formData.priority || 'medium',
      executionFrequency: formData.executionFrequency || 'daily',
      executionTime: formData.executionTime || '09:00',
      startDate: formData.startDate!,
      endDate: formData.endDate || null,
      script: formData.script!,
      scriptType: formData.scriptType || 'powershell',
      enabled: formData.enabled !== undefined ? formData.enabled : true,
      lastExecuted: autoTask?.lastExecuted || null,
      nextExecution: autoTask?.nextExecution || null,
      createdAt: autoTask?.createdAt || new Date().toISOString()
    };

    onSave(autoTaskData);
  };

  const handleTestScript = async () => {
    if (!onTest || !formData.script) return;

    setTesting(true);
    setTestResult(null);

    try {
      const result = await onTest(formData.script, formData.scriptType!);
      setTestResult(result);
    } catch (error) {
      setTestResult({ success: false, error: String(error) });
    } finally {
      setTesting(false);
    }
  };

  const getScriptExamples = () => {
    switch (formData.scriptType) {
      case 'powershell':
        return [
          '# 查找文件示例',
          'Get-ChildItem -Path "C:\\Temp" -Recurse -Filter "*.txt" | Select-Object FullName, Length',
          '',
          '# 修改文件示例',
          '# Set-Content -Path "C:\\Temp\\test.txt" -Value "Hello World"'
        ].join('\n');
      case 'batch':
        return [
          '@echo off',
          'REM 查找文件示例',
          'dir /s /b C:\\Temp\\*.txt',
          '',
          'REM 修改文件示例',
          'echo Hello World > C:\\Temp\\test.txt'
        ].join('\n');
      case 'node':
        return [
          '// 查找文件示例',
          'const fs = require("fs");',
          'const path = require("path");',
          '',
          'function findFiles(dir, pattern) {',
          '  const files = fs.readdirSync(dir);',
          '  files.forEach(file => {',
          '    const fullPath = path.join(dir, file);',
          '    const stat = fs.statSync(fullPath);',
          '    if (stat.isDirectory()) {',
          '      findFiles(fullPath, pattern);',
          '    } else if (file.match(pattern)) {',
          '      console.log(fullPath);',
          '    }',
          '  });',
          '}',
          '',
          'findFiles("C:\\\\Temp", /\\.txt$/);'
        ].join('\n');
      default:
        return '';
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Grid container spacing={2}>
        {/* 基本信息 */}
        <Grid item xs={12}>
          <Typography variant="h6" gutterBottom>
            基本信息
          </Typography>
        </Grid>

        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="任务标题 *"
            value={formData.title}
            onChange={handleInputChange('title')}
            required
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <FormControl fullWidth>
            <InputLabel>优先级</InputLabel>
            <Select
              value={formData.priority}
              onChange={handleSelectChange('priority')}
              label="优先级"
            >
              <MenuItem value="low">低</MenuItem>
              <MenuItem value="medium">中</MenuItem>
              <MenuItem value="high">高</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        <Grid item xs={12}>
          <TextField
            fullWidth
            label="描述"
            multiline
            rows={2}
            value={formData.description}
            onChange={handleInputChange('description')}
          />
        </Grid>

        {/* 执行设置 */}
        <Grid item xs={12}>
          <Divider sx={{ my: 2 }} />
          <Typography variant="h6" gutterBottom>
            执行设置
          </Typography>
        </Grid>

        <Grid item xs={12} md={4}>
          <FormControl fullWidth>
            <InputLabel>执行频率</InputLabel>
            <Select
              value={formData.executionFrequency}
              onChange={handleSelectChange('executionFrequency')}
              label="执行频率"
            >
              <MenuItem value="daily">每天</MenuItem>
              <MenuItem value="weekly">每周</MenuItem>
              <MenuItem value="monthly">每月</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        <Grid item xs={12} md={4}>
          <TextField
            fullWidth
            type="time"
            label="执行时间"
            value={formData.executionTime}
            onChange={handleInputChange('executionTime')}
            InputLabelProps={{ shrink: true }}
            inputProps={{ step: 300 }}
          />
        </Grid>

        <Grid item xs={12} md={4}>
          <TextField
            fullWidth
            type="date"
            label="开始日期"
            value={formData.startDate}
            onChange={handleInputChange('startDate')}
            InputLabelProps={{ shrink: true }}
          />
        </Grid>

        <Grid item xs={12} md={4}>
          <TextField
            fullWidth
            type="date"
            label="结束日期（可选）"
            value={formData.endDate}
            onChange={handleInputChange('endDate')}
            InputLabelProps={{ shrink: true }}
          />
        </Grid>

        <Grid item xs={12}>
          <FormControlLabel
            control={
              <Switch
                checked={formData.enabled}
                onChange={handleSwitchChange('enabled')}
                color="primary"
              />
            }
            label="启用自动执行"
          />
        </Grid>

        {/* 脚本设置 */}
        <Grid item xs={12}>
          <Divider sx={{ my: 2 }} />
          <Typography variant="h6" gutterBottom>
            脚本设置
          </Typography>
        </Grid>

        <Grid item xs={12} md={6}>
          <FormControl fullWidth>
            <InputLabel>脚本类型</InputLabel>
            <Select
              value={formData.scriptType}
              onChange={handleSelectChange('scriptType')}
              label="脚本类型"
            >
              <MenuItem value="powershell">PowerShell</MenuItem>
              <MenuItem value="batch">Batch</MenuItem>
              <MenuItem value="node">Node.js</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        <Grid item xs={12} md={6}>
          <Button
            variant="outlined"
            startIcon={<PlayArrowIcon />}
            onClick={handleTestScript}
            disabled={testing || !formData.script}
            fullWidth
          >
            {testing ? '测试中...' : '测试脚本'}
          </Button>
        </Grid>

        <Grid item xs={12}>
          <TextField
            fullWidth
            label="脚本内容 *"
            multiline
            rows={10}
            value={formData.script}
            onChange={handleInputChange('script')}
            placeholder={getScriptExamples()}
            required
            helperText="输入要执行的脚本代码"
          />
        </Grid>

        {/* 测试结果 */}
        {testResult && (
          <Grid item xs={12}>
            <Alert 
              severity={testResult.success ? 'success' : 'error'}
              sx={{ mt: 2 }}
            >
              <Typography variant="subtitle2" gutterBottom>
                {testResult.success ? '脚本执行成功' : '脚本执行失败'}
              </Typography>
              {testResult.output && (
                <Typography variant="body2" component="pre" sx={{ whiteSpace: 'pre-wrap' }}>
                  输出: {testResult.output}
                </Typography>
              )}
              {testResult.error && (
                <Typography variant="body2" color="error">
                  错误: {testResult.error}
                </Typography>
              )}
              {testResult.executionTime && (
                <Typography variant="body2" sx={{ mt: 1 }}>
                  执行时间: {testResult.executionTime}ms
                </Typography>
              )}
            </Alert>
          </Grid>
        )}

        {/* 操作按钮 */}
        <Grid item xs={12}>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', mt: 2 }}>
            <Button
              variant="outlined"
              startIcon={<CancelIcon />}
              onClick={onCancel}
            >
              取消
            </Button>
            <Button
              type="submit"
              variant="contained"
              startIcon={<SaveIcon />}
              color="primary"
            >
              {autoTask ? '更新' : '创建'}
            </Button>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AutoTaskForm;