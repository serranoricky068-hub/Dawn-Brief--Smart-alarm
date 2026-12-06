import React, { useState, useEffect } from 'react';
import { WeatherData, CalendarEvent, CommuteInfo, TaskItem, MotivationalQuote, GeneratedBriefing, Alarm } from '../types';
import { speechService } from '../services/speechService';
import {
  CloudSun,
  Car,
  Calendar,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  MapPin,
  Clock,
  ArrowRight,
  Copy,
  Check,
  Thermometer,
  Droplets,
  Sun,
  CheckSquare,
  Quote,
} from 'lucide-react';

interface MorningBriefingViewProps {
  alarm: Alarm;
  weather: WeatherData | null;
  events: CalendarEvent[];
  commute: CommuteInfo | null;
  tasks: TaskItem[];
  quote: MotivationalQuote;
  onToggleTask: (id: string) => void;
  onClose: () => void;
  onOpenScheduleManager: () => void;
  onOpenTaskManager: () => void;
}

export const MorningBriefingView: React.FC<MorningBriefingViewProps> = ({
  alarm,
  weather,
  events,
  commute,
  tasks,
  quote,
  onToggleTask,
  onClose,
  onOpenScheduleManager,
  onOpenTaskManager,
}) => {
  const [briefing, setBriefing] = useState<GeneratedBriefing | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [speechRate, setSpeechRate] = useState<number>(
    alarm.briefing.speechRate || 1.0
  );

  // Generate briefing script & start speech if enabled
  useEffect(() => {
    const generated = speechService.generateBriefingScript(
      alarm.label,
      alarm.briefing.includeWeather ? weather : null,
      alarm.briefing.includeCalendar ? events : [],
      alarm.briefing.includeCommute ? commute : null,
      alarm.briefing.includeTasks ? tasks : [],
      alarm.briefing.includeQuote ? quote : null
    );
    setBriefing(generated);

    if (alarm.briefing.speakBriefingAloud) {
      const timer = setTimeout(() => {
        speechService.speak(
          generated.fullSpeechText,
          speechRate,
          1.0,
          () => setIsSpeaking(true),
          () => setIsSpeaking(false),
          () => setIsSpeaking(false)
        );
      }, 400);
      return () => {
        clearTimeout(timer);
        speechService.stop();
      };
    }

    return () => {
      speechService.stop();
    };
  }, [alarm, weather, events, commute, tasks, quote, speechRate]);

  const handlePlayToggle = () => {
    if (isSpeaking) {
      speechService.pause();
      setIsSpeaking(false);
    } else {
      if (briefing) {
        speechService.speak(
          briefing.fullSpeechText,
          speechRate,
          1.0,
          () => setIsSpeaking(true),
          () => setIsSpeaking(false)
        );
      }
    }
  };

  const handleReplay = () => {
    if (briefing) {
      speechService.stop();
      speechService.speak(
        briefing.fullSpeechText,
        speechRate,
        1.0,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    }
  };

  const handleStop = () => {
    speechService.stop();
    setIsSpeaking(false);
  };

  const handleCopy = () => {
    if (!briefing) return;
    navigator.clipboard.writeText(briefing.fullSpeechText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-3xl my-6 bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Top Header / Greeting */}
        <div className="px-6 py-5 bg-gradient-to-r from-amber-500/20 via-sky-500/10 to-indigo-500/20 border-b border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  Morning Debrief
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Alarm Disarmed
                </span>
              </div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                {alarm.label} Complete
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy Text
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                handleStop();
                onClose();
              }}
              className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-amber-500/20"
            >
              Done / Start Day
            </button>
          </div>
        </div>

        {/* Voice Audio Narration Bar */}
        <div className="px-6 py-3 bg-slate-950/70 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePlayToggle}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                isSpeaking
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                  : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
              title={isSpeaking ? 'Pause Voice' : 'Play Voice'}
            >
              {isSpeaking ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title="Replay from start"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleStop}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title="Stop Voice"
            >
              <VolumeX className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <Volume2
                className={`w-4 h-4 ${
                  isSpeaking ? 'text-amber-400 animate-pulse' : 'text-slate-500'
                }`}
              />
              <span className="text-xs text-slate-300 font-medium">
                {isSpeaking ? 'Narrating morning briefing...' : 'Audio Readout Ready'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Voice Speed:</span>
            {[0.9, 1.0, 1.15].map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => {
                  setSpeechRate(spd);
                  if (briefing && isSpeaking) {
                    speechService.stop();
                    speechService.speak(briefing.fullSpeechText, spd, 1.0);
                  }
                }}
                className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                  speechRate === spd
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[68vh] overflow-y-auto">
          {/* Executive Summary Quote */}
          {briefing && (
            <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 text-sm text-slate-300 leading-relaxed italic">
              "{briefing.fullSpeechText}"
            </div>
          )}

          {/* MOTIVATIONAL QUOTE CARD (New) */}
          {alarm.briefing.includeQuote && quote && (
            <div className="p-5 rounded-2xl bg-gradient-to-r from-rose-950/30 via-slate-900 to-amber-950/30 border border-rose-900/40 relative overflow-hidden">
              <Quote className="w-16 h-16 text-rose-500/10 absolute -top-2 -right-2 pointer-events-none" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                  <Quote className="w-3.5 h-3.5" /> Daily Morning Motivation
                </span>
                {quote.category && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-medium">
                    {quote.category}
                  </span>
                )}
              </div>
              <p className="text-base text-white font-medium italic leading-relaxed">
                "{quote.quote}"
              </p>
              <p className="text-xs text-rose-300/80 font-semibold mt-2 text-right">
                — {quote.author}
              </p>
            </div>
          )}

          {/* Main Pillars: Weather & Commute */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* 1. WEATHER CARD */}
            {alarm.briefing.includeWeather && weather ? (
              <div className="p-5 rounded-2xl bg-gradient-to-br from-sky-950/40 to-slate-900 border border-sky-900/50 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold uppercase tracking-wider">
                      <CloudSun className="w-4 h-4" />
                      <span>Today's Weather</span>
                    </div>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-sky-400" />
                      {weather.city}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-3 mt-3">
                    <span className="text-4xl font-bold font-mono text-white">
                      {weather.temperature}°F
                    </span>
                    <span className="text-sm font-medium text-sky-200">
                      {weather.condition}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mt-2 text-xs text-slate-300">
                    <span className="flex items-center gap-1">
                      <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                      High: {weather.high}° · Low: {weather.low}°
                    </span>
                    <span className="flex items-center gap-1">
                      <Droplets className="w-3.5 h-3.5 text-sky-400" />
                      Rain: {weather.precipitationProbability}%
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-sky-900/20 border border-sky-800/40 text-xs text-sky-200 flex items-start gap-2">
                  <Sun className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-white">Wardrobe Tip: </span>
                    {weather.clothingRecommendation}
                  </div>
                </div>
              </div>
            ) : null}

            {/* 2. COMMUTE & TRAFFIC CARD */}
            {alarm.briefing.includeCommute && commute ? (
              <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-950/40 to-slate-900 border border-emerald-900/50 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
                      <Car className="w-4 h-4" />
                      <span>Morning Commute & Traffic</span>
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border ${
                        commute.trafficStatus === 'heavy' || commute.trafficStatus === 'congested'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : commute.trafficStatus === 'moderate'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      }`}
                    >
                      {commute.trafficStatus} traffic
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2 mt-3">
                    <span className="text-4xl font-bold font-mono text-white">
                      {commute.currentDurationMinutes} min
                    </span>
                    <span className="text-xs text-slate-400">
                      ({commute.typicalDurationMinutes} min typical)
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-300">
                    <span className="truncate max-w-[130px] text-slate-400">{commute.origin}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate max-w-[130px] text-white font-medium">
                      {commute.destination}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-emerald-900/20 border border-emerald-800/40 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-emerald-300">
                      <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Recommended Departure:</span>
                    </div>
                    <span className="font-mono font-bold text-white text-sm">
                      {commute.recommendedLeaveTime}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">
                    {commute.highwayNotes}
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          {/* 3. TODAY'S PRIORITY TASKS CARD (New) */}
          {alarm.briefing.includeTasks && (
            <div className="p-5 rounded-2xl bg-gradient-to-br from-teal-950/30 to-slate-900 border border-teal-900/40 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold uppercase tracking-wider">
                  <CheckSquare className="w-4 h-4" />
                  <span>Today's Priority Tasks</span>
                </div>
                <button
                  type="button"
                  onClick={onOpenTaskManager}
                  className="text-xs text-teal-300 hover:text-white underline"
                >
                  Manage Tasks
                </button>
              </div>

              {tasks.length === 0 ? (
                <div className="text-center py-4 text-slate-400 text-xs">
                  No priority tasks set for today.
                </div>
              ) : (
                <div className="space-y-2">
                  {tasks.map((task) => (
                    <div
                      key={task.id}
                      className="p-2.5 rounded-xl bg-slate-950/50 border border-slate-800/80 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          className={`w-4.5 h-4.5 rounded-lg border flex items-center justify-center transition-colors ${
                            task.completed
                              ? 'bg-teal-500 border-teal-500 text-slate-950'
                              : 'border-slate-600 hover:border-teal-400'
                          }`}
                        >
                          {task.completed && <Check className="w-3 h-3 stroke-[3]" />}
                        </button>
                        <span
                          className={`text-xs font-medium ${
                            task.completed ? 'line-through text-slate-500' : 'text-white'
                          }`}
                        >
                          {task.title}
                        </span>
                      </div>
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full uppercase font-bold ${
                          task.priority === 'high'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : task.priority === 'medium'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. CALENDAR FOR THE DAY */}
          {alarm.briefing.includeCalendar && (
            <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-950/30 to-slate-900 border border-purple-900/40 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-purple-400 text-xs font-semibold uppercase tracking-wider">
                  <Calendar className="w-4 h-4" />
                  <span>Today's Calendar Schedule</span>
                </div>
                <button
                  type="button"
                  onClick={onOpenScheduleManager}
                  className="text-xs text-purple-300 hover:text-white underline"
                >
                  Edit Today's Events
                </button>
              </div>

              {events.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  No scheduled meetings for today. Your day is open!
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80">
                  {events.map((evt) => (
                    <div
                      key={evt.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-sm text-purple-300 shrink-0 w-24">
                          {evt.startTime} - {evt.endTime}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-white">{evt.title}</p>
                          {evt.location && (
                            <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3 text-slate-500" />
                              {evt.location}
                            </p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] self-start sm:self-auto px-2 py-0.5 rounded-full uppercase font-semibold border ${
                          evt.category === 'urgent'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : evt.category === 'work'
                            ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        }`}
                      >
                        {evt.category}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Have a focused and rewarding day ahead!
          </span>
          <button
            type="button"
            onClick={() => {
              handleStop();
              onClose();
            }}
            className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-all shadow-md shadow-amber-500/25 active:scale-98"
          >
            Close Briefing
          </button>
        </div>
      </div>
    </div>
  );
};
