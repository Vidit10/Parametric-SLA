import axios from "axios";
import config from "../config/oracle.config.js";
import logger from "./logger.js";

class DataProvider {
  constructor() {
    this.weatherCache = new Map();
    this.sensorCache = new Map();
  }

  /**
   * Fetch uptime metric from external API
   * @param {string} serviceUrl - URL of the service to check
   * @returns {number} Uptime percentage (0-100)
   */
  async fetchUptime(serviceUrl) {
    try {
      logger.info(`Fetching uptime for ${serviceUrl}`);
      const response = await axios.get(serviceUrl, { timeout: 5000 });

      // Simulate uptime calculation
      // In production, this would aggregate actual availability data
      const uptime = response.status === 200 ? 99 : 85;
      logger.info(`Uptime fetched: ${uptime}%`);

      return uptime;
    } catch (error) {
      logger.error(`Failed to fetch uptime: ${error.message}`);
      // Return degraded uptime on error
      return 75;
    }
  }

  /**
   * Fetch temperature metric from sensor API
   * @param {string} sensorId - ID of the sensor
   * @returns {number} Temperature reading
   */
  async fetchTemperature(sensorId) {
    try {
      logger.info(`Fetching temperature for sensor ${sensorId}`);

      // Check cache first
      if (this.sensorCache.has(sensorId)) {
        const cached = this.sensorCache.get(sensorId);
        if (Date.now() - cached.timestamp < 30000) {
          return cached.value;
        }
      }

      const response = await axios.get(
        `${config.sensorApiUrl}/sensor/${sensorId}`,
        {
          timeout: 5000,
        },
      );

      const temperature = response.data.temperature;

      // Cache the result
      this.sensorCache.set(sensorId, {
        value: temperature,
        timestamp: Date.now(),
      });

      logger.info(`Temperature fetched: ${temperature}°C`);
      return temperature;
    } catch (error) {
      logger.error(`Failed to fetch temperature: ${error.message}`);
      // Return default value on error
      return 20;
    }
  }

  /**
   * Fetch weather data for latency metric
   * @param {string} city - City name
   * @returns {object} Weather data
   */
  async fetchWeatherData(city) {
    try {
      logger.info(`Fetching weather data for ${city}`);

      // Check cache
      if (this.weatherCache.has(city)) {
        const cached = this.weatherCache.get(city);
        if (Date.now() - cached.timestamp < 300000) {
          // 5 minute cache
          return cached.value;
        }
      }

      // Simulate weather API fetch
      const weatherData = {
        city,
        temperature: Math.random() * 30 + 10, // 10-40°C
        humidity: Math.random() * 100,
        pressure: Math.random() * 1000 + 1000,
      };

      // Cache the result
      this.weatherCache.set(city, {
        value: weatherData,
        timestamp: Date.now(),
      });

      logger.info(`Weather data fetched for ${city}`);
      return weatherData;
    } catch (error) {
      logger.error(`Failed to fetch weather data: ${error.message}`);
      return null;
    }
  }

  /**
   * Generic metric fetcher that supports multiple metric types
   * @param {string} metricType - Type of metric (uptime, temperature, latency)
   * @param {object} params - Metric parameters
   * @returns {number} Metric value
   */
  async fetchMetric(metricType, params) {
    switch (metricType.toLowerCase()) {
      case "uptime":
        return await this.fetchUptime(params.url);
      case "temperature":
        return await this.fetchTemperature(params.sensorId);
      case "latency":
        return await this.fetchLatency(params.url);
      default:
        logger.warn(`Unknown metric type: ${metricType}`);
        return 0;
    }
  }

  /**
   * Fetch latency (response time) for a service
   * @param {string} url - Service URL
   * @returns {number} Latency in milliseconds
   */
  async fetchLatency(url) {
    try {
      logger.info(`Fetching latency for ${url}`);
      const startTime = Date.now();

      await axios.get(url, { timeout: 5000 });

      const latency = Date.now() - startTime;
      logger.info(`Latency: ${latency}ms`);

      return latency;
    } catch (error) {
      logger.error(`Failed to fetch latency: ${error.message}`);
      return 5000; // Return high latency on error
    }
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.weatherCache.clear();
    this.sensorCache.clear();
    logger.info("Data provider cache cleared");
  }
}

export default new DataProvider();
