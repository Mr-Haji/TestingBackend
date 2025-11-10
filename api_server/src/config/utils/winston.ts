//@ts-nocheck

import { join } from "path";
import winston, { format } from "winston";

import "winston-daily-rotate-file";
import { __homedir } from "./misc";

const myFormat = format.printf(({ level, timestamp, message }) => {
  return `[${timestamp}] - (${level}) - ${message}`;
});

const debugTs = new winston.transports.Console({
  format: format.combine(format.splat(), format.simple()),
});

const infoTs = new winston.transports.DailyRotateFile({
  filename: "info-%DATE%.log",
  format: format.combine(format.timestamp(), myFormat),
  handleExceptions: false,
  dirname: join(__homedir, "logs", "info"),
  datePattern: "YYYY-MM-DD",
  zippedArchive: false,
  maxSize: "5m",
  level: "info",
});

const httpTs = new winston.transports.DailyRotateFile({
  filename: "http-%DATE%.log",
  format: format.combine(format.timestamp(), myFormat),
  handleExceptions: false,
  dirname: join(__homedir, "logs", "http"),
  datePattern: "YYYY-MM-DD",
  zippedArchive: false,
  maxSize: "5m",
  level: "http",
});

const errorTs = new winston.transports.DailyRotateFile({
  filename: "error-%DATE%.log",
  format: format.combine(format.timestamp(), myFormat),
  handleExceptions: false,
  dirname: join(__homedir, "logs", "error"),
  datePattern: "YYYY-MM-DD",
  zippedArchive: false,
  maxSize: "5m",
  level: "error",
});

const httpLogger = winston.createLogger({
  level: "http",
  transports: [httpTs],
  exitOnError: false,
});
const infoLogger = winston.createLogger({
  level: "info",
  transports: [infoTs],
  exitOnError: false,
});
const errorLogger = winston.createLogger({
  level: "error",
  transports: [errorTs],
  exitOnError: false,
});

if (process.env.APP_ENV !== "production") {
  httpLogger.add(debugTs);
  infoLogger.add(debugTs);
  errorLogger.add(debugTs);
}

function logInfo(...args) {
  // @ts-ignore
  infoLogger.info(...args);
}

function logError(...args) {
  // @ts-ignore
  errorLogger.error(...args);
}

export { httpLogger, logInfo, logError };
