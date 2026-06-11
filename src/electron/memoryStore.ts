import { Task, AutoTask } from '../types';

interface StoreSchema {
  tasks: Task[];
  autoTasks: AutoTask[];
}

export class MemoryStore {
  private data: StoreSchema;

  constructor() {
    this.data = {
      tasks: [],
      autoTasks: []
    };
  }

  get<T extends keyof StoreSchema>(key: T, defaultValue?: StoreSchema[T]): StoreSchema[T] {
    const value = this.data[key];
    return value !== undefined ? value : (defaultValue as StoreSchema[T]);
  }

  set<T extends keyof StoreSchema>(key: T, value: StoreSchema[T]): void {
    this.data[key] = value;
  }

  has(key: keyof StoreSchema): boolean {
    return key in this.data;
  }
}
