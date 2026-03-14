import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { ScrollArea } from '../components/ui/scroll-area';
import { Separator } from '../components/ui/separator';
import {
  Sparkles, Sun, Clock, Moon, Loader2, RefreshCw,
  Zap, AlertTriangle, CheckCircle2, MessageSquare, ChevronRight
} from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL || '';

const briefTypeConfig = {
  morning: { icon: Sun, label: 'Morning Brief', color: 'text-amber-400', description: 'Start your day with clarity' },
  midday: { icon: Clock, label: 'Midday Check', color: 'text-[hsl(var(--primary))]', description: 'Stay on track' },
  evening: { icon: Moon, label: 'Evening Reflection', color: 'text-indigo-400', description: 'Review and plan ahead' },
};

function BriefContent({ brief }) {
  if (!brief) return null;
  const content = brief.content || brief;

  const getTypeIcon = (type) => {
    switch (type) {
      case 'action': return <Zap size={14} className="text-[hsl(var(--chart-3))]" />;
      case 'reminder': return <AlertTriangle size={14} className="text-[hsl(var(--warning))]" />;
      case 'encouragement': return <CheckCircle2 size={14} className="text-[hsl(var(--success))]" />;
      default: return <MessageSquare size={14} className="text-[hsl(var(--primary))]" />;
    }
  };

  return (
    <div className="space-y-4">
      {content.greeting && (
        <p className="text-base font-medium text-[hsl(var(--foreground))]">{content.greeting}</p>
      )}
      {content.sections?.map((section, i) => (
        <div key={i} className="p-3 rounded-lg bg-[hsl(var(--secondary))] border border-[hsl(var(--border))]">
          <div className="flex items-center gap-2 mb-1">
            {getTypeIcon(section.type)}
            <span className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">{section.title}</span>
          </div>
          <p className="text-sm text-[hsl(var(--foreground))] leading-relaxed">{section.content}</p>
        </div>
      ))}
      {content.nudges?.length > 0 && (
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Action Items</span>
          {content.nudges.map((nudge, i) => (
            <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-[hsl(var(--accent))]">
              <ChevronRight size={14} className="mt-0.5 text-[hsl(var(--primary))] shrink-0" />
              <span className="text-sm">{nudge}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Coach() {
  const [activeTab, setActiveTab] = useState('morning');
  const [generating, setGenerating] = useState(false);
  const [currentBrief, setCurrentBrief] = useState(null);
  const [briefHistory, setBriefHistory] = useState([]);

  useEffect(() => {
    fetchBriefs();
  }, []);

  const fetchBriefs = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/coach/briefs?days=7`);
      if (res.ok) {
        const data = await res.json();
        setBriefHistory(data);
        // Show latest brief for current tab
        const latest = data.find(b => b.type === activeTab);
        if (latest) setCurrentBrief(latest);
      }
    } catch (e) { console.error(e); }
  };

  const generateBrief = async (type) => {
    setGenerating(true);
    try {
      const res = await fetch(`${API_BASE}/api/coach/brief`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief_type: type })
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentBrief({ content: data.brief, type: data.type, date: data.date });
        toast.success(`${briefTypeConfig[type].label} generated!`);
        fetchBriefs();
      } else {
        toast.error('Failed to generate brief');
      }
    } catch (e) {
      toast.error('Failed to generate brief');
    } finally {
      setGenerating(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    const latest = briefHistory.find(b => b.type === tab);
    setCurrentBrief(latest || null);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">AI Coach</h1>
        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">Your personalized daily coaching powered by AI</p>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} data-testid="ai-coach-tabs">
        <TabsList className="grid w-full grid-cols-3 bg-[hsl(var(--secondary))]">
          {Object.entries(briefTypeConfig).map(([key, config]) => {
            const Icon = config.icon;
            return (
              <TabsTrigger key={key} value={key} className="gap-2 data-[state=active]:bg-[hsl(var(--card))]">
                <Icon size={14} className={config.color} />
                <span className="hidden sm:inline">{config.label}</span>
                <span className="sm:hidden text-xs">{key.charAt(0).toUpperCase() + key.slice(1)}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {Object.entries(briefTypeConfig).map(([key, config]) => (
          <TabsContent key={key} value={key} className="space-y-4 mt-4">
            <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Sparkles size={16} className="text-[hsl(var(--primary))]" />
                    {config.label}
                  </CardTitle>
                  <Button
                    size="sm"
                    onClick={() => generateBrief(key)}
                    disabled={generating}
                    data-testid="ai-coach-generate-button"
                    className="gap-2"
                  >
                    {generating ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                    Generate
                  </Button>
                </div>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">{config.description}</p>
              </CardHeader>
              <CardContent>
                {currentBrief && currentBrief.type === key ? (
                  <BriefContent brief={currentBrief} />
                ) : (
                  <div className="text-center py-8">
                    <Sparkles size={32} className="mx-auto text-[hsl(var(--muted-foreground))] mb-2" />
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">No {config.label.toLowerCase()} yet today</p>
                    <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Click Generate to get your personalized brief</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      {/* Brief History */}
      <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
            Recent Briefs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-64 overflow-y-auto" data-testid="ai-coach-history-list">
            {briefHistory.length === 0 && (
              <p className="text-sm text-center text-[hsl(var(--muted-foreground))] py-4">No briefs generated yet</p>
            )}
            {briefHistory.map((brief, i) => {
              const config = briefTypeConfig[brief.type] || briefTypeConfig.morning;
              const Icon = config.icon;
              return (
                <div
                  key={i}
                  className="flex items-center gap-3 p-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--secondary))] cursor-pointer hover:border-[hsl(var(--ring))/0.3]"
                  onClick={() => { setActiveTab(brief.type); setCurrentBrief(brief); }}
                >
                  <Icon size={16} className={config.color} />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium">{config.label}</span>
                    <span className="text-xs text-[hsl(var(--muted-foreground))] ml-2">{brief.date}</span>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    {brief.content?.mood || 'neutral'}
                  </Badge>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
