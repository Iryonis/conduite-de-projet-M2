import { createClient } from "redis";
import { config } from "dotenv";

config();

let redisClient = null;

/**
 * Connect to Redis
 */
async function connectRedis() {
  if (redisClient) {
    return redisClient;
  }

  try {
    redisClient = createClient({
      socket: {
        host: process.env.REDIS_HOST || "localhost",
        port: process.env.REDIS_PORT || 6379,
      },
    });

    redisClient.on("error", (err) => {
      console.error("Redis Client Error:", err);
    });

    redisClient.on("connect", () => {
      console.log("Redis Client Connected");
    });

    await redisClient.connect();
    console.log(
      `Redis Connected: ${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`,
    );

    return redisClient;
  } catch (err) {
    console.error("Failed to connect to Redis:", err);
    return null;
  }
}

/**
 * Get Redis client instance
 */
function getRedisClient() {
  return redisClient;
}

/**
 * Disconnect from Redis
 */
async function disconnectRedis() {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    console.log("Redis Disconnected");
  }
}

/**
 * Cache wrapper function
 * @param {string} key - Cache key
 * @param {Function} fetchFunction - Function to fetch data if not in cache
 * @param {number} ttl - Time to live in seconds (default: 300 = 5 minutes)
 */
async function cacheWrapper(key, fetchFunction, ttl = 300) {
  if (!redisClient) {
    console.warn("Redis not connected, fetching data directly");
    return await fetchFunction();
  }

  try {
    // Try to get from cache
    const cached = await redisClient.get(key);
    if (cached) {
      console.log(`Cache HIT for key: ${key}`);
      return JSON.parse(cached);
    }

    // If not in cache, fetch the data
    console.log(`Cache MISS for key: ${key}`);
    const data = await fetchFunction();

    // Store in cache
    await redisClient.setEx(key, ttl, JSON.stringify(data));

    return data;
  } catch (err) {
    console.error("Cache error:", err);
    // If cache fails, just fetch the data
    return await fetchFunction();
  }
}

/**
 * Invalidate cache by key or pattern
 * @param {string} keyPattern - Key or pattern to delete (supports wildcards)
 */
async function invalidateCache(keyPattern) {
  if (!redisClient) {
    return;
  }

  try {
    if (keyPattern.includes("*")) {
      // Delete by pattern
      const keys = await redisClient.keys(keyPattern);
      if (keys.length > 0) {
        await redisClient.del(keys);
        console.log(
          `Invalidated ${keys.length} cache entries matching: ${keyPattern}`,
        );
      }
    } else {
      // Delete single key
      await redisClient.del(keyPattern);
      console.log(`Invalidated cache for key: ${keyPattern}`);
    }
  } catch (err) {
    console.error("Error invalidating cache:", err);
  }
}

export {
  connectRedis,
  getRedisClient,
  disconnectRedis,
  cacheWrapper,
  invalidateCache,
};
