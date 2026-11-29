export const LEBUTALA_LOCATION = {
  union: "Lebutala",
  upazila: "Jashore Sadar",
  district: "Jashore",
  division: "Khulna",
  country: "Bangladesh",
  latitude: 23.27307,
  longitude: 89.23367,
  elevation: 12,
  timezone: "Asia/Dhaka",
} as const;

export type WeatherConditionMeta = {
  label: string;
  icon:
    | "weather-sunny"
    | "weather-night"
    | "weather-partly-cloudy"
    | "weather-night-partly-cloudy"
    | "weather-cloudy"
    | "weather-fog"
    | "weather-rainy"
    | "weather-pouring"
    | "weather-lightning-rainy";
  tone: "sunny" | "night" | "cloudy" | "rain" | "storm";
};

export type HourlyForecastItem = {
  time: string;
  hourLabel: string;
  temperatureC: number;
  precipProbability: number;
  weatherCode: number;
  windSpeedKmh: number;
  uvIndex: number;
  isDay: boolean;
};

export type DailyForecastItem = {
  date: string;
  dayLabel: string;
  shortDate: string;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  apparentMaxC: number;
  apparentMinC: number;
  sunrise: string;
  sunset: string;
  uvIndexMax: number;
  precipSumMm: number;
  precipProbMax: number;
  windSpeedMaxKmh: number;
  windGustsMaxKmh: number;
};

export type AirQualityReport = {
  usAqi: number;
  pm25: number;
  pm10: number;
  carbonMonoxide: number;
  nitrogenDioxide: number;
  sulphurDioxide: number;
  ozone: number;
};

export type LebutalaWeatherReport = {
  fetchedAt: string;
  observedAt: string;
  timezoneAbbreviation: string;
  elevation: number;
  current: {
    temperatureC: number;
    apparentTemperatureC: number;
    humidity: number;
    isDay: boolean;
    precipitationMm: number;
    rainMm: number;
    weatherCode: number;
    cloudCover: number;
    pressureMslHpa: number;
    surfacePressureHpa: number;
    windSpeedKmh: number;
    windDirectionDeg: number;
    windGustsKmh: number;
    uvIndex: number;
  };
  hourly: HourlyForecastItem[];
  daily: DailyForecastItem[];
  airQuality: AirQualityReport | null;
};

const FORECAST_URL =
  `https://api.open-meteo.com/v1/forecast?latitude=${LEBUTALA_LOCATION.latitude}` +
  `&longitude=${LEBUTALA_LOCATION.longitude}` +
  "&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m" +
  "&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m,uv_index,is_day" +
  "&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max" +
  "&timezone=Asia%2FDhaka&forecast_days=7";

const AIR_QUALITY_URL =
  `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${LEBUTALA_LOCATION.latitude}` +
  `&longitude=${LEBUTALA_LOCATION.longitude}` +
  "&current=us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&timezone=Asia%2FDhaka";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function describeWeatherCode(
  code: number,
  isDay = true,
): WeatherConditionMeta {
  if (code === 0) {
    return isDay
      ? { label: "Clear Sky", icon: "weather-sunny", tone: "sunny" }
      : { label: "Clear Night", icon: "weather-night", tone: "night" };
  }
  if (code === 1) {
    return isDay
      ? { label: "Mostly Clear", icon: "weather-sunny", tone: "sunny" }
      : { label: "Mostly Clear", icon: "weather-night", tone: "night" };
  }
  if (code === 2) {
    return isDay
      ? {
          label: "Partly Cloudy",
          icon: "weather-partly-cloudy",
          tone: "cloudy",
        }
      : {
          label: "Partly Cloudy",
          icon: "weather-night-partly-cloudy",
          tone: "night",
        };
  }
  if (code === 3) {
    return { label: "Overcast", icon: "weather-cloudy", tone: "cloudy" };
  }
  if (code === 45 || code === 48) {
    return { label: "Misty Fog", icon: "weather-fog", tone: "cloudy" };
  }
  if (code >= 51 && code <= 57) {
    return { label: "Light Drizzle", icon: "weather-rainy", tone: "rain" };
  }
  if (code === 61 || code === 80) {
    return { label: "Light Rain", icon: "weather-rainy", tone: "rain" };
  }
  if (code === 63 || code === 81) {
    return { label: "Moderate Rain", icon: "weather-rainy", tone: "rain" };
  }
  if (code === 65 || code === 66 || code === 67 || code === 82) {
    return { label: "Heavy Rain", icon: "weather-pouring", tone: "rain" };
  }
  if (code >= 95) {
    return {
      label: "Thunderstorm",
      icon: "weather-lightning-rainy",
      tone: "storm",
    };
  }
  return { label: "Cloudy", icon: "weather-cloudy", tone: "cloudy" };
}

export function formatTemp(celsius: number, useFahrenheit: boolean): number {
  if (!useFahrenheit) return Math.round(celsius);
  return Math.round((celsius * 9) / 5 + 32);
}

export function formatWind(kmh: number, useMph: boolean): number {
  if (!useMph) return Math.round(kmh);
  return Math.round(kmh * 0.621371);
}

export function compassDirection(degrees: number): string {
  const dirs = [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ];
  const idx = Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16;
  return dirs[idx];
}

export function describeAqi(usAqi: number): {
  label: string;
  status: "success" | "info" | "warning" | "danger";
} {
  if (usAqi <= 50) return { label: "Good", status: "success" };
  if (usAqi <= 100) return { label: "Moderate", status: "info" };
  if (usAqi <= 150) return { label: "Sensitive", status: "warning" };
  return { label: "Unhealthy", status: "danger" };
}

export function describeUv(uv: number): string {
  if (uv < 3) return "Low";
  if (uv < 6) return "Moderate";
  if (uv < 8) return "High";
  if (uv < 11) return "Very High";
  return "Extreme";
}

export function formatIsoTime(isoDateTime: string): string {
  const timePart = isoDateTime.split("T")[1] ?? "";
  const [hStr, mStr] = timePart.split(":");
  const h = Number(hStr);
  const m = Number(mStr ?? "0");
  if (Number.isNaN(h)) return isoDateTime;
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function formatHourShort(isoDateTime: string): string {
  const timePart = isoDateTime.split("T")[1] ?? "";
  const h = Number(timePart.split(":")[0]);
  if (Number.isNaN(h)) return isoDateTime;
  if (h === 0) return "12 AM";
  if (h === 12) return "12 PM";
  return h > 12 ? `${h - 12} PM` : `${h} AM`;
}

function formatDayMeta(isoDate: string, index: number): {
  dayLabel: string;
  shortDate: string;
} {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const shortDate = `${d} ${MONTH_NAMES[m - 1] ?? ""}`;
  if (index === 0) return { dayLabel: "Today", shortDate };
  if (index === 1) return { dayLabel: "Tomorrow", shortDate };
  return { dayLabel: DAY_NAMES[dt.getUTCDay()] ?? isoDate, shortDate };
}

async function fetchJsonWithTimeout<T>(
  url: string,
  signal?: AbortSignal,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  const onParentAbort = () => controller.abort();
  signal?.addEventListener("abort", onParentAbort);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Weather API responded with HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", onParentAbort);
  }
}

export async function fetchLebutalaWeather(
  signal?: AbortSignal,
): Promise<LebutalaWeatherReport> {
  const [forecast, airQuality] = await Promise.all([
    fetchJsonWithTimeout<any>(FORECAST_URL, signal),
    fetchJsonWithTimeout<any>(AIR_QUALITY_URL, signal).catch(() => null),
  ]);

  const current = forecast?.current;
  const hourly = forecast?.hourly;
  const daily = forecast?.daily;

  if (!current || !hourly?.time || !daily?.time) {
    throw new Error("Incomplete weather payload received for Lebutala.");
  }

  const currentHourPrefix = String(current.time).slice(0, 13);
  const startIndex = Math.max(
    0,
    (hourly.time as string[]).findIndex((t) =>
      t.startsWith(currentHourPrefix),
    ),
  );

  const next24Hours: HourlyForecastItem[] = [];
  for (
    let i = startIndex;
    i < Math.min(startIndex + 24, hourly.time.length);
    i += 1
  ) {
    next24Hours.push({
      time: hourly.time[i],
      hourLabel: i === startIndex ? "Now" : formatHourShort(hourly.time[i]),
      temperatureC: hourly.temperature_2m[i],
      precipProbability: hourly.precipitation_probability[i] ?? 0,
      weatherCode: hourly.weather_code[i] ?? 0,
      windSpeedKmh: hourly.wind_speed_10m[i] ?? 0,
      uvIndex: hourly.uv_index[i] ?? 0,
      isDay: hourly.is_day[i] === 1,
    });
  }

  const dailyList: DailyForecastItem[] = (daily.time as string[]).map(
    (date, i) => {
      const { dayLabel, shortDate } = formatDayMeta(date, i);
      return {
        date,
        dayLabel,
        shortDate,
        weatherCode: daily.weather_code[i] ?? 0,
        tempMaxC: daily.temperature_2m_max[i],
        tempMinC: daily.temperature_2m_min[i],
        apparentMaxC: daily.apparent_temperature_max[i],
        apparentMinC: daily.apparent_temperature_min[i],
        sunrise: daily.sunrise[i],
        sunset: daily.sunset[i],
        uvIndexMax: daily.uv_index_max[i] ?? 0,
        precipSumMm: daily.precipitation_sum[i] ?? 0,
        precipProbMax: daily.precipitation_probability_max[i] ?? 0,
        windSpeedMaxKmh: daily.wind_speed_10m_max[i] ?? 0,
        windGustsMaxKmh: daily.wind_gusts_10m_max[i] ?? 0,
      };
    },
  );

  const aqiCurrent = airQuality?.current;

  return {
    fetchedAt: new Date().toISOString(),
    observedAt: current.time,
    timezoneAbbreviation: forecast.timezone_abbreviation ?? "GMT+6",
    elevation: forecast.elevation ?? LEBUTALA_LOCATION.elevation,
    current: {
      temperatureC: current.temperature_2m,
      apparentTemperatureC: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      isDay: current.is_day === 1,
      precipitationMm: current.precipitation ?? 0,
      rainMm: current.rain ?? 0,
      weatherCode: current.weather_code ?? 0,
      cloudCover: current.cloud_cover ?? 0,
      pressureMslHpa: current.pressure_msl ?? 1013,
      surfacePressureHpa: current.surface_pressure ?? 1013,
      windSpeedKmh: current.wind_speed_10m ?? 0,
      windDirectionDeg: current.wind_direction_10m ?? 0,
      windGustsKmh: current.wind_gusts_10m ?? 0,
      uvIndex: next24Hours[0]?.uvIndex ?? 0,
    },
    hourly: next24Hours,
    daily: dailyList,
    airQuality: aqiCurrent
      ? {
          usAqi: aqiCurrent.us_aqi ?? 0,
          pm25: aqiCurrent.pm2_5 ?? 0,
          pm10: aqiCurrent.pm10 ?? 0,
          carbonMonoxide: aqiCurrent.carbon_monoxide ?? 0,
          nitrogenDioxide: aqiCurrent.nitrogen_dioxide ?? 0,
          sulphurDioxide: aqiCurrent.sulphur_dioxide ?? 0,
          ozone: aqiCurrent.ozone ?? 0,
        }
      : null,
  };
}
