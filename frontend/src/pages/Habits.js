import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Separator } from '../components/ui/separator';
import { Target, Plus, Trash2, Flame, TrendingUp, Calendar, Award } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL || '';

export default function Habits({ onRefresh }) {
  const [habits, setHabits] = useState([]);
  const [habitLogs, setHabitLogs] = useState([]);
  const [newHabit, setNewHabit] = useState('');
  const [newCategory, setNewCategory] = useState('general');
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    fetchHabits();
    fetchHabitLogs();
  }, []);

  const fetchHabits = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/habits`);
      if (res.ok) setHabits(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchHabitLogs = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/habits/logs?date=${today}&days=7`);
      if (res.ok) setHabitLogs(await res.json());
    } catch (e) { console.error(e); }
  };

  const addHabit = async () => {
    if (!newHabit.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/api/habits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newHabit, category: newCategory })
      });
      if (res.ok) {
        setNewHabit('');
        fetchHabits();
        toast.success('Habit created!');
      }
    } catch (e) { toast.error('Failed to create habit'); }
  };

  const toggleHabit = async (habitId) => {
    try {
      const res = await fetch(`${API_BASE}/api/habits/${habitId}/toggle?date=${today}`, { method: 'POST' });
      if (res.ok) {
        const result = await res.json();
        if (result.completed) {
          toast.success(`Habit completed! Streak: ${result.streak} days`);
        }
        fetchHabits();
        fetchHabitLogs();
        onRefresh();
      }
    } catch (e) { toast.error('Failed to toggle habit'); }
  };

  const deleteHabit = async (habitId) => {
    try {
      await fetch(`${API_BASE}/api/habits/${habitId}`, { method: 'DELETE' });
      fetchHabits();
      fetchHabitLogs();
      onRefresh();
    } catch (e) { toast.error('Failed to delete habit'); }
  };

  const isHabitCompletedToday = (habitId) => {
    return habitLogs.some(l => l.habit_id === habitId && l.date === today);
  };

  const completedToday = habits.filter(h => isHabitCompletedToday(h._id)).length;
  const completionRate = habits.length > 0 ? Math.round((completedToday / habits.length) * 100) : 0;

  // Generate last 7 days for the weekly grid
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split('T')[0];
  });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Habit Tracker</h1>
        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">Build consistency, one day at a time</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardContent className="p-4 text-center">
            <span className="font-display text-3xl font-bold text-[hsl(var(--chart-5))] tabular-nums">{completedToday}</span>
            <span className="text-lg text-[hsl(var(--muted-foreground))]">/</span>
            <span className="font-display text-lg text-[hsl(var(--muted-foreground))]">{habits.length}</span>
            <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Done Today</p>
          </CardContent>
        </Card>
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardContent className="p-4 text-center">
            <span className="font-display text-3xl font-bold text-[hsl(var(--chart-3))] tabular-nums">{completionRate}%</span>
            <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Completion Rate</p>
          </CardContent>
        </Card>
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardContent className="p-4 text-center">
            <span className="font-display text-3xl font-bold text-[hsl(var(--chart-4))] tabular-nums">
              {Math.max(0, ...habits.map(h => h.current_streak || 0))}
            </span>
            <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Best Active Streak</p>
          </CardContent>
        </Card>
      </div>

      {/* Add Habit */}
      <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <CardContent className="p-4">
          <div className="flex gap-2">
            <Input
              placeholder="Add a new habit..."
              value={newHabit}
              onChange={(e) => setNewHabit(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addHabit()}
              data-testid="habit-name-input"
            />
            <div className="flex gap-1">
              {['health', 'productivity', 'wellness', 'learning'].map(c => (
                <Badge
                  key={c} variant={newCategory === c ? 'default' : 'outline'}
                  className="cursor-pointer capitalize text-[10px] whitespace-nowrap"
                  onClick={() => setNewCategory(c)}
                >
                  {c}
                </Badge>
              ))}
            </div>
            <Button onClick={addHabit} data-testid="add-habit-button">
              <Plus size={16} />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Habit List */}
      <div className="space-y-3" data-testid="habit-list">
        {habits.length === 0 && (
          <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
            <CardContent className="p-8 text-center">
              <Target size={32} className="mx-auto text-[hsl(var(--muted-foreground))] mb-2" />
              <p className="text-sm text-[hsl(var(--muted-foreground))]">No habits yet. Add one above to start tracking!</p>
            </CardContent>
          </Card>
        )}
        {habits.map((habit) => {
          const done = isHabitCompletedToday(habit._id);
          return (
            <motion.div key={habit._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className={`border-[hsl(var(--border))] bg-[hsl(var(--card))] ${done ? 'border-l-2 border-l-[hsl(var(--success))]' : ''}`}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={done}
                      onCheckedChange={() => toggleHabit(habit._id)}
                      data-testid="habit-item-checkbox"
                    />
                    <div className="flex-1">
                      <span className={`text-sm font-medium ${done ? 'line-through opacity-60' : ''}`}>
                        {habit.name}
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-[10px] capitalize">{habit.category}</Badge>
                        {habit.current_streak > 0 && (
                          <div className="flex items-center gap-1 text-xs text-[hsl(var(--chart-3))]" data-testid="habit-streak-count">
                            <Flame size={12} /> {habit.current_streak} day streak
                          </div>
                        )}
                      </div>
                    </div>
                    {/* Weekly grid */}
                    <div className="hidden md:flex gap-1">
                      {last7Days.map((day) => {
                        const logged = habitLogs.some(l => l.habit_id === habit._id && l.date === day);
                        const isToday = day === today;
                        return (
                          <div
                            key={day}
                            className={`w-5 h-5 rounded-sm border ${
                              logged
                                ? 'bg-[hsl(var(--success))] border-[hsl(var(--success))]'
                                : isToday
                                ? 'border-[hsl(var(--primary))] border-dashed'
                                : 'border-[hsl(var(--border))] bg-[hsl(var(--secondary))]'
                            }`}
                            title={day}
                          />
                        );
                      })}
                    </div>
                    <div className="text-xs text-[hsl(var(--muted-foreground))] tabular-nums">
                      {habit.total_completions || 0} total
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteHabit(habit._id)}>
                      <Trash2 size={14} className="text-[hsl(var(--muted-foreground))]" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
