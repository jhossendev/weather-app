import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnimatedBadge } from "@/components/animated-badge";
import { Button } from "@/components/button";
import {
  MorphingModal,
  MorphingModalHeader,
} from "@/components/morphing-modal";
import { Switch } from "@/components/switch";
import { renderMaterialIcon } from "@/components/weather/weather-icon";
import { LEBUTALA_LOCATION } from "@/services/weather";
import { type } from "@/theme/typography";

export type StationModalView = "station" | "units" | null;

type StationModalProps = {
  view: StationModalView;
  onChangeView: (view: StationModalView) => void;
  useFahrenheit: boolean;
  onToggleFahrenheit: (value: boolean) => void;
  useMph: boolean;
  onToggleMph: (value: boolean) => void;
  elevation: number;
  timezoneAbbreviation: string;
  observedAt: string;
};

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <View className="flex-row items-center justify-between py-2.5">
      <Text className="text-muted" style={type.body}>
        {label}
      </Text>
      <Text
        selectable
        className="text-foreground"
        style={mono ? type.mono : type.bodyMedium}
      >
        {value}
      </Text>
    </View>
  );
}

export function StationModal({
  view,
  onChangeView,
  useFahrenheit,
  onToggleFahrenheit,
  useMph,
  onToggleMph,
  elevation,
  timezoneAbbreviation,
  observedAt,
}: StationModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <MorphingModal
      view={view}
      onClose={() => onChangeView(null)}
      onBack={view === "units" ? () => onChangeView("station") : undefined}
      bottomInset={insets.bottom}
      accessibilityLabel={
        view === "units" ? "Display units" : "Lebutala weather station details"
      }
    >
      {view === "station" ? (
        <View className="gap-3">
          <MorphingModalHeader
            title="Lebutala Weather Station"
            icon={
              <View className="h-8 w-8 items-center justify-center rounded-full bg-surface">
                <MaterialIcons name="location-on" size={18} color="#0284c7" />
              </View>
            }
          />
          <View className="flex-row flex-wrap items-center gap-2">
            <AnimatedBadge
              status="info"
              size="sm"
              icon={renderMaterialIcon("public")}
            >
              Khulna Division · Bangladesh
            </AnimatedBadge>
            <AnimatedBadge
              status="success"
              size="sm"
              icon={renderMaterialIcon("sensors")}
            >
              Open-Meteo Live
            </AnimatedBadge>
          </View>

          <View className="mt-1 rounded-2xl bg-surface px-4 py-1">
            <DetailRow label="Union" value={LEBUTALA_LOCATION.union} />
            <View style={styles.divider} className="bg-border" />
            <DetailRow label="Upazila" value={LEBUTALA_LOCATION.upazila} />
            <View style={styles.divider} className="bg-border" />
            <DetailRow label="District" value={LEBUTALA_LOCATION.district} />
            <View style={styles.divider} className="bg-border" />
            <DetailRow
              label="Coordinates"
              value={`${LEBUTALA_LOCATION.latitude.toFixed(4)}°N, ${LEBUTALA_LOCATION.longitude.toFixed(4)}°E`}
              mono
            />
            <View style={styles.divider} className="bg-border" />
            <DetailRow label="Elevation" value={`${Math.round(elevation)} m`} mono />
            <View style={styles.divider} className="bg-border" />
            <DetailRow
              label="Timezone"
              value={`${LEBUTALA_LOCATION.timezone} (${timezoneAbbreviation})`}
              mono
            />
            <View style={styles.divider} className="bg-border" />
            <DetailRow label="Last observation" value={observedAt.replace("T", " ")} mono />
          </View>

          <View className="mt-2 flex-row gap-3">
            <Button
              variant="primary"
              className="flex-1"
              startIcon={renderMaterialIcon("tune")}
              onPress={() => onChangeView("units")}
            >
              Display Units
            </Button>
          </View>
        </View>
      ) : (
        <View className="gap-4">
          <MorphingModalHeader
            title="Display Units"
            onBack={() => onChangeView("station")}
            icon={
              <View className="h-8 w-8 items-center justify-center rounded-full bg-surface">
                <MaterialIcons name="tune" size={18} color="#0284c7" />
              </View>
            }
          />

          <View className="gap-3 rounded-2xl bg-surface p-4">
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1 gap-0.5">
                <Text className="text-foreground" style={type.headline}>
                  Temperature in °F
                </Text>
                <Text className="text-muted" style={type.caption}>
                  Switch between Celsius (°C) and Fahrenheit (°F)
                </Text>
              </View>
              <Switch
                checked={useFahrenheit}
                onCheckedChange={onToggleFahrenheit}
                accessibilityLabel="Temperature in Fahrenheit"
              />
            </View>

            <View style={styles.divider} className="bg-border" />

            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1 gap-0.5">
                <Text className="text-foreground" style={type.headline}>
                  Wind speed in mph
                </Text>
                <Text className="text-muted" style={type.caption}>
                  Switch between km/h and miles per hour
                </Text>
              </View>
              <Switch
                checked={useMph}
                onCheckedChange={onToggleMph}
                accessibilityLabel="Wind speed in miles per hour"
              />
            </View>
          </View>

          <Button
            variant="secondary"
            className="w-full"
            onPress={() => onChangeView(null)}
          >
            Done
          </Button>
        </View>
      )}
    </MorphingModal>
  );
}

const styles = StyleSheet.create({
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});
