import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Alarm, WeatherData, CalendarEvent, CommuteInfo, TaskItem, MotivationalQuote } from './types';
import { fetchLiveWeather, CITIES_PRESETS } from './services/weatherService';
import { calculateCommute } from './services/commuteService';
import { getDailyQuote, getRandomQuote } from './services/quoteService';
import { AlarmSetupModal } from './components/AlarmSetupModal';
import { ActiveAlarmOverlay } from './components/ActiveAlarmOverlay';
import { MorningBriefingView } from './components/MorningBriefingView';
import { CalendarManagerModal } from './components/CalendarManagerModal';
import { TaskManagerModal } from './components/TaskManagerModal';
import { BedsideClock } from './components/BedsideClock';
import {
  Clock,
  Plus,
  Bell,
  CloudSun,
  Car,
  Calendar,
  Volume2,
  VolumeX,
  Play,
  Sparkles,
  Settings2,
  Trash2,
  Moon,
  MapPin,
  ArrowRight,
  CheckSquare,
  Quote,
  RotateCw,
  Check,
} from 'lucide-react';

const STORAGE_ALARMS_KEY = 'dawnbrief_alarms_v2';
const STORAGE_EVENTS_KEY = 'dawnbrief_events_v2';
const STORAGE_TASKS_KEY = 'dawnbrief_tasks_v2';
const STORAGE_CITY_KEY = 'dawnbrief_city_v2';
const STORAGE_COMMUTE_KEY = 'dawnbrief_commute_v2';

const DEFAULT_ALARMS: Alarm[] = [
  {
    id: 'alarm-default-1',
    time: '07:00',
    label: 'Morning Workday Wakeup',
    enabled: true,
    repeatDays: [1, 2, 3, 4, 5], // Mon - Fri
    sound: 'gentle_chime',
    volume: 0.85,
    snoozeMinutes: 9,
    briefing: {
      enabled: true,
      includeWeather: true,
      includeCalendar: true,
      includeCommute: true,
      includeTasks: true,
      includeQuote: true,
      speakBriefingAloud: true,
      speechRate: 1.0,
    },
  },
  {
    id: 'alarm-default-2',
    time: '08:30',
    label: 'Weekend Rest & Routine',
    enabled: false,
    repeatDays: [0, 6], // Sun, Sat
    sound: 'radiant_marimba',
    volume: 0.7,
    snoozeMinutes: 15,
    briefing: {
      enabled: true,
      includeWeather: true,
      includeCalendar: false,
      includeCommute: false,
      includeTasks: true,
      includeQuote: true,
      speakBriefingAloud: true,
      speechRate: 1.0,
    },
  },
];

const DEFAULT_EVENTS: CalendarEvent[] = [
  {
    id: 'evt-1',
    title: 'Morning Engineering Standup',
    startTime: '09:00',
    endTime: '09:30',
    location: 'Conference Room 3A & Google Meet',
    category: 'work',
  },
  {
    id: 'evt-2',
    title: 'Product Architecture & Roadmap Review',
    startTime: '11:00',
    endTime: '12:00',
    location: 'Design Lab',
    category: 'work',
  },
  {
    id: 'evt-3',
    title: 'Client Demo & Strategy Sync',
    startTime: '14:30',
    endTime: '15:15',
    location: 'Executive Boardroom',
    category: 'urgent',
  },
];

const DEFAULT_TASKS: TaskItem[] = [
  {
    id: 'task-1',
    title: 'Review Q3 sprint presentation deck',
    completed: false,
    priority: 'high',
  },
  {
    id: 'task-2',
    title: 'Morning workout & hydration stretch',
    completed: true,
    priority: 'medium',
  },
  {
    id: 'task-3',
    title: 'Submit quarterly budget approvals',
    completed: false,
    priority: 'high',
  },
  {
    id: 'task-4',
    title: 'Confirm dinner reservations',
    completed: false,
    priority: 'low',
  },
];

export default function App() {
  // Alarms State
  const [alarms, setAlarms] = useState<Alarm[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ALARMS_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_ALARMS;
    } catch {
      return DEFAULT_ALARMS;
    }
  });

  // Calendar Events State
  const [events, setEvents] = useState<CalendarEvent[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_EVENTS_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_EVENTS;
    } catch {
      return DEFAULT_EVENTS;
    }
  });

  // Tasks State
  const [tasks, setTasks] = useState<TaskItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_TASKS_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_TASKS;
    } catch {
      return DEFAULT_TASKS;
    }
  });

  // Motivational Quote State
  const [currentQuote, setCurrentQuote] = useState<MotivationalQuote>(() => getDailyQuote());

  // Location & Commute State
  const [selectedCity, setSelectedCity] = useState<string>(() => {
    return localStorage.getItem(STORAGE_CITY_KEY) || 'San Francisco, CA';
  });

  const [commuteOrigin, setCommuteOrigin] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_COMMUTE_KEY);
      return saved ? JSON.parse(saved).origin : 'San Mateo, CA';
    } catch {
      return 'San Mateo, CA';
    }
  });

  const [commuteDestination, setCommuteDestination] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_COMMUTE_KEY);
      return saved ? JSON.parse(saved).destination : 'Market St, San Francisco, CA';
    } catch {
      return 'Market St, San Francisco, CA';
    }
  });

  // Live Data State
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [currentTimeStr, setCurrentTimeStr] = useState('');
  const [currentDateStr, setCurrentDateStr] = useState('');

  // Active Modals / Overlays
  const [editingAlarm, setEditingAlarm] = useState<Alarm | null>(null);
  const [isCreatingAlarm, setIsCreatingAlarm] = useState(false);
  const [ringingAlarm, setRingingAlarm] = useState<Alarm | null>(null);
  const [briefingAlarm, setBriefingAlarm] = useState<Alarm | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showBedsideClock, setShowBedsideClock] = useState(false);

  // Quick inline new task input
  const [quickTaskText, setQuickTaskText] = useState('');

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_ALARMS_KEY, JSON.stringify(alarms));
  }, [alarms]);

  useEffect(() => {
    localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CITY_KEY, selectedCity);
  }, [selectedCity]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_COMMUTE_KEY,
      JSON.stringify({ origin: commuteOrigin, destination: commuteDestination })
    );
  }, [commuteOrigin, commuteDestination]);

  // Load weather when selectedCity changes
  const loadWeather = useCallback(async () => {
    const preset = CITIES_PRESETS.find((c) => c.name === selectedCity) || CITIES_PRESETS[0];
    const data = await fetchLiveWeather(preset.lat, preset.lon, preset.name);
    setWeather(data);
  }, [selectedCity]);

  useEffect(() => {
    loadWeather();
  }, [loadWeather]);

  // Compute live commute info
  const commute = useMemo(() => {
    const firstMeetingTime = events.length > 0 ? events[0].startTime : undefined;
    return calculateCommute(commuteOrigin, commuteDestination, firstMeetingTime);
  }, [commuteOrigin, commuteDestination, events]);

  // Clock Ticker & Automatic Alarm Triggering
  useEffect(() => {
    let lastCheckedMinute = '';

    const tick = () => {
      const now = new Date();
      const hours = now.getHours().toString().padStart(2, '0');
      const minutes = now.getMinutes().toString().padStart(2, '0');
      const currentHhMm = `${hours}:${minutes}`;
      const dayOfWeek = now.getDay();

      setCurrentTimeStr(
        now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })
      );
      setCurrentDateStr(
        now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })
      );

      // Check alarms once per minute
      if (currentHhMm !== lastCheckedMinute && !ringingAlarm) {
        lastCheckedMinute = currentHhMm;
        const matchingAlarm = alarms.find(
          (a) =>
            a.enabled &&
            a.time === currentHhMm &&
            (a.repeatDays.length === 0 || a.repeatDays.includes(dayOfWeek))
        );
        if (matchingAlarm) {
          setRingingAlarm(matchingAlarm);
        }
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [alarms, ringingAlarm]);

  // Next upcoming alarm calculation
  const nextAlarm = useMemo(() => {
    const enabledAlarms = alarms.filter((a) => a.enabled);
    if (enabledAlarms.length === 0) return null;

    const now = new Date();
    const currentMinTotal = now.getHours() * 60 + now.getMinutes();

    let earliestAlarm: Alarm | null = null;
    let minDiff = Infinity;

    for (const a of enabledAlarms) {
      const [h, m] = a.time.split(':').map((n) => parseInt(n, 10));
      const alarmMinTotal = h * 60 + m;
      let diff = alarmMinTotal - currentMinTotal;
      if (diff <= 0) diff += 24 * 60;
      if (diff < minDiff) {
        minDiff = diff;
        earliestAlarm = a;
      }
    }
    return earliestAlarm;
  }, [alarms]);

  const nextAlarmCountdown = useMemo(() => {
    if (!nextAlarm) return null;
    const now = new Date();
    const currentMinTotal = now.getHours() * 60 + now.getMinutes();
    const [h, m] = nextAlarm.time.split(':').map((n) => parseInt(n, 10));
    const alarmMinTotal = h * 60 + m;
    let diff = alarmMinTotal - currentMinTotal;
    if (diff <= 0) diff += 24 * 60;

    const diffHours = Math.floor(diff / 60);
    const diffMins = diff % 60;
    return `${diffHours > 0 ? `${diffHours} hr ` : ''}${diffMins} min`;
  }, [nextAlarm]);

  // Alarm actions
  const handleToggleAlarm = (id: string) => {
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  };

  const handleToggleFeature = (
    alarmId: string,
    feature: 'includeWeather' | 'includeCommute' | 'includeCalendar' | 'includeTasks' | 'includeQuote' | 'speakBriefingAloud'
  ) => {
    setAlarms((prev) =>
      prev.map((a) => {
        if (a.id !== alarmId) return a;
        const newBriefing = {
          ...a.briefing,
          [feature]: !a.briefing[feature],
        };
        newBriefing.enabled =
          newBriefing.includeWeather ||
          newBriefing.includeCommute ||
          newBriefing.includeCalendar ||
          newBriefing.includeTasks ||
          newBriefing.includeQuote;
        return {
          ...a,
          briefing: newBriefing,
        };
      })
    );
  };

  const handleDeleteAlarm = (id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSaveAlarm = (savedAlarm: Alarm) => {
    setAlarms((prev) => {
      const exists = prev.some((a) => a.id === savedAlarm.id);
      if (exists) {
        return prev.map((a) => (a.id === savedAlarm.id ? savedAlarm : a));
      }
      return [...prev, savedAlarm];
    });
    setEditingAlarm(null);
    setIsCreatingAlarm(false);
  };

  const handleTriggerAlarm = (targetAlarm: Alarm) => {
    setRingingAlarm(targetAlarm);
  };

  const handleDisarmAlarm = () => {
    if (ringingAlarm) {
      setBriefingAlarm(ringingAlarm);
      setRingingAlarm(null);
    }
  };

  const handleSnooze = (minutes: number) => {
    if (ringingAlarm) {
      const now = new Date();
      const snoozeTime = new Date(now.getTime() + minutes * 60000);
      const h = snoozeTime.getHours().toString().padStart(2, '0');
      const m = snoozeTime.getMinutes().toString().padStart(2, '0');

      const snoozedAlarm: Alarm = {
        ...ringingAlarm,
        id: 'snooze-' + Date.now(),
        time: `${h}:${m}`,
        label: `${ringingAlarm.label} (Snoozed ${minutes}m)`,
        enabled: true,
        repeatDays: [],
      };

      setAlarms((prev) => [...prev, snoozedAlarm]);
      setRingingAlarm(null);
    }
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleAddQuickTask = () => {
    if (!quickTaskText.trim()) return;
    const newTask: TaskItem = {
      id: 'task-' + Date.now(),
      title: quickTaskText.trim(),
      completed: false,
      priority: 'medium',
    };
    setTasks((prev) => [...prev, newTask]);
    setQuickTaskText('');
  };

  const handleShuffleQuote = () => {
    setCurrentQuote(getRandomQuote());
  };

  const format12Hour = (time24: string) => {
    const [hStr, mStr] = time24.split(':');
    let h = parseInt(hStr, 10);
    const period = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return {
      time: `${h}:${mStr}`,
      period,
    };
  };

  const DAYS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const pendingTasksCount = tasks.filter((t) => !t.completed).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-amber-500 selection:text-slate-950 font-sans antialiased">
      
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-400 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/25">
              <Sparkles className="w-5 h-5 fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base tracking-tight text-white">
                  DawnBrief
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  Smart Alarm
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Wakeup briefing with weather, commute, tasks & morning quote
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Weather Quick Pill */}
            {weather && (
              <button
                type="button"
                onClick={() => {
                  const nextIdx =
                    (CITIES_PRESETS.findIndex((c) => c.name === selectedCity) + 1) %
                    CITIES_PRESETS.length;
                  setSelectedCity(CITIES_PRESETS[nextIdx].name);
                }}
                className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 transition-colors"
                title="Click to toggle city location"
              >
                <CloudSun className="w-4 h-4 text-sky-400" />
                <span className="font-semibold text-white">{weather.temperature}°F</span>
                <span className="text-slate-400">· {weather.city.split(',')[0]}</span>
              </button>
            )}

            {/* Task Manager Button */}
            <button
              type="button"
              onClick={() => setShowTaskModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-teal-300 transition-colors"
            >
              <CheckSquare className="w-3.5 h-3.5 text-teal-400" />
              <span className="hidden sm:inline">Tasks</span>
              <span className="px-1.5 py-0.2 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-bold">
                {pendingTasksCount}
              </span>
            </button>

            {/* Schedule Manager Button */}
            <button
              type="button"
              onClick={() => setShowScheduleModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-purple-300 transition-colors"
            >
              <Calendar className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden sm:inline">Calendar</span>
              <span className="px-1.5 py-0.2 rounded-full bg-purple-500/20 text-purple-300 text-[10px] font-bold">
                {events.length}
              </span>
            </button>

            {/* Nightstand Bedside Mode */}
            <button
              type="button"
              onClick={() => setShowBedsideClock(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-amber-300 transition-colors"
              title="Enter Nightstand Mode"
            >
              <Moon className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Nightstand</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 space-y-8">
        
        {/* Hero Section: Live Time & Next Alarm Status */}
        <div className="relative rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900/90 to-amber-950/20 border border-slate-800/80 p-6 sm:p-8 overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 -mb-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            
            {/* Live Clock Display */}
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400 mb-2">
                <Clock className="w-4 h-4" />
                <span>Current Time & Date</span>
              </div>
              <h1 className="text-4xl sm:text-6xl font-mono font-bold text-white tracking-tight">
                {currentTimeStr || '07:00:00 AM'}
              </h1>
              <p className="text-sm text-slate-400 mt-1 font-medium">
                {currentDateStr}
              </p>

              {/* Next Alarm Banner */}
              <div className="mt-4 flex items-center gap-2 text-xs">
                {nextAlarm ? (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 font-medium">
                    <Bell className="w-3.5 h-3.5" />
                    <span>
                      Next alarm in <strong>{nextAlarmCountdown}</strong> ({format12Hour(nextAlarm.time).time} {format12Hour(nextAlarm.time).period})
                    </span>
                  </div>
                ) : (
                  <span className="text-slate-500">No active alarms scheduled</span>
                )}
              </div>
            </div>

            {/* Quick Actions Panel */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {nextAlarm && (
                <button
                  type="button"
                  onClick={() => handleTriggerAlarm(nextAlarm)}
                  className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-sm shadow-xl shadow-amber-500/25 transition-all active:scale-98"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Test Alarm & Disarm Briefing
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsCreatingAlarm(true)}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-700 transition-colors shadow-lg"
              >
                <Plus className="w-4 h-4" />
                Add New Alarm
              </button>
            </div>
          </div>
        </div>

        {/* DAILY MOTIVATIONAL QUOTE BANNER */}
        <div className="p-5 rounded-3xl bg-gradient-to-r from-rose-950/20 via-slate-900 to-amber-950/20 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
          <div className="flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
              <Quote className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold text-rose-400 tracking-wider">
                  Morning Motivation
                </span>
                {currentQuote.category && (
                  <span className="text-[9px] px-2 py-0.2 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                    {currentQuote.category}
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-white italic mt-1 leading-snug">
                "{currentQuote.quote}"
              </p>
              <p className="text-xs text-rose-300 font-semibold mt-1">
                — {currentQuote.author}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShuffleQuote}
            className="self-end sm:self-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-300 transition-colors border border-slate-700"
            title="Get another quote"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Shuffle Quote</span>
          </button>
        </div>

        {/* Alarm Setup & Configuration Section */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-400" />
                Alarm Setup & Briefing Toggles
              </h2>
              <p className="text-xs text-slate-400">
                Set exact wakeup times and toggle weather, commute, tasks, and quote features.
              </p>
            </div>
            
            <button
              type="button"
              onClick={() => setIsCreatingAlarm(true)}
              className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-semibold border border-amber-500/30 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Set Specific Time
            </button>
          </div>

          {/* Alarm Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {alarms.map((alarm) => {
              const { time, period } = format12Hour(alarm.time);
              return (
                <div
                  key={alarm.id}
                  className={`relative rounded-3xl p-5 border transition-all ${
                    alarm.enabled
                      ? 'bg-slate-900/90 border-slate-800 hover:border-slate-700/80 shadow-xl'
                      : 'bg-slate-950/60 border-slate-900 opacity-60'
                  }`}
                >
                  {/* Top Bar: Time, Period, and Main Alarm Toggle */}
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-4xl sm:text-5xl font-mono font-bold text-white tracking-tight">
                          {time}
                        </span>
                        <span className="text-lg font-mono font-bold text-amber-400">
                          {period}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-200 mt-1">
                        {alarm.label}
                      </p>
                    </div>

                    {/* Enable/Disable Alarm Toggle */}
                    <div className="flex items-center gap-3">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={alarm.enabled}
                          onChange={() => handleToggleAlarm(alarm.id)}
                          className="sr-only peer"
                        />
                        <div className="w-12 h-6.5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5.5 after:w-5.5 after:transition-all peer-checked:bg-amber-500"></div>
                      </label>
                    </div>
                  </div>

                  {/* Repeat Days Pills */}
                  <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-slate-800/80">
                    <span className="text-[10px] uppercase font-bold text-slate-500 mr-1">
                      Days:
                    </span>
                    {DAYS_SHORT.map((dayLetter, idx) => {
                      const isSelected = alarm.repeatDays.includes(idx);
                      return (
                        <span
                          key={idx}
                          className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold ${
                            isSelected
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-slate-800/50 text-slate-600'
                          }`}
                        >
                          {dayLetter}
                        </span>
                      );
                    })}
                    <span className="ml-auto text-[11px] text-slate-400 capitalize">
                      {alarm.sound.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Morning Briefing Feature Toggles */}
                  <div className="mt-4 p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-300 font-semibold">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        Disarm Briefing Features:
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        Click pills to toggle
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {/* Weather Toggle */}
                      <button
                        type="button"
                        onClick={() => handleToggleFeature(alarm.id, 'includeWeather')}
                        className={`flex items-center justify-center gap-1.5 p-2 rounded-xl text-xs font-medium border transition-all ${
                          alarm.briefing.includeWeather
                            ? 'bg-sky-500/20 text-sky-300 border-sky-500/40 shadow-sm'
                            : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-400'
                        }`}
                      >
                        <CloudSun className="w-3.5 h-3.5" />
                        <span>Weather</span>
                      </button>

                      {/* Commute Toggle */}
                      <button
                        type="button"
                        onClick={() => handleToggleFeature(alarm.id, 'includeCommute')}
                        className={`flex items-center justify-center gap-1.5 p-2 rounded-xl text-xs font-medium border transition-all ${
                          alarm.briefing.includeCommute
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm'
                            : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-400'
                        }`}
                      >
                        <Car className="w-3.5 h-3.5" />
                        <span>Commute</span>
                      </button>

                      {/* Tasks Toggle (New) */}
                      <button
                        type="button"
                        onClick={() => handleToggleFeature(alarm.id, 'includeTasks')}
                        className={`flex items-center justify-center gap-1.5 p-2 rounded-xl text-xs font-medium border transition-all ${
                          alarm.briefing.includeTasks
                            ? 'bg-teal-500/20 text-teal-300 border-teal-500/40 shadow-sm'
                            : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-400'
                        }`}
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        <span>Tasks</span>
                      </button>

                      {/* Quote Toggle (New) */}
                      <button
                        type="button"
                        onClick={() => handleToggleFeature(alarm.id, 'includeQuote')}
                        className={`flex items-center justify-center gap-1.5 p-2 rounded-xl text-xs font-medium border transition-all ${
                          alarm.briefing.includeQuote
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 shadow-sm'
                            : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-400'
                        }`}
                      >
                        <Quote className="w-3.5 h-3.5" />
                        <span>Quote</span>
                      </button>

                      {/* Calendar Toggle */}
                      <button
                        type="button"
                        onClick={() => handleToggleFeature(alarm.id, 'includeCalendar')}
                        className={`flex items-center justify-center gap-1.5 p-2 rounded-xl text-xs font-medium border transition-all ${
                          alarm.briefing.includeCalendar
                            ? 'bg-purple-500/20 text-purple-300 border-purple-500/40 shadow-sm'
                            : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-400'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Calendar</span>
                      </button>

                      {/* Voice Audio Toggle */}
                      <button
                        type="button"
                        onClick={() => handleToggleFeature(alarm.id, 'speakBriefingAloud')}
                        className={`flex items-center justify-center gap-1.5 p-2 rounded-xl text-xs font-medium border transition-all ${
                          alarm.briefing.speakBriefingAloud
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                            : 'bg-slate-900 text-slate-500 border-slate-800 hover:text-slate-400'
                        }`}
                      >
                        {alarm.briefing.speakBriefingAloud ? (
                          <Volume2 className="w-3.5 h-3.5" />
                        ) : (
                          <VolumeX className="w-3.5 h-3.5" />
                        )}
                        <span>Voice Audio</span>
                      </button>
                    </div>
                  </div>

                  {/* Card Actions: Trigger / Edit / Delete */}
                  <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => handleTriggerAlarm(alarm)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold border border-amber-500/30 transition-colors"
                    >
                      <Play className="w-3 h-3 fill-current" /> Test Alarm
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingAlarm(alarm)}
                        className="flex items-center gap-1 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 text-xs transition-colors"
                        title="Edit Alarm Settings"
                      >
                        <Settings2 className="w-4 h-4" />
                        <span className="hidden sm:inline">Configure</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteAlarm(alarm.id)}
                        className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 text-xs transition-colors"
                        title="Delete Alarm"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4 Dashboard Overview Pillars: Tasks, Weather, Commute, Calendar */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* 1. Daily Tasks Widget */}
          <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-5 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-400">
                  <CheckSquare className="w-4 h-4" />
                  <span>Today's Tasks</span>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">
                  {tasks.filter((t) => t.completed).length}/{tasks.length} Done
                </span>
              </div>

              {/* Task items list */}
              <div className="mt-3 space-y-1.5">
                {tasks.slice(0, 3).map((t) => (
                  <div
                    key={t.id}
                    className="p-1.5 rounded-lg flex items-center justify-between gap-2 text-xs hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <button
                        type="button"
                        onClick={() => handleToggleTask(t.id)}
                        className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                          t.completed
                            ? 'bg-teal-500 border-teal-500 text-slate-950'
                            : 'border-slate-600 hover:border-teal-400'
                        }`}
                      >
                        {t.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </button>
                      <span
                        className={`truncate ${
                          t.completed ? 'line-through text-slate-500' : 'text-slate-200'
                        }`}
                      >
                        {t.title}
                      </span>
                    </div>
                    <span
                      className={`text-[8px] px-1.5 py-0.2 rounded font-bold uppercase ${
                        t.priority === 'high' ? 'text-rose-400' : 'text-slate-500'
                      }`}
                    >
                      {t.priority}
                    </span>
                  </div>
                ))}
              </div>

              {/* Quick Add inline */}
              <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800/60">
                <input
                  type="text"
                  placeholder="+ Add quick task..."
                  value={quickTaskText}
                  onChange={(e) => setQuickTaskText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddQuickTask();
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-white placeholder-slate-500"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowTaskModal(true)}
              className="text-xs text-teal-400 hover:underline self-start pt-1"
            >
              Manage All Tasks →
            </button>
          </div>

          {/* 2. Weather Glance */}
          <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-5 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
                  <CloudSun className="w-4 h-4" />
                  <span>Morning Weather</span>
                </div>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-sky-400" />
                  {selectedCity.split(',')[0]}
                </span>
              </div>

              {weather ? (
                <div className="mt-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold font-mono text-white">
                      {weather.temperature}°F
                    </span>
                    <span className="text-xs font-medium text-sky-300">
                      {weather.condition}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    High: {weather.high}° · Low: {weather.low}° · Rain: {weather.precipitationProbability}%
                  </p>
                  <p className="text-[11px] text-slate-300 mt-2 bg-slate-950/60 p-2 rounded-xl border border-slate-800/60 line-clamp-2">
                    💡 {weather.clothingRecommendation}
                  </p>
                </div>
              ) : (
                <div className="py-6 text-xs text-slate-500">Loading live weather...</div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const nextIdx =
                  (CITIES_PRESETS.findIndex((c) => c.name === selectedCity) + 1) %
                  CITIES_PRESETS.length;
                setSelectedCity(CITIES_PRESETS[nextIdx].name);
              }}
              className="text-xs text-sky-400 hover:underline self-start"
            >
              Change City ({selectedCity.split(',')[0]})
            </button>
          </div>

          {/* 3. Commute & Traffic Glance */}
          <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-5 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  <Car className="w-4 h-4" />
                  <span>Commute & Traffic</span>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                    commute.trafficStatus === 'heavy'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : commute.trafficStatus === 'moderate'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {commute.trafficStatus}
                </span>
              </div>

              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono text-white">
                    {commute.currentDurationMinutes} min
                  </span>
                  <span className="text-xs text-slate-400">
                    ({commute.distanceMiles} mi)
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs text-slate-300 mt-1">
                  <span className="truncate max-w-[80px] text-slate-400">{commute.origin.split(',')[0]}</span>
                  <ArrowRight className="w-3 h-3 text-slate-500 shrink-0" />
                  <span className="truncate max-w-[80px] text-white font-medium">
                    {commute.destination.split(',')[0]}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-300 mt-2 bg-slate-950/60 p-2 rounded-xl border border-slate-800/60">
                  Leave by: <strong>{commute.recommendedLeaveTime}</strong>
                </p>
              </div>
            </div>

            <p className="text-[10px] text-slate-500 line-clamp-1">
              {commute.highwayNotes}
            </p>
          </div>

          {/* 4. Today's Schedule Glance */}
          <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-5 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-400">
                  <Calendar className="w-4 h-4" />
                  <span>Today's Agenda</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {events.length} {events.length === 1 ? 'event' : 'events'}
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {events.slice(0, 2).map((evt) => (
                  <div
                    key={evt.id}
                    className="p-2 rounded-xl bg-slate-950/60 border border-slate-800/60 flex items-center justify-between text-xs"
                  >
                    <div className="truncate max-w-[120px]">
                      <p className="font-semibold text-white truncate">{evt.title}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{evt.startTime} - {evt.endTime}</p>
                    </div>
                    <span className="text-[9px] px-1.5 py-0.5 rounded uppercase font-bold bg-purple-500/20 text-purple-300">
                      {evt.category}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowScheduleModal(true)}
              className="text-xs text-purple-400 hover:underline self-start"
            >
              Manage Schedule →
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/60 py-6 text-center text-xs text-slate-500">
        <p>DawnBrief · Smart Morning Alarm, Tasks, Motivation & Commute Assistant</p>
      </footer>

      {/* Alarm Setup Modal */}
      {(isCreatingAlarm || editingAlarm) && (
        <AlarmSetupModal
          alarm={editingAlarm}
          onSave={handleSaveAlarm}
          onClose={() => {
            setIsCreatingAlarm(false);
            setEditingAlarm(null);
          }}
          selectedCity={selectedCity}
          onCityChange={setSelectedCity}
          commuteOrigin={commuteOrigin}
          commuteDestination={commuteDestination}
          onCommuteChange={(orig, dest) => {
            setCommuteOrigin(orig);
            setCommuteDestination(dest);
          }}
        />
      )}

      {/* Active Alarm Overlay */}
      {ringingAlarm && (
        <ActiveAlarmOverlay
          alarm={ringingAlarm}
          onDisarm={handleDisarmAlarm}
          onSnooze={handleSnooze}
        />
      )}

      {/* Morning Briefing View with Tasks & Quote */}
      {briefingAlarm && (
        <MorningBriefingView
          alarm={briefingAlarm}
          weather={weather}
          events={events}
          commute={commute}
          tasks={tasks}
          quote={currentQuote}
          onToggleTask={handleToggleTask}
          onClose={() => setBriefingAlarm(null)}
          onOpenScheduleManager={() => setShowScheduleModal(true)}
          onOpenTaskManager={() => setShowTaskModal(true)}
        />
      )}

      {/* Task Manager Modal */}
      {showTaskModal && (
        <TaskManagerModal
          tasks={tasks}
          onSaveTasks={setTasks}
          onClose={() => setShowTaskModal(false)}
        />
      )}

      {/* Schedule Manager Modal */}
      {showScheduleModal && (
        <CalendarManagerModal
          events={events}
          onSaveEvents={setEvents}
          onClose={() => setShowScheduleModal(false)}
        />
      )}

      {/* Bedside Nightstand Mode */}
      {showBedsideClock && (
        <BedsideClock
          nextAlarm={nextAlarm}
          onClose={() => setShowBedsideClock(false)}
          onTriggerAlarmNow={(alm) => {
            setShowBedsideClock(false);
            handleTriggerAlarm(alm);
          }}
        />
      )}
    </div>
  );
}
