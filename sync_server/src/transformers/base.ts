import { logger } from '../utils/logger';

export interface TransformResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export abstract class BaseTransformer<TSource, TTarget> {
  abstract transform(source: TSource): TransformResult<TTarget>;

  protected flattenObject(obj: any, prefix: string = '', separator: string = '_'): Record<string, any> {
    const flattened: Record<string, any> = {};
    
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        const value = obj[key];
        const newKey = prefix ? `${prefix}${separator}${key}` : key;
        
        if (value === null || value === undefined) {
          flattened[newKey] = null;
        } else if (Array.isArray(value)) {
          // Store arrays as JSONB
          flattened[newKey] = JSON.stringify(value);
        } else if (typeof value === 'object' && !(value instanceof Date)) {
          // Recursively flatten nested objects
          Object.assign(flattened, this.flattenObject(value, newKey, separator));
        } else {
          flattened[newKey] = value;
        }
      }
    }
    
    return flattened;
  }

  protected convertTimestamp(timestamp: any): string | undefined {
    if (!timestamp) return undefined;

    try {
      if (timestamp instanceof Date) {
        return timestamp.toISOString();
      }
      if (typeof timestamp === 'string') {
        return new Date(timestamp).toISOString();
      }
      if (typeof timestamp === 'number') {
        return new Date(timestamp).toISOString();
      }
      return undefined;
    } catch (error) {
      logger.warn('Failed to convert timestamp:', { timestamp, error });
      return undefined;
    }
  }

  protected sanitizeForPostgres(value: any): any {
    if (value === null || value === undefined) {
      return null;
    }
    
    if (typeof value === 'string') {
      // Handle potential null strings
      if (value === 'null' || value === 'undefined') {
        return null;
      }
      return value;
    }
    
    if (typeof value === 'number') {
      // Handle NaN and Infinity
      if (isNaN(value) || !isFinite(value)) {
        return null;
      }
      return value;
    }
    
    if (typeof value === 'boolean') {
      return value;
    }
    
    if (Array.isArray(value) || typeof value === 'object') {
      return JSON.stringify(value);
    }
    
    return value;
  }

  protected extractNestedField(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => {
      return current && current[key] !== undefined ? current[key] : null;
    }, obj);
  }

  protected ensureRequiredField(value: any, fieldName: string, defaultValue: any = null): any {
    if (value === undefined || value === null) {
      // Handle specific required fields with appropriate defaults
      switch (fieldName) {
        case 'events':
        case 'timeline':
          return JSON.stringify([]);
        case 'active':
        case 'deleted':
        case 'transfer_back':
        case 'identity_verified':
        case 'is_main_user':
        case 'locked_items':
        case 'variable_products':
        case 'openable':
        case 'reserved':
        case 'needs_packaging':
          return false;
        case 'created_at':
          return new Date().toISOString();
        default:
          return defaultValue;
      }
    }
    return value;
  }

  public transformBatch(sources: TSource[]): TransformResult<TTarget[]> {
    const results: TTarget[] = [];
    const errors: string[] = [];

    for (const source of sources) {
      const result = this.transform(source);
      if (result.success && result.data) {
        results.push(result.data);
      } else {
        errors.push(result.error || 'Unknown transformation error');
      }
    }

    if (errors.length > 0) {
      logger.warn('Transformation errors occurred:', {
        errorCount: errors.length,
        totalCount: sources.length,
        errors: errors.slice(0, 5) // Log first 5 errors
      });
    }

    return {
      success: errors.length < sources.length, // Success if at least some transformed
      data: results,
      error: errors.length > 0 ? `${errors.length} transformation errors` : undefined
    };
  }
}
