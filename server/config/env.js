/**
 * Environment Variable Validation and Configuration
 * Validates required environment variables on startup
 */

const logger = require('../utils/logger.js');

// Define environment variable requirements
const ENV_VARS = {
  // Required variables (will cause startup failure if missing)
  required: [],
  
  // Optional variables with defaults and warnings
  optional: [
    {
      name: 'PORT',
      default: 5000,
      description: 'Server port'
    },
    {
      name: 'NODE_ENV',
      default: 'development',
      description: 'Node environment'
    },
    {
      name: 'CLIENT_URL',
      default: 'http://localhost:5173',
      description: 'Frontend client URL for CORS'
    },
    {
      name: 'JWT_SECRET',
      default: 'default-secret-key-change-in-production',
      description: 'JWT signing secret',
      warnIfDefault: true
    },
    {
      name: 'JWT_EXPIRE',
      default: '7d',
      description: 'JWT expiration time'
    },
    {
      name: 'MONGODB_URI',
      default: '',
      description: 'MongoDB connection string (uses in-memory if not set)'
    },
    {
      name: 'OPENAI_API_KEY',
      default: '',
      description: 'OpenAI API key for AI features',
      warnIfMissing: true
    },
    {
      name: 'AI_MODEL',
      default: 'gpt-4',
      description: 'AI model to use'
    },
    {
      name: 'LOG_LEVEL',
      default: 'INFO',
      description: 'Logging level'
    },
    {
      name: 'RATE_LIMIT_MAX',
      default: 100,
      description: 'Maximum requests per rate limit window'
    },
    {
      name: 'RATE_LIMIT_WINDOW',
      default: 15,
      description: 'Rate limit window in minutes'
    }
  ]
};

/**
 * Validate and set environment variables
 * @returns {Object} Validation result with errors and warnings
 */
const validateEnv = () => {
  const errors = [];
  const warnings = [];
  const config = {};

  // Check required variables
  for (const varName of ENV_VARS.required) {
    if (!process.env[varName]) {
      errors.push(`Missing required environment variable: ${varName}`);
    } else {
      config[varName] = process.env[varName];
    }
  }

  // Check optional variables and apply defaults
  for (const varDef of ENV_VARS.optional) {
    const value = process.env[varDef.name];
    
    if (!value || value === '') {
      // Apply default
      config[varDef.name] = varDef.default;
      
      if (varDef.warnIfMissing) {
        warnings.push(
          `⚠️  ${varDef.name} is not set. ${varDef.description}. Some features may not work.`
        );
      }
    } else {
      config[varDef.name] = value;
      
      // Check if using default value that should be changed
      if (varDef.warnIfDefault && value === varDef.default) {
        warnings.push(
          `⚠️  ${varDef.name} is using default value. Please set a secure value in production!`
        );
      }
    }
  }

  return { errors, warnings, config };
};

/**
 * Initialize and validate environment
 * Logs warnings and throws on critical errors
 */
const initEnvironment = () => {
  console.log('\n🔧 Validating environment configuration...\n');
  
  const { errors, warnings, config } = validateEnv();

  // Log warnings
  for (const warning of warnings) {
    console.log(warning);
  }

  // Check for critical errors
  if (errors.length > 0) {
    console.error('\n❌ Environment validation failed:');
    for (const error of errors) {
      console.error(`   - ${error}`);
    }
    console.error('\nPlease set the required environment variables and try again.');
    console.error('See .env.example for reference.\n');
    process.exit(1);
  }

  // Log success
  console.log('\n✅ Environment configuration validated successfully');
  console.log(`   Mode: ${config.NODE_ENV}`);
  console.log(`   Port: ${config.PORT}`);
  console.log(`   Database: ${config.MONGODB_URI ? 'MongoDB' : 'In-Memory'}`);
  console.log(`   AI: ${config.OPENAI_API_KEY ? 'Enabled' : 'Disabled (no API key)'}`);
  console.log('');

  return config;
};

/**
 * Get configuration value
 * @param {string} key - Configuration key
 * @param {*} defaultValue - Default value if not set
 * @returns {*} Configuration value
 */
const getConfig = (key, defaultValue = undefined) => {
  return process.env[key] || defaultValue;
};

/**
 * Check if running in production
 * @returns {boolean}
 */
const isProduction = () => {
  return process.env.NODE_ENV === 'production';
};

/**
 * Check if running in development
 * @returns {boolean}
 */
const isDevelopment = () => {
  return process.env.NODE_ENV !== 'production';
};

module.exports = {
  validateEnv,
  initEnvironment,
  getConfig,
  isProduction,
  isDevelopment,
  ENV_VARS
};
