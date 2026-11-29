import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AnimatedBadge } from "@/components/animated-badge";
import { AnimatedNumber } from "@/components/number";
import {
  MetricMaterialIcon,
  WeatherConditionIcon,
  renderMaterialIcon,
} from "@/components/weather/weather-icon";
import {
  type DailyForecastItem,
  type HourlyForecastItem,
  describeWeatherCode,
  formatIsoTime,
  formatTemp,
  formatWind,
} from "@/services/weather";
import { fonts, type } from "@/theme/typography";

type HourlyForecastProps = {
  hourly: HourlyForecastItem[];
  today?: DailyForecastItem;
  useFahrenheit: boolean;
  useMph: boolean;
};

export function HourlyForecast({
  hourly,
  today,
  useFahrenheit,
  useMph,
}: HourlyForecastProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const slots = hourly.slice(0, 18);
  const safeIndex = selectedIndex < slots.length ? selectedIndex : 0;
  const selected = slots[safeIndex];

  const tempsC = slots.map((s) => s.temperatureC);
  const minC = Math.min(...tempsC);
  const maxC = Math.max(...tempsC);
  const spanC = Math.max(1, maxC - minC);

  const tempUnit = useFahrenheit ? "°F" : "°C";
  const windUnit = useMph ? "mph" : "km/h";

  const minDisplay = formatTemp(minC, useFahrenheit);
  const maxDisplay = formatTemp(maxC, useFahrenheit);

  const selectedMeta = selected
    ? describeWeatherCode(selected.weatherCode, selected.isDay)
    : null;

  return (
    <View className="gap-2.5">
      {/* Unified Hourly Forecast Surface (no repetitive card borders) */}
      <View style={styles.container} className="rounded-3xl bg-surface px-4 py-3">
        <View className="flex-row items-center justify-between gap-2 pb-2">
          <View className="gap-0.5">
            <Text className="text-foreground" style={type.headline}>
              Next 18 Hours
            </Text>
            <Text className="text-muted" style={type.caption}>
              Range {minDisplay}° – {maxDisplay}°
            </Text>
          </View>

          {selected && selectedMeta ? (
            <AnimatedBadge
              status="info"
              size="sm"
              contentKey={`${selected.time}-${useFahrenheit}`}
              icon={renderMaterialIcon(selected.isDay ? "wb-sunny" : "nights-stay")}
            >
              {`${selected.hourLabel} · ${selectedMeta.label}`}
            </AnimatedBadge>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 4, paddingVertical: 2 }}
        >
          {slots.map((slot, index) => {
            const isSelected = index === safeIndex;
            const slotTemp = formatTemp(slot.temperatureC, useFahrenheit);
            const ratio = (slot.temperatureC - minC) / spanC;
            const dotOffset = Math.round((1 - ratio) * 14);

            return (
              <Pressable
                key={slot.time}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${slot.hourLabel}, ${slotTemp}${tempUnit}, rain ${slot.precipProbability}%`}
                onPress={() => setSelectedIndex(index)}
                style={({ pressed }) => [
                  styles.hourColumn,
                  { opacity: pressed ? 0.72 : 1 },
                ]}
                className={`items-center rounded-2xl px-2.5 py-2 ${
                  isSelected ? "bg-background" : ""
                }`}
              >
                <Text
                  numberOfLines={1}
                  className={isSelected ? "text-primary" : "text-muted"}
                  style={[
                    type.caption,
                    isSelected ? { fontFamily: fonts.bold } : null,
                  ]}
                >
                  {slot.hourLabel}
                </Text>

                <View className="my-1.5">
                  <WeatherConditionIcon
                    code={slot.weatherCode}
                    isDay={slot.isDay}
                    size={22}
                  />
                </View>

                {/* Relative temperature curve dot */}
                <View style={styles.curveTrack} className="bg-border">
                  <View
                    style={[
                      styles.curveDot,
                      {
                        top: dotOffset,
                        backgroundColor: isSelected ? "#0284c7" : "#64748b",
                      },
                    ]}
                  />
                </View>

                <Text
                  className="text-foreground"
                  style={[
                    isSelected ? type.headline : type.bodyMedium,
                    { fontVariant: ["tabular-nums"], marginTop: 5 },
                  ]}
                >
                  {slotTemp}°
                </Text>

                <View className="mt-0.5 h-4 flex-row items-center justify-center gap-0.5">
                  {slot.precipProbability > 0 ? (
                    <>
                      <MaterialIcons
                        name="water-drop"
                        size={10}
                        color="#0284c7"
                      />
                      <Text
                        className="text-primary"
                        style={[type.caption, { fontSize: 11 }]}
                      >
                        {slot.precipProbability}%
                      </Text>
                    </>
                  ) : (
                    <Text
                      className="text-muted"
                      style={[type.caption, { fontSize: 11, opacity: 0.55 }]}
                    >
                      —
                    </Text>
                  )}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Interactive Selected-Hour Readout */}
        {selected ? (
          <>
            <View style={styles.hDivider} className="my-2 bg-border" />
            <View className="flex-row items-center justify-between px-1">
              <View className="flex-row items-center gap-1">
                <MetricMaterialIcon name="thermostat" size={14} color="#0284c7" />
                <AnimatedNumber
                  value={formatTemp(selected.temperatureC, useFahrenheit)}
                  duration={450}
                  format={(v) => `${Math.round(v)}°`}
                  className="text-foreground"
                  style={type.bodyMedium}
                />
              </View>

              <View className="flex-row items-center gap-1">
                <MetricMaterialIcon name="water-drop" size={14} color="#0284c7" />
                <AnimatedNumber
                  value={selected.precipProbability}
                  duration={450}
                  format={(v) => `${Math.round(v)}%`}
                  className="text-foreground"
                  style={type.bodyMedium}
                />
              </View>

              <View className="flex-row items-center gap-1">
                <MetricMaterialIcon name="air" size={14} color="#0284c7" />
                <AnimatedNumber
                  value={formatWind(selected.windSpeedKmh, useMph)}
                  duration={450}
                  format={(v) => `${Math.round(v)} ${windUnit}`}
                  className="text-foreground"
                  style={type.bodyMedium}
                />
              </View>

              <View className="flex-row items-center gap-1">
                <MetricMaterialIcon name="wb-sunny" size={14} color="#d97706" />
                <Text className="text-foreground" style={type.bodyMedium}>
                  UV {Math.round(selected.uvIndex)}
                </Text>
              </View>
            </View>
          </>
        ) : null}
      </View>

      {/* Unified Compact Sun & Precipitation Row */}
      {today ? (
        <View
          style={styles.container}
          className="flex-row items-center rounded-2xl bg-surface px-4 py-2.5"
        >
          <View className="flex-1 flex-row items-center gap-2.5 pr-2">
            <MaterialIcons name="wb-twilight" size={18} color="#d97706" />
            <View className="min-w-0 flex-1">
              <Text className="text-muted" style={type.caption}>
                Sun Schedule
              </Text>
              <Text
                numberOfLines={1}
                selectable
                className="text-foreground"
                style={type.bodyMedium}
              >
                {formatIsoTime(today.sunrise)} – {formatIsoTime(today.sunset)}
              </Text>
            </View>
          </View>

          <View style={styles.vDivider} className="bg-border" />

          <View className="flex-1 flex-row items-center gap-2.5 pl-3">
            <MaterialIcons name="umbrella" size={18} color="#0284c7" />
            <View className="min-w-0 flex-1">
              <Text className="text-muted" style={type.caption}>
                Today Rain
              </Text>
              <Text
                numberOfLines={1}
                selectable
                className="text-foreground"
                style={type.bodyMedium}
              >
                {today.precipProbMax}% · {today.precipSumMm.toFixed(1)} mm
              </Text>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderCurve: "continuous",
  },
  hourColumn: {
    minWidth: 58,
    borderCurve: "continuous",
  },
  curveTrack: {
    width: 3,
    height: 20,
    borderRadius: 9999,
    alignItems: "center",
  },
  curveDot: {
    position: "absolute",
    width: 7,
    height: 7,
    borderRadius: 9999,
  },
  hDivider: {
    height: StyleSheet.hairlineWidth,
  },
  vDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: "stretch",
  },
});
