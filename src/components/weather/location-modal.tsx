import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AnimatedBadge } from "@/components/animated-badge";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { Loader } from "@/components/loader";
import {
  MorphingModal,
  MorphingModalHeader,
} from "@/components/morphing-modal";
import { Switch } from "@/components/switch";
import { renderMaterialIcon } from "@/components/weather/weather-icon";
import {
  DEFAULT_PREFERRED_LOCATION,
  type LocationMode,
  type WeatherLocation,
  distanceKm,
  searchPreferredLocations,
} from "@/services/location";
import { logger } from "@/services/logger";
import { type } from "@/theme/typography";

export type LocationModalView = "location" | "search" | "units" | null;

type LocationModalProps = {
  view: LocationModalView;
  onChangeView: (view: LocationModalView) => void;
  mode: LocationMode;
  preferredLocation: WeatherLocation;
  currentLocation: WeatherLocation | null;
  checkingCurrent: boolean;
  currentLocationError: string | null;
  onSelectMode: (mode: LocationMode) => void;
  onRefreshCurrentLocation: () => void;
  onSelectPreferredLocation: (location: WeatherLocation) => void;
  useFahrenheit: boolean;
  onToggleFahrenheit: (value: boolean) => void;
  useMph: boolean;
  onToggleMph: (value: boolean) => void;
};

export function LocationModal({
  view,
  onChangeView,
  mode,
  preferredLocation,
  currentLocation,
  checkingCurrent,
  currentLocationError,
  onSelectMode,
  onRefreshCurrentLocation,
  onSelectPreferredLocation,
  useFahrenheit,
  onToggleFahrenheit,
  useMph,
  onToggleMph,
}: LocationModalProps) {
  const insets = useSafeAreaInsets();
  const isDark = useColorScheme() === "dark";
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<WeatherLocation[]>([]);

  const handleQueryChange = (text: string) => {
    setQuery(text);
    if (text.trim().length < 2) {
      setResults([]);
      setSearching(false);
    }
  };

  useEffect(() => {
    if (view !== "search") return;
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const found = await searchPreferredLocations(trimmed, controller.signal);
        setResults(found);
      } catch (error) {
        if (!controller.signal.aborted) {
          logger.error("location_search_failed", error, {
            provider: "open_meteo_geocoding",
            queryLength: trimmed.length,
          });
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, view]);

  const gapKm =
    currentLocation != null
      ? distanceKm(currentLocation, preferredLocation)
      : null;

  const isDefaultPreferred =
    preferredLocation.id === DEFAULT_PREFERRED_LOCATION.id;

  return (
    <MorphingModal
      view={view}
      onClose={() => onChangeView(null)}
      onBack={
        view === "units" || view === "search"
          ? () => onChangeView("location")
          : undefined
      }
      bottomInset={insets.bottom}
      accessibilityLabel={
        view === "units"
          ? "Display units"
          : view === "search"
            ? "Change preferred location"
            : "Location settings"
      }
    >
      {view === "location" ? (
        <View className="gap-3">
          <MorphingModalHeader
            title="Locations"
            icon={
              <View className="h-8 w-8 items-center justify-center rounded-full bg-surface">
                <MaterialIcons name="location-on" size={18} color="#0284c7" />
              </View>
            }
          />

          {/* Current GPS Location Card */}
          <Card
            variant="muted"
            size="compact"
            selected={mode === "current"}
          >
            <CardContent className="gap-2 px-4">
              <View className="flex-row items-center justify-between gap-2">
                <View className="min-w-0 flex-1 flex-row items-center gap-2">
                  <MaterialIcons
                    name="my-location"
                    size={18}
                    color={mode === "current" ? "#0284c7" : "#64748b"}
                  />
                  <Text
                    numberOfLines={1}
                    className="text-foreground"
                    style={type.headline}
                  >
                    Current Location
                  </Text>
                </View>
                {mode === "current" ? (
                  <AnimatedBadge status="info" size="sm">
                    Active
                  </AnimatedBadge>
                ) : currentLocation ? (
                  <AnimatedBadge status="success" size="sm">
                    Verified
                  </AnimatedBadge>
                ) : null}
              </View>

              <View className="pl-6">
                {checkingCurrent ? (
                  <View className="flex-row items-center gap-2">
                    <Loader variant="spinner" size={16} className="text-primary" />
                    <Text className="text-muted" style={type.body}>
                      Checking GPS location…
                    </Text>
                  </View>
                ) : currentLocation ? (
                  <>
                    <Text className="text-foreground" style={type.bodyMedium}>
                      {currentLocation.name}
                    </Text>
                    <Text className="text-muted" style={type.caption}>
                      {currentLocation.subtitle}
                      {gapKm != null
                        ? gapKm < 2
                          ? " · Same area as preferred"
                          : ` · ${Math.round(gapKm)} km from ${preferredLocation.name}`
                        : ""}
                    </Text>
                  </>
                ) : (
                  <Text className="text-muted" style={type.body}>
                    {currentLocationError ??
                      "Tap Verify GPS to check your current area"}
                  </Text>
                )}
              </View>

              <View className="flex-row gap-2 pl-6 pt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  startIcon={renderMaterialIcon("gps-fixed")}
                  onPress={onRefreshCurrentLocation}
                  disabled={checkingCurrent}
                >
                  {currentLocation ? "Re-verify GPS" : "Verify GPS"}
                </Button>
                {currentLocation && mode !== "current" ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onPress={() => {
                      onSelectMode("current");
                      onChangeView(null);
                    }}
                  >
                    Use Current
                  </Button>
                ) : null}
              </View>
            </CardContent>
          </Card>

          {/* Preferred Farm Location Card */}
          <Card
            variant="muted"
            size="compact"
            selected={mode === "preferred"}
          >
            <CardContent className="gap-2 px-4">
              <View className="flex-row items-center justify-between gap-2">
                <View className="min-w-0 flex-1 flex-row items-center gap-2">
                  <MaterialIcons
                    name="bookmark"
                    size={18}
                    color={mode === "preferred" ? "#0284c7" : "#64748b"}
                  />
                  <Text
                    numberOfLines={1}
                    className="text-foreground"
                    style={type.headline}
                  >
                    Preferred Location
                  </Text>
                </View>
                <AnimatedBadge
                  status={mode === "preferred" ? "info" : "success"}
                  size="sm"
                >
                  {mode === "preferred" ? "Active" : "Saved"}
                </AnimatedBadge>
              </View>

              <View className="pl-6">
                <Text className="text-foreground" style={type.bodyMedium}>
                  {preferredLocation.name}
                </Text>
                <Text className="text-muted" style={type.caption}>
                  {preferredLocation.subtitle}, {preferredLocation.country}
                </Text>
              </View>

              <View className="flex-row flex-wrap gap-2 pl-6 pt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  startIcon={renderMaterialIcon("search")}
                  onPress={() => {
                    setQuery("");
                    setResults([]);
                    onChangeView("search");
                  }}
                >
                  Change
                </Button>
                {!isDefaultPreferred ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => {
                      onSelectPreferredLocation(DEFAULT_PREFERRED_LOCATION);
                      onSelectMode("preferred");
                      onChangeView(null);
                    }}
                  >
                    Reset to Lebutala
                  </Button>
                ) : null}
                {mode !== "preferred" ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onPress={() => {
                      onSelectMode("preferred");
                      onChangeView(null);
                    }}
                  >
                    Use Preferred
                  </Button>
                ) : null}
              </View>
            </CardContent>
          </Card>

          <Button
            variant="secondary"
            className="mt-1 w-full"
            startIcon={renderMaterialIcon("tune")}
            onPress={() => onChangeView("units")}
          >
            Display Units
          </Button>
        </View>
      ) : view === "search" ? (
        <View className="gap-3">
          <MorphingModalHeader
            title="Preferred Location"
            onBack={() => onChangeView("location")}
            icon={
              <View className="h-8 w-8 items-center justify-center rounded-full bg-surface">
                <MaterialIcons name="search" size={18} color="#0284c7" />
              </View>
            }
          />

          <TextInput
            value={query}
            onChangeText={handleQueryChange}
            placeholder="Search union, upazila, or city…"
            placeholderTextColor={isDark ? "#94a3b8" : "#64748b"}
            autoFocus
            returnKeyType="search"
            className="rounded-2xl border border-border bg-surface px-4 py-3 text-foreground"
            style={type.body}
          />

          {searching ? (
            <View className="flex-row items-center gap-2 py-2">
              <Loader variant="spinner" size={16} className="text-primary" />
              <Text className="text-muted" style={type.body}>
                Searching places…
              </Text>
            </View>
          ) : null}

          <View className="gap-2">
            {results.length > 0 ? (
              results.map((item) => (
                <Card
                  key={item.id}
                  variant="muted"
                  size="compact"
                  accessibilityRole="button"
                  onPress={() => {
                    onSelectPreferredLocation(item);
                    onSelectMode("preferred");
                    onChangeView(null);
                  }}
                >
                  <CardContent className="flex-row items-center justify-between gap-2 px-4">
                    <View className="min-w-0 flex-1">
                      <Text
                        numberOfLines={1}
                        className="text-foreground"
                        style={type.bodyMedium}
                      >
                        {item.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className="text-muted"
                        style={type.caption}
                      >
                        {item.subtitle}
                      </Text>
                    </View>
                    <MaterialIcons
                      name="chevron-right"
                      size={18}
                      color={isDark ? "#94a3b8" : "#64748b"}
                    />
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card
                variant="muted"
                size="compact"
                accessibilityRole="button"
                onPress={() => {
                  onSelectPreferredLocation(DEFAULT_PREFERRED_LOCATION);
                  onSelectMode("preferred");
                  onChangeView(null);
                }}
              >
                <CardContent className="flex-row items-center justify-between gap-2 px-4">
                  <View className="min-w-0 flex-1">
                    <Text className="text-foreground" style={type.bodyMedium}>
                      {DEFAULT_PREFERRED_LOCATION.name}
                    </Text>
                    <Text className="text-muted" style={type.caption}>
                      {DEFAULT_PREFERRED_LOCATION.subtitle},{" "}
                      {DEFAULT_PREFERRED_LOCATION.country}
                    </Text>
                  </View>
                  <AnimatedBadge status="info" size="sm">
                    Default
                  </AnimatedBadge>
                </CardContent>
              </Card>
            )}
          </View>
        </View>
      ) : (
        <View className="gap-4">
          <MorphingModalHeader
            title="Display Units"
            onBack={() => onChangeView("location")}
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
