import { useEffect } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TextShimmer } from "@/components/text-animation";
import { useReducedMotionPreference } from "@/hooks/use-reduced-motion";
import { fonts } from "@/theme/typography";

function SkeletonBone({
  className = "",
  style,
}: {
  className?: string;
  style?: ViewStyle;
}) {
  return (
    <View
      className={`bg-foreground/10 ${className}`}
      style={[styles.bone, style]}
    />
  );
}

export function WeatherSkeleton() {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotionPreference();
  const pulse = useSharedValue(0.9);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(pulse);
      pulse.value = 0.75;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.45, {
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          reduceMotion: ReduceMotion.Never,
        }),
        withTiming(0.95, {
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          reduceMotion: ReduceMotion.Never,
        }),
      ),
      -1,
    );
    return () => cancelAnimation(pulse);
  }, [pulse, reducedMotion]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading Lebutala weather report"
      className="flex-1 bg-background px-4"
      style={{
        paddingTop: 4,
        paddingBottom: Math.max(insets.bottom, 12) + 8,
        gap: 10,
      }}
    >
      {/* Location Bar + Settings Button Skeleton */}
      <Animated.View
        style={pulseStyle}
        className="flex-row items-center justify-between gap-2.5"
      >
        <View
          style={styles.surface}
          className="h-14 flex-1 flex-row items-center gap-2.5 rounded-2xl bg-surface px-3"
        >
          <SkeletonBone className="h-8 w-8 rounded-full" />
          <View className="flex-1 gap-1.5">
            <SkeletonBone className="h-4 w-44 rounded-md" />
            <SkeletonBone className="h-3 w-28 rounded-md" />
          </View>
        </View>
        <View
          style={styles.surface}
          className="h-12 w-12 items-center justify-center rounded-2xl bg-surface"
        >
          <SkeletonBone className="h-5 w-5 rounded-md" />
        </View>
      </Animated.View>

      {/* Hero Weather Card Skeleton */}
      <Animated.View
        style={[styles.surface, pulseStyle]}
        className="gap-3 rounded-3xl bg-surface px-5 py-4"
      >
        <View className="flex-row items-center justify-between">
          <SkeletonBone className="h-6 w-32 rounded-full" />
          <SkeletonBone className="h-8 w-24 rounded-full" />
        </View>

        <View className="flex-row items-center justify-between gap-4 py-1">
          <View className="gap-2">
            <SkeletonBone className="h-14 w-36 rounded-2xl" />
            <SkeletonBone className="h-6 w-28 rounded-lg" />
            <SkeletonBone className="h-4 w-44 rounded-md" />
          </View>
          <View
            style={styles.surface}
            className="h-20 w-20 items-center justify-center rounded-3xl bg-background"
          >
            <SkeletonBone className="h-11 w-11 rounded-full" />
          </View>
        </View>

        <View
          style={styles.surface}
          className="h-18 flex-row items-center rounded-2xl bg-background px-3 py-2"
        >
          {[0, 1, 2, 3].map((idx) => (
            <View key={idx} className="flex-1 gap-1.5 px-1.5">
              <SkeletonBone className="h-3 w-12 rounded" />
              <SkeletonBone className="h-5 w-10 rounded" />
              <SkeletonBone className="h-3 w-14 rounded" />
            </View>
          ))}
        </View>
      </Animated.View>

      {/* Segmented Tabs Skeleton */}
      <Animated.View
        style={[styles.surface, pulseStyle]}
        className="h-11 flex-row items-center gap-2 rounded-full bg-surface p-1.5"
      >
        <SkeletonBone className="h-8 flex-1 rounded-full" />
        <SkeletonBone className="h-8 flex-1 rounded-full" />
        <SkeletonBone className="h-8 flex-1 rounded-full" />
      </Animated.View>

      {/* Hourly Forecast Section Skeleton */}
      <View
        style={styles.surface}
        className="gap-3 rounded-3xl bg-surface px-4 py-3.5"
      >
        <View className="flex-row items-center justify-between gap-2">
          <TextShimmer
            className="text-sm"
            style={{ fontFamily: fonts.semibold } as object}
          >
            Loading Lebutala forecast…
          </TextShimmer>
          <Animated.View style={pulseStyle}>
            <SkeletonBone className="h-6 w-28 rounded-full" />
          </Animated.View>
        </View>

        <Animated.View style={pulseStyle} className="flex-row gap-2">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <View
              key={idx}
              style={styles.surface}
              className="flex-1 items-center gap-2.5 rounded-2xl bg-background py-3"
            >
              <SkeletonBone className="h-3 w-8 rounded" />
              <SkeletonBone className="h-6 w-6 rounded-full" />
              <SkeletonBone className="h-4 w-7 rounded" />
            </View>
          ))}
        </Animated.View>

        <Animated.View style={pulseStyle}>
          <SkeletonBone className="h-4 w-full rounded-md" />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderCurve: "continuous",
  },
  bone: {
    borderCurve: "continuous",
  },
});
