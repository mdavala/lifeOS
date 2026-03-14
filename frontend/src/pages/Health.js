import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Slider } from '../components/ui/slider';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import { Moon, Droplets, Dumbbell, UtensilsCrossed, Plus, Minus, Save, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL || '';

export default function Health({ onRefresh }) {
  const [healthLog, setHealthLog] = useState({
    sleep_hours: 0, sleep_quality: 5, water_glasses: 0,
    exercise_minutes: 0, exercise_type: '', meals_logged: 0, meal_notes: ''
  });
  const [saving, setSaving] = useState(false);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    fetchTodayLog();
  }, []);

  const fetchTodayLog = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/health/log?date=${today}`);
      if (res.ok) {
        const data = await res.json();
        setHealthLog(prev => ({ ...prev, ...data }));
      }
    } catch (e) { console.error(e); }
  };

  const saveLog = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/health/log`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...healthLog, date: today })
      });
      if (res.ok) {
        toast.success('Health log saved!');
        // Recompute scores
        await fetch(`${API_BASE}/api/scores/compute?date=${today}`, { method: 'POST' });
        onRefresh();
      }
    } catch (e) {
      toast.error('Failed to save health log');
    } finally {
      setSaving(false);
    }
  };

  const addWater = async (amount) => {
    try {
      const res = await fetch(`${API_BASE}/api/health/water`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ glasses: amount, date: today })
      });
      if (res.ok) {
        const result = await res.json();
        setHealthLog(prev => ({ ...prev, water_glasses: result.water_glasses }));
        toast.success(`Water: ${result.water_glasses} glasses`);
        onRefresh();
      }
    } catch (e) {
      toast.error('Failed to log water');
    }
  };

  const waterProgress = Math.min(100, (healthLog.water_glasses / 8) * 100);
  const sleepProgress = Math.min(100, (healthLog.sleep_hours / 8) * 100);
  const exerciseProgress = Math.min(100, (healthLog.exercise_minutes / 45) * 100);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Health & Wellness</h1>
        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">Track your daily health metrics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Water Tracker */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <div className="p-2 rounded-lg bg-[hsl(var(--chart-1)/0.15)]">
                <Droplets size={16} className="text-[hsl(var(--chart-1))]" />
              </div>
              Hydration Tracker
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center">
              <span className="font-display text-5xl font-bold text-[hsl(var(--chart-1))] tabular-nums" data-testid="water-count">
                {healthLog.water_glasses}
              </span>
              <span className="text-lg text-[hsl(var(--muted-foreground))]">/8 glasses</span>
            </div>
            <Progress value={waterProgress} className="h-2" data-testid="water-goal-progress" />
            <div className="flex justify-center gap-3">
              <Button size="lg" onClick={() => addWater(1)} data-testid="water-add-250ml-button" className="gap-2">
                <Plus size={16} /> Add Glass
              </Button>
              <Button size="lg" variant="outline" onClick={() => addWater(-1)} disabled={healthLog.water_glasses <= 0}>
                <Minus size={16} /> Remove
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Sleep Tracker */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <div className="p-2 rounded-lg bg-[hsl(var(--chart-1)/0.15)]">
                <Moon size={16} className="text-[hsl(var(--chart-1))]" />
              </div>
              Sleep Tracking
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4" data-testid="sleep-log-form">
            <div className="space-y-2">
              <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Hours Slept</label>
              <div className="flex items-center gap-3">
                <Input
                  type="number" step="0.5" min="0" max="24"
                  value={healthLog.sleep_hours}
                  onChange={(e) => setHealthLog(prev => ({ ...prev, sleep_hours: parseFloat(e.target.value) || 0 }))}
                  className="w-24 font-mono text-center text-lg"
                  data-testid="sleep-hours-input"
                />
                <span className="text-sm text-[hsl(var(--muted-foreground))]">hours</span>
                <Progress value={sleepProgress} className="flex-1 h-2" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">
                Sleep Quality: <span className="text-[hsl(var(--foreground))] font-bold">{healthLog.sleep_quality}/10</span>
              </label>
              <Slider
                value={[healthLog.sleep_quality]}
                onValueChange={(v) => setHealthLog(prev => ({ ...prev, sleep_quality: v[0] }))}
                max={10} min={1} step={1}
                data-testid="sleep-quality-slider"
              />
            </div>
          </CardContent>
        </Card>

        {/* Exercise */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <div className="p-2 rounded-lg bg-[hsl(var(--chart-2)/0.15)]">
                <Dumbbell size={16} className="text-[hsl(var(--chart-2))]" />
              </div>
              Physical Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Exercise Duration</label>
              <div className="flex items-center gap-3">
                <Input
                  type="number" min="0" max="300"
                  value={healthLog.exercise_minutes}
                  onChange={(e) => setHealthLog(prev => ({ ...prev, exercise_minutes: parseInt(e.target.value) || 0 }))}
                  className="w-24 font-mono text-center text-lg"
                  data-testid="exercise-minutes-input"
                />
                <span className="text-sm text-[hsl(var(--muted-foreground))]">minutes</span>
                <Progress value={exerciseProgress} className="flex-1 h-2" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Type</label>
              <div className="flex flex-wrap gap-2">
                {['Walking', 'Running', 'Gym', 'Yoga', 'Swimming', 'Cycling'].map(type => (
                  <Badge
                    key={type}
                    variant={healthLog.exercise_type === type.toLowerCase() ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => setHealthLog(prev => ({ ...prev, exercise_type: type.toLowerCase() }))}
                  >
                    {type}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Meals */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <div className="p-2 rounded-lg bg-[hsl(var(--chart-3)/0.15)]">
                <UtensilsCrossed size={16} className="text-[hsl(var(--chart-3))]" />
              </div>
              Meals Tracker
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Meals Logged Today</label>
              <div className="flex items-center gap-3">
                {[1, 2, 3, 4].map(n => (
                  <Button
                    key={n}
                    variant={healthLog.meals_logged >= n ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setHealthLog(prev => ({ ...prev, meals_logged: n }))}
                    data-testid={`meal-button-${n}`}
                  >
                    {n}
                  </Button>
                ))}
                <span className="text-xs text-[hsl(var(--muted-foreground))]">meals</span>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Notes</label>
              <Input
                placeholder="What did you eat today?"
                value={healthLog.meal_notes}
                onChange={(e) => setHealthLog(prev => ({ ...prev, meal_notes: e.target.value }))}
                data-testid="meal-notes-input"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button size="lg" onClick={saveLog} disabled={saving} data-testid="save-health-log-button">
          <Save size={16} className="mr-2" />
          {saving ? 'Saving...' : 'Save Health Log'}
        </Button>
      </div>
    </motion.div>
  );
}
