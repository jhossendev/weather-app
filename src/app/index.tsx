import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Alert,
  AlertAction,
  AlertClose,
  AlertContent,
  AlertDescription,
  AlertIcon,
  AlertTitle,
} from "@/components/alert";
import { AnimatedBadge } from "@/components/animated-badge";
import {
  BouncyAccordion,
  type BouncyAccordionItem,
} from "@/components/bouncy-accordion";
import { Button, type ButtonState, StatefulButton } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { AnimatedNumber, NumberTicker } from "@/components/number";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/tabs";
import { TextReveal } from "@/components/text-animation";
import {
  StationModal,
  type StationModalView,
} from "@/components/weather/station-modal";
import { HourlyForecast } from "@/components/weather/hourly-forecast";
import { WeatherSkeleton } from "@/components/weather/weather-skeleton";
import {
  MetricMaterialIcon,
  WeatherConditionIcon,
  renderMaterialIcon,
} from "@/components/weather/weather-icon";
import {
  LEBUTALA_LOCATION,
  type LebutalaWeatherReport,
  compassDirection,
  describeAqi,
  describeUv,
  describeWeatherCode,
  fetchLebutalaWeather,
  formatIsoTime,
  formatTemp,
  formatWind,
} from "@/services/weather";
import { fonts, type } from "@/theme/typography";

function MetricCell({
  icon,
  label,
  value,
  unit,
  subtext,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  value: number;
  unit: string;
  subtext: string;
}) {
  return (
    <View className="flex-1 items-start gap-1 px-2.5 py-2">
      <View className="flex-row items-center gap-1">
        <MetricMaterialIcon name={icon} size={14} color="#0284c7" />
        <Text className="text-muted" style={type.caption}>
          {label}
        </Text>
      </View>
      <View className="flex-row items-baseline gap-0.5">
        <AnimatedNumber
          value={value}
          duration={750}
          className="text-lg text-foreground"
          style={{ fontFamily: fonts.bold }}
        />
        <Text className="text-muted" style={type.caption}>
          {unit}
        </Text>
      </View>
      <Text numberOfLines={1} className="text-muted" style={type.caption}>
        {subtext}
      </Text>
    </View>
  );
}

function PollutantCell({
  label,
  value,
  unit,
}: {
  label: string;
  value: number;
  unit: string;
}) {
  return (
    <View className="w-1/3 gap-1 py-2">
      <Text className="text-muted" style={type.caption}>
        {label}
      </Text>
      <View className="flex-row items-baseline gap-1">
        <AnimatedNumber
          value={value}
          duration={700}
          format={(v) => v.toFixed(1)}
          className="text-base text-foreground"
          style={{ fontFamily: fonts.semibold }}
        />
        <Text className="text-muted" style={type.caption}>
          {unit}
        </Text>
      </View>
    </View>
  );
}

export default function LebutalaWeatherScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  const [report, setReport] = useState<LebutalaWeatherReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshButtonState, setRefreshButtonState] =
    useState<ButtonState>("idle");

  const [activeTab, setActiveTab] = useState("hourly");
  const [openDayId, setOpenDayId] = useState<string | null>(null);
  const [modalView, setModalView] = useState<StationModalView>(null);
  const [useFahrenheit, setUseFahrenheit] = useState(false);
  const [useMph, setUseMph] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadWeather = useCallback(async (mode: "initial" | "refresh") => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (mode === "initial") {
      setLoading(true);
    } else {
      setRefreshing(true);
      setRefreshButtonState("loading");
    }
    setError(null);

    try {
      const next = await fetchLebutalaWeather(controller.signal);
      setReport(next);
      if (mode === "refresh") {
        setRefreshButtonState("success");
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
        resetTimerRef.current = setTimeout(
          () => setRefreshButtonState("idle"),
          1600,
        );
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load Lebutala weather right now.";
      setError(message);
      if (mode === "refresh") {
        setRefreshButtonState("error");
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
        resetTimerRef.current = setTimeout(
          () => setRefreshButtonState("idle"),
          2000,
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWeather("initial");
    return () => {
      abortRef.current?.abort();
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, [loadWeather]);

  const tempUnit = useFahrenheit ? "°F" : "°C";
  const windUnit = useMph ? "mph" : "km/h";

  const accordionItems: BouncyAccordionItem[] = useMemo(() => {
    if (!report) return [];
    return report.daily.map((day) => {
      const meta = describeWeatherCode(day.weatherCode, true);
      const hi = formatTemp(day.tempMaxC, useFahrenheit);
      const lo = formatTemp(day.tempMinC, useFahrenheit);
      const gust = formatWind(day.windGustsMaxKmh, useMph);
      const wind = formatWind(day.windSpeedMaxKmh, useMph);
      const rainLabel =
        day.precipProbMax > 0 ? ` · ${day.precipProbMax}% rain` : "";

      return {
        id: day.date,
        title: `${day.dayLabel}, ${day.shortDate}${rainLabel}`,
        trailing: `${hi}° / ${lo}°`,
        icon: ({ size }) => (
          <WeatherConditionIcon
            code={day.weatherCode}
            isDay
            size={size + 2}
          />
        ),
        description: (
          <View className="gap-2.5 pt-1">
            <View className="flex-row items-center justify-between">
              <Text className="text-foreground" style={type.bodyMedium}>
                {meta.label}
              </Text>
              <Text className="text-muted" style={type.caption}>
                Feels {formatTemp(day.apparentMaxC, useFahrenheit)}° /{" "}
                {formatTemp(day.apparentMinC, useFahrenheit)}°
              </Text>
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1 flex-row items-center gap-1.5">
                <MaterialIcons name="wb-twilight" size={14} color="#d97706" />
                <Text className="text-muted" style={type.caption}>
                  Rise {formatIsoTime(day.sunrise)}
                </Text>
              </View>
              <View className="flex-1 flex-row items-center gap-1.5">
                <MaterialIcons name="nights-stay" size={14} color="#6366f1" />
                <Text className="text-muted" style={type.caption}>
                  Set {formatIsoTime(day.sunset)}
                </Text>
              </View>
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1 flex-row items-center gap-1.5">
                <MaterialIcons name="air" size={14} color="#0284c7" />
                <Text className="text-muted" style={type.caption}>
                  Wind {wind} · Gust {gust} {windUnit}
                </Text>
              </View>
              <View className="flex-1 flex-row items-center gap-1.5">
                <MaterialIcons name="umbrella" size={14} color="#0284c7" />
                <Text className="text-muted" style={type.caption}>
                  UV {day.uvIndexMax.toFixed(1)} · {day.precipSumMm.toFixed(1)} mm
                </Text>
              </View>
            </View>
          </View>
        ),
      };
    });
  }, [report, useFahrenheit, useMph, windUnit]);

  // 1. Loading state (initial fetch skeleton matching final screen geometry)
  if (loading && !report) {
    return <WeatherSkeleton />;
  }

  // 2. Fatal error state (no cached data yet)
  if (!report) {
    return (
      <View className="flex-1 justify-center bg-background px-5">
        <Alert variant="destructive">
          <AlertIcon />
          <AlertContent>
            <AlertTitle style={{ fontFamily: fonts.semibold }}>
              Could not load Lebutala weather
            </AlertTitle>
            <AlertDescription selectable style={type.body}>
              {error ?? "No weather data was returned for Lebutala, Jashore Sadar."}
            </AlertDescription>
            <AlertAction>
              <Button
                variant="primary"
                size="sm"
                startIcon={renderMaterialIcon("refresh")}
                onPress={() => loadWeather("initial")}
              >
                Try Again
              </Button>
            </AlertAction>
          </AlertContent>
        </Alert>
      </View>
    );
  }

  const condition = describeWeatherCode(
    report.current.weatherCode,
    report.current.isDay,
  );
  const currentTemp = formatTemp(report.current.temperatureC, useFahrenheit);
  const feelsLike = formatTemp(
    report.current.apparentTemperatureC,
    useFahrenheit,
  );
  const today = report.daily[0];
  const todayHi = today ? formatTemp(today.tempMaxC, useFahrenheit) : currentTemp;
  const todayLo = today ? formatTemp(today.tempMinC, useFahrenheit) : currentTemp;
  const windValue = formatWind(report.current.windSpeedKmh, useMph);
  const windGusts = formatWind(report.current.windGustsKmh, useMph);
  const windDir = compassDirection(report.current.windDirectionDeg);
  const aqiMeta = report.airQuality
    ? describeAqi(report.airQuality.usAqi)
    : null;

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadWeather("refresh")}
            tintColor="#0284c7"
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 2,
          paddingBottom: Math.max(insets.bottom, 12) + 8,
          gap: 10,
        }}
      >
        {/* Non-blocking stale-data error banner */}
        {error ? (
          <Alert variant="warning">
            <AlertIcon />
            <AlertContent>
              <AlertTitle style={{ fontFamily: fonts.semibold }}>
                Refresh failed — showing last report
              </AlertTitle>
              <AlertDescription selectable style={type.caption}>
                {error}
              </AlertDescription>
              <AlertAction>
                <Button
                  variant="secondary"
                  size="sm"
                  onPress={() => loadWeather("refresh")}
                >
                  Retry
                </Button>
              </AlertAction>
            </AlertContent>
            <AlertClose onPress={() => setError(null)} />
          </Alert>
        ) : null}

        {/* Location Bar & Controls */}
        <View className="flex-row items-center justify-between gap-2.5">
          <View className="min-w-0 flex-1">
            <Card
              variant="muted"
              size="compact"
              onPress={() => setModalView("station")}
              accessibilityRole="button"
              accessibilityLabel="Open Lebutala station details and unit settings"
              className="w-full rounded-2xl py-2"
            >
              <CardContent className="flex-row items-center gap-2.5 px-3">
                <View className="h-8 w-8 items-center justify-center rounded-full bg-background">
                  <MaterialIcons name="location-on" size={18} color="#0284c7" />
                </View>
                <View className="min-w-0 flex-1">
                  <Text
                    numberOfLines={1}
                    className="text-foreground"
                    style={type.headline}
                  >
                    {LEBUTALA_LOCATION.union}, {LEBUTALA_LOCATION.upazila}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-muted"
                    style={type.caption}
                  >
                    {LEBUTALA_LOCATION.district}, {LEBUTALA_LOCATION.country}
                  </Text>
                </View>
                <MaterialIcons
                  name="chevron-right"
                  size={18}
                  color={isDark ? "#94a3b8" : "#526075"}
                />
              </CardContent>
            </Card>
          </View>

          <Button
            size="icon"
            variant="secondary"
            accessibilityLabel="Display units and station info"
            className="h-12 w-12 self-center rounded-2xl"
            icon={renderMaterialIcon("tune")}
            onPress={() => setModalView("units")}
          />
        </View>

        {/* Live Atmospheric Hero */}
        <View className="gap-2.5 rounded-3xl bg-surface px-5 py-3.5">
          <View className="flex-row items-center justify-between gap-2">
            <AnimatedBadge
              status={aqiMeta ? aqiMeta.status : "info"}
              size="sm"
              contentKey={`${report.observedAt}-${useFahrenheit}`}
              icon={renderMaterialIcon(
                report.current.isDay ? "wb-sunny" : "nights-stay",
              )}
            >
              {aqiMeta
                ? `AQI ${Math.round(report.airQuality!.usAqi)} · ${aqiMeta.label}`
                : report.current.isDay
                  ? "Daytime · Asia/Dhaka"
                  : "Night · Asia/Dhaka"}
            </AnimatedBadge>

            <StatefulButton
              size="sm"
              variant="secondary"
              state={refreshButtonState}
              loadingText="Updating"
              successText="Updated"
              errorText="Retry"
              icon={renderMaterialIcon("refresh")}
              onPress={() => loadWeather("refresh")}
            >
              Refresh
            </StatefulButton>
          </View>

          <View className="flex-row items-center justify-between gap-4">
            <View className="gap-0.5">
              <View className="flex-row items-start">
                <NumberTicker
                  value={currentTemp}
                  duration={800}
                  suffix={tempUnit}
                  className="text-[52px] leading-[58px] text-foreground"
                  style={{ fontFamily: fonts.bold } as object}
                />
              </View>

              <TextReveal
                key={condition.label}
                text={condition.label}
                stagger={60}
                className="text-xl text-foreground"
              />

              <View className="mt-0.5 flex-row items-center gap-1.5">
                <Text className="text-muted" style={type.body}>
                  Feels like
                </Text>
                <AnimatedNumber
                  value={feelsLike}
                  duration={600}
                  format={(v) => `${Math.round(v)}°`}
                  className="text-foreground"
                  style={type.bodyMedium}
                />
                <Text className="text-muted" style={type.body}>
                  ·
                </Text>
                <Text selectable className="text-muted" style={type.bodyMedium}>
                  H {todayHi}° · L {todayLo}°
                </Text>
              </View>
            </View>

            <View className="h-20 w-20 items-center justify-center rounded-3xl bg-background">
              <WeatherConditionIcon
                code={report.current.weatherCode}
                isDay={report.current.isDay}
                size={48}
              />
            </View>
          </View>

          {/* 4-column grouped telemetry strip with hairline dividers */}
          <View
            style={styles.telemetryStrip}
            className="flex-row rounded-2xl bg-background px-1 py-1.5"
          >
            <MetricCell
              icon="water-drop"
              label="Humidity"
              value={report.current.humidity}
              unit="%"
              subtext={`Cloud ${report.current.cloudCover}%`}
            />
            <View style={styles.vDivider} className="bg-border" />
            <MetricCell
              icon="air"
              label="Wind"
              value={windValue}
              unit={windUnit}
              subtext={`${windDir} · Gust ${windGusts}`}
            />
            <View style={styles.vDivider} className="bg-border" />
            <MetricCell
              icon="wb-sunny"
              label="UV"
              value={report.current.uvIndex}
              unit=""
              subtext={describeUv(report.current.uvIndex)}
            />
            <View style={styles.vDivider} className="bg-border" />
            <MetricCell
              icon="speed"
              label="Pressure"
              value={report.current.pressureMslHpa}
              unit="hPa"
              subtext={report.timezoneAbbreviation}
            />
          </View>
        </View>

        {/* Forecast & Telemetry Tabs (beui-native Tabs) */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          variant="pill"
          icons="always"
        >
          <TabsList fullWidth>
            <TabsTrigger
              value="hourly"
              className="flex-1"
              icon={renderMaterialIcon("schedule")}
            >
              Hourly
            </TabsTrigger>
            <TabsTrigger
              value="weekly"
              className="flex-1"
              icon={renderMaterialIcon("calendar-today")}
            >
              7-Day
            </TabsTrigger>
            <TabsTrigger
              value="air"
              className="flex-1"
              icon={renderMaterialIcon("air")}
            >
              Air & Sun
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Redesigned Hourly Forecast */}
          <TabsContent value="hourly">
            <HourlyForecast
              hourly={report.hourly}
              today={today}
              useFahrenheit={useFahrenheit}
              useMph={useMph}
            />
          </TabsContent>

          {/* Tab 2: 7-Day Forecast with beui-native BouncyAccordion */}
          <TabsContent value="weekly" className="gap-2">
            <Text className="px-1 text-muted" style={type.caption}>
              Tap any day to expand sunrise, sunset, wind gusts, and rain volume.
            </Text>
            <BouncyAccordion
              items={accordionItems}
              value={openDayId}
              onValueChange={setOpenDayId}
            />
          </TabsContent>

          {/* Tab 3: Air Quality & Atmospheric Telemetry */}
          <TabsContent value="air" className="gap-3">
            {report.airQuality ? (
              <Card variant="muted" size="compact" className="rounded-2xl">
                <CardContent className="gap-3 px-4">
                  <View className="flex-row items-center justify-between">
                    <View className="gap-0.5">
                      <Text className="text-muted" style={type.caption}>
                        Air Quality Index (US AQI)
                      </Text>
                      <View className="flex-row items-baseline gap-2">
                        <AnimatedNumber
                          value={report.airQuality.usAqi}
                          duration={750}
                          className="text-3xl text-foreground"
                          style={{ fontFamily: fonts.bold }}
                        />
                        <Text className="text-muted" style={type.caption}>
                          USAQI
                        </Text>
                      </View>
                    </View>
                    {aqiMeta ? (
                      <AnimatedBadge status={aqiMeta.status} size="md">
                        {aqiMeta.label}
                      </AnimatedBadge>
                    ) : null}
                  </View>

                  <View style={styles.hDivider} className="bg-border" />

                  <View className="flex-row flex-wrap">
                    <PollutantCell
                      label="PM2.5"
                      value={report.airQuality.pm25}
                      unit="µg/m³"
                    />
                    <PollutantCell
                      label="PM10"
                      value={report.airQuality.pm10}
                      unit="µg/m³"
                    />
                    <PollutantCell
                      label="O₃ Ozone"
                      value={report.airQuality.ozone}
                      unit="µg/m³"
                    />
                    <PollutantCell
                      label="NO₂"
                      value={report.airQuality.nitrogenDioxide}
                      unit="µg/m³"
                    />
                    <PollutantCell
                      label="CO"
                      value={report.airQuality.carbonMonoxide}
                      unit="µg/m³"
                    />
                    <PollutantCell
                      label="SO₂"
                      value={report.airQuality.sulphurDioxide}
                      unit="µg/m³"
                    />
                  </View>
                </CardContent>
              </Card>
            ) : (
              <Alert variant="info">
                <AlertIcon />
                <AlertContent>
                  <AlertTitle>Air quality telemetry unavailable</AlertTitle>
                  <AlertDescription>
                    Forecast conditions loaded normally; pull to refresh to retry air quality.
                  </AlertDescription>
                </AlertContent>
              </Alert>
            )}

            <Card variant="muted" size="compact" className="rounded-2xl">
              <CardContent className="gap-2 px-4">
                <Text className="text-muted" style={type.caption}>
                  Station Telemetry · Lebutala, Jashore Sadar
                </Text>
                <View className="flex-row justify-between py-1">
                  <Text className="text-muted" style={type.body}>
                    Surface Pressure
                  </Text>
                  <Text selectable className="text-foreground" style={type.mono}>
                    {report.current.surfacePressureHpa.toFixed(1)} hPa
                  </Text>
                </View>
                <View style={styles.hDivider} className="bg-border" />
                <View className="flex-row justify-between py-1">
                  <Text className="text-muted" style={type.body}>
                    Cloud Cover
                  </Text>
                  <Text selectable className="text-foreground" style={type.mono}>
                    {report.current.cloudCover}%
                  </Text>
                </View>
                <View style={styles.hDivider} className="bg-border" />
                <View className="flex-row justify-between py-1">
                  <Text className="text-muted" style={type.body}>
                    Observed (Local)
                  </Text>
                  <Text selectable className="text-foreground" style={type.mono}>
                    {report.observedAt.replace("T", " ")} {report.timezoneAbbreviation}
                  </Text>
                </View>
                <View style={styles.hDivider} className="bg-border" />
                <View className="flex-row justify-between py-1">
                  <Text className="text-muted" style={type.body}>
                    Coordinates
                  </Text>
                  <Text selectable className="text-foreground" style={type.mono}>
                    {LEBUTALA_LOCATION.latitude.toFixed(4)}°N,{" "}
                    {LEBUTALA_LOCATION.longitude.toFixed(4)}°E
                  </Text>
                </View>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </ScrollView>

      <StationModal
        view={modalView}
        onChangeView={setModalView}
        useFahrenheit={useFahrenheit}
        onToggleFahrenheit={setUseFahrenheit}
        useMph={useMph}
        onToggleMph={setUseMph}
        elevation={report.elevation}
        timezoneAbbreviation={report.timezoneAbbreviation}
        observedAt={report.observedAt}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  telemetryStrip: {
    borderCurve: "continuous",
  },
  vDivider: {
    width: StyleSheet.hairlineWidth,
    marginVertical: 6,
  },
  hDivider: {
    height: StyleSheet.hairlineWidth,
  },
});
