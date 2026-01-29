#!/usr/bin/env node

/**
 * Environment Variable Validation Script
 * Validates required environment variables before build/deployment
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Validating environment configuration...\n');

// Define environment variable requirements
const envVars = {
  required: [],
  recommended: [
    { name: 'JWT_SECRET', message: 'JWT_SECRET should be set for production security' },
    { name: 'NODE_ENV', message: 'NODE_ENV should be set (development/production)' }
  ],
  optional: [
    { name: 'PORT', default: '5000' },
    { name: 'MONGODB_URI', message: 'Using in-memory storage (no MongoDB configured)' },
    { name: 'OPENAI_API_KEY', message: 'AI features will use mock responses' },
    { name: 'CLIENT_URL', default: 'http://localhost:5173' }
  ]
};

// Check if .env file exists
const envPath = path.join(__dirname, '..', 'server', '.env');
const envExamplePath = path.join(__dirname, '..', 'server', '.env.example');

let hasEnvFile = false;
if (fs.existsSync(envPath)) {
  hasEnvFile = true;
  // Load .env file
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim();
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  });
}

let errors = [];
let warnings = [];
let info = [];

// Check required variables
envVars.required.forEach(varDef => {
  const name = typeof varDef === 'string' ? varDef : varDef.name;
  if (!process.env[name]) {
    errors.push(`❌ Missing required: ${name}`);
  }
});

// Check recommended variables
envVars.recommended.forEach(varDef => {
  if (!process.env[varDef.name]) {
    warnings.push(`⚠️  ${varDef.message || `${varDef.name} is not set`}`);
  }
});

// Check optional variables
envVars.optional.forEach(varDef => {
  if (!process.env[varDef.name]) {
    if (varDef.default) {
      info.push(`ℹ️  ${varDef.name} not set, using default: ${varDef.default}`);
    } else if (varDef.message) {
      info.push(`ℹ️  ${varDef.message}`);
    }
  }
});

// Check for .env file
if (!hasEnvFile) {
  if (fs.existsSync(envExamplePath)) {
    warnings.push('⚠️  No .env file found. Copy server/.env.example to server/.env');
  } else {
    info.push('ℹ️  No .env file found. Using system environment variables.');
  }
}

// Check for production-specific requirements
if (process.env.NODE_ENV === 'production') {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    errors.push('❌ JWT_SECRET must be at least 32 characters in production');
  }
  if (process.env.JWT_SECRET === 'default-secret-key-change-in-production') {
    errors.push('❌ Change the default JWT_SECRET for production');
  }
}

// Output results
console.log('Environment Validation Results:');
console.log('================================\n');

if (info.length > 0) {
  info.forEach(msg => console.log(msg));
  console.log('');
}

if (warnings.length > 0) {
  warnings.forEach(msg => console.log(msg));
  console.log('');
}

if (errors.length > 0) {
  errors.forEach(msg => console.log(msg));
  console.log('');
  console.log('❌ Environment validation failed!');
  console.log('   Please fix the errors above before continuing.\n');
  process.exit(1);
}

console.log('✅ Environment validation passed!\n');

// Print summary
console.log('Configuration Summary:');
console.log('----------------------');
console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`  Port: ${process.env.PORT || '5000'}`);
console.log(`  Database: ${process.env.MONGODB_URI ? 'MongoDB' : 'In-Memory'}`);
console.log(`  AI Features: ${process.env.OPENAI_API_KEY ? 'Enabled' : 'Mock Mode'}`);
console.log('');

process.exit(0);
