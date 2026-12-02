import {
  type WeatherLocation,
  describeLocationRef,
} from "@/services/location";
import { logger } from "@/services/logger";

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

export type FarmSuitabilityLevel = "Good" | "Caution" | "Poor";

export type FarmAdvisoryItem = {
  level: FarmSuitabilityLevel;
  status: "success" | "warning" | "danger";
  headline: string;
  detail: string;
};

export type HourlyForecastItem = {
  time: string;
  hourLabel: string;
  temperatureC: number;
  humidity: number;
  dewPointC: number;
  precipProbability: number;
  precipMm: number;
  weatherCode: number;
  windSpeedKmh: number;
  windGustsKmh: number;
  uvIndex: number;
  soilTempC: number;
  soilMoisturePct: number;
  vpdKpa: number;
  sunshineMinutes: number;
  isDay: boolean;
  harvestFit: FarmSuitabilityLevel;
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
  precipHours: number;
  precipProbMax: number;
  windSpeedMaxKmh: number;
  windGustsMaxKmh: number;
  sunshineHours: number;
  cropWaterLossMm: number;
  harvestFit: FarmSuitabilityLevel;
};

export type AgricultureOutlook = {
  harvest: FarmAdvisoryItem;
  drying: FarmAdvisoryItem;
  spraying: FarmAdvisoryItem;
  soilLabel: "Dry" | "Moist" | "Wet";
  soilNote: string;
  bestWorkWindow: string;
  next6hRainMaxProb: number;
  next6hRainSumMm: number;
};

export type AgricultureWeatherReport = {
  location: WeatherLocation;
  fetchedAt: string;
  observedAt: string;
  current: {
    temperatureC: number;
    apparentTemperatureC: number;
    dewPointC: number;
    humidity: number;
    isDay: boolean;
    precipitationMm: number;
    rainMm: number;
    weatherCode: number;
    cloudCover: number;
    windSpeedKmh: number;
    windDirectionDeg: number;
    windGustsKmh: number;
    uvIndex: number;
    soilTempC: number;
    soilMoisturePct: number;
    vpdKpa: number;
  };
  hourly: HourlyForecastItem[];
  daily: DailyForecastItem[];
  agriculture: AgricultureOutlook;
};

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
    return { label: "Morning Fog", icon: "weather-fog", tone: "cloudy" };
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
    "North",
    "NNE",
    "NE",
    "ENE",
    "East",
    "ESE",
    "SE",
    "SSE",
    "South",
    "SSW",
    "SW",
    "WSW",
    "West",
    "WNW",
    "NW",
    "NNW",
  ];
  const idx = Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16;
  return dirs[idx];
}

export function describeSoilMoisture(pct: number): {
  label: "Dry" | "Moist" | "Wet";
  note: string;
} {
  if (pct < 18) {
    return {
      label: "Dry",
      note: "Firm ground for harvesting; check irrigation for standing crops",
    };
  }
  if (pct <= 35) {
    return {
      label: "Moist",
      note: "Balanced soil moisture for field work and root growth",
    };
  }
  return {
    label: "Wet",
    note: "Soft topsoil; wait before bringing heavy harvesters into fields",
  };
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

function rateHourHarvestFit(
  precipProb: number,
  precipMm: number,
  humidity: number,
  windGustsKmh: number,
): FarmSuitabilityLevel {
  if (precipMm >= 0.4 || precipProb >= 55 || windGustsKmh >= 32) return "Poor";
  if (precipProb >= 25 || humidity >= 85 || windGustsKmh >= 22) return "Caution";
  return "Good";
}

function rateDailyHarvestFit(
  precipSumMm: number,
  precipProbMax: number,
  windGustsMaxKmh: number,
  sunshineHours: number,
): FarmSuitabilityLevel {
  if (precipSumMm >= 2.0 || precipProbMax >= 60 || windGustsMaxKmh >= 35) {
    return "Poor";
  }
  if (precipSumMm >= 0.3 || precipProbMax >= 30 || sunshineHours < 3.5) {
    return "Caution";
  }
  return "Good";
}

function buildAgricultureOutlook(
  current: AgricultureWeatherReport["current"],
  hourly: HourlyForecastItem[],
  today: DailyForecastItem | undefined,
): AgricultureOutlook {
  const next6 = hourly.slice(0, 6);
  const next3 = hourly.slice(0, 3);
  const next6hRainMaxProb = next6.reduce(
    (max, h) => Math.max(max, h.precipProbability),
    0,
  );
  const next6hRainSumMm = next6.reduce((sum, h) => sum + h.precipMm, 0);
  const next3hRainMaxProb = next3.reduce(
    (max, h) => Math.max(max, h.precipProbability),
    0,
  );
  const dewSpreadC = current.temperatureC - current.dewPointC;
  const soil = describeSoilMoisture(current.soilMoisturePct);

  // 1. Paddy & Grain Harvesting
  let harvest: FarmAdvisoryItem;
  if (
    current.precipitationMm >= 0.3 ||
    next6hRainSumMm >= 1.0 ||
    next6hRainMaxProb >= 60
  ) {
    harvest = {
      level: "Poor",
      status: "danger",
      headline: "Hold harvesting",
      detail: `Rain expected (${next6hRainMaxProb}% chance in next 6 hrs). Cover cut paddy and grain.`,
    };
  } else if (
    next6hRainMaxProb >= 25 ||
    current.humidity >= 80 ||
    dewSpreadC < 2.5 ||
    current.windGustsKmh >= 25
  ) {
    harvest = {
      level: "Caution",
      status: "warning",
      headline: "Watch moisture & wind",
      detail:
        current.humidity >= 80 || dewSpreadC < 2.5
          ? "High air moisture or morning dew — wait until grain surface dries before bagging."
          : "Moderate wind gusts or light cloud — keep tarpaulins nearby while threshing.",
    };
  } else {
    harvest = {
      level: "Good",
      status: "success",
      headline: "Good for paddy & grain",
      detail: "Dry air and calm wind support clean cutting, threshing, and bagging.",
    };
  }

  // 2. Grain Sun-Drying
  const sunHrs = today?.sunshineHours ?? 0;
  let drying: FarmAdvisoryItem;
  if (next6hRainMaxProb >= 45 || next6hRainSumMm >= 0.5 || !current.isDay && sunHrs < 3) {
    drying = {
      level: "Poor",
      status: "danger",
      headline: "Avoid open-air drying",
      detail:
        next6hRainMaxProb >= 45
          ? `Rain risk (${next6hRainMaxProb}%) in the next 6 hrs — keep grain under cover.`
          : "Low sunshine today — open drying will be very slow.",
    };
  } else if (current.humidity > 72 || current.vpdKpa < 0.7 || sunHrs < 5) {
    drying = {
      level: "Caution",
      status: "warning",
      headline: "Slow sun-drying",
      detail: `Humidity ${Math.round(current.humidity)}% slows moisture loss. Turn spread grain often.`,
    };
  } else {
    drying = {
      level: "Good",
      status: "success",
      headline: "Fast sun-drying",
      detail: `${sunHrs.toFixed(1)} hrs bright sun and dry air (${Math.round(current.humidity)}% humidity) dry grain well.`,
    };
  }

  // 3. Field Spraying
  let spraying: FarmAdvisoryItem;
  if (current.windSpeedKmh >= 18 || current.windGustsKmh >= 26 || next3hRainMaxProb >= 45) {
    spraying = {
      level: "Poor",
      status: "danger",
      headline: "Avoid spraying",
      detail:
        next3hRainMaxProb >= 45
          ? "Rain within 3 hrs can wash off spray."
          : `Wind (${Math.round(current.windSpeedKmh)} km/h) can cause spray drift.`,
    };
  } else if (current.windSpeedKmh >= 12 || current.temperatureC >= 33 || next3hRainMaxProb >= 20) {
    spraying = {
      level: "Caution",
      status: "warning",
      headline: "Fair in calm hours",
      detail: "Spray early morning or late afternoon when breeze and heat settle.",
    };
  } else {
    spraying = {
      level: "Good",
      status: "success",
      headline: "Calm for spraying",
      detail: `Light wind (${Math.round(current.windSpeedKmh)} km/h) and low rain risk for the next 3 hrs.`,
    };
  }

  // Compute best daylight work window from today's remaining hours
  const todayPrefix = today?.date ?? "";
  const goodDayHours = hourly.filter(
    (h) =>
      h.isDay &&
      h.harvestFit === "Good" &&
      (!todayPrefix || h.time.startsWith(todayPrefix)),
  );
  let bestWorkWindow =
    goodDayHours.length === 0 && !current.isDay
      ? "Tomorrow morning"
      : "Limited dry window";
  if (goodDayHours.length > 0) {
    const first = goodDayHours[0];
    const last = goodDayHours[goodDayHours.length - 1];
    bestWorkWindow =
      first.time === last.time
        ? first.hourLabel
        : `${first.hourLabel} – ${last.hourLabel}`;
  }

  return {
    harvest,
    drying,
    spraying,
    soilLabel: soil.label,
    soilNote: soil.note,
    bestWorkWindow,
    next6hRainMaxProb,
    next6hRainSumMm,
  };
}

type RequestLogContext = {
  operation: string;
  locationId: string;
  locationSource: string;
};

async function fetchJsonWithTimeout<T>(
  url: string,
  context: RequestLogContext,
  signal?: AbortSignal,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  const onParentAbort = () => controller.abort();
  signal?.addEventListener("abort", onParentAbort);
  const startedAt = Date.now();

  try {
    let response: Response;
    try {
      response = await fetch(url, { signal: controller.signal });
    } catch (error) {
      if (!signal?.aborted) {
        logger.error("weather_api_request_failed", error, {
          ...context,
          outcome: controller.signal.aborted ? "timeout" : "network_error",
          durationMs: Date.now() - startedAt,
        });
      }
      throw error;
    }

    if (!response.ok) {
      logger.error("weather_api_request_failed", new Error("http_error"), {
        ...context,
        outcome: "http_error",
        httpStatus: response.status,
        httpStatusText: response.statusText,
        durationMs: Date.now() - startedAt,
      });
      throw new Error("Weather service is temporarily unavailable.");
    }

    try {
      return (await response.json()) as T;
    } catch (error) {
      logger.error("weather_api_request_failed", error, {
        ...context,
        outcome: "invalid_json",
        httpStatus: response.status,
        durationMs: Date.now() - startedAt,
      });
      throw error;
    }
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", onParentAbort);
  }
}

export async function fetchAgricultureWeather(
  location: WeatherLocation,
  signal?: AbortSignal,
): Promise<AgricultureWeatherReport> {
  const startedAt = Date.now();
  const logContext: RequestLogContext = {
    operation: "fetch_agriculture_weather",
    ...describeLocationRef(location),
  };
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}` +
    `&longitude=${location.longitude}` +
    "&current=temperature_2m,relative_humidity_2m,apparent_temperature,dew_point_2m,is_day,precipitation,rain,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,soil_temperature_0cm,soil_moisture_0_to_1cm,vapour_pressure_deficit" +
    "&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,uv_index,is_day,soil_temperature_0cm,soil_moisture_0_to_1cm,et0_fao_evapotranspiration,vapour_pressure_deficit,sunshine_duration" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_hours,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,et0_fao_evapotranspiration,sunshine_duration" +
    "&timezone=auto&forecast_days=7";

  const forecast = await fetchJsonWithTimeout<any>(url, logContext, signal);

  const current = forecast?.current;
  const hourly = forecast?.hourly;
  const daily = forecast?.daily;

  if (!current || !hourly?.time || !daily?.time) {
    logger.error("weather_payload_invalid", new Error("missing_forecast_sections"), {
      ...logContext,
      hasCurrentSection: current != null,
      hourlyRows: Array.isArray(hourly?.time) ? hourly.time.length : 0,
      dailyRows: Array.isArray(daily?.time) ? daily.time.length : 0,
    });
    throw new Error(`Could not load weather details for ${location.name}.`);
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
    const precipProb = hourly.precipitation_probability?.[i] ?? 0;
    const precipMm = hourly.precipitation?.[i] ?? 0;
    const humidity = hourly.relative_humidity_2m?.[i] ?? 0;
    const windGusts = hourly.wind_gusts_10m?.[i] ?? 0;
    next24Hours.push({
      time: hourly.time[i],
      hourLabel: i === startIndex ? "Now" : formatHourShort(hourly.time[i]),
      temperatureC: hourly.temperature_2m[i],
      humidity,
      dewPointC: hourly.dew_point_2m?.[i] ?? current.dew_point_2m ?? 0,
      precipProbability: precipProb,
      precipMm,
      weatherCode: hourly.weather_code?.[i] ?? 0,
      windSpeedKmh: hourly.wind_speed_10m?.[i] ?? 0,
      windGustsKmh: windGusts,
      uvIndex: hourly.uv_index?.[i] ?? 0,
      soilTempC: hourly.soil_temperature_0cm?.[i] ?? current.soil_temperature_0cm ?? 0,
      soilMoisturePct: Math.round(
        ((hourly.soil_moisture_0_to_1cm?.[i] ?? current.soil_moisture_0_to_1cm ?? 0) as number) *
          100,
      ),
      vpdKpa: hourly.vapour_pressure_deficit?.[i] ?? 0,
      sunshineMinutes: Math.round((hourly.sunshine_duration?.[i] ?? 0) / 60),
      isDay: hourly.is_day?.[i] === 1,
      harvestFit: rateHourHarvestFit(precipProb, precipMm, humidity, windGusts),
    });
  }

  const dailyList: DailyForecastItem[] = (daily.time as string[]).map(
    (date, i) => {
      const { dayLabel, shortDate } = formatDayMeta(date, i);
      const sunshineHours = Number(
        (((daily.sunshine_duration?.[i] ?? 0) as number) / 3600).toFixed(1),
      );
      const precipSumMm = daily.precipitation_sum?.[i] ?? 0;
      const precipProbMax = daily.precipitation_probability_max?.[i] ?? 0;
      const windGustsMaxKmh = daily.wind_gusts_10m_max?.[i] ?? 0;
      return {
        date,
        dayLabel,
        shortDate,
        weatherCode: daily.weather_code?.[i] ?? 0,
        tempMaxC: daily.temperature_2m_max[i],
        tempMinC: daily.temperature_2m_min[i],
        apparentMaxC: daily.apparent_temperature_max?.[i] ?? daily.temperature_2m_max[i],
        apparentMinC: daily.apparent_temperature_min?.[i] ?? daily.temperature_2m_min[i],
        sunrise: daily.sunrise[i],
        sunset: daily.sunset[i],
        uvIndexMax: daily.uv_index_max?.[i] ?? 0,
        precipSumMm,
        precipHours: daily.precipitation_hours?.[i] ?? 0,
        precipProbMax,
        windSpeedMaxKmh: daily.wind_speed_10m_max?.[i] ?? 0,
        windGustsMaxKmh,
        sunshineHours,
        cropWaterLossMm: daily.et0_fao_evapotranspiration?.[i] ?? 0,
        harvestFit: rateDailyHarvestFit(
          precipSumMm,
          precipProbMax,
          windGustsMaxKmh,
          sunshineHours,
        ),
      };
    },
  );

  const normalizedCurrent: AgricultureWeatherReport["current"] = {
    temperatureC: current.temperature_2m,
    apparentTemperatureC: current.apparent_temperature,
    dewPointC: current.dew_point_2m ?? 0,
    humidity: current.relative_humidity_2m,
    isDay: current.is_day === 1,
    precipitationMm: current.precipitation ?? 0,
    rainMm: current.rain ?? 0,
    weatherCode: current.weather_code ?? 0,
    cloudCover: current.cloud_cover ?? 0,
    windSpeedKmh: current.wind_speed_10m ?? 0,
    windDirectionDeg: current.wind_direction_10m ?? 0,
    windGustsKmh: current.wind_gusts_10m ?? 0,
    uvIndex: next24Hours[0]?.uvIndex ?? 0,
    soilTempC: current.soil_temperature_0cm ?? current.temperature_2m,
    soilMoisturePct: Math.round(
      ((current.soil_moisture_0_to_1cm ?? 0) as number) * 100,
    ),
    vpdKpa: current.vapour_pressure_deficit ?? 0,
  };

  const agriculture = buildAgricultureOutlook(
    normalizedCurrent,
    next24Hours,
    dailyList[0],
  );

  logger.info("weather_report_loaded", {
    ...logContext,
    observedAt: current.time,
    hourlyRows: next24Hours.length,
    dailyRows: dailyList.length,
    harvestLevel: agriculture.harvest.level,
    durationMs: Date.now() - startedAt,
  });

  return {
    location,
    fetchedAt: new Date().toISOString(),
    observedAt: current.time,
    current: normalizedCurrent,
    hourly: next24Hours,
    daily: dailyList,
    agriculture,
  };
}
