-- MongoDB to Supabase Sync Tables
-- Run this SQL in your TEST Supabase project

-- Create user role enum
CREATE TYPE user_role AS ENUM (
  'client', 
  'commercial', 
  'deliverer', 
  'followup', 
  'warehouse',
  'payman',
  'admin',
  'bot',
  'tenant'
);

-- Sync state tracking table
CREATE TABLE sync_state (
  collection_name TEXT PRIMARY KEY,
  last_sync_timestamp TIMESTAMPTZ NOT NULL,
  last_sync_id TEXT,
  total_synced INTEGER DEFAULT 0,
  last_error TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Users table (comprehensive mapping)
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  password_hash TEXT,
  phone TEXT UNIQUE,
  additional_phone TEXT,
  image TEXT,
  role user_role NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  deleted BOOLEAN DEFAULT FALSE,
  identity_verified BOOLEAN DEFAULT FALSE,
  government_id TEXT,
  government_image TEXT,
  is_main_user BOOLEAN DEFAULT FALSE,
  access_restrictions JSONB,
  team_options JSONB,
  created_at TIMESTAMPTZ,
  warehouse_id TEXT,
  events JSONB
);

-- Orders table (comprehensive mapping)
CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  created TIMESTAMPTZ,
  last_staff_message TIMESTAMPTZ,
  last_client_message TIMESTAMPTZ,
  updated TIMESTAMPTZ,
  awaiting_transfer TIMESTAMPTZ,
  requested TIMESTAMPTZ,
  variable_products BOOLEAN DEFAULT FALSE,
  openable BOOLEAN DEFAULT FALSE,
  deleted BOOLEAN DEFAULT FALSE,
  cost NUMERIC NOT NULL,
  status TEXT NOT NULL,
  reserved BOOLEAN DEFAULT FALSE,
  target_name TEXT,
  target_phone TEXT,
  target_city TEXT,
  target_address TEXT,
  client_id TEXT NOT NULL,
  client_brand_name TEXT,
  client_brand_image TEXT,
  client_user_id TEXT,
  client_user_name TEXT,
  client_user_phone TEXT,
  client_pack TEXT,
  client_upsell BOOLEAN DEFAULT FALSE,
  client_lock_items BOOLEAN DEFAULT FALSE,
  warehouse_id TEXT,
  warehouse_name TEXT,
  warehouse_city TEXT,
  api_version INTEGER,
  events JSONB,
  items JSONB,
  tracked_items JSONB,
  pinners JSONB,
  printers JSONB,
  tags JSONB,
  support_requests JSONB,
  locked_items BOOLEAN DEFAULT FALSE,
  timeline JSONB,
  __v INTEGER
);

-- Items table (comprehensive mapping)
CREATE TABLE items (
  id TEXT PRIMARY KEY,
  timeline JSONB,
  events JSONB,
  client_id TEXT,
  container_id TEXT,
  container_from_warehouse_id TEXT,
  container_from_warehouse_city TEXT,
  container_to_warehouse_id TEXT,
  container_to_warehouse_city TEXT,
  expected_warehouse_id TEXT,
  expected_warehouse_city TEXT,
  last_inventory_scan_timestamp TIMESTAMPTZ,
  last_inventory_scan_user_id TEXT,
  last_inventory_scan_user_name TEXT,
  locked_order_id TEXT,
  order_id TEXT,
  order_target_city TEXT,
  pickup_id TEXT,
  product_id TEXT,
  product_image TEXT,
  product_name TEXT,
  product_refr TEXT,
  purge_id TEXT,
  reserved_transfer_id TEXT,
  reserved_transfer_from_city TEXT,
  reserved_transfer_to_city TEXT,
  status TEXT,
  created_at TIMESTAMPTZ,
  entered_at TIMESTAMPTZ,
  transfer_id TEXT,
  transfer_from_city TEXT,
  transfer_to_city TEXT,
  warehouse_id TEXT,
  warehouse_city TEXT,
  warehouse_name TEXT,
  warehouse_main BOOLEAN,
  warehouse_user_id TEXT,
  warehouse_user_name TEXT,
  warehouse_user_phone TEXT,
  previous_status TEXT,
  previous_transfer_id TEXT,
  previous_transfer_from_city TEXT,
  previous_transfer_to_city TEXT,
  previous_warehouse_id TEXT,
  previous_warehouse_city TEXT,
  previous_warehouse_name TEXT,
  previous_warehouse_main BOOLEAN,
  previous_warehouse_user_id TEXT,
  previous_warehouse_user_name TEXT,
  previous_warehouse_user_phone TEXT
);

-- Products table
CREATE TABLE products (
  id TEXT PRIMARY KEY,
  deleted BOOLEAN DEFAULT FALSE,
  name TEXT,
  refr TEXT,
  sku TEXT,
  transfer_back BOOLEAN DEFAULT TRUE,
  client_id TEXT,
  client_bank_name TEXT,
  client_bank_number TEXT,
  client_brand_name TEXT,
  client_options_can_refer BOOLEAN,
  client_options_minimum_payout INTEGER,
  client_options_pack TEXT,
  client_options_priority TEXT,
  client_options_referral_rate INTEGER,
  client_user_id TEXT,
  client_user_name TEXT,
  client_user_phone TEXT,
  created_at TIMESTAMPTZ
);

-- Transfers table
CREATE TABLE transfers (
  id TEXT PRIMARY KEY,
  client_id TEXT,
  client_brand_name TEXT,
  client_pack TEXT,
  client_upsell TEXT,
  client_lock_items BOOLEAN DEFAULT FALSE,
  client_user_id TEXT,
  client_user_name TEXT,
  client_user_phone TEXT,
  from_city TEXT NOT NULL,
  to_city TEXT NOT NULL,
  from_warehouse_id TEXT,
  from_warehouse_name TEXT,
  from_warehouse_city TEXT,
  to_warehouse_id TEXT,
  to_warehouse_name TEXT,
  to_warehouse_city TEXT,
  container_id TEXT,
  container_from_warehouse_id TEXT,
  container_from_warehouse_city TEXT,
  container_to_warehouse_id TEXT,
  container_to_warehouse_city TEXT,
  created_by TEXT,
  status TEXT NOT NULL,
  integral BOOLEAN DEFAULT FALSE,
  locked_items BOOLEAN DEFAULT FALSE,
  tainted BOOLEAN DEFAULT FALSE,
  events JSONB,
  timeline JSONB,
  items JSONB,
  products JSONB,
  order_id TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  requested_at TIMESTAMPTZ,
  fulfilled_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  last_client_message_at TIMESTAMPTZ,
  last_staff_message_at TIMESTAMPTZ
);

-- Pickups table
CREATE TABLE pickups (
  id TEXT PRIMARY KEY,
  client JSONB,
  deleted BOOLEAN DEFAULT FALSE,
  deliverer JSONB,
  desired_date TIMESTAMPTZ,
  events JSONB,
  items JSONB,
  items_count INTEGER DEFAULT 0,
  needs_packaging BOOLEAN DEFAULT FALSE,
  packaging_type TEXT,
  previous_state JSONB,
  products JSONB,
  rating JSONB,
  status TEXT NOT NULL,
  support_requests JSONB,
  target JSONB,
  timeline JSONB,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  fulfilled_at TIMESTAMPTZ,
  last_client_message_at TIMESTAMPTZ,
  last_staff_message_at TIMESTAMPTZ,
  requested_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  type TEXT NOT NULL,
  warehouse JSONB
);

-- Containers table
CREATE TABLE containers (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  timeline JSONB,
  events JSONB,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  resolved_with_problems_at TIMESTAMPTZ,
  last_client_message_at TIMESTAMPTZ,
  last_staff_message_sent_at TIMESTAMPTZ,
  arrived_at TIMESTAMPTZ,
  from_warehouse_id TEXT NOT NULL,
  from_warehouse_name TEXT NOT NULL,
  from_warehouse_city TEXT NOT NULL,
  from_warehouse_main BOOLEAN DEFAULT FALSE,
  from_warehouse_working_cities JSONB,
  from_warehouse_bank_name TEXT,
  from_warehouse_bank_number TEXT,
  from_warehouse_user_id TEXT,
  from_warehouse_user_name TEXT,
  from_warehouse_user_phone TEXT,
  from_warehouse_option_orders BOOLEAN DEFAULT TRUE,
  from_warehouse_option_pickups BOOLEAN DEFAULT FALSE,
  from_warehouse_option_returns BOOLEAN DEFAULT FALSE,
  from_warehouse_option_transfer_in BOOLEAN DEFAULT FALSE,
  from_warehouse_option_transfer_out BOOLEAN DEFAULT FALSE,
  to_warehouse_id TEXT NOT NULL,
  to_warehouse_name TEXT NOT NULL,
  to_warehouse_city TEXT NOT NULL,
  to_warehouse_main BOOLEAN DEFAULT FALSE,
  to_warehouse_working_cities JSONB,
  to_warehouse_bank_name TEXT,
  to_warehouse_bank_number TEXT,
  to_warehouse_user_id TEXT,
  to_warehouse_user_name TEXT,
  to_warehouse_user_phone TEXT,
  to_warehouse_option_orders BOOLEAN DEFAULT TRUE,
  to_warehouse_option_pickups BOOLEAN DEFAULT FALSE,
  to_warehouse_option_returns BOOLEAN DEFAULT FALSE,
  to_warehouse_option_transfer_in BOOLEAN DEFAULT FALSE,
  to_warehouse_option_transfer_out BOOLEAN DEFAULT FALSE,
  transfers JSONB
);

-- Add indexes for performance
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_orders_created ON orders(created);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_client_id ON orders(client_id);
CREATE INDEX idx_items_created_at ON items(created_at);
CREATE INDEX idx_items_status ON items(status);
CREATE INDEX idx_items_warehouse_id ON items(warehouse_id);
CREATE INDEX idx_products_created_at ON products(created_at);
CREATE INDEX idx_products_client_id ON products(client_id);
CREATE INDEX idx_transfers_created_at ON transfers(created_at);
CREATE INDEX idx_transfers_status ON transfers(status);
CREATE INDEX idx_transfers_from_city ON transfers(from_city);
CREATE INDEX idx_transfers_to_city ON transfers(to_city);
CREATE INDEX idx_pickups_created_at ON pickups(created_at);
CREATE INDEX idx_pickups_status ON pickups(status);
CREATE INDEX idx_containers_created_at ON containers(created_at);
CREATE INDEX idx_containers_status ON containers(status);

-- Grant permissions (adjust as needed)
-- GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
-- GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

-- Add indexes for performance
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_orders_created ON orders(created);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_client_id ON orders(client_id);
CREATE INDEX idx_items_status ON items(status);
CREATE INDEX idx_items_warehouse_id ON items(warehouse_id);
CREATE INDEX idx_products_client_id ON products(client_id);

-- Grant permissions (adjust as needed)
-- GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
-- GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
