import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { LineChart as LineChartIcon, TrendingUp, Calendar, BarChart3 } from 'lucide-react';

const API_BASE = process.env.REACT_APP_BACKEND_URL || '';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="p-3 rounded-lg bg-[hsl(var(--card))] border border-[hsl(var(--border))] shadow-lg">
      <p className="text-xs text-[hsl(var(--muted-foreground))] mb-2 font-mono">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 text-xs">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-[hsl(var(--muted-foreground))]">{entry.name}:</span>
          <span className="font-bold tabular-nums">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function Timeline() {
  const [range, setRange] = useState('7');
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchScores();
  }, [range]);

  const fetchScores = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/scores/history?days=${range}`);
      if (res.ok) {
        const data = await res.json();
        setScores(data.map(s => ({
          ...s,
          date: s.date?.slice(5) || s.date, // Show MM-DD format
        })));
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const avgScore = scores.length > 0
    ? Math.round(scores.reduce((sum, s) => sum + (s.life_score || 0), 0) / scores.length)
    : 0;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Score Timeline</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">Track your progress over time</p>
        </div>
        <Tabs value={range} onValueChange={setRange} data-testid="timeline-range-tabs">
          <TabsList className="bg-[hsl(var(--secondary))]">
            <TabsTrigger value="7" className="data-[state=active]:bg-[hsl(var(--card))]" data-testid="timeline-range-7d-tab">7D</TabsTrigger>
            <TabsTrigger value="14" className="data-[state=active]:bg-[hsl(var(--card))]">14D</TabsTrigger>
            <TabsTrigger value="30" className="data-[state=active]:bg-[hsl(var(--card))]" data-testid="timeline-range-30d-tab">30D</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Life Score Trend */}
      <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm">
              <div className="p-2 rounded-lg bg-[hsl(var(--primary)/0.15)]">
                <TrendingUp size={16} className="text-[hsl(var(--primary))]" />
              </div>
              Life Score Trend
            </CardTitle>
            <Badge variant="outline" className="font-mono tabular-nums">
              Avg: {avgScore}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {scores.length > 0 ? (
            <ResponsiveContainer width="100%" height={250} data-testid="score-timeline-chart">
              <AreaChart data={scores}>
                <defs>
                  <linearGradient id="lifeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(184, 84%, 45%)" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="hsl(184, 84%, 45%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 12%, 18%)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(215, 16%, 70%)' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'hsl(215, 16%, 70%)' }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="life_score" name="Life Score" stroke="hsl(184, 84%, 45%)" fill="url(#lifeGrad)" strokeWidth={2} dot={{ r: 4, fill: 'hsl(184, 84%, 45%)' }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center">
              <div className="text-center">
                <BarChart3 size={32} className="mx-auto text-[hsl(var(--muted-foreground))] mb-2" />
                <p className="text-sm text-[hsl(var(--muted-foreground))]">No score data available yet</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Use "Simulate Week" on dashboard to generate data</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Domain Scores Chart */}
      <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <div className="p-2 rounded-lg bg-[hsl(var(--primary)/0.15)]">
              <LineChartIcon size={16} className="text-[hsl(var(--primary))]" />
            </div>
            Domain Scores
          </CardTitle>
        </CardHeader>
        <CardContent>
          {scores.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={scores}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 12%, 18%)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(215, 16%, 70%)' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'hsl(215, 16%, 70%)' }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="health_score" name="Health" stroke="hsl(184, 84%, 45%)" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="focus_score" name="Focus" stroke="hsl(92, 78%, 46%)" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="finance_score" name="Finance" stroke="hsl(41, 92%, 55%)" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="habit_score" name="Habits" stroke="hsl(210, 10%, 58%)" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center">
              <p className="text-sm text-[hsl(var(--muted-foreground))]">No data to display</p>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
