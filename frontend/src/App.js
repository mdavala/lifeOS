import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Toaster, toast } from 'sonner';
import {
  LayoutDashboard, Heart, Brain, Target, Wallet, Sparkles, LineChart, Lightbulb,
  Menu, X, Plus, Droplets, Timer, ListTodo, MessageSquare, ChevronRight, Calendar
} from 'lucide-react';
import { Button } from './components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from './components/ui/sheet';
import Dashboard from './pages/Dashboard';
import Health from './pages/Health';
import Productivity from './pages/Productivity';
import Habits from './pages/Habits';
import Expenses from './pages/Expenses';
import Coach from './pages/Coach';
import Insights from './pages/Insights';
import Timeline from './pages/Timeline';
import Meetings from './pages/Meetings';
import './App.css';

const API_BASE = process.env.REACT_APP_BACKEND_URL || '';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/calendar', label: 'Calendar', icon: Calendar },
  { path: '/health', label: 'Health', icon: Heart },
  { path: '/productivity', label: 'Productivity', icon: Brain },
  { path: '/habits', label: 'Habits', icon: Target },
  { path: '/expenses', label: 'Expenses', icon: Wallet },
  { path: '/coach', label: 'AI Coach', icon: Sparkles },
  { path: '/insights', label: 'Insights', icon: Lightbulb },
  { path: '/timeline', label: 'Timeline', icon: LineChart },
];

function NavContent({ onClose }) {
  const location = useLocation();
  return (
    <nav className="flex flex-col gap-1 p-2">
      <div className="px-3 py-4 mb-2">
        <h1 className="font-display text-xl font-bold tracking-tight">
          <span className="text-[hsl(var(--primary))]">LIFE</span>
          <span className="text-[hsl(var(--muted-foreground))]">.OS</span>
        </h1>
        <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">AI Personal Operating System</p>
      </div>
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.path;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onClose}
            className={`nav-item flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
              isActive
                ? 'active bg-[hsl(var(--accent))] text-[hsl(var(--primary))]'
                : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]'
            }`}
            data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
          >
            <Icon size={18} />
            <span>{item.label}</span>
            {isActive && <ChevronRight size={14} className="ml-auto" />}
          </NavLink>
        );
      })}
    </nav>
  );
}

function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/dashboard`);
      if (res.ok) {
        const data = await res.json();
        setDashboardData(data);
      }
    } catch (e) {
      console.error('Dashboard fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 60000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  // Meeting reminder polling
  useEffect(() => {
    const checkReminders = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/meetings/reminders?window_minutes=30`);
        if (res.ok) {
          const meetings = await res.json();
          for (const meeting of meetings) {
            const [h, m] = (meeting.start_time || '00:00').split(':');
            const hour = parseInt(h);
            const ampm = hour >= 12 ? 'PM' : 'AM';
            const hour12 = hour % 12 || 12;
            const timeStr = `${hour12}:${m} ${ampm}`;
            toast.info(`Meeting Reminder: "${meeting.title}" at ${timeStr}`, {
              duration: 10000,
              description: meeting.location ? `Location: ${meeting.location}` : undefined,
            });
            // Acknowledge reminder
            await fetch(`${API_BASE}/api/meetings/reminders/${meeting._id}/ack`, { method: 'POST' });
          }
        }
      } catch (e) { /* silent fail */ }
    };
    checkReminders();
    const reminderInterval = setInterval(checkReminders, 60000); // Check every minute
    return () => clearInterval(reminderInterval);
  }, []);

  const refreshDashboard = () => fetchDashboard();

  return (
    <div className="min-h-screen bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      <div className="grain-overlay" />
      
      {/* Top bar */}
      <header className="hud-wash fixed top-0 left-0 right-0 z-40 h-14 border-b border-[hsl(var(--border))] bg-[hsl(var(--background)/0.85)] backdrop-blur-md">
        <div className="flex items-center justify-between h-full px-4 lg:pl-64">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" data-testid="mobile-menu-button">
                  <Menu size={20} />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0 bg-[hsl(var(--background))] border-[hsl(var(--border))]">
                <NavContent onClose={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>
            <div className="lg:hidden">
              <h1 className="font-display text-lg font-bold">
                <span className="text-[hsl(var(--primary))]">LIFE</span>
                <span className="text-[hsl(var(--muted-foreground))]">.OS</span>
              </h1>
            </div>
            <span className="hidden md:inline text-xs text-[hsl(var(--muted-foreground))] font-mono" data-testid="header-date">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {dashboardData?.scores && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[hsl(var(--secondary))] border border-[hsl(var(--border))]">
                <span className="text-xs text-[hsl(var(--muted-foreground))]">Life Score</span>
                <span className="font-display text-lg font-bold text-[hsl(var(--primary))] tabular-nums" data-testid="header-life-score">
                  {dashboardData.scores.life_score}
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed top-0 left-0 bottom-0 w-60 border-r border-[hsl(var(--border))] bg-[hsl(var(--hud-surface))] z-50">
        <NavContent onClose={() => {}} />
      </aside>

      {/* Main content */}
      <main className="pt-14 lg:pl-60">
        <div className="max-w-[1400px] mx-auto px-4 md:px-6 py-6 md:py-8">
          <AnimatePresence mode="wait">
            <Routes>
              <Route path="/" element={<Dashboard data={dashboardData} loading={loading} onRefresh={refreshDashboard} />} />
              <Route path="/calendar" element={<Meetings onRefresh={refreshDashboard} />} />
              <Route path="/health" element={<Health onRefresh={refreshDashboard} />} />
              <Route path="/productivity" element={<Productivity onRefresh={refreshDashboard} />} />
              <Route path="/habits" element={<Habits onRefresh={refreshDashboard} />} />
              <Route path="/expenses" element={<Expenses onRefresh={refreshDashboard} />} />
              <Route path="/coach" element={<Coach />} />
              <Route path="/insights" element={<Insights />} />
              <Route path="/timeline" element={<Timeline />} />
            </Routes>
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile bottom quick actions */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-[hsl(var(--border))] bg-[hsl(var(--background)/0.9)] backdrop-blur-md">
        <div className="flex items-center justify-around h-full px-4">
          <NavLink to="/health" className="flex flex-col items-center gap-0.5" data-testid="mobile-quick-water">
            <Droplets size={18} className="text-[hsl(var(--chart-1))]" />
            <span className="text-[10px] text-[hsl(var(--muted-foreground))]">Water</span>
          </NavLink>
          <NavLink to="/productivity" className="flex flex-col items-center gap-0.5" data-testid="mobile-quick-focus">
            <Timer size={18} className="text-[hsl(var(--chart-2))]" />
            <span className="text-[10px] text-[hsl(var(--muted-foreground))]">Focus</span>
          </NavLink>
          <NavLink to="/" className="flex flex-col items-center gap-0.5" data-testid="mobile-quick-dashboard">
            <LayoutDashboard size={20} className="text-[hsl(var(--primary))]" />
            <span className="text-[10px] text-[hsl(var(--muted-foreground))]">Home</span>
          </NavLink>
          <NavLink to="/habits" className="flex flex-col items-center gap-0.5" data-testid="mobile-quick-habits">
            <ListTodo size={18} className="text-[hsl(var(--chart-5))]" />
            <span className="text-[10px] text-[hsl(var(--muted-foreground))]">Habits</span>
          </NavLink>
          <NavLink to="/coach" className="flex flex-col items-center gap-0.5" data-testid="mobile-quick-coach">
            <MessageSquare size={18} className="text-[hsl(var(--chart-3))]" />
            <span className="text-[10px] text-[hsl(var(--muted-foreground))]">Coach</span>
          </NavLink>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Toaster position="top-right" theme="dark" richColors />
      <AppLayout />
    </Router>
  );
}
