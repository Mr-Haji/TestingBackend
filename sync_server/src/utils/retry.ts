import { logger } from './logger';
import { config } from '../config/environment';

export interface RetryOptions {
  maxRetries?: number;
  delayMs?: number;
  backoffMultiplier?: number;
  maxDelayMs?: number;
}

export class RetryManager {
  private static defaultOptions: RetryOptions = {
    maxRetries: config.maxRetries,
    delayMs: config.retryDelayMs,
    backoffMultiplier: 2,
    maxDelayMs: 30000 // 30 seconds max
  };

  static async withRetry<T>(
    operation: () => Promise<T>,
    operationName: string,
    options: RetryOptions = {}
  ): Promise<T> {
    const opts = { ...this.defaultOptions, ...options };
    let lastError: Error;
    let currentDelay = opts.delayMs!;

    for (let attempt = 1; attempt <= opts.maxRetries! + 1; attempt++) {
      try {
        const result = await operation();
        
        if (attempt > 1) {
          logger.info(`Operation ${operationName} succeeded on attempt ${attempt}`);
        }
        
        return result;
      } catch (error) {
        lastError = error as Error;
        
        if (attempt <= opts.maxRetries!) {
          logger.warn(`Operation ${operationName} failed on attempt ${attempt}`, {
            error: String(error),
            nextRetryIn: currentDelay,
            attemptsRemaining: opts.maxRetries! - attempt + 1
          });

          await this.delay(currentDelay);
          
          // Exponential backoff with max delay
          currentDelay = Math.min(
            currentDelay * opts.backoffMultiplier!,
            opts.maxDelayMs!
          );
        } else {
          logger.error(`Operation ${operationName} failed after ${opts.maxRetries! + 1} attempts`, {
            error: String(error)
          });
        }
      }
    }

    throw lastError!;
  }

  static async withCircuitBreaker<T>(
    operation: () => Promise<T>,
    operationName: string,
    failureThreshold: number = 5,
    resetTimeoutMs: number = 60000
  ): Promise<T> {
    // Simple circuit breaker implementation
    // In production, you might want to use a more sophisticated library
    
    const circuitKey = `circuit_${operationName}`;
    const now = Date.now();
    
    // Check if circuit is open
    const circuitState = this.getCircuitState(circuitKey);
    
    if (circuitState.isOpen && (now - circuitState.lastFailureTime) < resetTimeoutMs) {
      throw new Error(`Circuit breaker is open for ${operationName}. Try again later.`);
    }

    try {
      const result = await operation();
      
      // Reset circuit on success
      this.resetCircuit(circuitKey);
      
      return result;
    } catch (error) {
      // Record failure
      this.recordFailure(circuitKey, failureThreshold);
      throw error;
    }
  }

  private static circuitStates = new Map<string, {
    failureCount: number;
    lastFailureTime: number;
    isOpen: boolean;
  }>();

  private static getCircuitState(key: string) {
    return this.circuitStates.get(key) || {
      failureCount: 0,
      lastFailureTime: 0,
      isOpen: false
    };
  }

  private static recordFailure(key: string, threshold: number) {
    const state = this.getCircuitState(key);
    state.failureCount++;
    state.lastFailureTime = Date.now();
    state.isOpen = state.failureCount >= threshold;
    
    this.circuitStates.set(key, state);
    
    if (state.isOpen) {
      logger.warn(`Circuit breaker opened for ${key}`, {
        failureCount: state.failureCount,
        threshold
      });
    }
  }

  private static resetCircuit(key: string) {
    const state = this.getCircuitState(key);
    if (state.failureCount > 0 || state.isOpen) {
      logger.info(`Circuit breaker reset for ${key}`);
    }
    
    this.circuitStates.set(key, {
      failureCount: 0,
      lastFailureTime: 0,
      isOpen: false
    });
  }

  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default RetryManager;
