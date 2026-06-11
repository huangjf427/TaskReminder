import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

const execAsync = promisify(exec);

export interface ScriptExecutionResult {
  success: boolean;
  output: string;
  error: string | null;
  executionTime: number;
}

export interface ScriptExecutor {
  execute(script: string): Promise<ScriptExecutionResult>;
  validate(script: string): boolean;
}

export class PowerShellExecutor implements ScriptExecutor {
  async execute(script: string): Promise<ScriptExecutionResult> {
    const startTime = Date.now();
    try {
      const { stdout, stderr } = await execAsync(`powershell.exe -Command "${script.replace(/"/g, '\\"')}"`, {
        timeout: 30000,
        maxBuffer: 1024 * 1024 * 10
      });
      
      return {
        success: true,
        output: stdout,
        error: stderr || null,
        executionTime: Date.now() - startTime
      };
    } catch (error: any) {
      return {
        success: false,
        output: '',
        error: error.message || error.stderr || 'Unknown error',
        executionTime: Date.now() - startTime
      };
    }
  }

  validate(script: string): boolean {
    return script.trim().length > 0;
  }
}

export class BatchExecutor implements ScriptExecutor {
  async execute(script: string): Promise<ScriptExecutionResult> {
    const startTime = Date.now();
    try {
      const tempDir = os.tmpdir();
      const scriptPath = path.join(tempDir, `task-${Date.now()}.bat`);
      
      fs.writeFileSync(scriptPath, script, 'utf-8');
      
      const { stdout, stderr } = await execAsync(`cmd.exe /c "${scriptPath}"`, {
        timeout: 30000,
        maxBuffer: 1024 * 1024 * 10
      });
      
      // 清理临时文件
      try {
        fs.unlinkSync(scriptPath);
      } catch {}
      
      return {
        success: true,
        output: stdout,
        error: stderr || null,
        executionTime: Date.now() - startTime
      };
    } catch (error: any) {
      return {
        success: false,
        output: '',
        error: error.message || error.stderr || 'Unknown error',
        executionTime: Date.now() - startTime
      };
    }
  }

  validate(script: string): boolean {
    return script.trim().length > 0;
  }
}

export class NodeExecutor implements ScriptExecutor {
  async execute(script: string): Promise<ScriptExecutionResult> {
    const startTime = Date.now();
    try {
      const tempDir = os.tmpdir();
      const scriptPath = path.join(tempDir, `task-${Date.now()}.js`);
      
      fs.writeFileSync(scriptPath, script, 'utf-8');
      
      const { stdout, stderr } = await execAsync(`node "${scriptPath}"`, {
        timeout: 30000,
        maxBuffer: 1024 * 1024 * 10
      });
      
      // 清理临时文件
      try {
        fs.unlinkSync(scriptPath);
      } catch {}
      
      return {
        success: true,
        output: stdout,
        error: stderr || null,
        executionTime: Date.now() - startTime
      };
    } catch (error: any) {
      return {
        success: false,
        output: '',
        error: error.message || error.stderr || 'Unknown error',
        executionTime: Date.now() - startTime
      };
    }
  }

  validate(script: string): boolean {
    return script.trim().length > 0;
  }
}

export class ScriptExecutorFactory {
  static createExecutor(type: 'powershell' | 'batch' | 'node'): ScriptExecutor {
    switch (type) {
      case 'powershell':
        return new PowerShellExecutor();
      case 'batch':
        return new BatchExecutor();
      case 'node':
        return new NodeExecutor();
      default:
        throw new Error(`Unsupported script type: ${type}`);
    }
  }
}

export class AutoTaskExecutionService {
  private executionHistory: Map<string, ScriptExecutionResult[]> = new Map();

  async executeAutoTask(
    taskId: string,
    script: string,
    scriptType: 'powershell' | 'batch' | 'node'
  ): Promise<ScriptExecutionResult> {
    const executor = ScriptExecutorFactory.createExecutor(scriptType);
    
    if (!executor.validate(script)) {
      return {
        success: false,
        output: '',
        error: 'Invalid script',
        executionTime: 0
      };
    }

    const result = await executor.execute(script);
    
    // 记录执行历史
    if (!this.executionHistory.has(taskId)) {
      this.executionHistory.set(taskId, []);
    }
    const history = this.executionHistory.get(taskId)!;
    history.push(result);
    
    // 只保留最近 10 条记录
    if (history.length > 10) {
      history.shift();
    }

    return result;
  }

  getExecutionHistory(taskId: string): ScriptExecutionResult[] {
    return this.executionHistory.get(taskId) || [];
  }

  clearExecutionHistory(taskId: string): void {
    this.executionHistory.delete(taskId);
  }
}