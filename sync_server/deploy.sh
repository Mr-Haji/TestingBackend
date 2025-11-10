#!/bin/bash

# MongoDB to Supabase Sync Service Deployment Script

set -e

echo "🚀 Deploying MongoDB to Supabase Sync Service..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    print_error "package.json not found. Please run this script from the sync_server directory."
    exit 1
fi

# Check if .env file exists
if [ ! -f ".env" ]; then
    print_warning ".env file not found. Copying from .env.example..."
    if [ -f ".env.example" ]; then
        cp .env.example .env
        print_warning "Please edit .env file with your actual configuration before proceeding."
        exit 1
    else
        print_error ".env.example not found. Please create .env file manually."
        exit 1
    fi
fi

# Install dependencies
print_status "Installing dependencies..."
npm install

# Build TypeScript
print_status "Building TypeScript..."
npm run build

# Create logs directory
print_status "Creating logs directory..."
mkdir -p logs

# Test configuration
print_status "Testing configuration..."
if ! npm start health > /dev/null 2>&1; then
    print_warning "Health check failed. Please verify your configuration."
    print_warning "You can run 'npm start health' to see detailed error messages."
fi

# Run tests
print_status "Running tests..."
if command -v ts-node &> /dev/null; then
    npx ts-node src/test-sync.ts
else
    print_warning "ts-node not found. Skipping tests."
fi

# Set up systemd service (optional)
if command -v systemctl &> /dev/null; then
    print_status "Setting up systemd service..."
    
    cat > /tmp/supabase-sync.service << EOF
[Unit]
Description=MongoDB to Supabase Sync Service
After=network.target

[Service]
Type=simple
User=node
WorkingDirectory=$(pwd)
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF

    if [ "$EUID" -eq 0 ]; then
        mv /tmp/supabase-sync.service /etc/systemd/system/
        systemctl daemon-reload
        systemctl enable supabase-sync.service
        print_status "Systemd service created and enabled."
    else
        print_warning "Run as root to install systemd service:"
        print_warning "sudo mv /tmp/supabase-sync.service /etc/systemd/system/"
        print_warning "sudo systemctl daemon-reload"
        print_warning "sudo systemctl enable supabase-sync.service"
    fi
fi

print_status "Deployment completed!"
print_status ""
print_status "Next steps:"
print_status "1. Verify your .env configuration"
print_status "2. Create required tables in Supabase (see README.md)"
print_status "3. Test the sync: npm start"
print_status "4. Check health: npm start health"
print_status "5. The service will run automatically at 4 AM daily via cron"
print_status ""
print_status "For manual sync: npm start"
print_status "For specific collection: npm start sync users"
print_status "For monitoring: tail -f logs/combined.log"
