/**
 * Generic configuration manager for runtime state management
 * Allows getting, updating, and resetting configuration values
 */
export class configManager<T extends Record<string, any> = Record<string, any>> {
  private config: T;
  private defaultConfig: T;

  constructor(defaultConfig: T) {
    this.defaultConfig = { ...defaultConfig };
    this.config = { ...defaultConfig };
  }

  /**
   * Gets the current configuration
   * @returns Current configuration object (immutable copy)
   */
  getConfig(): T {
    return { ...this.config };
  }

  /**
   * Updates the configuration with new values
   * @param updates - Partial configuration object to merge
   * @returns Updated configuration object
   */
  updateConfig(updates: Partial<T>): T {
    this.config = { ...this.config, ...updates };
    return this.getConfig();
  }

  /**
   * Resets the configuration to default values
   * @returns Reset configuration object
   */
  resetConfig(): T {
    this.config = { ...this.defaultConfig };
    return this.getConfig();
  }

  /**
   * Gets a specific configuration value
   * @param key - Configuration key
   * @returns Configuration value or undefined if not found
   */
  getConfigValue<K extends keyof T>(key: K): T[K] | undefined {
    return this.config[key];
  }

  /**
   * Sets a specific configuration value
   * @param key - Configuration key
   * @param value - Configuration value
   * @returns Updated configuration object
   */
  setConfigValue<K extends keyof T>(key: K, value: T[K]): T {
    this.config[key] = value;
    return this.getConfig();
  }

  /**
   * Checks if a configuration key exists
   * @param key - Configuration key
   * @returns True if key exists, false otherwise
   */
  hasConfigValue<K extends keyof T>(key: K): boolean {
    return key in this.config;
  }

  /**
   * Gets all configuration keys
   * @returns Array of configuration keys
   */
  getConfigKeys(): (keyof T)[] {
    return Object.keys(this.config) as (keyof T)[];
  }

  /**
   * Merges configuration with deep merge for nested objects
   * @param updates - Partial configuration object to merge
   * @returns Updated configuration object
   */
  deepUpdateConfig(updates: Partial<T>): T {
    this.config = this.deepMerge(this.config, updates);
    return this.getConfig();
  }

  /**
   * Deep merge utility for nested objects
   * @param target - Target object
   * @param source - Source object
   * @returns Merged object
   */
  private deepMerge(target: any, source: any): any {
    const result = { ...target };
    
    for (const key in source) {
      if (source.hasOwnProperty(key)) {
        if (
          typeof source[key] === 'object' &&
          source[key] !== null &&
          !Array.isArray(source[key]) &&
          typeof target[key] === 'object' &&
          target[key] !== null &&
          !Array.isArray(target[key])
        ) {
          result[key] = this.deepMerge(target[key], source[key]);
        } else {
          result[key] = source[key];
        }
      }
    }
    
    return result;
  }
}

/**
 * Creates a new configuration manager instance
 * @param defaultConfig - Default configuration object
 * @returns New configManager instance
 */
export const createConfigManager = <T extends Record<string, any>>(
  defaultConfig: T
): configManager<T> => {
  return new configManager(defaultConfig);
};
