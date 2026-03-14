import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import {
  Heart, Brain, Wallet, Target, Droplets, Timer, ListTodo,
  MessageSquare, TrendingUp, TrendingDown, Minus, Sparkles,
  Moon, Dumbbell, UtensilsCrossed, ArrowRight, Zap, Database, Lightbulb,
  Calendar, Clock, MapPin
} from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL || '';

function LifeScoreRing({ score = 0, size = 200 }) {
  const radius = (size - 24) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;
  const center = size / 2;

  const getScoreColor = (s) => {
    if (s >= 80) return 'hsl(92, 78%, 46%)';
    if (s >= 60) return 'hsl(184, 84%, 45%)';
    if (s >= 40) return 'hsl(41, 92%, 55%)';
    return 'hsl(0, 78%, 56%)';
  };

  const getLabel = (s) => {
    if (s >= 80) return 'Excellent';
    if (s >= 60) return 'Good';
    if (s >= 40) return 'Fair';
    return 'Needs Work';
  };

  return (
    <div className="life-score-ring relative" data-testid="life-score-ring">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={center} cy={center} r={radius} fill="none" stroke="hsl(220, 12%, 18%)" strokeWidth="10" />
        <motion.circle
          cx={center} cy={center} r={radius} fill="none"
          stroke={getScoreColor(score)} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="font-display text-5xl font-bold tabular-nums"
          style={{ color: getScoreColor(score) }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          data-testid="life-score-value"
        >
          {score}
        </motion.span>
        <span className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider mt-1">Life Score</span>
        <Badge variant="outline" className="mt-2 text-[10px]" style={{ borderColor: getScoreColor(score), color: getScoreColor(score) }}>
          {getLabel(score)}
        </Badge>
      </div>
    </div>
  );
}

function DomainScoreCard({ title, score, icon: Icon, accentVar, index, onClick }) {
  const getLabel = (s) => {
    if (s >= 80) return { text: 'Great', variant: 'default' };
    if (s >= 60) return { text: 'Good', variant: 'secondary' };
    if (s >= 40) return { text: 'OK', variant: 'outline' };
    return { text: 'Needs Work', variant: 'destructive' };
  };
  const label = getLabel(score);
  const accentColor = `hsl(var(${accentVar}))`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 * index, duration: 0.4 }}
      onClick={onClick}
      className="cursor-pointer"
    >
      <Card className="score-card border-[hsl(var(--border))] bg-[hsl(var(--card))] hover:border-[hsl(var(--ring))/0.3]">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg" style={{ backgroundColor: `hsl(var(${accentVar}) / 0.15)` }}>
                <Icon size={16} style={{ color: accentColor }} />
              </div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">{title}</span>
            </div>
            <Badge variant={label.variant} className="text-[10px]">{label.text}</Badge>
          </div>
          <div className="flex items-end gap-2 mb-2">
            <span className="font-display text-3xl font-bold tabular-nums" style={{ color: accentColor }}>{score}</span>
            <span className="text-xs text-[hsl(var(--muted-foreground))] mb-1">/100</span>
          </div>
          <Progress value={score} className="h-1.5" style={{ '--progress-color': accentColor }} />
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function Dashboard({ data, loading, onRefresh }) {
  const navigate = useNavigate();
  const scores = data?.scores || {};

  const handleSimulate = async () => {
    try {
      toast.loading('Generating simulated data...');
      const res = await fetch(`${API_BASE}/api/simulate/week`, { method: 'POST' });
      if (res.ok) {
        toast.dismiss();
        toast.success('Week of data simulated! Refreshing...');
        onRefresh();
      }
    } catch (e) {
      toast.dismiss();
      toast.error('Failed to simulate data');
    }
  };

  const handleQuickWater = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/health/water`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ glasses: 1 })
      });
      if (res.ok) {
        const result = await res.json();
        toast.success(`Water logged! Total: ${result.water_glasses} glasses`);
        onRefresh();
      }
    } catch (e) {
      toast.error('Failed to log water');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 flex items-center justify-center p-8">
            <div className="w-48 h-48 rounded-full bg-[hsl(var(--muted))] animate-pulse" />
          </div>
          <div className="lg:col-span-7 grid grid-cols-2 gap-4">
            {[1,2,3,4].map(i => (
              <div key={i} className="h-32 rounded-xl bg-[hsl(var(--muted))] animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Mission Control</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">Your daily performance at a glance</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleSimulate} data-testid="simulate-data-button">
            <Database size={14} className="mr-1" /> Simulate Week
          </Button>
        </div>
      </div>

      {/* Scores grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Life Score Ring */}
        <div className="lg:col-span-5">
          <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))] h-full">
            <CardContent className="flex flex-col items-center justify-center p-8">
              <LifeScoreRing score={scores.life_score || 0} size={220} />
              <div className="flex items-center gap-4 mt-4 text-xs text-[hsl(var(--muted-foreground))]">
                <div className="flex items-center gap-1">
                  <Moon size={12} /> Sleep: {data?.health?.sleep_hours || 0}h
                </div>
                <div className="flex items-center gap-1">
                  <Droplets size={12} /> Water: {data?.health?.water_glasses || 0}
                </div>
                <div className="flex items-center gap-1">
                  <Dumbbell size={12} /> {data?.health?.exercise_minutes || 0}min
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Domain Score Cards */}
        <div className="lg:col-span-7 grid grid-cols-2 gap-4">
          <DomainScoreCard
            title="Health" score={scores.health_score || 0}
            icon={Heart} accentVar="--chart-1" index={0}
            onClick={() => navigate('/health')}
          />
          <DomainScoreCard
            title="Focus" score={scores.focus_score || 0}
            icon={Brain} accentVar="--chart-2" index={1}
            onClick={() => navigate('/productivity')}
          />
          <DomainScoreCard
            title="Financial" score={scores.finance_score || 0}
            icon={Wallet} accentVar="--chart-3" index={2}
            onClick={() => navigate('/expenses')}
          />
          <DomainScoreCard
            title="Habits" score={scores.habit_score || 0}
            icon={Target} accentVar="--chart-5" index={3}
            onClick={() => navigate('/habits')}
          />
        </div>
      </div>

      {/* Quick Actions */}
      <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button size="sm" onClick={handleQuickWater} data-testid="quick-action-log-water-button">
            <Droplets size={14} className="mr-1" /> Log Water
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/productivity')} data-testid="quick-action-start-focus-button">
            <Timer size={14} className="mr-1" /> Start Focus
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/productivity')} data-testid="quick-action-add-task-button">
            <ListTodo size={14} className="mr-1" /> Add Task
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/expenses')} data-testid="quick-action-parse-sms-button">
            <Wallet size={14} className="mr-1" /> Parse SMS
          </Button>
          <Button size="sm" variant="secondary" onClick={() => navigate('/coach')} data-testid="quick-action-evening-reflection-button">
            <Sparkles size={14} className="mr-1" /> AI Brief
          </Button>
        </CardContent>
      </Card>

      {/* Upcoming Meetings */}
      {(data?.upcoming_meetings?.length > 0) && (
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
                <Calendar size={14} className="inline mr-1 text-[hsl(var(--primary))]" />
                Upcoming Meetings
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/calendar')} data-testid="dashboard-view-calendar">
                View All <ArrowRight size={14} className="ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.upcoming_meetings.map((meeting, i) => {
                const meetingDate = new Date(meeting.date + 'T00:00:00');
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const tomorrow = new Date(today);
                tomorrow.setDate(tomorrow.getDate() + 1);
                let dayLabel = meetingDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                if (meetingDate.getTime() === today.getTime()) dayLabel = 'Today';
                if (meetingDate.getTime() === tomorrow.getTime()) dayLabel = 'Tomorrow';
                const [h, m] = (meeting.start_time || '00:00').split(':');
                const hour = parseInt(h);
                const ampm = hour >= 12 ? 'PM' : 'AM';
                const hour12 = hour % 12 || 12;
                const timeStr = `${hour12}:${m} ${ampm}`;
                return (
                  <div
                    key={meeting._id || i}
                    className="flex items-center gap-3 p-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--secondary))] cursor-pointer hover:border-[hsl(var(--ring))/0.3]"
                    onClick={() => navigate('/calendar')}
                  >
                    <div className="w-10 h-10 rounded-lg bg-[hsl(var(--primary)/0.1)] flex flex-col items-center justify-center">
                      <span className="text-[10px] text-[hsl(var(--primary))] font-bold uppercase">{dayLabel.split(' ')[0]}</span>
                      <span className="text-xs font-bold text-[hsl(var(--primary))]">{meetingDate.getDate()}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium">{meeting.title}</span>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-[hsl(var(--muted-foreground))]">
                        <Clock size={10} /> <span>{timeStr}</span>
                        <span>({meeting.duration_minutes}min)</span>
                        {meeting.location && (
                          <><MapPin size={10} /> <span className="truncate">{meeting.location}</span></>
                        )}
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] capitalize">{meeting.status}</Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Today's Summary + Latest Brief */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Today's Quick Stats */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Today's Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <ListTodo size={14} className="text-[hsl(var(--chart-2))]" />
                <span>Tasks</span>
              </div>
              <span className="font-mono text-sm">{data?.productivity?.tasks_completed || 0} done / {(data?.productivity?.tasks_pending || 0) + (data?.productivity?.tasks_completed || 0)} total</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <Timer size={14} className="text-[hsl(var(--chart-2))]" />
                <span>Focus Time</span>
              </div>
              <span className="font-mono text-sm">{data?.productivity?.focus_minutes || 0} min</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <Target size={14} className="text-[hsl(var(--chart-5))]" />
                <span>Habits</span>
              </div>
              <span className="font-mono text-sm">{data?.habits?.completed_today || 0} / {data?.habits?.total || 0}</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <Wallet size={14} className="text-[hsl(var(--chart-3))]" />
                <span>Spent Today</span>
              </div>
              <span className="font-mono text-sm">Rs. {(data?.finance?.spent_today || 0).toLocaleString()}</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <Lightbulb size={14} className="text-[hsl(var(--primary))]" />
                <span>Patterns Learned</span>
              </div>
              <span className="font-mono text-sm">{data?.memories_count || 0}</span>
            </div>
          </CardContent>
        </Card>

        {/* Latest AI Brief */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
                <Sparkles size={14} className="inline mr-1 text-[hsl(var(--primary))]" />
                Latest AI Brief
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/coach')} data-testid="dashboard-latest-brief">
                View All <ArrowRight size={14} className="ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {data?.latest_brief?.content ? (
              <div className="space-y-3">
                <p className="text-sm font-medium">{data.latest_brief.content.greeting}</p>
                {data.latest_brief.content.nudges?.slice(0, 3).map((nudge, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-[hsl(var(--muted-foreground))]">
                    <Zap size={12} className="mt-0.5 text-[hsl(var(--chart-3))] shrink-0" />
                    <span>{nudge}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <Sparkles size={24} className="mx-auto text-[hsl(var(--muted-foreground))] mb-2" />
                <p className="text-sm text-[hsl(var(--muted-foreground))]">No brief yet today</p>
                <Button size="sm" variant="outline" className="mt-2" onClick={() => navigate('/coach')}>
                  Generate Brief
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
