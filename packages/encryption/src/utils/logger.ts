import * as encryptionConfig from "../configs/encryption";

type LogLevel = "debug" | "info" | "warn" | "error";

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

class Logger {
  private level: LogLevel;

  constructor() {
    this.level = encryptionConfig.getConfig().logLevel || "info";
  }

  private shouldLog(level: LogLevel): boolean {
    // Suppress logs in test environment
    if (
      process.env.NODE_ENV === "test" ||
      process.env.JEST_WORKER_ID !== undefined
    ) {
      return false;
    }
    return LOG_LEVELS[level] >= LOG_LEVELS[this.level];
  }

  private formatMessage(level: LogLevel, message: string, meta?: any): string {
    const timestamp = new Date().toISOString();
    let output = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
    if (meta) {
      output += ` ${JSON.stringify(meta)}`;
    }
    return output;
  }

  debug(message: string, meta?: any): void {
    if (this.shouldLog("debug")) {
      console.debug(this.formatMessage("debug", message, meta));
    }
  }

  info(message: string, meta?: any): void {
    if (this.shouldLog("info")) {
      console.info(this.formatMessage("info", message, meta));
    }
  }

  warn(message: string, meta?: any): void {
    if (this.shouldLog("warn")) {
      console.warn(this.formatMessage("warn", message, meta));
    }
  }

  error(message: string, error?: Error | any): void {
    if (this.shouldLog("error")) {
      const meta =
        error instanceof Error
          ? { message: error.message, stack: error.stack }
          : error;
      console.error(this.formatMessage("error", message, meta));
    }
  }
}

export const logger = new Logger();
