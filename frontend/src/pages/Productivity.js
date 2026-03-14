import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import { Checkbox } from '../components/ui/checkbox';
import {
  Timer, Play, Pause, Square, Plus, ListTodo, CheckCircle2,
  Circle, Trash2, Clock, Zap, Brain, Tag
} from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL || '';

function FocusTimer({ onSessionComplete }) {
  const [isRunning, setIsRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [tag, setTag] = useState('deep_work');
  const intervalRef = useRef(null);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isRunning]);

  const formatTime = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const endSession = async () => {
    setIsRunning(false);
    const minutes = Math.round(seconds / 60);
    if (minutes < 1) {
      toast.info('Session too short to save');
      setSeconds(0);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/focus-sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ duration_minutes: minutes, tag })
      });
      if (res.ok) {
        toast.success(`Focus session saved: ${minutes} minutes`);
        onSessionComplete();
      }
    } catch (e) {
      toast.error('Failed to save session');
    }
    setSeconds(0);
  };

  return (
    <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <div className="p-2 rounded-lg bg-[hsl(var(--chart-2)/0.15)]">
            <Timer size={16} className="text-[hsl(var(--chart-2))]" />
          </div>
          Focus Timer
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center" data-testid="focus-timer">
          <span className="font-mono text-5xl md:text-6xl font-bold text-[hsl(var(--chart-2))] tabular-nums">
            {formatTime(seconds)}
          </span>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {['deep_work', 'study', 'creative', 'admin'].map(t => (
            <Badge
              key={t} variant={tag === t ? 'default' : 'outline'}
              className="cursor-pointer capitalize"
              onClick={() => setTag(t)}
            >
              {t.replace('_', ' ')}
            </Badge>
          ))}
        </div>
        <div className="flex justify-center gap-3">
          {!isRunning ? (
            <Button size="lg" onClick={() => setIsRunning(true)} data-testid="focus-timer-start-button" className="gap-2">
              <Play size={16} /> Start
            </Button>
          ) : (
            <>
              <Button size="lg" variant="outline" onClick={() => setIsRunning(false)} data-testid="focus-timer-pause-button" className="gap-2">
                <Pause size={16} /> Pause
              </Button>
              <Button size="lg" variant="destructive" onClick={endSession} data-testid="focus-timer-end-button" className="gap-2">
                <Square size={16} /> End
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Productivity({ onRefresh }) {
  const [tasks, setTasks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [newTask, setNewTask] = useState('');
  const [newPriority, setNewPriority] = useState('medium');

  useEffect(() => {
    fetchTasks();
    fetchSessions();
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/tasks`);
      if (res.ok) setTasks(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchSessions = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/focus-sessions`);
      if (res.ok) setSessions(await res.json());
    } catch (e) { console.error(e); }
  };

  const addTask = async () => {
    if (!newTask.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/api/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTask, priority: newPriority })
      });
      if (res.ok) {
        setNewTask('');
        fetchTasks();
        toast.success('Task added');
        onRefresh();
      }
    } catch (e) {
      toast.error('Failed to add task');
    }
  };

  const toggleTask = async (taskId, currentStatus) => {
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      await fetch(`${API_BASE}/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      fetchTasks();
      onRefresh();
    } catch (e) { toast.error('Failed to update task'); }
  };

  const deleteTask = async (taskId) => {
    try {
      await fetch(`${API_BASE}/api/tasks/${taskId}`, { method: 'DELETE' });
      fetchTasks();
      onRefresh();
    } catch (e) { toast.error('Failed to delete task'); }
  };

  const totalFocusMinutes = sessions.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);
  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const completedTasks = tasks.filter(t => t.status === 'completed');

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Productivity Hub</h1>
        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">Track focus sessions and manage tasks</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Focus Timer */}
        <FocusTimer onSessionComplete={() => { fetchSessions(); onRefresh(); }} />

        {/* Focus Stats */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <div className="p-2 rounded-lg bg-[hsl(var(--chart-2)/0.15)]">
                <Zap size={16} className="text-[hsl(var(--chart-2))]" />
              </div>
              Focus Stats
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 rounded-lg bg-[hsl(var(--secondary))]">
                <span className="font-display text-3xl font-bold text-[hsl(var(--chart-2))] tabular-nums">{totalFocusMinutes}</span>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Total Minutes</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-[hsl(var(--secondary))]">
                <span className="font-display text-3xl font-bold text-[hsl(var(--chart-2))] tabular-nums">{sessions.length}</span>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Sessions</p>
              </div>
            </div>
            {sessions.length > 0 && (
              <div className="space-y-2 max-h-36 overflow-y-auto">
                {sessions.slice(0, 5).map((s, i) => (
                  <div key={i} className="flex items-center justify-between text-xs p-2 rounded bg-[hsl(var(--secondary))]">
                    <div className="flex items-center gap-2">
                      <Clock size={12} className="text-[hsl(var(--muted-foreground))]" />
                      <span className="font-mono">{s.duration_minutes} min</span>
                    </div>
                    <Badge variant="outline" className="text-[10px] capitalize">{(s.tag || 'deep work').replace('_', ' ')}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tasks */}
      <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <div className="p-2 rounded-lg bg-[hsl(var(--chart-2)/0.15)]">
              <ListTodo size={16} className="text-[hsl(var(--chart-2))]" />
            </div>
            Tasks ({pendingTasks.length} pending, {completedTasks.length} done)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add task */}
          <div className="flex gap-2" data-testid="task-quick-add">
            <Input
              placeholder="Add a new task..."
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTask()}
              data-testid="task-input"
            />
            <div className="flex gap-1">
              {['low', 'medium', 'high'].map(p => (
                <Badge
                  key={p} variant={newPriority === p ? 'default' : 'outline'}
                  className="cursor-pointer capitalize text-[10px]"
                  onClick={() => setNewPriority(p)}
                >
                  {p}
                </Badge>
              ))}
            </div>
            <Button onClick={addTask} data-testid="add-task-button">
              <Plus size={16} />
            </Button>
          </div>

          <Separator />

          {/* Task list */}
          <div className="space-y-2 max-h-96 overflow-y-auto" data-testid="task-table">
            {tasks.length === 0 && (
              <p className="text-sm text-center text-[hsl(var(--muted-foreground))] py-4">No tasks yet. Add one above!</p>
            )}
            {tasks.map((task) => (
              <motion.div
                key={task._id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex items-center gap-3 p-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--secondary))] ${
                  task.status === 'completed' ? 'opacity-60' : ''
                }`}
              >
                <Checkbox
                  checked={task.status === 'completed'}
                  onCheckedChange={() => toggleTask(task._id, task.status)}
                  data-testid={`task-checkbox-${task._id}`}
                />
                <span className={`flex-1 text-sm ${task.status === 'completed' ? 'line-through' : ''}`}>
                  {task.title}
                </span>
                <Badge variant="outline" className={`text-[10px] capitalize ${
                  task.priority === 'high' ? 'border-red-500/50 text-red-400' :
                  task.priority === 'medium' ? 'border-amber-500/50 text-amber-400' :
                  'border-green-500/50 text-green-400'
                }`}>
                  {task.priority}
                </Badge>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteTask(task._id)}>
                  <Trash2 size={14} className="text-[hsl(var(--muted-foreground))]" />
                </Button>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
