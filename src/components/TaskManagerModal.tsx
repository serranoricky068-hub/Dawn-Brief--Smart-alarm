import React, { useState } from 'react';
import { TaskItem } from '../types';
import { CheckSquare, Plus, Trash2, X, Check, AlertCircle } from 'lucide-react';

interface TaskManagerModalProps {
  tasks: TaskItem[];
  onSaveTasks: (tasks: TaskItem[]) => void;
  onClose: () => void;
}

const SAMPLE_TASKS: Omit<TaskItem, 'id' | 'completed'>[] = [
  { title: 'Drink 500ml water & morning stretch', priority: 'high' },
  { title: 'Review morning meeting slides', priority: 'high' },
  { title: 'Check & reply to high priority emails', priority: 'medium' },
  { title: 'Submit quarterly travel expense report', priority: 'medium' },
  { title: '30-minute afternoon walk or workout', priority: 'low' },
];

export const TaskManagerModal: React.FC<TaskManagerModalProps> = ({
  tasks,
  onSaveTasks,
  onClose,
}) => {
  const [items, setItems] = useState<TaskItem[]>(tasks);
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<TaskItem['priority']>('medium');

  const handleToggle = (id: string) => {
    setItems((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    const newTask: TaskItem = {
      id: 'task-' + Date.now(),
      title: newTitle.trim(),
      completed: false,
      priority: newPriority,
    };
    setItems([...items, newTask]);
    setNewTitle('');
  };

  const handleDelete = (id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddSampleTasks = () => {
    const fresh: TaskItem[] = SAMPLE_TASKS.map((st, idx) => ({
      ...st,
      id: 'sample-' + Date.now() + '-' + idx,
      completed: false,
    }));
    setItems((prev) => [...prev, ...fresh]);
  };

  const handleSave = () => {
    onSaveTasks(items);
    onClose();
  };

  const completedCount = items.filter((t) => t.completed).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-lg my-8 bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center">
              <CheckSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-white">
                Today's Priority Tasks
              </h2>
              <p className="text-xs text-slate-400">
                Read aloud during your morning alarm debrief
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[72vh] overflow-y-auto">
          {/* Progress & Template Buttons */}
          <div className="flex items-center justify-between bg-slate-950/50 p-3 rounded-2xl border border-slate-800 text-xs">
            <span className="text-slate-300">
              Completed: <strong className="text-teal-400">{completedCount}</strong> of{' '}
              {items.length}
            </span>
            <button
              type="button"
              onClick={handleAddSampleTasks}
              className="text-teal-400 hover:text-teal-300 font-medium hover:underline text-[11px]"
            >
              + Load Routine Tasks
            </button>
          </div>

          {/* Task List */}
          <div className="space-y-2">
            {items.length === 0 ? (
              <div className="p-8 text-center border border-dashed border-slate-800 rounded-2xl text-xs text-slate-500">
                No tasks set for today. Add a priority task below!
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80 bg-slate-950/60 border border-slate-800 rounded-2xl p-2 max-h-56 overflow-y-auto">
                {items.map((task) => (
                  <div
                    key={task.id}
                    className="p-2.5 flex items-center justify-between gap-3 hover:bg-slate-800/40 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggle(task.id)}
                        className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-colors ${
                          task.completed
                            ? 'bg-teal-500 border-teal-500 text-slate-950'
                            : 'border-slate-600 hover:border-teal-400'
                        }`}
                      >
                        {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </button>
                      <span
                        className={`text-xs font-medium transition-all ${
                          task.completed
                            ? 'line-through text-slate-500'
                            : 'text-slate-200'
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full uppercase font-bold ${
                          task.priority === 'high'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : task.priority === 'medium'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {task.priority}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(task.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add Task Form */}
          <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-2xl space-y-3">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-teal-400" /> Add New Task
            </span>
            <div className="space-y-2">
              <input
                type="text"
                placeholder="What do you need to get done today?"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAdd();
                }}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">Priority:</span>
                  {(['low', 'medium', 'high'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setNewPriority(p)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] uppercase font-bold transition-all ${
                        newPriority === p
                          ? p === 'high'
                            ? 'bg-rose-500 text-white'
                            : p === 'medium'
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-700 text-white'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className="px-4 py-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold rounded-xl text-xs transition-colors flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shadow-md shadow-teal-500/25"
          >
            Save Tasks
          </button>
        </div>
      </div>
    </div>
  );
};
