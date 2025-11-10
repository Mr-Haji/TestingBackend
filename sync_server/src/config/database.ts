import { MongoClient } from 'mongodb';
import { createClient } from '@supabase/supabase-js';
import { logger } from '../utils/logger';

export class DatabaseConnections {
  private static instance: DatabaseConnections;
  private mongoClient: MongoClient | null = null;
  private supabaseClient: any = null;

  private constructor() {}

  static getInstance(): DatabaseConnections {
    if (!DatabaseConnections.instance) {
      DatabaseConnections.instance = new DatabaseConnections();
    }
    return DatabaseConnections.instance;
  }

  async connectMongoDB(): Promise<MongoClient> {
    if (this.mongoClient) {
      return this.mongoClient;
    }

    const uri = process.env.MONGO_URI;
    if (!uri) {
      throw new Error('MONGO_URI environment variable not found');
    }

    try {
      this.mongoClient = new MongoClient(uri);
      await this.mongoClient.connect();
      logger.info('MongoDB connected successfully');
      return this.mongoClient;
    } catch (error) {
      logger.error('Failed to connect to MongoDB:', error);
      throw error;
    }
  }

  async connectSupabase() {
    if (this.supabaseClient) {
      return this.supabaseClient;
    }

    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !key) {
      throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables are required');
    }

    try {
      this.supabaseClient = createClient(url, key);
      logger.info('Supabase connected successfully');
      return this.supabaseClient;
    } catch (error) {
      logger.error('Failed to connect to Supabase:', error);
      throw error;
    }
  }

  async getMongoDatabase(dbName: string = 'livo') {
    const client = await this.connectMongoDB();
    return client.db(dbName);
  }

  async getSupabaseClient() {
    return await this.connectSupabase();
  }

  async closeConnections() {
    if (this.mongoClient) {
      await this.mongoClient.close();
      this.mongoClient = null;
      logger.info('MongoDB connection closed');
    }
  }

  async testConnections(): Promise<boolean> {
    try {
      // Test MongoDB
      const mongoDb = await this.getMongoDatabase();
      await mongoDb.admin().ping();
      logger.info('MongoDB connection test successful');

      // Test Supabase
      const supabase = await this.getSupabaseClient();
      const { data, error } = await supabase.from('cities').select('count').limit(1);
      if (error && error.code !== 'PGRST116') { // PGRST116 is "table not found" which is ok for initial setup
        throw error;
      }
      logger.info('Supabase connection test successful');

      return true;
    } catch (error) {
      logger.error('Connection test failed:', error);
      return false;
    }
  }
}

export const dbConnections = DatabaseConnections.getInstance();
