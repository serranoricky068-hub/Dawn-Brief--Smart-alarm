import React, { useState } from 'react';
import { CalendarEvent } from '../types';
import { Calendar, Plus, Trash2, X, Clock, MapPin, Sparkles } from 'lucide-react';

interface CalendarManagerModalProps {
  events: CalendarEvent[];
  onSaveEvents: (events: CalendarEvent[]) => void;
  onClose: () => void;
}

const TEMPLATES: { name: string; events: Omit<CalendarEvent, 'id'>[] }[] = [
  {
    name: 'Workday Routine',
    events: [
      { title: 'Morning Standup & Sprint Sync', startTime: '09:00', endTime: '09:30', location: 'Conference Room 3B', category: 'work' },
      { title: 'Product Architecture Review', startTime: '11:00', endTime: '12:00', location: 'Virtual Zoom', category: 'work' },
      { title: 'Lunch & Team Catchup', startTime: '12:30', endTime: '13:30', location: 'Downtown Bistro', category: 'personal' },
      { title: 'Client Q3 Roadmap Presentation', startTime: '15:00', endTime: '16:00', location: 'Executive Suite', category: 'urgent' },
    ],
  },
  {
    name: 'Travel & Client Day',
    events: [
      { title: 'Depart for Airport / Train', startTime: '08:30', endTime: '09:15', location: 'Transit Hub', category: 'commute' },
      { title: 'Keynote & Executive Briefing', startTime: '10:30', endTime: '12:00', location: 'Convention Hall A', category: 'urgent' },
      { title: 'Partner Dinner', startTime: '18:00', endTime: '20:00', location: 'Harbor Grill', category: 'work' },
    ],
  },
  {
    name: 'Focus & Wellness',
    events: [
      { title: 'Morning Run & Stretch', startTime: '07:30', endTime: '08:15', location: 'City Park', category: 'personal' },
      { title: 'Deep Work: Project Coding', startTime: '09:30', endTime: '12:00', location: 'Home Office', category: 'work' },
      { title: 'Doctor Checkup', startTime: '14:00', endTime: '15:00', location: 'Medical Plaza', category: 'urgent' },
    ],
  },
];

export const CalendarManagerModal: React.FC<CalendarManagerModalProps> = ({
  events,
  onSaveEvents,
  onClose,
}) => {
  const [items, setItems] = useState<CalendarEvent[]>(events);
  const [newTitle, setNewTitle] = useState('');
  const [newStart, setNewStart] = useState('09:00');
  const [newEnd, setNewEnd] = useState('10:00');
  const [newLoc, setNewLoc] = useState('');
  const [newCategory, setNewCategory] = useState<CalendarEvent['category']>('work');

  const handleAdd = () => {
    if (!newTitle.trim()) return;
    const newEvt: CalendarEvent = {
      id: 'evt-' + Date.now(),
      title: newTitle.trim(),
      startTime: newStart,
      endTime: newEnd,
      location: newLoc.trim() || undefined,
      category: newCategory,
    };
    const updated = [...items, newEvt].sort((a, b) => a.startTime.localeCompare(b.startTime));
    setItems(updated);
    setNewTitle('');
    setNewLoc('');
  };

  const handleDelete = (id: string) => {
    setItems(items.filter((e) => e.id !== id));
  };

  const handleLoadTemplate = (tplEvents: Omit<CalendarEvent, 'id'>[]) => {
    const loaded: CalendarEvent[] = tplEvents.map((t, i) => ({
      ...t,
      id: 'tpl-' + Date.now() + '-' + i,
    }));
    setItems(loaded);
  };

  const handleSave = () => {
    onSaveEvents(items);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-xl my-8 bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-white">
                Today's Calendar Schedule
              </h2>
              <p className="text-xs text-slate-400">
                Events read out during your morning alarm briefing
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Quick Preset Templates */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-300">Quick Schedule Templates</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.name}
                  type="button"
                  onClick={() => handleLoadTemplate(tpl.events)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-purple-300 flex items-center gap-1.5 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {tpl.name}
                </button>
              ))}
            </div>
          </div>

          {/* Current Day Schedule List */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300">
              Today's Agenda ({items.length} {items.length === 1 ? 'event' : 'events'})
            </span>
            {items.length === 0 ? (
              <div className="p-6 text-center border border-dashed border-slate-800 rounded-2xl text-xs text-slate-500">
                No events scheduled. Add an event below or choose a template!
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80 bg-slate-950/60 border border-slate-800 rounded-2xl p-2 max-h-56 overflow-y-auto">
                {items.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-2.5 flex items-center justify-between gap-3 hover:bg-slate-800/40 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono font-bold text-purple-400 w-24 shrink-0">
                        {evt.startTime} - {evt.endTime}
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-white">{evt.title}</p>
                        {evt.location && (
                          <p className="text-[11px] text-slate-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-500" />
                            {evt.location}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full uppercase font-bold ${
                          evt.category === 'urgent'
                            ? 'bg-rose-500/20 text-rose-300'
                            : evt.category === 'work'
                            ? 'bg-indigo-500/20 text-indigo-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {evt.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(evt.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add New Event Form */}
          <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-2xl space-y-3">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-purple-400" /> Add Event
            </span>
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Meeting or event title (e.g., Team Sync)"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400">Start Time</label>
                  <input
                    type="time"
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                    className="w-full px-2 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">End Time</label>
                  <input
                    type="time"
                    value={newEnd}
                    onChange={(e) => setNewEnd(e.target.value)}
                    className="w-full px-2 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400">Location (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Room 4B or Zoom"
                    value={newLoc}
                    onChange={(e) => setNewLoc(e.target.value)}
                    className="w-full px-2 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as CalendarEvent['category'])}
                    className="w-full px-2 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white"
                  >
                    <option value="work">Work</option>
                    <option value="urgent">Urgent</option>
                    <option value="personal">Personal</option>
                    <option value="commute">Commute</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-purple-600/20"
              >
                <Plus className="w-3.5 h-3.5" /> Add to Today's Agenda
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs shadow-md shadow-purple-600/25"
          >
            Save Schedule
          </button>
        </div>
      </div>
    </div>
  );
};
