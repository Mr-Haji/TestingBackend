import redis from "redis";

export const redisClient = redis.createClient({ host: process.env.REDIS_HOST });

redisClient.on("connect", () => {
  console.log("Redis connection established...");
});

export const setCache = (key: string, value: object) =>
  new Promise((resolve, reject) => {
    redisClient.set(key, JSON.stringify(value), (error, reply) => {
      if (error) reject(error);
      resolve(reply);
    });
  });

export function getCached<T>(key: string): Promise<T | null> {
  return new Promise((resolve, reject) => {
    redisClient.get(key, (err, reply) => {
      if (err) reject(err);
      if (reply) resolve(JSON.parse(reply));
      resolve(null);
    });
  });
}

export const clearCached = (key: string) =>
  new Promise((resolve, reject) => {
    redisClient.del(key, (err, reply) => {
      if (err) reject(err);
      resolve(reply);
    });
  });

export const setCacheExp = (key: string, milliseconds: number, value: object) =>
  new Promise((resolve, reject) => {
    redisClient.psetex(key, milliseconds, JSON.stringify(value), (error, reply) => {
      if (error) reject(error);
      resolve(reply);
    });
  });

export const addKeyTime = (key: string, milliseconds: number) =>
  new Promise((resolve, reject) => {
    redisClient.pexpire(key, milliseconds, (error, reply) => {
      if (error) reject(error);
      resolve(reply);
    });
  });

export const getCacheKeys = (pattern: string): Promise<string[]> =>
  new Promise((resolve, reject) => {
    redisClient.keys(pattern, (error, reply) => {
      if (error) reject(error);
      resolve(reply);
    });
  });

export const checkKeyExists = (key: string): Promise<boolean> =>
  new Promise((resolve, reject) => {
    redisClient.exists(key, (error, reply) => {
      if (error) reject(error);
      resolve(reply === 1);
    });
  });
