import { describeWeatherCode, buildFarmAdvice } from '../server/utils/weatherCodes.js';
import { indiaToday, DAY } from '../server/utils/dates.js';
// Isolated per runtime. Only public town coordinates go to the provider.
// Keep this module and its imports independent of server configuration.
const results = new Map(),
  pending = new Map();
async function retrieve(lat, lon) {
  // Near midnight the provider's default first day can still be yesterday in India.
  const today = indiaToday();
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,weather_code,is_day',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,relative_humidity_2m_mean',
    timezone: 'Asia/Kolkata',
    start_date: today,
    end_date: new Date(Date.parse(today) + 6 * DAY).toISOString().slice(0, 10),
  });
  const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params, {
    signal: AbortSignal.timeout(9000),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
  });
  if (!response.ok) throw Object.assign(Error('Weather unavailable'), { status: response.status });
  const { current, daily } = await response.json();
  if (today !== indiaToday() || daily?.time?.[0] !== today || daily.time.length !== 7)
    throw Error('Old or incomplete forecast');
  const data = daily.time.map((date, i) => {
    const number = (k, min, max) => {
      const n = daily[k]?.[i];
      if (!Number.isFinite(n) || n < min || n > max) throw Error('Missing weather data');
      return Math.round(n);
    };
    const code = number('weather_code', 0, 99),
      max = number('temperature_2m_max', -80, 70),
      min = number('temperature_2m_min', -80, 70);
    const precipitation = number('precipitation_probability_max', 0, 100),
      windSpeed = number('wind_speed_10m_max', 0, 500);
    const hum = daily.relative_humidity_2m_mean?.[i];
    if (min > max || Date.parse(date) !== Date.parse(today) + i * DAY)
      throw Error('Inconsistent forecast');
    return {
      id: i + 1,
      date,
      day:
        i === 0
          ? 'Today'
          : i === 1
            ? 'Tomorrow'
            : new Date(date).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' }),
      code,
      temperature: { max, min },
      precipitation,
      windSpeed,
      humidity: Number.isFinite(hum) ? Math.round(hum) : null,
      ...describeWeatherCode(code),
      ...buildFarmAdvice({
        code,
        maxTemp: max,
        minTemp: min,
        precipitationProbability: precipitation,
        windSpeed,
      }),
    };
  });
  const recent = Date.parse(current?.time + '+05:30');
  const now =
    Math.abs(Date.now() - recent) < 5400000 &&
    Number.isFinite(current?.temperature_2m) &&
    Number.isInteger(current.weather_code)
      ? {
          night: current.is_day === 0,
          time: current.time,
          temperature: Math.round(current.temperature_2m),
          code: current.weather_code,
        }
      : null;
  return { data, now, checked: Date.now() };
}
export async function readForecast(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 6 || lat > 38 || lon < 68 || lon > 98)
    throw Error('Invalid coordinates');
  const key = lat + ',' + lon;
  const hit = results.get(key);
  if (hit && Date.now() - hit.checked < 600000 && hit.data[0].date === indiaToday()) return hit;
  if (!pending.has(key))
    pending.set(
      key,
      retrieve(lat, lon)
        .then((r) => {
          if (results.size >= 128) results.delete(results.keys().next().value);
          results.set(key, r);
          return r;
        })
        .finally(() => pending.delete(key)),
    );
  return pending.get(key);
}

export function threeDayOutlook(days) {
  const first = days.slice(0, 3);
  return {
    high: Math.max(...first.map((d) => d.temperature.max)),
    low: Math.min(...first.map((d) => d.temperature.min)),
    rain: Math.max(...first.map((d) => d.precipitation)),
  };
}

export function buildTimingAdvice(days) {
  const soon = days.slice(0, 2);
  const worst = soon.reduce((a, b) => (b.precipitation > a.precipitation ? b : a), soon[0]);
  const windy = soon.find((d) => d.windSpeed >= 30);
  const outlook = days.slice(0, 3).map((d) => ({
    day: d.day,
    condition: d.condition,
    icon: d.icon,
    precipitation: d.precipitation,
    windSpeed: d.windSpeed,
  }));

  if (worst.precipitation >= 70) {
    return {
      status: 'wait',
      outlook,
      message: `Rain is likely ${worst.day.toLowerCase()} (${worst.precipitation}% chance). Check rainfall amounts and field conditions locally before application.`,
    };
  }
  if (worst.precipitation >= 40) {
    return {
      status: 'caution',
      outlook,
      message: `Some rain is possible ${worst.day.toLowerCase()} (${worst.precipitation}% chance). Light rain helps fertiliser dissolve into the soil, but heavy rain wastes it - apply only if you can mix it into the soil, otherwise wait a day.`,
    };
  }
  if (windy) {
    return {
      status: 'caution',
      outlook,
      message: `Strong wind expected ${windy.day.toLowerCase()} (${windy.windSpeed} km/h). Broadcasting or spraying will drift - choose a calm morning or evening.`,
    };
  }
  return {
    status: 'ok',
    outlook,
    message:
      'Weather looks suitable for applying fertiliser over the next 2 days (low rain chance, light wind).',
  };
}
