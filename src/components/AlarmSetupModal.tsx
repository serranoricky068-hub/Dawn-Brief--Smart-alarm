import React, { useState } from 'react';
import { Alarm } from '../types';
import { alarmAudio } from '../services/audioService';
import { CITIES_PRESETS } from '../services/weatherService';
import { COMMUTE_PRESETS } from '../services/commuteService';
import {
  Clock,
  CloudSun,
  Car,
  Calendar,
  Volume2,
  VolumeX,
  Play,
  Square,
  Sparkles,
  X,
  Check,
  MapPin,
  Navigation,
  CheckSquare,
  Quote,
} from 'lucide-react';

interface AlarmSetupModalProps {
  alarm?: Alarm | null;
  onSave: (alarm: Alarm) => void;
  onClose: () => void;
  selectedCity: string;
  onCityChange: (city: string) => void;
  commuteOrigin: string;
  commuteDestination: string;
  onCommuteChange: (origin: string, destination: string) => void;
}

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const AlarmSetupModal: React.FC<AlarmSetupModalProps> = ({
  alarm,
  onSave,
  onClose,
  selectedCity,
  onCityChange,
  commuteOrigin,
  commuteDestination,
  onCommuteChange,
}) => {
  // Parse initial 24h time to 12h
  const initialTime = alarm?.time || '07:00';
  const [initH, initM] = initialTime.split(':').map((n) => parseInt(n, 10));
  const initialHour12 = initH === 0 ? 12 : initH > 12 ? initH - 12 : initH;
  const initialAmPm = initH >= 12 ? 'PM' : 'AM';

  const [hour, setHour] = useState<number>(initialHour12);
  const [minute, setMinute] = useState<number>(initM || 0);
  const [ampm, setAmpm] = useState<'AM' | 'PM'>(initialAmPm);
  const [label, setLabel] = useState<string>(alarm?.label || 'Morning Wake Up');
  const [repeatDays, setRepeatDays] = useState<number[]>(
    alarm?.repeatDays ?? [1, 2, 3, 4, 5]
  );
  const [sound, setSound] = useState<Alarm['sound']>(alarm?.sound || 'gentle_chime');
  const [volume, setVolume] = useState<number>(alarm?.volume ?? 0.8);
  const [snoozeMinutes, setSnoozeMinutes] = useState<number>(alarm?.snoozeMinutes ?? 9);

  // Briefing toggles
  const [includeWeather, setIncludeWeather] = useState<boolean>(
    alarm?.briefing.includeWeather ?? true
  );
  const [includeCommute, setIncludeCommute] = useState<boolean>(
    alarm?.briefing.includeCommute ?? true
  );
  const [includeCalendar, setIncludeCalendar] = useState<boolean>(
    alarm?.briefing.includeCalendar ?? true
  );
  const [includeTasks, setIncludeTasks] = useState<boolean>(
    alarm?.briefing.includeTasks ?? true
  );
  const [includeQuote, setIncludeQuote] = useState<boolean>(
    alarm?.briefing.includeQuote ?? true
  );
  const [speakBriefingAloud, setSpeakBriefingAloud] = useState<boolean>(
    alarm?.briefing.speakBriefingAloud ?? true
  );
  const [speechRate, setSpeechRate] = useState<number>(
    alarm?.briefing.speechRate ?? 1.0
  );

  // Commute and weather sub-settings
  const [localCity, setLocalCity] = useState(selectedCity);
  const [origin, setOrigin] = useState(commuteOrigin);
  const [destination, setDestination] = useState(commuteDestination);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

  const toggleDay = (dayIdx: number) => {
    if (repeatDays.includes(dayIdx)) {
      setRepeatDays(repeatDays.filter((d) => d !== dayIdx));
    } else {
      setRepeatDays([...repeatDays, dayIdx].sort());
    }
  };

  const handlePreviewSound = () => {
    if (isPlayingPreview) {
      alarmAudio.stopAlarmSound();
      setIsPlayingPreview(false);
    } else {
      alarmAudio.previewSound(sound, volume);
      setIsPlayingPreview(true);
      setTimeout(() => setIsPlayingPreview(false), 2400);
    }
  };

  const handleSave = () => {
    let h24 = hour;
    if (ampm === 'PM' && hour < 12) h24 = hour + 12;
    if (ampm === 'AM' && hour === 12) h24 = 0;
    const time24 = `${h24.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;

    const newAlarm: Alarm = {
      id: alarm?.id || 'alarm-' + Date.now(),
      time: time24,
      label: label.trim() || 'Alarm',
      enabled: alarm?.enabled ?? true,
      repeatDays,
      sound,
      volume,
      snoozeMinutes,
      briefing: {
        enabled: includeWeather || includeCommute || includeCalendar || includeTasks || includeQuote,
        includeWeather,
        includeCommute,
        includeCalendar,
        includeTasks,
        includeQuote,
        speakBriefingAloud,
        speechRate,
      },
    };

    onCityChange(localCity);
    onCommuteChange(origin, destination);
    onSave(newAlarm);
  };

  const quickPresets = ['06:00 AM', '06:30 AM', '07:00 AM', '07:30 AM', '08:00 AM'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-xl my-8 bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-white">
                {alarm ? 'Edit Alarm & Briefing' : 'Set New Alarm'}
              </h2>
              <p className="text-xs text-slate-400">Configure wakeup time and post-disarm briefing</p>
            </div>
          </div>
          <button
            onClick={() => {
              alarmAudio.stopAlarmSound();
              onClose();
            }}
            className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
          {/* Main Time Selector */}
          <div className="flex flex-col items-center justify-center p-6 bg-slate-950/70 border border-slate-800/80 rounded-2xl">
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-center">
                <label className="text-[10px] uppercase font-bold text-slate-400 mb-1">Hour</label>
                <select
                  value={hour}
                  onChange={(e) => setHour(parseInt(e.target.value, 10))}
                  aria-label="Hour"
                  className="bg-slate-800 border border-slate-700 text-3xl font-mono font-bold text-white rounded-xl px-3 py-2 text-center focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                    <option key={h} value={h}>
                      {h.toString().padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </div>

              <span className="text-4xl font-mono font-bold text-amber-400/80 pt-4">:</span>

              <div className="flex flex-col items-center">
                <label className="text-[10px] uppercase font-bold text-slate-400 mb-1">Minute</label>
                <select
                  value={minute}
                  onChange={(e) => setMinute(parseInt(e.target.value, 10))}
                  aria-label="Minute"
                  className="bg-slate-800 border border-slate-700 text-3xl font-mono font-bold text-white rounded-xl px-3 py-2 text-center focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {Array.from({ length: 60 }, (_, i) => i).map((m) => (
                    <option key={m} value={m}>
                      {m.toString().padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5 pt-4 ml-2">
                <button
                  type="button"
                  onClick={() => setAmpm('AM')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    ampm === 'AM'
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  AM
                </button>
                <button
                  type="button"
                  onClick={() => setAmpm('PM')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    ampm === 'PM'
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  PM
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-slate-800/80 w-full justify-center">
              {quickPresets.map((preset) => {
                const [pHour, pRest] = preset.split(':');
                const [pMin, pAmpm] = pRest.split(' ');
                const isCurrent =
                  hour === parseInt(pHour, 10) &&
                  minute === parseInt(pMin, 10) &&
                  ampm === pAmpm;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setHour(parseInt(pHour, 10));
                      setMinute(parseInt(pMin, 10));
                      setAmpm(pAmpm as 'AM' | 'PM');
                    }}
                    className={`px-2.5 py-1 text-xs rounded-lg transition-colors font-mono ${
                      isCurrent
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                        : 'bg-slate-800/80 hover:bg-slate-800 text-slate-400 border border-transparent'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Alarm Label */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Alarm Label
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Workday Morning, Flight Departure"
              className="w-full px-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Repeat Days */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-300">Repeat Days</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRepeatDays([1, 2, 3, 4, 5])}
                  className="text-[11px] text-amber-400 hover:underline"
                >
                  Weekdays
                </button>
                <span className="text-slate-600">|</span>
                <button
                  type="button"
                  onClick={() => setRepeatDays([0, 1, 2, 3, 4, 5, 6])}
                  className="text-[11px] text-amber-400 hover:underline"
                >
                  Everyday
                </button>
                <span className="text-slate-600">|</span>
                <button
                  type="button"
                  onClick={() => setRepeatDays([])}
                  className="text-[11px] text-slate-400 hover:underline"
                >
                  Once
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {DAYS_SHORT.map((dayName, idx) => {
                const isSelected = repeatDays.includes(idx);
                return (
                  <button
                    key={dayName}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`py-2 text-xs font-medium rounded-xl border transition-all ${
                      isSelected
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 font-semibold'
                        : 'bg-slate-800/60 text-slate-400 border-slate-700/60 hover:bg-slate-800'
                    }`}
                  >
                    {dayName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sound & Tone */}
          <div className="p-4 bg-slate-950/40 border border-slate-800 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300">Alarm Tone</label>
              <button
                type="button"
                onClick={handlePreviewSound}
                className="flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 font-medium px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 transition-colors"
              >
                {isPlayingPreview ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" /> Stop Preview
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" /> Test Tone
                  </>
                )}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: 'gentle_chime', name: 'Gentle Chime' },
                { id: 'radiant_marimba', name: 'Radiant Marimba' },
                { id: 'digital_pulse', name: 'Digital Pulse' },
                { id: 'radar_ping', name: 'Radar Ping' },
                { id: 'retro_bell', name: 'Retro Bell' },
              ].map((tone) => (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => {
                    setSound(tone.id as Alarm['sound']);
                    alarmAudio.previewSound(tone.id, volume);
                  }}
                  className={`px-3 py-2 text-xs rounded-xl border text-left transition-all ${
                    sound === tone.id
                      ? 'bg-amber-500/20 border-amber-500 text-amber-200 font-medium'
                      : 'bg-slate-800/70 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {tone.name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 pt-2">
              {volume === 0 ? (
                <VolumeX className="w-4 h-4 text-slate-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-400" />
              )}
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                aria-label="Alarm Volume"
                className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
              <span className="text-xs font-mono text-slate-400 w-10 text-right">
                {Math.round(volume * 100)}%
              </span>
            </div>
          </div>

          {/* SNOOZE TIME */}
          <div className="flex items-center justify-between p-3.5 bg-slate-950/40 border border-slate-800 rounded-2xl">
            <span className="text-xs font-semibold text-slate-300">Snooze Duration</span>
            <div className="flex gap-2">
              {[5, 9, 10, 15].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setSnoozeMinutes(mins)}
                  className={`px-2.5 py-1 text-xs rounded-lg border font-medium ${
                    snoozeMinutes === mins
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>

          {/* POST-DISARM BRIEFING FEATURES (Toggles) */}
          <div className="p-4 bg-gradient-to-br from-indigo-950/30 to-amber-950/20 border border-indigo-900/40 rounded-2xl space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-semibold text-white">
                Post-Disarm Morning Briefing Features
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              When this alarm is disarmed, automatically deliver your personalized morning update.
            </p>

            {/* Toggle 1: Weather */}
            <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center">
                    <CloudSun className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-200">Weather Forecast</span>
                    <p className="text-[11px] text-slate-400">Current temp, high/low, rain chance & attire tips</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeWeather}
                    onChange={(e) => setIncludeWeather(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5.5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-sky-500"></div>
                </label>
              </div>

              {includeWeather && (
                <div className="pt-2 border-t border-slate-800/80 flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="text-[11px] text-slate-400">Location:</span>
                  <select
                    value={localCity}
                    onChange={(e) => setLocalCity(e.target.value)}
                    aria-label="Weather Location"
                    className="flex-1 bg-slate-800 border border-slate-700 text-xs text-white rounded-lg px-2 py-1 focus:ring-1 focus:ring-sky-500 focus:outline-none"
                  >
                    {CITIES_PRESETS.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Toggle 2: Commute & Traffic */}
            <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <Car className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-200">Commute & Traffic Updates</span>
                    <p className="text-[11px] text-slate-400">Live congestion, delays & optimal departure time</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeCommute}
                    onChange={(e) => setIncludeCommute(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5.5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
              </div>

              {includeCommute && (
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <div className="flex items-center gap-2">
                    <Navigation className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="text-[11px] text-slate-400">Route Preset:</span>
                    <select
                      onChange={(e) => {
                        const preset = COMMUTE_PRESETS[parseInt(e.target.value, 10)];
                        if (preset) {
                          setOrigin(preset.origin);
                          setDestination(preset.destination);
                        }
                      }}
                      aria-label="Commute Route Preset"
                      className="flex-1 bg-slate-800 border border-slate-700 text-xs text-white rounded-lg px-2 py-1 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    >
                      {COMMUTE_PRESETS.map((p, idx) => (
                        <option key={p.name} value={idx}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] text-slate-400">Origin (Home)</label>
                      <input
                        type="text"
                        value={origin}
                        onChange={(e) => setOrigin(e.target.value)}
                        placeholder="Home Address"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">Destination (Office)</label>
                      <input
                        type="text"
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                        placeholder="Work / Destination"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-slate-200 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Toggle 3: Calendar */}
            <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-200">Daily Calendar Schedule</span>
                    <p className="text-[11px] text-slate-400">Today's agenda, meetings, and key time-slots</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeCalendar}
                    onChange={(e) => setIncludeCalendar(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5.5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-purple-500"></div>
                </label>
              </div>
            </div>

            {/* Toggle 4: Priority Tasks */}
            <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center">
                    <CheckSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-200">Today's Priority Tasks</span>
                    <p className="text-[11px] text-slate-400">List of top to-dos read out to kick off your day</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeTasks}
                    onChange={(e) => setIncludeTasks(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5.5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-teal-500"></div>
                </label>
              </div>
            </div>

            {/* Toggle 5: Daily Motivational Quote */}
            <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center">
                    <Quote className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-200">Daily Motivational Quote</span>
                    <p className="text-[11px] text-slate-400">Inspiring morning thought spoken at the end of debrief</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeQuote}
                    onChange={(e) => setIncludeQuote(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5.5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-rose-500"></div>
                </label>
              </div>
            </div>

            {/* Toggle 6: Audio Speech Readout */}
            <div className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                    <Volume2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-200">Speak Briefing Out Loud</span>
                    <p className="text-[11px] text-slate-400">Natural voice narration starts immediately on disarm</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={speakBriefingAloud}
                    onChange={(e) => setSpeakBriefingAloud(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5.5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>

              {speakBriefingAloud && (
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                  <span>Speech Speed:</span>
                  <div className="flex gap-2">
                    {[0.9, 1.0, 1.15].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setSpeechRate(spd)}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                          speechRate === spd
                            ? 'bg-amber-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <button
            type="button"
            onClick={() => {
              alarmAudio.stopAlarmSound();
              onClose();
            }}
            className="px-4 py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 text-sm font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-all shadow-lg shadow-amber-500/25 active:scale-98"
          >
            <Check className="w-4 h-4" /> Save Alarm
          </button>
        </div>
      </div>
    </div>
  );
};
