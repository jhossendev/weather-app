import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { ColorValue, OpaqueColorValue } from "react-native";
import { describeWeatherCode } from "@/services/weather";

export function toVectorIconColor(
  color: ColorValue | undefined,
): string | OpaqueColorValue | undefined {
  if (color == null || typeof color === "number") return undefined;
  return color;
}

export function renderMaterialIcon(
  name: keyof typeof MaterialIcons.glyphMap,
) {
  return ({ size, color }: { size: number; color: ColorValue | undefined }) => (
    <MaterialIcons
      name={name}
      size={size}
      color={toVectorIconColor(color)}
    />
  );
}

export function WeatherConditionIcon({
  code,
  isDay,
  size = 24,
  color,
}: {
  code: number;
  isDay: boolean;
  size?: number;
  color?: ColorValue;
}) {
  const meta = describeWeatherCode(code, isDay);
  const defaultColor =
    meta.tone === "sunny"
      ? "#d97706"
      : meta.tone === "night"
        ? "#6366f1"
        : meta.tone === "rain" || meta.tone === "storm"
          ? "#0284c7"
          : "#64748b";

  return (
    <MaterialCommunityIcons
      name={meta.icon}
      size={size}
      color={toVectorIconColor(color) ?? defaultColor}
    />
  );
}

export function MetricMaterialIcon({
  name,
  size = 18,
  color = "#0284c7",
}: {
  name: keyof typeof MaterialIcons.glyphMap;
  size?: number;
  color?: ColorValue;
}) {
  return (
    <MaterialIcons
      name={name}
      size={size}
      color={toVectorIconColor(color)}
    />
  );
}
