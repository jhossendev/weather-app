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
import { FarmingOutlook } from "@/components/weather/farming-outlook";
import { HourlyForecast } from "@/components/weather/hourly-forecast";
import {
  LocationModal,
  type LocationModalView,
} from "@/components/weather/location-modal";
import {
  MetricMaterialIcon,
  WeatherConditionIcon,
  renderMaterialIcon,
} from "@/components/weather/weather-icon";
import { WeatherSkeleton } from "@/components/weather/weather-skeleton";
import {
  DEFAULT_PREFERENCES,
  type LocationMode,
  type SavedPreferences,
  type WeatherLocation,
  describeLocationRef,
  detectCurrentLocation,
  hasLocationPermissionGranted,
  loadPreferences,
  savePreferences,
} from "@/services/location";
import { logger } from "@/services/logger";
import {
  type AgricultureWeatherReport,
  compassDirection,
  describeWeatherCode,
  fetchAgricultureWeather,
  formatIsoTime,
  formatTemp,
  formatWind,
} from "@/services/weather";
import { fonts, type } from "@/theme/typography";

function HeroMetricCell({
  icon,
  label,
  value,
  unit,
  subtext,
  iconColor = "#0284c7",
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  value: number;
  unit: string;
  subtext: string;
  iconColor?: string;
}) {
  return (
    <View className="w-1/2 gap-0.5 py-2 pr-3">
      <View className="flex-row items-center gap-1.5">
        <MetricMaterialIcon name={icon} size={15} color={iconColor} />
        <Text numberOfLines={1} className="text-muted" style={type.caption}>
          {label}
        </Text>
      </View>
      <View className="flex-row items-baseline gap-1">
        <AnimatedNumber
          value={value}
          duration={700}
          className="text-xl text-foreground"
          style={{ fontFamily: fonts.bold }}
        />
        {unit ? (
          <Text className="text-muted" style={type.caption}>
            {unit}
          </Text>
        ) : null}
      </View>
      <Text numberOfLines={1} className="text-muted" style={type.caption}>
        {subtext}
      </Text>
    </View>
  );
}

const HARVEST_BADGE_STATUS = {
  Good: "success",
  Caution: "warning",
  Poor: "danger",
} as const;

export default function WeatherHomeScreen() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  const [prefs, setPrefs] = useState<SavedPreferences>(DEFAULT_PREFERENCES);
  const [prefsReady, setPrefsReady] = useState(false);

  const [report, setReport] = useState<AgricultureWeatherReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshButtonState, setRefreshButtonState] =
    useState<ButtonState>("idle");

  const [checkingCurrent, setCheckingCurrent] = useState(false);
  const [currentLocationError, setCurrentLocationError] = useState<
    string | null
  >(null);

  const [activeTab, setActiveTab] = useState("farming");
  const [openDayId, setOpenDayId] = useState<string | null>(null);
  const [modalView, setModalView] = useState<LocationModalView>(null);

  const abortRef = useRef<AbortController | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeLocation: WeatherLocation = useMemo(() => {
    if (prefs.mode === "current" && prefs.lastCurrent) {
      return prefs.lastCurrent;
    }
    return prefs.preferred;
  }, [prefs.lastCurrent, prefs.mode, prefs.preferred]);

  const updatePrefs = useCallback(
    (updater: (prev: SavedPreferences) => SavedPreferences) => {
      setPrefs((prev) => {
        const next = updater(prev);
        void savePreferences(next);
        return next;
      });
    },
    [],
  );

  const fetchWeatherForLocation = useCallback(
    async (location: WeatherLocation, mode: "initial" | "refresh") => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const next = await fetchAgricultureWeather(location, controller.signal);
        setReport(next);
        setError(null);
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
            : "Could not load weather right now. Please try again.";
        logger.error("weather_fetch_failed", err, {
          ...describeLocationRef(location),
          mode,
        });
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
        if (abortRef.current === controller) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [],
  );

  const loadWeather = useCallback(
    (location: WeatherLocation, mode: "initial" | "refresh") => {
      if (mode === "initial") {
        setLoading(true);
      } else {
        setRefreshing(true);
        setRefreshButtonState("loading");
      }
      setError(null);
      return fetchWeatherForLocation(location, mode);
    },
    [fetchWeatherForLocation],
  );

  const verifyCurrentLocation = useCallback(
    async (switchToCurrent: boolean) => {
      setCheckingCurrent(true);
      setCurrentLocationError(null);
      const result = await detectCurrentLocation();
      setCheckingCurrent(false);

      if (result.ok) {
        updatePrefs((prev) => ({
          ...prev,
          lastCurrent: result.location,
          mode: switchToCurrent ? "current" : prev.mode,
        }));
      } else {
        setCurrentLocationError(result.message);
        if (switchToCurrent) {
          updatePrefs((prev) => ({ ...prev, mode: "preferred" }));
        }
      }
    },
    [updatePrefs],
  );

  // Load saved preferences once on mount, and quietly verify GPS if already granted
  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await loadPreferences();
      if (!mounted) return;
      setPrefs(saved);
      setPrefsReady(true);

      const granted = await hasLocationPermissionGranted();
      if (mounted && granted) {
        void verifyCurrentLocation(false);
      }
    })();

    return () => {
      mounted = false;
      abortRef.current?.abort();
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, [verifyCurrentLocation]);

  // Fetch weather whenever preferences are ready or the active location changes
  useEffect(() => {
    if (!prefsReady) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let cancelled = false;
    (async () => {
      try {
        const next = await fetchAgricultureWeather(
          activeLocation,
          controller.signal,
        );
        if (cancelled) return;
        setReport(next);
        setError(null);
      } catch (err) {
        if (cancelled || (err as Error).name === "AbortError") return;
        const message =
          err instanceof Error
            ? err.message
            : "Could not load weather right now. Please try again.";
        logger.error("weather_fetch_failed", err, {
          ...describeLocationRef(activeLocation),
          mode: "location_change",
        });
        setError(message);
      } finally {
        if (!cancelled && abortRef.current === controller) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    prefsReady,
    activeLocation.id,
    activeLocation.latitude,
    activeLocation.longitude,
  ]);

  const handleSelectMode = useCallback(
    (nextMode: LocationMode) => {
      if (nextMode === "current" && !prefs.lastCurrent) {
        void verifyCurrentLocation(true);
        return;
      }
      updatePrefs((prev) => ({ ...prev, mode: nextMode }));
    },
    [prefs.lastCurrent, updatePrefs, verifyCurrentLocation],
  );

  const handleSelectPreferred = useCallback(
    (location: WeatherLocation) => {
      updatePrefs((prev) => ({
        ...prev,
        preferred: { ...location, source: "preferred" },
        mode: "preferred",
      }));
    },
    [updatePrefs],
  );

  const tempUnit = prefs.useFahrenheit ? "°F" : "°C";
  const windUnit = prefs.useMph ? "mph" : "km/h";

  const accordionItems: BouncyAccordionItem[] = useMemo(() => {
    if (!report) return [];
    return report.daily.map((day) => {
      const meta = describeWeatherCode(day.weatherCode, true);
      const hi = formatTemp(day.tempMaxC, prefs.useFahrenheit);
      const lo = formatTemp(day.tempMinC, prefs.useFahrenheit);
      const gust = formatWind(day.windGustsMaxKmh, prefs.useMph);
      const wind = formatWind(day.windSpeedMaxKmh, prefs.useMph);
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
            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-foreground" style={type.bodyMedium}>
                {meta.label}
              </Text>
              <AnimatedBadge
                status={HARVEST_BADGE_STATUS[day.harvestFit]}
                size="sm"
              >
                {`Harvest: ${day.harvestFit}`}
              </AnimatedBadge>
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
                <MaterialIcons name="wb-sunny" size={14} color="#d97706" />
                <Text className="text-muted" style={type.caption}>
                  Sun {day.sunshineHours.toFixed(1)} hrs · UV{" "}
                  {Math.round(day.uvIndexMax)}
                </Text>
              </View>
              <View className="flex-1 flex-row items-center gap-1.5">
                <MaterialIcons name="umbrella" size={14} color="#0284c7" />
                <Text className="text-muted" style={type.caption}>
                  Rain {day.precipSumMm.toFixed(1)} mm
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
                <MaterialIcons name="waves" size={14} color="#059669" />
                <Text className="text-muted" style={type.caption}>
                  Water loss {day.cropWaterLossMm.toFixed(1)} mm
                </Text>
              </View>
            </View>
          </View>
        ),
      };
    });
  }, [report, prefs.useFahrenheit, prefs.useMph, windUnit]);

  if (loading && !report) {
    return <WeatherSkeleton />;
  }

  if (!report) {
    return (
      <View className="flex-1 justify-center bg-background px-5">
        <Alert variant="destructive">
          <AlertIcon />
          <AlertContent>
            <AlertTitle style={{ fontFamily: fonts.semibold }}>
              Could not load weather
            </AlertTitle>
            <AlertDescription selectable style={type.body}>
              {error ??
                `Unable to load weather details for ${activeLocation.name}.`}
            </AlertDescription>
            <AlertAction>
              <Button
                variant="primary"
                size="sm"
                startIcon={renderMaterialIcon("refresh")}
                onPress={() => loadWeather(activeLocation, "initial")}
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
  const currentTemp = formatTemp(
    report.current.temperatureC,
    prefs.useFahrenheit,
  );
  const feelsLike = formatTemp(
    report.current.apparentTemperatureC,
    prefs.useFahrenheit,
  );
  const dewPoint = formatTemp(report.current.dewPointC, prefs.useFahrenheit);
  const soilTemp = formatTemp(report.current.soilTempC, prefs.useFahrenheit);
  const today = report.daily[0];
  const todayHi = today
    ? formatTemp(today.tempMaxC, prefs.useFahrenheit)
    : currentTemp;
  const todayLo = today
    ? formatTemp(today.tempMinC, prefs.useFahrenheit)
    : currentTemp;
  const windValue = formatWind(report.current.windSpeedKmh, prefs.useMph);
  const windGusts = formatWind(report.current.windGustsKmh, prefs.useMph);
  const windDir = compassDirection(report.current.windDirectionDeg);

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadWeather(activeLocation, "refresh")}
            tintColor="#0284c7"
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 4,
          paddingBottom: Math.max(insets.bottom, 14) + 10,
          gap: 12,
        }}
      >
        {/* Non-blocking error banner */}
        {error ? (
          <Alert variant="warning">
            <AlertIcon />
            <AlertContent>
              <AlertTitle style={{ fontFamily: fonts.semibold }}>
                Could not update weather
              </AlertTitle>
              <AlertDescription selectable style={type.caption}>
                Showing your previous forecast. Check your internet connection.
              </AlertDescription>
              <AlertAction>
                <Button
                  variant="secondary"
                  size="sm"
                  onPress={() => loadWeather(activeLocation, "refresh")}
                >
                  Retry
                </Button>
              </AlertAction>
            </AlertContent>
            <AlertClose onPress={() => setError(null)} />
          </Alert>
        ) : null}

        {/* Location Selector Bar & Units Button */}
        <View className="flex-row items-center gap-2.5">
          <View className="min-w-0 flex-1">
            <Card
              variant="muted"
              size="compact"
              accessibilityRole="button"
              accessibilityLabel="Switch between current and preferred location"
              onPress={() => setModalView("location")}
              className="w-full rounded-2xl py-2"
            >
              <CardContent className="flex-row items-center gap-2.5 px-3">
                <View className="h-8 w-8 items-center justify-center rounded-full bg-background">
                  <MaterialIcons
                    name={
                      activeLocation.source === "current"
                        ? "my-location"
                        : "location-on"
                    }
                    size={18}
                    color="#0284c7"
                  />
                </View>
                <View className="min-w-0 flex-1">
                  <View className="flex-row items-center gap-1.5">
                    <Text
                      numberOfLines={1}
                      className="shrink text-foreground"
                      style={type.headline}
                    >
                      {activeLocation.name}
                    </Text>
                    <Text className="text-primary" style={type.caption}>
                      {activeLocation.source === "current"
                        ? "Current"
                        : "Preferred"}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    className="text-muted"
                    style={type.caption}
                  >
                    {activeLocation.subtitle}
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
            accessibilityLabel="Display units"
            className="h-14 w-14 self-center rounded-2xl"
            icon={renderMaterialIcon("tune")}
            onPress={() => setModalView("units")}
          />
        </View>

        {/* Unified Hero Weather & Quick Farm Surface (no nested cards) */}
        <View
          style={styles.surface}
          className="gap-3 rounded-3xl bg-surface px-5 py-4"
        >
          <View className="flex-row items-center justify-between gap-2">
            <AnimatedBadge
              status={report.agriculture.harvest.status}
              size="sm"
              contentKey={`${report.observedAt}-${activeLocation.id}`}
              icon={renderMaterialIcon("agriculture")}
            >
              {`Harvest: ${report.agriculture.harvest.level}`}
            </AnimatedBadge>

            <StatefulButton
              size="sm"
              variant="secondary"
              state={refreshButtonState}
              loadingText="Updating"
              successText="Updated"
              errorText="Retry"
              icon={renderMaterialIcon("refresh")}
              onPress={() => loadWeather(activeLocation, "refresh")}
            >
              Refresh
            </StatefulButton>
          </View>

          <View className="flex-row items-center justify-between gap-4">
            <View className="min-w-0 flex-1 gap-0.5">
              <NumberTicker
                value={currentTemp}
                duration={800}
                suffix={tempUnit}
                className="text-[52px] leading-[58px] text-foreground"
                style={{ fontFamily: fonts.bold } as object}
              />

              <TextReveal
                key={condition.label}
                text={condition.label}
                stagger={50}
                className="text-xl text-foreground"
              />

              <View className="mt-0.5 flex-row flex-wrap items-center gap-1.5">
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
                  · High {todayHi}° · Low {todayLo}°
                </Text>
              </View>
            </View>

            <WeatherConditionIcon
              code={report.current.weatherCode}
              isDay={report.current.isDay}
              size={56}
            />
          </View>

          <View style={styles.hDivider} className="bg-border" />

          {/* Spacious 2x2 Grid — plenty of room so no text ever wraps or clips */}
          <View className="flex-row flex-wrap">
            <HeroMetricCell
              icon="water-drop"
              label="Humidity"
              value={report.current.humidity}
              unit="%"
              subtext={`Dew point ${dewPoint}°`}
            />
            <HeroMetricCell
              icon="air"
              label="Wind"
              value={windValue}
              unit={windUnit}
              subtext={`${windDir} · Gust ${windGusts}`}
            />
            <HeroMetricCell
              icon="umbrella"
              label="Rain Today"
              value={today ? today.precipProbMax : 0}
              unit="%"
              subtext={
                today ? `${today.precipSumMm.toFixed(1)} mm total` : "Dry"
              }
            />
            <HeroMetricCell
              icon="grass"
              label="Soil Moisture"
              value={report.current.soilMoisturePct}
              unit="%"
              subtext={`${report.agriculture.soilLabel} · ${soilTemp}° soil`}
              iconColor="#059669"
            />
          </View>
        </View>

        {/* Main Sections */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          variant="pill"
          icons="always"
        >
          <TabsList fullWidth>
            <TabsTrigger
              value="farming"
              className="flex-1"
              icon={renderMaterialIcon("agriculture")}
            >
              Farming
            </TabsTrigger>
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
          </TabsList>

          {/* Tab 1: Paddy, Grain Harvesting, Drying, Spraying & Soil */}
          <TabsContent value="farming">
            <FarmingOutlook
              report={report}
              useFahrenheit={prefs.useFahrenheit}
            />
          </TabsContent>

          {/* Tab 2: Hourly Forecast Organized in Vertical Column */}
          <TabsContent value="hourly">
            <HourlyForecast
              hourly={report.hourly}
              today={today}
              useFahrenheit={prefs.useFahrenheit}
              useMph={prefs.useMph}
            />
          </TabsContent>

          {/* Tab 3: 7-Day Harvest & Weather Outlook */}
          <TabsContent value="weekly">
            <BouncyAccordion
              items={accordionItems}
              value={openDayId}
              onValueChange={setOpenDayId}
            />
          </TabsContent>
        </Tabs>
      </ScrollView>

      <LocationModal
        view={modalView}
        onChangeView={setModalView}
        mode={prefs.mode}
        preferredLocation={prefs.preferred}
        currentLocation={prefs.lastCurrent}
        checkingCurrent={checkingCurrent}
        currentLocationError={currentLocationError}
        onSelectMode={handleSelectMode}
        onRefreshCurrentLocation={() => void verifyCurrentLocation(true)}
        onSelectPreferredLocation={handleSelectPreferred}
        useFahrenheit={prefs.useFahrenheit}
        onToggleFahrenheit={(val) =>
          updatePrefs((prev) => ({ ...prev, useFahrenheit: val }))
        }
        useMph={prefs.useMph}
        onToggleMph={(val) => updatePrefs((prev) => ({ ...prev, useMph: val }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderCurve: "continuous",
  },
  hDivider: {
    height: StyleSheet.hairlineWidth,
  },
});
