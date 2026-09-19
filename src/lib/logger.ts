/** Minimal server-side logger — keeps `console` out of app code. */

type LogArgs = unknown[];

export const logger = {
  error(message: string, ...args: LogArgs): void {
    console.error(message, ...args);
  },
  warn(message: string, ...args: LogArgs): void {
    console.warn(message, ...args);
  },
  info(message: string, ...args: LogArgs): void {
    console.info(message, ...args);
  },
};
