import * as Sentry from "@sentry/node";

export interface MonitorConfig {
  dsn: string | undefined;
  environment: string;
  release: string | undefined;
}

const SHA = /^[0-9a-f]{40}$/;

/** Reads the error-monitor settings from the environment. No DSN is ever stored in the repository. */
export function monitorConfigFromEnv(env: NodeJS.ProcessEnv): MonitorConfig {
  const release = env["GIT_SHA"]?.trim().toLowerCase();
  if (release !== undefined && release !== "" && !SHA.test(release)) {
    throw new Error("GIT_SHA must be the full 40-character commit SHA");
  }
  return {
    dsn: env["SENTRY_DSN"] || undefined,
    environment: env["APP_ENVIRONMENT"] || "development",
    release: release || undefined,
  };
}

/** Starts the monitor. Without a DSN it stays off. Returns true when it is on. */
export function initMonitor(config: MonitorConfig, transport?: Sentry.NodeOptions["transport"]): boolean {
  if (!config.dsn) return false;
  const options: Sentry.NodeOptions = {
    dsn: config.dsn,
    environment: config.environment,
    sendDefaultPii: false,
    ...(config.release ? { release: config.release } : {}),
    ...(transport ? { transport } : {}),
  };
  Sentry.init(options);
  return true;
}

export const captureError = (e: unknown): void => {
  Sentry.captureException(e);
};
export const flushMonitor = (ms: number): Promise<boolean> => Sentry.flush(ms);
