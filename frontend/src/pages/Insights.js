import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import {
  Lightbulb, Brain, Loader2, RefreshCw, TrendingUp,
  Heart, Wallet, Target, AlertCircle, ArrowRight, Sparkles
} from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL || '';

const domainConfig = {
  health: { icon: Heart, color: 'text-[hsl(var(--chart-1))]', bg: 'bg-[hsl(var(--chart-1)/0.15)]' },
  productivity: { icon: Brain, color: 'text-[hsl(var(--chart-2))]', bg: 'bg-[hsl(var(--chart-2)/0.15)]' },
  finance: { icon: Wallet, color: 'text-[hsl(var(--chart-3))]', bg: 'bg-[hsl(var(--chart-3)/0.15)]' },
  habits: { icon: Target, color: 'text-[hsl(var(--chart-5))]', bg: 'bg-[hsl(var(--chart-5)/0.15)]' },
  general: { icon: Lightbulb, color: 'text-[hsl(var(--primary))]', bg: 'bg-[hsl(var(--primary)/0.15)]' },
};

export default function Insights() {
  const [memories, setMemories] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [filterDomain, setFilterDomain] = useState(null);

  useEffect(() => {
    fetchMemories();
  }, []);

  const fetchMemories = async () => {
    try {
      const url = filterDomain
        ? `${API_BASE}/api/memories?domain=${filterDomain}`
        : `${API_BASE}/api/memories`;
      const res = await fetch(url);
      if (res.ok) setMemories(await res.json());
    } catch (e) { console.error(e); }
  };

  const analyzePatterns = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch(`${API_BASE}/api/memories/analyze`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        toast.success(`Found ${data.new_patterns} new patterns!`);
        fetchMemories();
      } else {
        toast.error('Analysis failed');
      }
    } catch (e) {
      toast.error('Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    fetchMemories();
  }, [filterDomain]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Behavioral Insights</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">What your AI has learned about your patterns</p>
        </div>
        <Button
          onClick={analyzePatterns}
          disabled={analyzing}
          className="gap-2"
          data-testid="analyze-patterns-button"
        >
          {analyzing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
          {analyzing ? 'Analyzing...' : 'Detect Patterns'}
        </Button>
      </div>

      {/* Domain Filters */}
      <div className="flex flex-wrap gap-2">
        <Badge
          variant={filterDomain === null ? 'default' : 'outline'}
          className="cursor-pointer"
          onClick={() => setFilterDomain(null)}
        >
          All ({memories.length})
        </Badge>
        {Object.entries(domainConfig).filter(([k]) => k !== 'general').map(([domain, config]) => {
          const Icon = config.icon;
          const count = memories.filter(m => m.domain === domain).length;
          return (
            <Badge
              key={domain}
              variant={filterDomain === domain ? 'default' : 'outline'}
              className="cursor-pointer gap-1 capitalize"
              onClick={() => setFilterDomain(domain === filterDomain ? null : domain)}
            >
              <Icon size={12} /> {domain} ({count})
            </Badge>
          );
        })}
      </div>

      {/* Memory Cards */}
      <div className="space-y-3">
        {memories.length === 0 && (
          <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
            <CardContent className="p-8 text-center">
              <Brain size={32} className="mx-auto text-[hsl(var(--muted-foreground))] mb-2" />
              <p className="text-sm text-[hsl(var(--muted-foreground))]">No patterns detected yet.</p>
              <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Log more data or click "Detect Patterns" to analyze.</p>
              <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Tip: Use "Simulate Week" on the dashboard to generate sample data.</p>
            </CardContent>
          </Card>
        )}
        {memories.map((memory, i) => {
          const config = domainConfig[memory.domain] || domainConfig.general;
          const Icon = config.icon;
          return (
            <motion.div
              key={memory._id || i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * i }}
            >
              <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]" data-testid="insight-card">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg shrink-0 ${config.bg}`}>
                      <Icon size={16} className={config.color} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{memory.pattern}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <Badge variant="outline" className="text-[10px] capitalize">{memory.domain}</Badge>
                        <span className="text-xs text-[hsl(var(--muted-foreground))]">
                          Observed {memory.evidence_count || 1}x
                        </span>
                        {memory.tags?.map((tag, j) => (
                          <Badge key={j} variant="secondary" className="text-[10px]">{tag}</Badge>
                        ))}
                      </div>
                      {memory.recommendation && (
                        <div className="mt-2 p-2 rounded bg-[hsl(var(--accent))] text-xs">
                          <Lightbulb size={10} className="inline mr-1 text-[hsl(var(--chart-3))]" />
                          {memory.recommendation}
                        </div>
                      )}
                    </div>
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
