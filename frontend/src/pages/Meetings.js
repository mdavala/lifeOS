import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Separator } from '../components/ui/separator';
import { ScrollArea } from '../components/ui/scroll-area';
import {
  Calendar as CalendarIcon, Plus, Clock, MapPin, Users, Trash2,
  FileText, Sparkles, Loader2, ChevronLeft, ChevronRight, ArrowLeft,
  CheckCircle2, Circle, AlertCircle, Target, Zap, ListTodo, X,
  Edit, Tag, ClipboardList
} from 'lucide-react';
import { toast } from 'sonner';

const API_BASE = process.env.REACT_APP_BACKEND_URL || '';

const meetingTypeColors = {
  general: { bg: 'bg-blue-500/15', text: 'text-blue-400', border: 'border-blue-500/30' },
  standup: { bg: 'bg-green-500/15', text: 'text-green-400', border: 'border-green-500/30' },
  '1on1': { bg: 'bg-purple-500/15', text: 'text-purple-400', border: 'border-purple-500/30' },
  review: { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30' },
  workshop: { bg: 'bg-cyan-500/15', text: 'text-cyan-400', border: 'border-cyan-500/30' },
};

const statusConfig = {
  scheduled: { label: 'Scheduled', color: 'text-blue-400', bg: 'bg-blue-500/15' },
  in_progress: { label: 'In Progress', color: 'text-amber-400', bg: 'bg-amber-500/15' },
  completed: { label: 'Completed', color: 'text-green-400', bg: 'bg-green-500/15' },
  cancelled: { label: 'Cancelled', color: 'text-red-400', bg: 'bg-red-500/15' },
};

function formatTime12h(time24) {
  if (!time24) return '';
  const [h, m] = time24.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${m} ${ampm}`;
}

function getDayLabel(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  if (date.getTime() === today.getTime()) return 'Today';
  if (date.getTime() === tomorrow.getTime()) return 'Tomorrow';
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

// Meeting Form Component
function MeetingForm({ onSave, onCancel, editMeeting }) {
  const [form, setForm] = useState({
    title: '', date: '', start_time: '', duration_minutes: 60,
    location: '', attendees: '', description: '', agenda: '',
    meeting_type: 'general'
  });

  useEffect(() => {
    if (editMeeting) {
      setForm({
        ...editMeeting,
        attendees: (editMeeting.attendees || []).join(', '),
      });
    }
  }, [editMeeting]);

  const handleSubmit = () => {
    if (!form.title || !form.date || !form.start_time) {
      toast.error('Please fill in title, date, and time');
      return;
    }
    const data = {
      ...form,
      attendees: form.attendees ? form.attendees.split(',').map(a => a.trim()).filter(Boolean) : [],
      duration_minutes: parseInt(form.duration_minutes) || 60,
    };
    onSave(data);
  };

  return (
    <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Plus size={16} className="text-[hsl(var(--primary))]" />
            {editMeeting ? 'Edit Meeting' : 'New Meeting'}
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X size={16} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 md:col-span-2">
            <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Title *</label>
            <Input
              placeholder="Meeting title..."
              value={form.title}
              onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
              data-testid="meeting-title-input"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Date *</label>
            <Input
              type="date"
              value={form.date}
              onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))}
              data-testid="meeting-date-input"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Start Time *</label>
            <Input
              type="time"
              value={form.start_time}
              onChange={(e) => setForm(prev => ({ ...prev, start_time: e.target.value }))}
              data-testid="meeting-time-input"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Duration (min)</label>
            <Input
              type="number" min="15" step="15"
              value={form.duration_minutes}
              onChange={(e) => setForm(prev => ({ ...prev, duration_minutes: e.target.value }))}
              data-testid="meeting-duration-input"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Location</label>
            <Input
              placeholder="Room / Link..."
              value={form.location}
              onChange={(e) => setForm(prev => ({ ...prev, location: e.target.value }))}
              data-testid="meeting-location-input"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Attendees (comma-separated)</label>
            <Input
              placeholder="Alice, Bob, Charlie..."
              value={form.attendees}
              onChange={(e) => setForm(prev => ({ ...prev, attendees: e.target.value }))}
              data-testid="meeting-attendees-input"
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Type</label>
            <div className="flex flex-wrap gap-2">
              {Object.entries(meetingTypeColors).map(([type, colors]) => (
                <Badge
                  key={type}
                  variant={form.meeting_type === type ? 'default' : 'outline'}
                  className="cursor-pointer capitalize"
                  onClick={() => setForm(prev => ({ ...prev, meeting_type: type }))}
                >
                  {type === '1on1' ? '1-on-1' : type}
                </Badge>
              ))}
            </div>
          </div>
          <div className="space-y-2 md:col-span-2">
            <label className="text-xs text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Agenda</label>
            <Textarea
              placeholder="Meeting agenda..."
              value={form.agenda}
              onChange={(e) => setForm(prev => ({ ...prev, agenda: e.target.value }))}
              className="min-h-[80px] bg-[hsl(var(--secondary))]"
              data-testid="meeting-agenda-input"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button onClick={handleSubmit} data-testid="save-meeting-button">
            {editMeeting ? 'Update' : 'Create'} Meeting
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Meeting Detail Component
function MeetingDetail({ meeting, onClose, onRefresh }) {
  const [minutes, setMinutes] = useState(meeting.minutes || '');
  const [saving, setSaving] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [newAction, setNewAction] = useState('');
  const [actionItems, setActionItems] = useState([]);
  const [meetingData, setMeetingData] = useState(meeting);

  useEffect(() => {
    fetchMeetingDetail();
  }, [meeting._id]);

  const fetchMeetingDetail = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/meetings/${meeting._id}`);
      if (res.ok) {
        const data = await res.json();
        setMeetingData(data);
        setMinutes(data.minutes || '');
        setActionItems(data.action_items || []);
      }
    } catch (e) { console.error(e); }
  };

  const saveMinutes = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/meetings/${meeting._id}/minutes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw_notes: minutes })
      });
      if (res.ok) {
        toast.success('Meeting notes saved!');
        fetchMeetingDetail();
      }
    } catch (e) { toast.error('Failed to save notes'); }
    finally { setSaving(false); }
  };

  const summarizeMinutes = async () => {
    if (!minutes.trim()) {
      toast.error('Please add meeting notes first');
      return;
    }
    setSummarizing(true);
    try {
      const res = await fetch(`${API_BASE}/api/meetings/${meeting._id}/minutes/summarize`, {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(`Summary generated! ${data.action_items_created} action items created.`);
        fetchMeetingDetail();
        onRefresh();
      } else {
        toast.error('Failed to summarize');
      }
    } catch (e) { toast.error('Failed to summarize'); }
    finally { setSummarizing(false); }
  };

  const addActionItem = async () => {
    if (!newAction.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/api/meetings/${meeting._id}/action-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newAction })
      });
      if (res.ok) {
        setNewAction('');
        fetchMeetingDetail();
        toast.success('Action item added');
      }
    } catch (e) { toast.error('Failed to add action item'); }
  };

  const toggleActionItem = async (itemId, currentStatus) => {
    const newStatus = currentStatus === 'done' ? 'pending' : 'done';
    try {
      await fetch(`${API_BASE}/api/meetings/${meeting._id}/action-items/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      fetchMeetingDetail();
    } catch (e) { toast.error('Failed to update'); }
  };

  const deleteActionItem = async (itemId) => {
    try {
      await fetch(`${API_BASE}/api/meetings/${meeting._id}/action-items/${itemId}`, { method: 'DELETE' });
      fetchMeetingDetail();
    } catch (e) { toast.error('Failed to delete'); }
  };

  const updateStatus = async (newStatus) => {
    try {
      await fetch(`${API_BASE}/api/meetings/${meeting._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      fetchMeetingDetail();
      onRefresh();
      toast.success(`Meeting marked as ${newStatus}`);
    } catch (e) { toast.error('Failed to update status'); }
  };

  const summary = meetingData.ai_summary;
  const typeColor = meetingTypeColors[meetingData.meeting_type] || meetingTypeColors.general;
  const status = statusConfig[meetingData.status] || statusConfig.scheduled;

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={onClose} data-testid="meeting-detail-back-button">
          <ArrowLeft size={18} />
        </Button>
        <div className="flex-1">
          <h2 className="font-display text-xl font-bold">{meetingData.title}</h2>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <Badge className={`${status.bg} ${status.color} capitalize text-[10px]`}>{status.label}</Badge>
            <Badge variant="outline" className={`${typeColor.border} ${typeColor.text} capitalize text-[10px]`}>
              {meetingData.meeting_type === '1on1' ? '1-on-1' : meetingData.meeting_type}
            </Badge>
            <span className="text-xs text-[hsl(var(--muted-foreground))]">
              <CalendarIcon size={12} className="inline mr-1" />
              {getDayLabel(meetingData.date)} at {formatTime12h(meetingData.start_time)}
            </span>
            <span className="text-xs text-[hsl(var(--muted-foreground))]">
              <Clock size={12} className="inline mr-1" />{meetingData.duration_minutes} min
            </span>
          </div>
        </div>
      </div>

      {/* Meeting Info */}
      <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <CardContent className="p-4 space-y-3">
          {meetingData.location && (
            <div className="flex items-center gap-2 text-sm">
              <MapPin size={14} className="text-[hsl(var(--muted-foreground))]" />
              <span>{meetingData.location}</span>
            </div>
          )}
          {meetingData.attendees?.length > 0 && (
            <div className="flex items-start gap-2 text-sm">
              <Users size={14} className="mt-0.5 text-[hsl(var(--muted-foreground))]" />
              <div className="flex flex-wrap gap-1">
                {meetingData.attendees.map((a, i) => (
                  <Badge key={i} variant="secondary" className="text-[10px]">{a}</Badge>
                ))}
              </div>
            </div>
          )}
          {meetingData.agenda && (
            <div className="flex items-start gap-2 text-sm">
              <ClipboardList size={14} className="mt-0.5 text-[hsl(var(--muted-foreground))]" />
              <span className="text-[hsl(var(--muted-foreground))]">{meetingData.agenda}</span>
            </div>
          )}
          <Separator />
          <div className="flex flex-wrap gap-2">
            {meetingData.status === 'scheduled' && (
              <Button size="sm" variant="outline" onClick={() => updateStatus('in_progress')}>
                Start Meeting
              </Button>
            )}
            {meetingData.status === 'in_progress' && (
              <Button size="sm" onClick={() => updateStatus('completed')}>
                <CheckCircle2 size={14} className="mr-1" /> Mark Complete
              </Button>
            )}
            {meetingData.status !== 'cancelled' && meetingData.status !== 'completed' && (
              <Button size="sm" variant="ghost" onClick={() => updateStatus('cancelled')} className="text-red-400">
                Cancel Meeting
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Meeting Notes / Minutes */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <FileText size={16} className="text-[hsl(var(--primary))]" />
              Meeting Notes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              placeholder="Type or paste your meeting notes here...&#10;&#10;Example:&#10;- Discussed Q1 goals&#10;- Alice will handle the frontend rework&#10;- Deadline moved to Friday&#10;- Need to resolve the API issue before launch"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="min-h-[200px] font-mono text-sm bg-[hsl(var(--secondary))] border-[hsl(var(--border))]"
              data-testid="meeting-notes-input"
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={saveMinutes} disabled={saving} data-testid="save-notes-button" className="gap-2">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}
                Save Notes
              </Button>
              <Button
                size="sm" variant="secondary" onClick={summarizeMinutes}
                disabled={summarizing || !minutes.trim()}
                data-testid="summarize-notes-button"
                className="gap-2"
              >
                {summarizing ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {summarizing ? 'Summarizing...' : 'AI Summarize'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* AI Summary */}
        <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Sparkles size={16} className="text-[hsl(var(--chart-3))]" />
              AI Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary ? (
              <div className="space-y-3 max-h-[300px] overflow-y-auto">
                {summary.summary && (
                  <div className="p-3 rounded-lg bg-[hsl(var(--secondary))]">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Executive Summary</span>
                    <p className="text-sm mt-1">{summary.summary}</p>
                  </div>
                )}
                {summary.key_points?.length > 0 && (
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Key Points</span>
                    <div className="space-y-1 mt-1">
                      {summary.key_points.map((point, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm">
                          <Zap size={12} className="mt-0.5 text-[hsl(var(--chart-3))] shrink-0" />
                          <span>{point}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {summary.decisions?.length > 0 && (
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Decisions</span>
                    <div className="space-y-1 mt-1">
                      {summary.decisions.map((d, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 size={12} className="mt-0.5 text-[hsl(var(--success))] shrink-0" />
                          <span>{d}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {summary.risks_blockers?.length > 0 && (
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Risks / Blockers</span>
                    <div className="space-y-1 mt-1">
                      {summary.risks_blockers.map((r, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm">
                          <AlertCircle size={12} className="mt-0.5 text-[hsl(var(--destructive))] shrink-0" />
                          <span>{r}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {summary.next_steps && (
                  <div className="p-3 rounded-lg bg-[hsl(var(--accent))]">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Next Steps</span>
                    <p className="text-sm mt-1">{summary.next_steps}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <Sparkles size={32} className="mx-auto text-[hsl(var(--muted-foreground))] mb-2" />
                <p className="text-sm text-[hsl(var(--muted-foreground))]">Add meeting notes and click "AI Summarize"</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">AI will extract key points, decisions, and action items</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Action Items */}
      <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Target size={16} className="text-[hsl(var(--chart-2))]" />
            Action Items ({actionItems.filter(a => a.status === 'done').length}/{actionItems.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Add action item */}
          <div className="flex gap-2">
            <Input
              placeholder="Add an action item..."
              value={newAction}
              onChange={(e) => setNewAction(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addActionItem()}
              data-testid="action-item-input"
            />
            <Button onClick={addActionItem} data-testid="add-action-item-button">
              <Plus size={16} />
            </Button>
          </div>
          <div className="space-y-2" data-testid="action-items-list">
            {actionItems.length === 0 && (
              <p className="text-sm text-center text-[hsl(var(--muted-foreground))] py-3">
                No action items yet. Add manually or use AI Summarize.
              </p>
            )}
            {actionItems.map((item) => (
              <motion.div
                key={item._id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex items-center gap-3 p-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--secondary))] ${
                  item.status === 'done' ? 'opacity-60' : ''
                }`}
              >
                <Checkbox
                  checked={item.status === 'done'}
                  onCheckedChange={() => toggleActionItem(item._id, item.status)}
                  data-testid="action-item-checkbox"
                />
                <div className="flex-1 min-w-0">
                  <span className={`text-sm ${item.status === 'done' ? 'line-through' : ''}`}>{item.title}</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    {item.assignee && (
                      <Badge variant="secondary" className="text-[10px]">{item.assignee}</Badge>
                    )}
                    {item.source === 'ai' && (
                      <Badge variant="outline" className="text-[10px] text-[hsl(var(--chart-3))] border-[hsl(var(--chart-3))/0.3]">
                        <Sparkles size={8} className="mr-1" /> AI
                      </Badge>
                    )}
                    <Badge variant="outline" className={`text-[10px] capitalize ${
                      item.priority === 'high' ? 'border-red-500/50 text-red-400' :
                      item.priority === 'medium' ? 'border-amber-500/50 text-amber-400' :
                      'border-green-500/50 text-green-400'
                    }`}>{item.priority}</Badge>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteActionItem(item._id)}>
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

// Main Calendar Page
export default function Meetings({ onRefresh }) {
  const [meetings, setMeetings] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [editMeeting, setEditMeeting] = useState(null);
  const [viewWeekStart, setViewWeekStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - d.getDay() + 1); // Monday
    return d.toISOString().split('T')[0];
  });

  const fetchMeetings = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/meetings?days=30`);
      if (res.ok) setMeetings(await res.json());
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => {
    fetchMeetings();
  }, [fetchMeetings]);

  const createMeeting = async (data) => {
    try {
      const res = await fetch(`${API_BASE}/api/meetings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        toast.success('Meeting created!');
        setShowForm(false);
        fetchMeetings();
        if (onRefresh) onRefresh();
      }
    } catch (e) { toast.error('Failed to create meeting'); }
  };

  const updateMeeting = async (data) => {
    try {
      const res = await fetch(`${API_BASE}/api/meetings/${editMeeting._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        toast.success('Meeting updated!');
        setEditMeeting(null);
        setShowForm(false);
        fetchMeetings();
        if (onRefresh) onRefresh();
      }
    } catch (e) { toast.error('Failed to update meeting'); }
  };

  const deleteMeeting = async (meetingId) => {
    try {
      await fetch(`${API_BASE}/api/meetings/${meetingId}`, { method: 'DELETE' });
      toast.success('Meeting deleted');
      setSelectedMeeting(null);
      fetchMeetings();
      if (onRefresh) onRefresh();
    } catch (e) { toast.error('Failed to delete meeting'); }
  };

  // Week navigation
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(viewWeekStart + 'T00:00:00');
    d.setDate(d.getDate() + i);
    return d.toISOString().split('T')[0];
  });

  const navigateWeek = (direction) => {
    const d = new Date(viewWeekStart + 'T00:00:00');
    d.setDate(d.getDate() + (direction * 7));
    setViewWeekStart(d.toISOString().split('T')[0]);
  };

  const today = new Date().toISOString().split('T')[0];

  // If viewing a meeting detail
  if (selectedMeeting) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <MeetingDetail
          meeting={selectedMeeting}
          onClose={() => setSelectedMeeting(null)}
          onRefresh={fetchMeetings}
        />
      </motion.div>
    );
  }

  // Group meetings by date
  const meetingsByDate = {};
  meetings.forEach(m => {
    if (!meetingsByDate[m.date]) meetingsByDate[m.date] = [];
    meetingsByDate[m.date].push(m);
  });

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Calendar & Meetings</h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">Manage meetings, take notes, track action items</p>
        </div>
        <Button onClick={() => { setShowForm(true); setEditMeeting(null); }} data-testid="new-meeting-button" className="gap-2">
          <Plus size={16} /> New Meeting
        </Button>
      </div>

      {/* New Meeting Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <MeetingForm
              onSave={editMeeting ? updateMeeting : createMeeting}
              onCancel={() => { setShowForm(false); setEditMeeting(null); }}
              editMeeting={editMeeting}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Week View */}
      <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm">
              <CalendarIcon size={16} className="text-[hsl(var(--primary))]" />
              Week View
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => navigateWeek(-1)}>
                <ChevronLeft size={16} />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => {
                const d = new Date();
                d.setDate(d.getDate() - d.getDay() + 1);
                setViewWeekStart(d.toISOString().split('T')[0]);
              }}>
                This Week
              </Button>
              <Button variant="ghost" size="icon" onClick={() => navigateWeek(1)}>
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1" data-testid="week-calendar-view">
            {weekDays.map((day) => {
              const isToday = day === today;
              const dayMeetings = meetingsByDate[day] || [];
              const dayDate = new Date(day + 'T00:00:00');
              return (
                <div
                  key={day}
                  className={`min-h-[120px] p-2 rounded-lg border ${
                    isToday
                      ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.05)]'
                      : 'border-[hsl(var(--border))] bg-[hsl(var(--secondary))]'
                  }`}
                >
                  <div className="text-center mb-2">
                    <span className="text-[10px] text-[hsl(var(--muted-foreground))] uppercase">
                      {dayDate.toLocaleDateString('en-US', { weekday: 'short' })}
                    </span>
                    <div className={`font-display text-lg font-bold ${
                      isToday ? 'text-[hsl(var(--primary))]' : ''
                    }`}>
                      {dayDate.getDate()}
                    </div>
                  </div>
                  <div className="space-y-1">
                    {dayMeetings.map((m) => {
                      const typeColor = meetingTypeColors[m.meeting_type] || meetingTypeColors.general;
                      return (
                        <div
                          key={m._id}
                          className={`p-1.5 rounded text-[10px] cursor-pointer ${typeColor.bg} ${typeColor.text} border ${typeColor.border} hover:opacity-80`}
                          onClick={() => setSelectedMeeting(m)}
                          title={`${m.title} - ${formatTime12h(m.start_time)}`}
                        >
                          <div className="font-medium truncate">{m.title}</div>
                          <div className="opacity-80">{formatTime12h(m.start_time)}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Upcoming Meetings List */}
      <Card className="border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
            All Meetings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-[400px] overflow-y-auto" data-testid="meetings-list">
            {meetings.length === 0 && (
              <div className="text-center py-8">
                <CalendarIcon size={32} className="mx-auto text-[hsl(var(--muted-foreground))] mb-2" />
                <p className="text-sm text-[hsl(var(--muted-foreground))]">No meetings scheduled</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))] mt-1">Click "New Meeting" to add one</p>
              </div>
            )}
            {meetings.map((meeting) => {
              const typeColor = meetingTypeColors[meeting.meeting_type] || meetingTypeColors.general;
              const status = statusConfig[meeting.status] || statusConfig.scheduled;
              return (
                <motion.div
                  key={meeting._id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center gap-3 p-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--secondary))] cursor-pointer hover:border-[hsl(var(--ring))/0.3]"
                  onClick={() => setSelectedMeeting(meeting)}
                  data-testid="meeting-list-item"
                >
                  <div className={`w-1 h-12 rounded-full ${typeColor.bg.replace('/15', '')}`} />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium">{meeting.title}</span>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-[hsl(var(--muted-foreground))]">
                      <CalendarIcon size={12} />
                      <span>{getDayLabel(meeting.date)}</span>
                      <Clock size={12} />
                      <span>{formatTime12h(meeting.start_time)}</span>
                      {meeting.location && (
                        <>
                          <MapPin size={12} />
                          <span className="truncate">{meeting.location}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {meeting.action_items_count > 0 && (
                      <Badge variant="outline" className="text-[10px]">
                        {meeting.action_items_done}/{meeting.action_items_count} items
                      </Badge>
                    )}
                    <Badge className={`${status.bg} ${status.color} text-[10px]`}>{status.label}</Badge>
                    {meeting.ai_summary && (
                      <Sparkles size={14} className="text-[hsl(var(--chart-3))]" title="AI Summary available" />
                    )}
                  </div>
                  <Button
                    variant="ghost" size="icon" className="h-7 w-7"
                    onClick={(e) => { e.stopPropagation(); deleteMeeting(meeting._id); }}
                  >
                    <Trash2 size={14} className="text-[hsl(var(--muted-foreground))]" />
                  </Button>
                </motion.div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
