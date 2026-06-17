import Store from 'electron-store';
import { Task, AutoTask } from '../types';

interface StoreSchema {
  tasks: Task[];
  autoTasks: AutoTask[];
  logs: any[];
}

export class PersistedStore {
  private store: Store<StoreSchema>;

  constructor() {
    this.store = new Store<StoreSchema>({
      defaults: {
        tasks: [],
        autoTasks: [],
        logs: [],
      },
    });
  }

  get<T extends keyof StoreSchema>(key: T, defaultValue?: StoreSchema[T]): StoreSchema[T] {
    const value = this.store.get(key);
    return value !== undefined ? value : (defaultValue as StoreSchema[T]);
  }

  set<T extends keyof StoreSchema>(key: T, value: StoreSchema[T]): void {
    this.store.set(key, value);
  }

  has(key: keyof StoreSchema): boolean {
    return this.store.has(key);
  }
}
