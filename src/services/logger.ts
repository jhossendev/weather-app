import Constants from "expo-constants";
import { Platform } from "react-native";

type LogFields = Record<string, unknown>;

const appVersion = Constants.expoConfig?.version ?? "unknown";
const environment = __DEV__ ? "development" : "production";

function serializeError(error: unknown): LogFields {
  if (error instanceof Error) {
    return {
      errorName: error.name,
      errorMessage: error.message,
      errorStack: error.stack?.split("\n").slice(0, 5).join("\n"),
    };
  }
  return { errorMessage: String(error) };
}

function write(level: "info" | "error", event: string, fields: LogFields) {
  const record = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    environment,
    appVersion,
    platform: Platform.OS,
    platformVersion: String(Platform.Version),
    ...fields,
  });
  if (level === "error") {
    console.error(record);
  } else {
    console.log(record);
  }
}

export const logger = {
  info(event: string, fields: LogFields = {}) {
    write("info", event, fields);
  },
  error(event: string, error: unknown, fields: LogFields = {}) {
    write("error", event, { ...fields, ...serializeError(error) });
  },
};
