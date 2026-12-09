import { DAYS_AHEAD, WEATHER_KEY } from "./constants.js";

export async function fetchJson(url, controller, timeoutMs = 10000) {
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(String(response.status));
    return await response.json();
  } finally {
    window.clearTimeout(timer);
  }
}

export function readWeatherCache(key) {
  try {
    const cached = JSON.parse(localStorage.getItem(WEATHER_KEY) || "null");
    return cached && cached.key === key && cached.data ? cached : null;
  } catch {
    return null;
  }
}

export function writeWeatherCache(scene) {
  try {
    const data = {
      current: {
        time: scene.currentTime,
        temperature_2m: scene.temp,
        weather_code: scene.code,
        apparent_temperature: scene.apparent,
        relative_humidity_2m: scene.humidity,
        wind_speed_10m: scene.wind,
        wind_direction_10m: scene.windDir,
        surface_pressure: scene.pressure,
        precipitation: scene.precip,
      },
      hourly: {
        time: scene.hourly.map((hour) => hour.time),
        temperature_2m: scene.hourly.map((hour) => hour.temp),
        weather_code: scene.hourly.map((hour) => hour.code),
        precipitation_probability: scene.hourly.map((hour) => hour.pop),
      },
      daily: {
        time: scene.daily.map((day) => day.date),
        sunrise: scene.daily.map((_, i) => (i === 0 ? scene.sunriseIso : null)),
        sunset: scene.daily.map((_, i) => (i === 0 ? scene.sunsetIso : null)),
        weather_code: scene.daily.map((day) => day.code),
        temperature_2m_max: scene.daily.map((day) => day.max),
        temperature_2m_min: scene.daily.map((day) => day.min),
        precipitation_probability_max: scene.daily.map((day) => day.pop),
      },
    };
    localStorage.setItem(WEATHER_KEY, JSON.stringify({ key: scene.key, savedAt: scene.updated, data }));
  } catch {
    /* ignore storage errors */
  }
}

export async function fetchForecast(city, controller) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(city.latitude));
  url.searchParams.set("longitude", String(city.longitude));
  url.searchParams.set("current", "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m");
  url.searchParams.set("hourly", "temperature_2m,weather_code,precipitation_probability");
  url.searchParams.set("daily", "sunrise,sunset,weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max");
  url.searchParams.set("forecast_days", String(DAYS_AHEAD));
  url.searchParams.set("timezone", "auto");
  return fetchJson(url, controller, 10000);
}

export async function searchCitiesApi(query, controller) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "6");
  url.searchParams.set("language", "zh");
  return fetchJson(url, controller, 8000);
}

export async function reverseGeocode(latitude, longitude) {
  const url = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set("localityLanguage", "zh");
  return fetchJson(url, new AbortController(), 6000);
}
