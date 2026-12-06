import { WeatherData, CalendarEvent, CommuteInfo, TaskItem, MotivationalQuote, GeneratedBriefing } from '../types';

class SpeechService {
  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private voices: SpeechSynthesisVoice[] = [];

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  private loadVoices() {
    if (!this.synth) return;
    this.voices = this.synth.getVoices();
  }

  public getPreferredVoice(): SpeechSynthesisVoice | null {
    if (this.voices.length === 0) this.loadVoices();
    const preferredNames = [
      'Google US English',
      'Samantha',
      'Alex',
      'Daniel',
      'Karen',
      'Victoria',
      'en-US',
    ];
    for (const name of preferredNames) {
      const found = this.voices.find(
        (v) => v.name.includes(name) || v.lang.startsWith(name)
      );
      if (found) return found;
    }
    return this.voices.find((v) => v.lang.startsWith('en')) || this.voices[0] || null;
  }

  public generateBriefingScript(
    alarmLabel: string,
    weather?: WeatherData | null,
    events?: CalendarEvent[],
    commute?: CommuteInfo | null,
    tasks?: TaskItem[],
    quote?: MotivationalQuote | null
  ): GeneratedBriefing {
    const now = new Date();
    const hours = now.getHours();
    const timeGreeting = hours < 12 ? 'Good morning' : hours < 17 ? 'Good afternoon' : 'Good evening';
    
    const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const dateStr = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });

    let fullSpeech = `${timeGreeting}! It's ${timeStr} on ${dateStr}. Your alarm "${alarmLabel || 'Wake Up'}" has been disarmed. `;
    let weatherSummary = '';
    let calendarSummary = '';
    let commuteSummary = '';
    let tasksSummary = '';

    // Weather segment
    if (weather) {
      weatherSummary = `In ${weather.city}, it is currently ${weather.temperature} degrees Fahrenheit and ${weather.condition.toLowerCase()}. Today expect a high of ${weather.high} and a low of ${weather.low}. ${weather.clothingRecommendation}`;
      fullSpeech += weatherSummary + ' ';
    }

    // Calendar segment
    if (events && events.length > 0) {
      const count = events.length;
      const first = events[0];
      calendarSummary = `You have ${count} ${count === 1 ? 'event' : 'events'} on your schedule today. First up is "${first.title}" starting at ${first.startTime}${first.location ? ` at ${first.location}` : ''}. `;
      if (count > 1) {
        const others = events.slice(1, 3).map((e) => `"${e.title}" at ${e.startTime}`).join(', and ');
        calendarSummary += `Later today: ${others}. `;
      }
      fullSpeech += calendarSummary + ' ';
    } else if (events !== undefined) {
      calendarSummary = `Your calendar is clear today. `;
      fullSpeech += calendarSummary + ' ';
    }

    // Commute segment
    if (commute) {
      commuteSummary = `For your morning commute to ${commute.destination}, drive time is approximately ${commute.currentDurationMinutes} minutes via ${commute.routeSummary}. Traffic is currently ${commute.trafficStatus}${commute.delayMinutes > 2 ? `, with roughly ${commute.delayMinutes} minutes of delay` : ''}. We recommend leaving by ${commute.recommendedLeaveTime} to arrive comfortably.`;
      fullSpeech += commuteSummary + ' ';
    }

    // Tasks segment
    if (tasks && tasks.length > 0) {
      const pendingTasks = tasks.filter((t) => !t.completed);
      if (pendingTasks.length > 0) {
        const topTaskTitles = pendingTasks.slice(0, 3).map((t) => t.title).join(', and ');
        tasksSummary = `You have ${pendingTasks.length} pending ${pendingTasks.length === 1 ? 'task' : 'tasks'} for today, starting with: ${topTaskTitles}.`;
        fullSpeech += tasksSummary + ' ';
      } else {
        tasksSummary = `All your tasks are marked complete! Great work.`;
        fullSpeech += tasksSummary + ' ';
      }
    }

    // Motivational Quote segment
    if (quote) {
      fullSpeech += `Here is your morning thought from ${quote.author}: "${quote.quote}" `;
    }

    fullSpeech += `Have a productive, energized day ahead!`;

    return {
      greeting: `${timeGreeting}! Here is your morning briefing.`,
      fullSpeechText: fullSpeech,
      weatherSummary,
      calendarSummary,
      commuteSummary,
      tasksSummary,
      motivationalTip: quote ? `"${quote.quote}" — ${quote.author}` : 'Make today count. Start with a glass of water and your morning stretch!',
      quote: quote || undefined,
    };
  }

  public speak(
    text: string,
    rate: number = 1.0,
    pitch: number = 1.0,
    onStart?: () => void,
    onEnd?: () => void,
    onError?: (err: unknown) => void
  ) {
    if (!this.synth) {
      console.warn('SpeechSynthesis is not supported in this environment.');
      onEnd?.();
      return;
    }

    this.stop();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = this.getPreferredVoice();
    if (voice) utterance.voice = voice;
    utterance.rate = Math.max(0.7, Math.min(1.4, rate));
    utterance.pitch = Math.max(0.8, Math.min(1.2, pitch));

    utterance.onstart = () => {
      onStart?.();
    };

    utterance.onend = () => {
      this.currentUtterance = null;
      onEnd?.();
    };

    utterance.onerror = (e) => {
      console.warn('Speech synthesis utterance error:', e);
      this.currentUtterance = null;
      onError?.(e);
      onEnd?.();
    };

    this.currentUtterance = utterance;
    this.synth.speak(utterance);
  }

  public stop() {
    if (this.synth) {
      this.synth.cancel();
      this.currentUtterance = null;
    }
  }

  public pause() {
    if (this.synth && this.synth.speaking) {
      this.synth.pause();
    }
  }

  public resume() {
    if (this.synth && this.synth.paused) {
      this.synth.resume();
    }
  }

  public isSpeaking(): boolean {
    return !!(this.synth && this.synth.speaking && !this.synth.paused);
  }
}

export const speechService = new SpeechService();
