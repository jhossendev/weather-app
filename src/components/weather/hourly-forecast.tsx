import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { AnimatedBadge } from "@/components/animated-badge";
import {
  BouncyAccordion,
  type BouncyAccordionItem,
} from "@/components/bouncy-accordion";
import { WeatherConditionIcon } from "@/components/weather/weather-icon";
import {
  type DailyForecastItem,
  type HourlyForecastItem,
  describeWeatherCode,
  formatIsoTime,
  formatTemp,
  formatWind,
} from "@/services/weather";
import { type } from "@/theme/typography";

type HourlyForecastProps = {
  hourly: HourlyForecastItem[];
  today?: DailyForecastItem;
  useFahrenheit: boolean;
  useMph: boolean;
};

const FIT_BADGE_STATUS = {
  Good: "success",
  Caution: "warning",
  Poor: "danger",
} as const;

export function HourlyForecast({
  hourly,
  today,
  useFahrenheit,
  useMph,
}: HourlyForecastProps) {
  const slots = hourly.slice(0, 18);
  const [openHourTime, setOpenHourTime] = useState<string | null>(null);

  const tempsC = slots.map((s) => s.temperatureC);
  const minDisplay = formatTemp(Math.min(...tempsC), useFahrenheit);
  const maxDisplay = formatTemp(Math.max(...tempsC), useFahrenheit);
  const windUnit = useMph ? "mph" : "km/h";

  const accordionItems: BouncyAccordionItem[] = useMemo(
    () =>
      slots.map((slot) => {
        const meta = describeWeatherCode(slot.weatherCode, slot.isDay);
        const slotTemp = formatTemp(slot.temperatureC, useFahrenheit);
        const slotDew = formatTemp(slot.dewPointC, useFahrenheit);
        const slotWind = formatWind(slot.windSpeedKmh, useMph);
        const slotGust = formatWind(slot.windGustsKmh, useMph);
        const slotSoil = formatTemp(slot.soilTempC, useFahrenheit);
        const rainPart =
          slot.precipProbability > 0 ? ` · ${slot.precipProbability}% rain` : "";

        return {
          id: slot.time,
          title: `${slot.hourLabel} · ${meta.label}${rainPart}`,
          trailing: `${slotTemp}°`,
          icon: ({ size }) => (
            <WeatherConditionIcon
              code={slot.weatherCode}
              isDay={slot.isDay}
              size={size + 4}
            />
          ),
          description: (
            <View className="gap-2 pt-1">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-muted" style={type.caption}>
                  Field Work Suitability
                </Text>
                <AnimatedBadge
                  status={FIT_BADGE_STATUS[slot.harvestFit]}
                  size="sm"
                >
                  {slot.harvestFit}
                </AnimatedBadge>
              </View>

              <View className="flex-row gap-3">
                <View className="flex-1">
                  <Text className="text-muted" style={type.caption}>
                    Humidity
                  </Text>
                  <Text className="text-foreground" style={type.bodyMedium}>
                    {Math.round(slot.humidity)}%
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-muted" style={type.caption}>
                    Dew Point
                  </Text>
                  <Text className="text-foreground" style={type.bodyMedium}>
                    {slotDew}°
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-muted" style={type.caption}>
                    Wind
                  </Text>
                  <Text className="text-foreground" style={type.bodyMedium}>
                    {slotWind} {windUnit}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-muted" style={type.caption}>
                    Soil
                  </Text>
                  <Text className="text-foreground" style={type.bodyMedium}>
                    {slotSoil}° · {slot.soilMoisturePct}%
                  </Text>
                </View>
              </View>

              {slot.precipMm > 0 || slotGust >= 20 ? (
                <View className="flex-row items-center gap-1.5">
                  <MaterialIcons name="info-outline" size={13} color="#64748b" />
                  <Text className="text-muted" style={type.caption}>
                    {slot.precipMm > 0
                      ? `Rain ${slot.precipMm.toFixed(1)} mm`
                      : "Dry hour"}
                    {slotGust >= 20
                      ? ` · Gusts up to ${slotGust} ${windUnit}`
                      : ""}
                  </Text>
                </View>
              ) : null}
            </View>
          ),
        };
      }),
    [slots, useFahrenheit, useMph, windUnit],
  );

  return (
    <View className="gap-2.5">
      <View className="flex-row items-center justify-between px-1">
        <Text className="text-foreground" style={type.headline}>
          Next 18 Hours
        </Text>
        <Text className="text-muted" style={type.caption}>
          {minDisplay}° – {maxDisplay}°
          {today
            ? ` · Sun ${formatIsoTime(today.sunrise)} – ${formatIsoTime(today.sunset)}`
            : ""}
        </Text>
      </View>

      <BouncyAccordion
        items={accordionItems}
        value={openHourTime}
        onValueChange={setOpenHourTime}
      />
    </View>
  );
}
