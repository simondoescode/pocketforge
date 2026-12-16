// Live weather for the course from Open-Meteo (free, no key): wind, rain, snow, cloud, day/night.

export interface Weather {
  live: boolean;          // false = calm default (toggle off or lookup failed)
  windSpeed: number;      // m/s
  windFrom: number;       // degrees, meteorological (direction the wind blows FROM, clockwise from north)
  gusts: number;          // m/s
  wind: { x: number; y: number };  // push on the map, m/s (x east, y south)
  rain: number;           // mm in the last interval
  snow: number;           // cm
  cloud: number;          // 0..100 %
  code: number;           // WMO weather code
  day: boolean;
  label: string;          // "Light rain", "Clear"...
  icon: string;
}

export const CALM: Weather = { live: false, windSpeed: 0, windFrom: 0, gusts: 0, wind: { x: 0, y: 0 }, rain: 0, snow: 0, cloud: 20, code: 1, day: true, label: 'Calm', icon: '☀️' };

const WMO: [number[], string, string][] = [
  [[0], 'Clear', '☀️'], [[1], 'Mostly clear', '🌤️'], [[2], 'Partly cloudy', '⛅'], [[3], 'Overcast', '☁️'],
  [[45, 48], 'Fog', '🌫️'], [[51, 53, 55, 56, 57], 'Drizzle', '🌦️'], [[61, 80], 'Light rain', '🌦️'], [[63, 81], 'Rain', '🌧️'],
  [[65, 82, 66, 67], 'Heavy rain', '🌧️'], [[71, 77, 85], 'Light snow', '🌨️'], [[73, 75, 86], 'Snow', '❄️'], [[95, 96, 99], 'Thunderstorm', '⛈️'],
];

export function interpret(c: Record<string, number>): Weather {
  const sp = Math.max(0, c.wind_speed_10m || 0), from = c.wind_direction_10m || 0, r = from * Math.PI / 180;
  const code = c.weather_code ?? 0;
  const hit = WMO.find(([codes]) => codes.includes(code));
  const day = c.is_day == null ? true : !!c.is_day;
  let icon = hit ? hit[2] : '🌤️';
  if (!day && (code <= 2)) icon = '🌙';
  return {
    live: true, windSpeed: sp, windFrom: from, gusts: c.wind_gusts_10m || sp,
    // blowing TOWARDS from+180: east = -sin, south = +cos
    wind: { x: -Math.sin(r) * sp, y: Math.cos(r) * sp },
    rain: (c.rain || 0) + (c.showers || 0) + (code >= 51 && code <= 67 && !c.rain ? 0.3 : 0), snow: c.snowfall || 0, cloud: c.cloud_cover ?? 30,
    code, day, label: hit ? hit[1] : 'Fair', icon,
  };
}

export async function fetchWeather(lat: number, lon: number): Promise<Weather> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    '&current=wind_speed_10m,wind_direction_10m,wind_gusts_10m,rain,showers,snowfall,cloud_cover,weather_code,is_day&wind_speed_unit=ms';
  const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 7000);
  try {
    const r = await fetch(url, { signal: ac.signal });
    if (!r.ok) return CALM;
    const j = await r.json();
    return j && j.current ? interpret(j.current) : CALM;
  } catch { return CALM; } finally { clearTimeout(to); }
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const compass = (deg: number) => COMPASS[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
export const mph = (ms: number) => Math.round(ms * 2.237);
