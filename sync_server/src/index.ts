import dotenv from 'dotenv';
import * as schedule from 'node-schedule';
import { SyncOrchestrator } from './services/sync-orchestrator';
import { dbConnections } from './config/database';
import { validateConfig } from './config/environment';
import { logger } from './utils/logger';
import RetryManager from './utils/retry';

// Load environment variables
dotenv.config();

class SyncService {
  private orchestrator: SyncOrchestrator;
  private isRunning: boolean = false;
  private cronJob: schedule.Job | null = null;

  constructor() {
    this.orchestrator = new SyncOrchestrator();
  }

  async initialize(): Promise<void> {
    try {
      logger.info('Initializing sync service...');
      
      // Validate configuration
      validateConfig();
      
      // Test database connections
      const connectionsHealthy = await dbConnections.testConnections();
      if (!connectionsHealthy) {
        throw new Error('Database connections failed');
      }
      
      // Initialize orchestrator
      await this.orchestrator.initialize();
      
      logger.info('Sync service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize sync service:', error);
      throw error;
    }
  }

  async runSync(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Sync is already running, skipping this execution');
      return;
    }

    this.isRunning = true;
    
    try {
      logger.info('Starting sync job...');
      
      const result = await RetryManager.withRetry(
        () => this.orchestrator.runFullSync(),
        'full_sync_job',
        { maxRetries: 2 } // Reduced retries for full sync
      );

      if (result.success) {
        logger.info('Sync job completed successfully', {
          totalCollections: result.totalCollections,
          successfulCollections: result.successfulCollections,
          duration: result.duration
        });
      } else {
        logger.error('Sync job completed with errors', {
          totalCollections: result.totalCollections,
          failedCollections: result.failedCollections,
          errors: result.errors
        });
      }
    } catch (error) {
      logger.error('Sync job failed:', error);
      throw error;
    } finally {
      this.isRunning = false;
    }
  }

  async runSingleCollection(collectionName: string): Promise<void> {
    try {
      logger.info(`Starting sync for collection: ${collectionName}`);
      
      const result = await RetryManager.withRetry(
        () => this.orchestrator.syncSingleCollection(collectionName),
        `sync_${collectionName}`,
        { maxRetries: 3 }
      );

      if (result.success) {
        logger.info(`Collection ${collectionName} synced successfully`, {
          recordsProcessed: result.recordsProcessed,
          recordsSynced: result.recordsSynced,
          duration: result.duration
        });
      } else {
        logger.error(`Collection ${collectionName} sync failed`, {
          errors: result.errors
        });
      }
    } catch (error) {
      logger.error(`Failed to sync collection ${collectionName}:`, error);
      throw error;
    }
  }

  async getHealthStatus(): Promise<any> {
    try {
      return await this.orchestrator.getHealthStatus();
    } catch (error) {
      logger.error('Failed to get health status:', error);
      return {
        status: 'unhealthy',
        error: String(error)
      };
    }
  }

  async shutdown(): Promise<void> {
    logger.info('Shutting down sync service...');
    await dbConnections.closeConnections();
    logger.info('Sync service shutdown complete');
  }
}

// Main execution
async function main() {
  const syncService = new SyncService();
  
  try {
    await syncService.initialize();
    
    // Check command line arguments
    const args = process.argv.slice(2);
    
    if (args.length === 0) {
      // Run full sync
      await syncService.runSync();
    } else if (args[0] === 'health') {
      // Health check
      const health = await syncService.getHealthStatus();
      console.log(JSON.stringify(health, null, 2));
    } else if (args[0] === 'sync' && args[1]) {
      // Sync specific collection
      await syncService.runSingleCollection(args[1]);
    } else {
      logger.error('Invalid arguments. Usage: npm start [health|sync <collection>]');
      process.exit(1);
    }
    
  } catch (error) {
    logger.error('Sync service failed:', error);
    process.exit(1);
  } finally {
    await syncService.shutdown();
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Received SIGINT, shutting down gracefully...');
  await dbConnections.closeConnections();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Received SIGTERM, shutting down gracefully...');
  await dbConnections.closeConnections();
  process.exit(0);
});

// Run if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    logger.error('Unhandled error:', error);
    process.exit(1);
  });
}

export { SyncService };
export default main;
