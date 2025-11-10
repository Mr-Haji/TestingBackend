import winston from "winston";
import "winston-daily-rotate-file";
import { __homedir } from "./misc";
import { join } from "path";


const transport = new winston.transports.DailyRotateFile({
    filename: 'logs/%DATE%-app.log',
    dirname: join(__homedir, "logs", "info"),
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxSize: '20m',
    maxFiles: '14d' // Keep logs for 14 days
});


export const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),
    transports: [
        transport,
        new winston.transports.Console() // Optional: log to console as well
    ]
});
