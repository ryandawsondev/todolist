import React, { createContext, useContext, useState } from 'react';

export type Repeat = 'weekly' | 'monthly' | 'yearly';

export interface Todo {
  id: string;
  text: string;
  completed: boolean;
  dueDate?: Date;
  repeat?: Repeat;
}

export const REPEAT_OPTIONS: Repeat[] = ['weekly', 'monthly', 'yearly'];
export const REPEAT_LABELS: Record<Repeat, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function getNextDate(date: Date, repeat: Repeat): Date {
  const next = new Date(date);
  if (repeat === 'weekly') next.setDate(next.getDate() + 7);
  else if (repeat === 'monthly') next.setMonth(next.getMonth() + 1);
  else if (repeat === 'yearly') next.setFullYear(next.getFullYear() + 1);
  return next;
}

interface TodosContextType {
  todos: Todo[];
  addTodo: (text: string, dueDate: Date, repeat?: Repeat) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  sortByDueDate: () => void;
}

const TodosContext = createContext<TodosContextType | undefined>(undefined);

export function TodosProvider({ children }: { children: React.ReactNode }) {
  const [todos, setTodos] = useState<Todo[]>([]);

  function addTodo(text: string, dueDate: Date, repeat?: Repeat) {
    setTodos(prev => [
      { id: Date.now().toString(), text, completed: false, dueDate, repeat },
      ...prev,
    ]);
  }

  function toggleTodo(id: string) {
    setTodos(prev => {
      const todo = prev.find(t => t.id === id);
      if (!todo) return prev;
      if (!todo.completed && todo.repeat && todo.dueDate) {
        const nextDate = getNextDate(new Date(todo.dueDate), todo.repeat);
        const nextTodo: Todo = {
          id: (Date.now() + 1).toString(),
          text: todo.text,
          completed: false,
          dueDate: nextDate,
          repeat: todo.repeat,
        };
        return [nextTodo, ...prev.map(t => (t.id === id ? { ...t, completed: true } : t))];
      }
      return prev.map(t => (t.id === id ? { ...t, completed: !t.completed } : t));
    });
  }

  function deleteTodo(id: string) {
    setTodos(prev => prev.filter(t => t.id !== id));
  }

  function sortByDueDate() {
    setTodos(prev =>
      [...prev].sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      })
    );
  }

  return (
    <TodosContext.Provider value={{ todos, addTodo, toggleTodo, deleteTodo, sortByDueDate }}>
      {children}
    </TodosContext.Provider>
  );
}

export function useTodos() {
  const ctx = useContext(TodosContext);
  if (!ctx) throw new Error('useTodos must be used within TodosProvider');
  return ctx;
}
