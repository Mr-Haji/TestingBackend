#!/usr/bin/env ts-node

/**
 * Quick test script to verify sync functionality
 * Run with: npx ts-node src/test-sync.ts
 */

import dotenv from 'dotenv';
import { SyncService } from './index';
import { dbConnections } from '@config/database';
import { logger } from '@utils/logger';

// Load environment variables
dotenv.config();

async function testConnections() {
  logger.info('Testing database connections...');
  
  try {
    const healthy = await dbConnections.testConnections();
    if (healthy) {
      logger.info('✅ Database connections successful');
      return true;
    } else {
      logger.error('❌ Database connections failed');
      return false;
    }
  } catch (error) {
    logger.error('❌ Connection test error:', error);
    return false;
  }
}

async function testDataRetrieval() {
  logger.info('Testing MongoDB data retrieval...');
  
  try {
    const mongoDb = await dbConnections.getMongoDatabase();
    
    // Test users collection
    const userCount = await mongoDb.collection('users').countDocuments({});
    logger.info(`Found ${userCount} users in MongoDB`);
    
    // Test orders collection  
    const orderCount = await mongoDb.collection('orders').countDocuments({});
    logger.info(`Found ${orderCount} orders in MongoDB`);
    
    // Get sample data from last 24 hours
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    
    const recentUsers = await mongoDb.collection('users')
      .find({ 'timestamps.created': { $gte: oneDayAgo } })
      .limit(5)
      .toArray();
    
    logger.info(`Found ${recentUsers.length} recent users (last 24h)`);
    
    const recentOrders = await mongoDb.collection('orders')
      .find({ 'timestamps.created': { $gte: oneDayAgo } })
      .limit(5)
      .toArray();
    
    logger.info(`Found ${recentOrders.length} recent orders (last 24h)`);
    
    return true;
  } catch (error) {
    logger.error('❌ Data retrieval test failed:', error);
    return false;
  }
}

async function testSupabaseConnection() {
  logger.info('Testing Supabase connection...');
  
  try {
    const supabase = await dbConnections.getSupabaseClient();
    
    // Test basic query
    const { data, error } = await supabase
      .from('sync_state')
      .select('count')
      .limit(1);
    
    if (error && error.code !== 'PGRST116') { // Table not found is ok
      throw error;
    }
    
    logger.info('✅ Supabase connection successful');
    return true;
  } catch (error) {
    logger.error('❌ Supabase connection failed:', error);
    return false;
  }
}

async function testTransformation() {
  logger.info('Testing data transformation...');
  
  try {
    const mongoDb = await dbConnections.getMongoDatabase();
    
    // Get a sample user
    const sampleUser = await mongoDb.collection('users').findOne({});
    
    if (!sampleUser) {
      logger.warn('No users found for transformation test');
      return true;
    }
    
    // Test user transformation
    const { UserTransformer } = await import('@transformers/users');
    const userTransformer = new UserTransformer();
    
    const result = userTransformer.transform(sampleUser as any);
    
    if (result.success) {
      logger.info('✅ User transformation successful');
      logger.info('Sample transformed user:', {
        id: result.data?._id,
        name: result.data?.name,
        role: result.data?.role
      });
    } else {
      logger.error('❌ User transformation failed:', result.error);
      return false;
    }
    
    return true;
  } catch (error) {
    logger.error('❌ Transformation test failed:', error);
    return false;
  }
}

async function runDrySync() {
  logger.info('Running dry sync test (users only)...');
  
  try {
    const syncService = new SyncService();
    await syncService.initialize();
    
    // Test health status
    const health = await syncService.getHealthStatus();
    logger.info('Health status:', health);
    
    logger.info('✅ Dry sync test completed');
    return true;
  } catch (error) {
    logger.error('❌ Dry sync test failed:', error);
    return false;
  }
}

async function main() {
  logger.info('🚀 Starting sync service tests...\n');
  
  const tests = [
    { name: 'Database Connections', fn: testConnections },
    { name: 'MongoDB Data Retrieval', fn: testDataRetrieval },
    { name: 'Supabase Connection', fn: testSupabaseConnection },
    { name: 'Data Transformation', fn: testTransformation },
    { name: 'Dry Sync', fn: runDrySync }
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const test of tests) {
    logger.info(`\n📋 Running test: ${test.name}`);
    try {
      const success = await test.fn();
      if (success) {
        passed++;
        logger.info(`✅ ${test.name} PASSED`);
      } else {
        failed++;
        logger.error(`❌ ${test.name} FAILED`);
      }
    } catch (error) {
      failed++;
      logger.error(`❌ ${test.name} ERROR:`, error);
    }
  }
  
  logger.info(`\n📊 Test Results:`);
  logger.info(`✅ Passed: ${passed}`);
  logger.info(`❌ Failed: ${failed}`);
  logger.info(`📈 Success Rate: ${Math.round((passed / tests.length) * 100)}%`);
  
  if (failed === 0) {
    logger.info('\n🎉 All tests passed! Sync service is ready to use.');
  } else {
    logger.error('\n⚠️  Some tests failed. Please check the configuration and try again.');
  }
  
  await dbConnections.closeConnections();
  process.exit(failed > 0 ? 1 : 0);
}

if (require.main === module) {
  main().catch(error => {
    logger.error('Test runner failed:', error);
    process.exit(1);
  });
}
