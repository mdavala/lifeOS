import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Separator } from '../components/ui/separator';
import { Textarea } from '../components/ui/textarea';
import {
  Wallet, MessageSquare, Plus, TrendingUp, AlertTriangle,
  Receipt, Tag, Calendar, ArrowRight, Loader2
} from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL || '';

const categoryColors = {
  food: { bg: 'bg-orange-500/15', text: 'text-orange-400', border: 'border-orange-500/30' },
  shopping: { bg: 'bg-blue-500/15', text: 'text-blue-400', border: 'border-blue-500/30' },
  entertainment: { bg: 'bg-purple-500/15', text: 'text-purple-400', border: 'border-purple-500/30' },
  transport: { bg: 'bg-green-500/15', text: 'text-green-400', border: 'border-green-500/30' },
  utilities: { bg: 'bg-cyan-500/15', text: 'text-cyan-400', border: 'border-cyan-500/30' },
  rent: { bg: 'bg-red-500/15', text: 'text-red-400', border: 'border-red-500/30' },
  health: { bg: 'bg-pink-500/15', text: 'text-pink-400', border: 'border-pink-500/30' },
  education: { bg: 'bg-indigo-500/15', text: 'text-indigo-400', border: 'border-indigo-500/30' },
  subscriptions: { bg: 'bg-teal-500/15', text: 'text-teal-400', border: 'border-teal-500/30' },
  other: { bg: 'bg-gray-500/15', text: 'text-gray-400', border: 'border-gray-500/30' },
};

export default function Expenses({ onRefresh }) {
  const [smsText, setSmsText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parsedResult, setParsedResult] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    fetchExpenses();
    fetchSummary();
  }, []);

  const fetchExpenses = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/expenses?days=30`);
      if (res.ok) setExpenses(await res.json());
    } catch (e) { console.error(e); }
  };

  const fetchSummary = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/expenses/summary?days=30`);
      if (res.ok) setSummary(await res.json());
    } catch (e) { console.error(e); }
  };

  const parseSMS = async () => {
    if (!smsText.trim()) return;
    setParsing(true);
    setParsedResult(null);
    try {
      const res = await fetch(`${API_BASE}/api/expenses/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sms_text: smsText })
      });
      if (res.ok) {
        const data = await res.json();
        setParsedResult(data.parsed);
        toast.success('SMS parsed successfully!');
      } else {
        toast.error('Failed to parse SMS');
      }
    } catch (e) {
      toast.error('Failed to parse SMS');
    } finally {
      setParsing(false);
    }
  };

  const saveExpense = async () => {
    if (!parsedResult) return;
    try {
      const res = await fetch(`${API_BASE}/api/expenses/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...parsedResult, original_sms: smsText })
      });
      if (res.ok) {
        toast.success('Expense saved!');
        setSmsText('');
        setParsedResult(null);
        fetchExpenses();
        fetchSummary();
        onRefresh();
      }
    } catch (e) {
      toast.error('Failed to save expense');
    }
  };

  const getCategoryStyle = (cat) => categoryColors[cat] || categoryColors.other;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Smart Expenses</h1>
        <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">AI-powered expense tracking from SMS notifications</p>
      </div>

      {/* SMS Parser */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <div className="p-2 rounded-lg bg-[hsl(var(--chart-3)/0.15)]">
                <MessageSquare size={16} className="text-[hsl(var(--chart-3))]" />
              </div>
              Paste SMS / Notification
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              placeholder="Paste your bank SMS or spending notification here...&#10;&#10;Example: Your A/C ending 4532 debited by Rs.1,250.00 at Amazon.in on 15-Jan-2025"
              value={smsText}
              onChange={(e) => setSmsText(e.target.value)}
              className="font-mono text-sm min-h-[120px] bg-[hsl(var(--secondary))] border-[hsl(var(--border))]"
              data-testid="expense-sms-input"
            />
            <Button
              onClick={parseSMS}
              disabled={parsing || !smsText.trim()}
              className="w-full gap-2"
              data-testid="expense-parse-button"
            >
              {parsing ? <Loader2 size={16} className="animate-spin" /> : <Receipt size={16} />}
              {parsing ? 'AI Parsing...' : 'Parse with AI'}
            </Button>
          </CardContent>
        </Card>

        {/* Parsed Result */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <div className="p-2 rounded-lg bg-[hsl(var(--chart-3)/0.15)]">
                <Tag size={16} className="text-[hsl(var(--chart-3))]" />
              </div>
              Parsed Result
            </CardTitle>
          </CardHeader>
          <CardContent>
            {parsedResult ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-[hsl(var(--secondary))]">
                    <span className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Amount</span>
                    <p className="font-display text-2xl font-bold text-[hsl(var(--chart-3))] tabular-nums">
                      {parsedResult.currency || 'INR'} {parsedResult.amount?.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[hsl(var(--secondary))]">
                    <span className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Category</span>
                    <div className="mt-1">
                      <Badge className={`${getCategoryStyle(parsedResult.category).bg} ${getCategoryStyle(parsedResult.category).text} border ${getCategoryStyle(parsedResult.category).border} capitalize`}>
                        {parsedResult.category}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-[hsl(var(--muted-foreground))]">Merchant</span>
                    <span className="font-medium">{parsedResult.merchant}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[hsl(var(--muted-foreground))]">Confidence</span>
                    <Badge variant="outline" className="text-[10px]">{Math.round((parsedResult.confidence || 0) * 100)}%</Badge>
                  </div>
                  {parsedResult.date && (
                    <div className="flex justify-between text-sm">
                      <span className="text-[hsl(var(--muted-foreground))]">Date</span>
                      <span className="font-mono text-xs">{parsedResult.date}</span>
                    </div>
                  )}
                </div>
                <Button onClick={saveExpense} className="w-full gap-2 mt-2">
                  <Plus size={16} /> Save Expense
                </Button>
              </div>
            ) : (
              <div className="text-center py-8">
                <Receipt size={32} className="mx-auto text-[hsl(var(--muted-foreground))] mb-2" />
                <p className="text-sm text-[hsl(var(--muted-foreground))]">Paste an SMS and click parse to see results</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Summary */}
      {summary && summary.transaction_count > 0 && (
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <div className="p-2 rounded-lg bg-[hsl(var(--chart-3)/0.15)]">
                <TrendingUp size={16} className="text-[hsl(var(--chart-3))]" />
              </div>
              Monthly Summary ({summary.days} days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 rounded-lg bg-[hsl(var(--secondary))]">
                <span className="font-display text-2xl font-bold text-[hsl(var(--chart-3))] tabular-nums">
                  {summary.total_spent?.toLocaleString()}
                </span>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Total Spent</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-[hsl(var(--secondary))]">
                <span className="font-display text-2xl font-bold tabular-nums">{summary.transaction_count}</span>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Transactions</p>
              </div>
              {Object.entries(summary.by_category || {}).slice(0, 2).map(([cat, amount]) => (
                <div key={cat} className="text-center p-3 rounded-lg bg-[hsl(var(--secondary))]">
                  <span className="font-display text-2xl font-bold tabular-nums">{Math.round(amount).toLocaleString()}</span>
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1 capitalize">{cat}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Expense List */}
      <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
            Recent Expenses
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-96 overflow-y-auto" data-testid="expense-parsed-table">
            {expenses.length === 0 && (
              <p className="text-sm text-center text-[hsl(var(--muted-foreground))] py-4">No expenses recorded yet</p>
            )}
            {expenses.map((exp, i) => (
              <div key={exp._id || i} className="flex items-center gap-3 p-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--secondary))]">
                <div className={`p-2 rounded-lg ${getCategoryStyle(exp.category).bg}`}>
                  <Wallet size={14} className={getCategoryStyle(exp.category).text} />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium truncate block">{exp.merchant || exp.description || 'Unknown'}</span>
                  <span className="text-xs text-[hsl(var(--muted-foreground))] font-mono">{exp.date}</span>
                </div>
                <Badge variant="outline" className={`text-[10px] capitalize ${getCategoryStyle(exp.category).border} ${getCategoryStyle(exp.category).text}`}>
                  {exp.category}
                </Badge>
                <span className="font-mono text-sm font-medium tabular-nums">
                  {exp.currency || 'INR'} {exp.amount?.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
