import { CommuteInfo } from '../types';

export interface CommutePreset {
  name: string;
  origin: string;
  destination: string;
  miles: number;
  baseMinutes: number;
  highways: string;
}

export const COMMUTE_PRESETS: CommutePreset[] = [
  {
    name: 'Bay Area: Peninsula to SF Downtown',
    origin: 'San Mateo, CA',
    destination: 'Market St, San Francisco, CA',
    miles: 19.4,
    baseMinutes: 28,
    highways: 'US-101 North & I-280 North',
  },
  {
    name: 'East Bay to Financial District',
    origin: 'Oakland, CA',
    destination: 'Financial District, SF',
    miles: 12.8,
    baseMinutes: 22,
    highways: 'I-80 West via Bay Bridge Toll Plaza',
  },
  {
    name: 'NY Metro: Brooklyn to Midtown',
    origin: 'Park Slope, Brooklyn, NY',
    destination: 'Grand Central, New York, NY',
    miles: 7.6,
    baseMinutes: 26,
    highways: 'FDR Drive North / Manhattan Bridge',
  },
  {
    name: 'Seattle: Bellevue to Downtown Tech Campus',
    origin: 'Bellevue, WA',
    destination: 'South Lake Union, Seattle, WA',
    miles: 10.5,
    baseMinutes: 18,
    highways: 'SR-520 Bridge Westbound',
  },
  {
    name: 'Austin: North Suburbs to Downtown',
    origin: 'Round Rock, TX',
    destination: 'Downtown Austin, TX',
    miles: 18.2,
    baseMinutes: 24,
    highways: 'I-35 South / MoPac Expressway',
  },
];

export function calculateCommute(
  origin: string,
  destination: string,
  firstMeetingTime?: string // e.g. "09:00"
): CommuteInfo {
  // Check if matches known presets or estimate from string
  const preset = COMMUTE_PRESETS.find(
    (p) => p.origin.toLowerCase() === origin.toLowerCase() || p.destination.toLowerCase() === destination.toLowerCase()
  ) || COMMUTE_PRESETS[0];

  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();

  // Morning rush hour dynamic simulation (7:00 AM - 9:30 AM is peak traffic)
  let trafficStatus: CommuteInfo['trafficStatus'] = 'smooth';
  let delayMinutes = 2;
  let highwayNotes = 'Traffic flowing smoothly at posted highway speeds.';

  const isPeakRushHour = (currentHour === 7 && currentMinute >= 15) || (currentHour === 8) || (currentHour === 9 && currentMinute <= 15);
  const isEarlyRushHour = (currentHour === 6 && currentMinute >= 45) || (currentHour === 7 && currentMinute < 15);

  if (isPeakRushHour) {
    trafficStatus = 'heavy';
    delayMinutes = Math.round(preset.baseMinutes * 0.45); // +45% delay
    highwayNotes = `Heavy commuter volume on ${preset.highways}. Slowdowns near primary interchanges.`;
  } else if (isEarlyRushHour) {
    trafficStatus = 'moderate';
    delayMinutes = Math.round(preset.baseMinutes * 0.2); // +20% delay
    highwayNotes = `Moderate build-up starting on ${preset.highways}. Normal bottleneck areas active.`;
  } else {
    trafficStatus = 'smooth';
    delayMinutes = 1;
    highwayNotes = `Clear roads along ${preset.highways}. No major accidents reported on main arteries.`;
  }

  const currentDurationMinutes = preset.baseMinutes + delayMinutes;

  // Calculate recommended departure time
  let recommendedLeaveTime = '8:15 AM';
  if (firstMeetingTime) {
    const [hStr, mStr] = firstMeetingTime.split(':');
    const meetHour = parseInt(hStr, 10);
    const meetMin = parseInt(mStr, 10);
    
    // Meeting in total minutes of day minus travel time minus 10 minutes buffer
    let leaveTotalMinutes = (meetHour * 60 + meetMin) - currentDurationMinutes - 10;
    if (leaveTotalMinutes < 0) leaveTotalMinutes += 24 * 60;
    
    const lHour24 = Math.floor(leaveTotalMinutes / 60);
    const lMin = leaveTotalMinutes % 60;
    const period = lHour24 >= 12 ? 'PM' : 'AM';
    const lHour12 = lHour24 % 12 === 0 ? 12 : lHour24 % 12;
    recommendedLeaveTime = `${lHour12}:${lMin.toString().padStart(2, '0')} ${period}`;
  } else {
    // Default 30 min from now
    const leaveDate = new Date(now.getTime() + 35 * 60000);
    const lHour24 = leaveDate.getHours();
    const lMin = leaveDate.getMinutes();
    const period = lHour24 >= 12 ? 'PM' : 'AM';
    const lHour12 = lHour24 % 12 === 0 ? 12 : lHour24 % 12;
    recommendedLeaveTime = `${lHour12}:${lMin.toString().padStart(2, '0')} ${period}`;
  }

  const routeSummary = `${preset.miles} miles via ${preset.highways}`;

  return {
    origin,
    destination,
    distanceMiles: preset.miles,
    typicalDurationMinutes: preset.baseMinutes,
    currentDurationMinutes,
    trafficStatus,
    delayMinutes,
    recommendedLeaveTime,
    routeSummary,
    highwayNotes,
  };
}
