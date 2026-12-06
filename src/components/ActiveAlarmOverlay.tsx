import React, { useEffect, useState, useRef } from 'react';
import { Alarm } from '../types';
import { alarmAudio } from '../services/audioService';
import { Bell, BellOff, Moon, Sparkles, Volume2 } from 'lucide-react';
import confetti from 'canvas-confetti';

interface ActiveAlarmOverlayProps {
  alarm: Alarm;
  onDisarm: () => void;
  onSnooze: (minutes: number) => void;
}

export const ActiveAlarmOverlay: React.FC<ActiveAlarmOverlayProps> = ({
  alarm,
  onDisarm,
  onSnooze,
}) => {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');
  const [dragProgress, setDragProgress] = useState(0);
  const sliderRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  // Start sound on mount
  useEffect(() => {
    alarmAudio.startAlarmSound(alarm.sound, alarm.volume);

    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })
      );
      setCurrentDate(
        now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 500);

    return () => {
      alarmAudio.stopAlarmSound();
      clearInterval(interval);
    };
  }, [alarm.sound, alarm.volume]);

  const handleDisarm = () => {
    alarmAudio.stopAlarmSound();
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#38bdf8', '#10b981', '#fbbf24', '#ffffff'],
      });
    } catch {
      // Confetti fallback
    }
    onDisarm();
  };

  const handleTouchStart = () => {
    isDraggingRef.current = true;
  };

  const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isDraggingRef.current || !sliderRef.current) return;
    const rect = sliderRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const offset = clientX - rect.left;
    const maxOffset = rect.width - 64; // button width
    const progress = Math.max(0, Math.min(1, offset / maxOffset));
    setDragProgress(progress);

    if (progress >= 0.88) {
      isDraggingRef.current = false;
      handleDisarm();
    }
  };

  const handleTouchEnd = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (dragProgress < 0.88) {
      setDragProgress(0);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between p-6 bg-slate-950 text-white overflow-hidden select-none"
      onMouseMove={handleTouchMove}
      onMouseUp={handleTouchEnd}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Background Pulse Animation */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-500/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-orange-500/30 rounded-full blur-[80px] animate-ping" />
      </div>

      {/* Top Bar */}
      <div className="relative z-10 w-full max-w-md flex items-center justify-between pt-4">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-semibold animate-bounce">
          <Bell className="w-3.5 h-3.5" />
          <span>ALARM ACTIVE</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Volume2 className="w-4 h-4 text-amber-400" />
          <span>{alarm.sound.replace('_', ' ').toUpperCase()}</span>
        </div>
      </div>

      {/* Center Clock & Info */}
      <div className="relative z-10 flex flex-col items-center text-center my-auto space-y-4">
        <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-500 to-orange-400 text-slate-950 flex items-center justify-center shadow-xl shadow-amber-500/40 animate-pulse">
          <Bell className="w-10 h-10 animate-[wiggle_1s_ease-in-out_infinite]" />
        </div>

        <div>
          <h1 className="text-6xl sm:text-7xl font-mono font-bold tracking-tight text-white drop-shadow-lg">
            {currentTime.split(' ')[0]}
          </h1>
          <p className="text-base text-amber-300/90 font-medium tracking-wide mt-1">
            {currentDate}
          </p>
        </div>

        <div className="px-5 py-2 rounded-2xl bg-slate-900/80 border border-slate-800 backdrop-blur-md">
          <p className="text-xl font-bold text-white tracking-wide">{alarm.label}</p>
          <div className="flex items-center justify-center gap-3 mt-1.5 text-xs text-slate-400">
            {alarm.briefing.includeWeather && <span>☀️ Weather</span>}
            {alarm.briefing.includeCalendar && <span>📅 Schedule</span>}
            {alarm.briefing.includeCommute && <span>🚗 Commute</span>}
          </div>
        </div>
      </div>

      {/* Bottom Controls: Slide to Disarm & Snooze */}
      <div className="relative z-10 w-full max-w-md space-y-4 pb-6">
        {/* Interactive Slide to Disarm Track */}
        <div
          ref={sliderRef}
          className="relative h-18 bg-slate-900/90 border border-amber-500/40 rounded-full overflow-hidden p-1.5 shadow-2xl backdrop-blur-lg flex items-center"
        >
          {/* Animated background track text */}
          <div className="absolute inset-0 flex items-center justify-center text-amber-300/80 font-semibold text-sm tracking-wider pointer-events-none">
            <span className="flex items-center gap-2 animate-pulse">
              SLIDE TO DISARM & HEAR BRIEFING →
            </span>
          </div>

          {/* Draggable knob */}
          <div
            onMouseDown={handleTouchStart}
            onTouchStart={handleTouchStart}
            style={{
              transform: `translateX(${dragProgress * 100}%)`,
              left: 0,
            }}
            className="relative z-10 h-15 w-16 bg-gradient-to-r from-amber-500 to-amber-400 rounded-full shadow-lg shadow-amber-500/50 flex items-center justify-center cursor-grab active:cursor-grabbing text-slate-950 transition-transform duration-75"
          >
            <Sparkles className="w-6 h-6 animate-spin" />
          </div>
        </div>

        {/* Quick Click Disarm Button (Accessibility & Mobile Fallback) */}
        <button
          type="button"
          onClick={handleDisarm}
          className="w-full py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-98 text-slate-950 font-bold text-base transition-all shadow-xl shadow-amber-500/30 flex items-center justify-center gap-2"
        >
          <BellOff className="w-5 h-5" />
          DISARM ALARM NOW
        </button>

        {/* Snooze Button */}
        <button
          type="button"
          onClick={() => {
            alarmAudio.stopAlarmSound();
            onSnooze(alarm.snoozeMinutes);
          }}
          className="w-full py-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-300 font-medium text-sm transition-colors flex items-center justify-center gap-2"
        >
          <Moon className="w-4 h-4 text-indigo-400" />
          Snooze for {alarm.snoozeMinutes} minutes
        </button>
      </div>
    </div>
  );
};
