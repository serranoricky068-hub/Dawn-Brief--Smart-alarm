import { WeatherData } from '../types';

export const CITIES_PRESETS = [
  { name: 'San Francisco, CA', lat: 37.7749, lon: -122.4194 },
  { name: 'New York, NY', lat: 40.7128, lon: -74.0060 },
  { name: 'Austin, TX', lat: 30.2672, lon: -97.7431 },
  { name: 'Seattle, WA', lat: 47.6062, lon: -122.3321 },
  { name: 'Chicago, IL', lat: 41.8781, lon: -87.6298 },
  { name: 'Los Angeles, CA', lat: 34.0522, lon: -118.2437 },
  { name: 'London, UK', lat: 51.5074, lon: -0.1278 },
];

function interpretWmoCode(code: number): { condition: string; tip: string } {
  switch (code) {
    case 0:
      return { condition: 'Clear Sky & Sunshine', tip: 'Great morning for a commute! Don’t forget sunglasses.' };
    case 1:
    case 2:
      return { condition: 'Mostly Sunny & Mild', tip: 'Pleasant morning conditions with light sunshine.' };
    case 3:
      return { condition: 'Overcast & Cool', tip: 'Cloudy skies. A comfortable light layer or jacket is ideal.' };
    case 45:
    case 48:
      return { condition: 'Morning Fog & Low Visibility', tip: 'Foggy conditions on the road. Drive with care and allow extra travel buffer.' };
    case 51:
    case 53:
    case 55:
      return { condition: 'Light Morning Drizzle', tip: 'Roads may be slick. A light waterproof jacket or umbrella is recommended.' };
    case 61:
    case 63:
    case 65:
      return { condition: 'Steady Rain', tip: 'Expect wet roads and slower highway traffic. Bring an umbrella.' };
    case 71:
    case 73:
    case 75:
      return { condition: 'Snow Showers', tip: 'Winter driving conditions. Warm winter coat and gloves recommended.' };
    case 80:
    case 81:
    case 82:
      return { condition: 'Rain Showers', tip: 'Intermittent downpours possible. Waterproof layer advised.' };
    case 95:
    case 96:
    case 99:
      return { condition: 'Thunderstorms Alert', tip: 'Severe weather alert. Allow extra morning commute travel time.' };
    default:
      return { condition: 'Partly Cloudy', tip: 'Comfortable day ahead. A light layer is recommended.' };
  }
}

export async function fetchLiveWeather(lat: number = 37.7749, lon: number = -122.4194, cityName: string = 'San Francisco, CA'): Promise<WeatherData> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Weather fetch failed: ${res.statusText}`);
    const data = await res.json();

    const current = data.current;
    const daily = data.daily;
    const code = current?.weather_code ?? 1;
    const { condition, tip } = interpretWmoCode(code);

    const temp = Math.round(current?.temperature_2m ?? 64);
    const feelsLike = Math.round(current?.apparent_temperature ?? temp);
    const high = Math.round(daily?.temperature_2m_max?.[0] ?? (temp + 6));
    const low = Math.round(daily?.temperature_2m_min?.[0] ?? (temp - 8));
    const rainProb = daily?.precipitation_probability_max?.[0] ?? 10;
    const humidity = Math.round(current?.relative_humidity_2m ?? 65);
    const windSpeed = Math.round(current?.wind_speed_10m ?? 8);
    const uvIndex = Math.round(daily?.uv_index_max?.[0] ?? 5);

    let clothingRec = tip;
    if (temp < 45) {
      clothingRec = 'Chilly morning! Bundle up with a heavy coat, scarf, and warm layers.';
    } else if (temp < 60) {
      clothingRec = 'Crisp morning air. A warm fleece or medium jacket will keep you comfortable.';
    } else if (temp > 80) {
      clothingRec = 'Warm and sunny! Light, breathable clothing and hydration recommended.';
    }

    const forecastSummary = `Currently ${temp}°F and ${condition.toLowerCase()}. Today's high is ${high}°F with a low of ${low}°F, and a ${rainProb}% chance of rain.`;

    return {
      city: cityName,
      temperature: temp,
      feelsLike,
      high,
      low,
      condition,
      weatherCode: code,
      precipitationProbability: rainProb,
      humidity,
      windSpeed,
      uvIndex,
      clothingRecommendation: clothingRec,
      forecastSummary,
    };
  } catch (err) {
    console.warn('Using fallback weather data due to fetch error:', err);
    return {
      city: cityName,
      temperature: 65,
      feelsLike: 64,
      high: 70,
      low: 54,
      condition: 'Partly Cloudy & Pleasant',
      weatherCode: 2,
      precipitationProbability: 15,
      humidity: 62,
      windSpeed: 9,
      uvIndex: 5,
      clothingRecommendation: 'Comfortable morning. A light jacket or sweater will be plenty.',
      forecastSummary: `Currently 65°F and partly cloudy. Today's high will be 70°F with a low of 54°F.`,
    };
  }
}
