export interface Alarm {
  id: string;
  time: string; // HH:MM 24-hour format (e.g. "07:00")
  label: string;
  enabled: boolean;
  repeatDays: number[]; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  sound: 'gentle_chime' | 'digital_pulse' | 'radiant_marimba' | 'retro_bell' | 'radar_ping';
  volume: number; // 0 to 1
  snoozeMinutes: number;
  
  // Briefing feature toggles
  briefing: {
    enabled: boolean;
    includeWeather: boolean;
    includeCalendar: boolean;
    includeCommute: boolean;
    includeTasks: boolean;
    includeQuote: boolean;
    speakBriefingAloud: boolean;
    speechRate: number; // 0.8 - 1.2
  };
}

export interface WeatherData {
  city: string;
  temperature: number; // Fahrenheit
  feelsLike: number;
  high: number;
  low: number;
  condition: string;
  weatherCode: number;
  precipitationProbability: number;
  humidity: number;
  windSpeed: number;
  uvIndex: number;
  clothingRecommendation: string;
  forecastSummary: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  startTime: string; // e.g. "09:00"
  endTime: string;   // e.g. "10:00"
  location?: string;
  category: 'work' | 'personal' | 'commute' | 'urgent';
  attendeesCount?: number;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  priority: 'high' | 'medium' | 'low';
}

export interface MotivationalQuote {
  quote: string;
  author: string;
  category?: string;
}

export interface CommuteInfo {
  origin: string;
  destination: string;
  distanceMiles: number;
  typicalDurationMinutes: number;
  currentDurationMinutes: number;
  trafficStatus: 'smooth' | 'moderate' | 'heavy' | 'congested';
  delayMinutes: number;
  recommendedLeaveTime: string;
  routeSummary: string;
  highwayNotes: string;
}

export interface GeneratedBriefing {
  greeting: string;
  fullSpeechText: string;
  weatherSummary: string;
  calendarSummary: string;
  commuteSummary: string;
  tasksSummary: string;
  motivationalTip: string;
  quote?: MotivationalQuote;
}
