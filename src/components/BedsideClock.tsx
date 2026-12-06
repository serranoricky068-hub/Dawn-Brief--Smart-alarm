import React, { useState, useEffect } from 'react';
import { Alarm } from '../types';
import { Moon, Sun, X, Bell, Sparkles } from 'lucide-react';

interface BedsideClockProps {
  nextAlarm: Alarm | null;
  onClose: () => void;
  onTriggerAlarmNow: (alarm: Alarm) => void;
}

export const BedsideClock: React.FC<BedsideClockProps> = ({
  nextAlarm,
  onClose,
  onTriggerAlarmNow,
}) => {
  const [time, setTime] = useState('');
  const [seconds, setSeconds] = useState('');
  const [period, setPeriod] = useState('');
  const [dateStr, setDateStr] = useState('');
  const [brightness, setBrightness] = useState<number>(0.85);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      let hours = now.getHours();
      const p = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      const m = now.getMinutes().toString().padStart(2, '0');
      const s = now.getSeconds().toString().padStart(2, '0');

      setTime(`${hours}:${m}`);
      setSeconds(s);
      setPeriod(p);
      setDateStr(
        now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })
      );
    };

    update();
    const timer = setInterval(update, 500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      style={{ opacity: brightness }}
      className="fixed inset-0 z-40 bg-black text-amber-100/90 flex flex-col justify-between p-8 select-none transition-opacity duration-300"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-amber-500/70 font-mono tracking-widest uppercase">
          <Moon className="w-4 h-4 text-amber-400" />
          <span>Nightstand Bedside Mode</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-900/60 px-3 py-1.5 rounded-full border border-slate-800">
            <Sun className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="range"
              min="0.2"
              max="1.0"
              step="0.05"
              value={brightness}
              onChange={(e) => setBrightness(parseFloat(e.target.value))}
              aria-label="Screen Brightness"
              className="w-20 accent-amber-500 cursor-pointer h-1 bg-slate-800 rounded-lg"
            />
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Massive Clock */}
      <div className="flex flex-col items-center justify-center my-auto">
        <div className="flex items-baseline gap-4 font-mono font-bold tracking-tight">
          <span className="text-8xl sm:text-9xl md:text-[13rem] text-amber-400/90 drop-shadow-[0_0_35px_rgba(245,158,11,0.25)]">
            {time}
          </span>
          <div className="flex flex-col items-start">
            <span className="text-2xl sm:text-4xl text-amber-500/80 font-semibold">{period}</span>
            <span className="text-lg sm:text-2xl text-amber-500/40 font-mono">{seconds}</span>
          </div>
        </div>

        <p className="text-lg sm:text-2xl text-slate-400 font-light tracking-wide mt-2">
          {dateStr}
        </p>
      </div>

      {/* Next Alarm Banner */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 max-w-xl mx-auto w-full p-4 rounded-2xl bg-slate-950/80 border border-slate-800/80 backdrop-blur-md">
        {nextAlarm ? (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Next Alarm Set For:</p>
              <p className="text-sm font-semibold text-white">
                {nextAlarm.time} · {nextAlarm.label}
              </p>
            </div>
          </div>
        ) : (
          <span className="text-xs text-slate-400">No active alarms set</span>
        )}

        {nextAlarm && (
          <button
            type="button"
            onClick={() => onTriggerAlarmNow(nextAlarm)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold border border-amber-500/40 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" /> Test Wake Up Flow
          </button>
        )}
      </div>
    </div>
  );
};
