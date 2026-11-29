import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { StyleSheet, Text, View } from "react-native";
import { AnimatedBadge } from "@/components/animated-badge";
import { AnimatedNumber } from "@/components/number";
import { renderMaterialIcon } from "@/components/weather/weather-icon";
import {
  type AgricultureWeatherReport,
  type FarmAdvisoryItem,
  formatIsoTime,
  formatTemp,
} from "@/services/weather";
import { fonts, type } from "@/theme/typography";

type FarmingOutlookProps = {
  report: AgricultureWeatherReport;
  useFahrenheit: boolean;
};

function AdvisoryRow({
  icon,
  title,
  item,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  item: FarmAdvisoryItem;
}) {
  return (
    <View className="gap-1.5 py-3">
      <View className="flex-row items-center justify-between gap-2">
        <View className="min-w-0 flex-1 flex-row items-center gap-2">
          <MaterialIcons name={icon} size={18} color="#0284c7" />
          <Text
            numberOfLines={1}
            className="text-foreground"
            style={type.headline}
          >
            {title}
          </Text>
        </View>
        <AnimatedBadge status={item.status} size="sm">
          {item.level}
        </AnimatedBadge>
      </View>

      <Text className="text-foreground" style={type.bodyMedium}>
        {item.headline}
      </Text>
      <Text className="text-muted" style={type.body}>
        {item.detail}
      </Text>
    </View>
  );
}

function SoilMetricTile({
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
    <View className="w-1/2 gap-1 py-2.5 pr-3">
      <View className="flex-row items-center gap-1.5">
        <MaterialIcons name={icon} size={15} color={iconColor} />
        <Text numberOfLines={1} className="text-muted" style={type.caption}>
          {label}
        </Text>
      </View>
      <View className="flex-row items-baseline gap-1">
        <AnimatedNumber
          value={value}
          duration={650}
          format={(v) => (Number.isInteger(value) ? `${Math.round(v)}` : v.toFixed(1))}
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

export function FarmingOutlook({
  report,
  useFahrenheit,
}: FarmingOutlookProps) {
  const { current, agriculture, daily } = report;
  const today = daily[0];
  const tempUnit = useFahrenheit ? "°F" : "°C";

  const dewPointDisplay = formatTemp(current.dewPointC, useFahrenheit);
  const soilTempDisplay = formatTemp(current.soilTempC, useFahrenheit);

  return (
    <View className="gap-3">
      {/* Surface 1: Paddy, Grain & Field Advisories */}
      <View style={styles.surface} className="rounded-3xl bg-surface px-4 py-3.5">
        <View className="flex-row items-center justify-between gap-2 pb-1">
          <Text className="text-foreground" style={type.headline}>
            Paddy & Grain Work
          </Text>
          <AnimatedBadge
            status={agriculture.harvest.status}
            size="sm"
            icon={renderMaterialIcon("schedule")}
          >
            {agriculture.bestWorkWindow}
          </AnimatedBadge>
        </View>

        <AdvisoryRow
          icon="agriculture"
          title="Paddy & Grain Harvest"
          item={agriculture.harvest}
        />

        <View style={styles.hDivider} className="bg-border" />

        <AdvisoryRow
          icon="wb-sunny"
          title="Grain Sun-Drying"
          item={agriculture.drying}
        />

        <View style={styles.hDivider} className="bg-border" />

        <AdvisoryRow
          icon="opacity"
          title="Field Spraying"
          item={agriculture.spraying}
        />
      </View>

      {/* Surface 2: Soil, Moisture & Daylight Conditions */}
      <View style={styles.surface} className="rounded-3xl bg-surface px-4 py-3.5">
        <View className="gap-0.5 pb-1">
          <Text className="text-foreground" style={type.headline}>
            Soil & Field Moisture
          </Text>
          <Text className="text-muted" style={type.caption}>
            {agriculture.soilNote}
          </Text>
        </View>

        <View className="mt-1 flex-row flex-wrap">
          <SoilMetricTile
            icon="water"
            label="Soil Moisture"
            value={current.soilMoisturePct}
            unit="%"
            subtext={`${agriculture.soilLabel} topsoil`}
            iconColor="#059669"
          />
          <SoilMetricTile
            icon="thermostat"
            label="Soil Temperature"
            value={soilTempDisplay}
            unit={tempUnit}
            subtext="Surface layer"
            iconColor="#d97706"
          />
          <SoilMetricTile
            icon="water-drop"
            label="Dew Point"
            value={dewPointDisplay}
            unit={tempUnit}
            subtext={
              current.temperatureC - current.dewPointC < 2.5
                ? "Heavy morning dew"
                : "Low dew risk"
            }
          />
          <SoilMetricTile
            icon="wb-twilight"
            label="Sunshine Today"
            value={today ? today.sunshineHours : 0}
            unit="hrs"
            subtext={
              today
                ? `${formatIsoTime(today.sunrise)} – ${formatIsoTime(today.sunset)}`
                : "Daylight"
            }
            iconColor="#d97706"
          />
          <SoilMetricTile
            icon="waves"
            label="Crop Water Loss"
            value={today ? Number(today.cropWaterLossMm.toFixed(1)) : 0}
            unit="mm"
            subtext="Daily field loss"
          />
          <SoilMetricTile
            icon="umbrella"
            label="Next 6h Rain"
            value={agriculture.next6hRainMaxProb}
            unit="%"
            subtext={`${agriculture.next6hRainSumMm.toFixed(1)} mm expected`}
          />
        </View>
      </View>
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
