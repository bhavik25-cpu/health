# Healthcare AI Application - Deployment Guide

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- (Optional) MongoDB instance for production
- (Optional) OpenAI API key for AI features

## Quick Start

### Development

```bash
# Install dependencies
npm install

# Start development servers
npm run dev
```

### Production Build

```bash
# Build for production
npm run build:prod

# Start production server
npm run start:prod
```

## Environment Configuration

### Required Steps

1. Copy the environment example file:
   ```bash
   cp server/.env.example server/.env
   ```

2. Edit `server/.env` and configure:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | 5000 | Server port |
| `NODE_ENV` | No | development | Environment mode |
| `JWT_SECRET` | **Yes*** | - | JWT signing secret |
| `MONGODB_URI` | No | - | MongoDB connection (uses in-memory if not set) |
| `OPENAI_API_KEY` | No | - | OpenAI API key for AI features |
| `CLIENT_URL` | No | http://localhost:5173 | Frontend URL for CORS |

*Required for production

### Security Notes

- **Never commit `.env` files** to version control
- Use strong, unique `JWT_SECRET` in production (32+ characters)
- Rotate secrets periodically
- Use environment-specific configurations

## Build Process

### Frontend Build

```bash
cd client
npm run build
```

Output: `client/dist/` directory

### Full Production Build

```bash
npm run build:prod
```

This will:
1. Validate environment variables
2. Build the React frontend
3. Prepare production bundle

## Deployment Options

### Option 1: Traditional Server

1. **Prepare server:**
   ```bash
   # Clone repository
   git clone <repo-url>
   cd healthcare-app
   
   # Install dependencies
   npm install --production
   
   # Build frontend
   cd client && npm run build && cd ..
   ```

2. **Configure environment:**
   ```bash
   cp server/.env.example server/.env
   # Edit .env with production values
   ```

3. **Start with PM2:**
   ```bash
   npm install -g pm2
   pm2 start server/server.js --name healthcare-api
   pm2 save
   ```

### Option 2: Docker

```dockerfile
# Dockerfile example
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .

RUN cd client && npm ci && npm run build

EXPOSE 5000
CMD ["node", "server/server.js"]
```

```bash
# Build and run
docker build -t healthcare-app .
docker run -p 5000:5000 --env-file server/.env healthcare-app
```

### Option 3: Platform as a Service (PaaS)

**Heroku:**
```bash
heroku create healthcare-app
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-secret
git push heroku main
```

**Railway/Render:**
- Connect GitHub repository
- Set environment variables in dashboard
- Deploy automatically on push

## Health Checks

The application provides health check endpoints:

| Endpoint | Purpose |
|----------|---------|
| `GET /health` | Basic health check |
| `GET /health/detailed` | Detailed system info |
| `GET /health/ready` | Readiness probe (Kubernetes) |
| `GET /health/live` | Liveness probe (Kubernetes) |

### Example Response

```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": "2h 30m 15s"
}
```

## Monitoring

### Recommended Tools

- **Logs:** PM2 logs, CloudWatch, or Datadog
- **Metrics:** Prometheus + Grafana
- **Uptime:** Pingdom, UptimeRobot
- **Errors:** Sentry, Rollbar

### Log Levels

Set `LOG_LEVEL` environment variable:
- `ERROR` - Only errors
- `WARN` - Warnings and errors
- `INFO` - General information (default)
- `DEBUG` - Detailed debugging

## Troubleshooting

### Common Issues

1. **Port already in use:**
   ```bash
   lsof -i :5000
   kill -9 <PID>
   ```

2. **MongoDB connection failed:**
   - Check `MONGODB_URI` format
   - Verify network access to MongoDB
   - App will fallback to in-memory storage

3. **AI features not working:**
   - Verify `OPENAI_API_KEY` is set
   - Check API key has sufficient credits

4. **CORS errors:**
   - Verify `CLIENT_URL` matches frontend URL
   - Check for trailing slashes

### Getting Help

1. Check server logs: `pm2 logs healthcare-api`
2. Check health endpoint: `curl http://localhost:5000/health`
3. Review environment: `pm2 env healthcare-api`

## Deployment Checklist

Before deploying to production:

- [ ] Set `NODE_ENV=production`
- [ ] Configure secure `JWT_SECRET`
- [ ] Set up MongoDB (or confirm in-memory is acceptable)
- [ ] Configure `OPENAI_API_KEY` if using AI features
- [ ] Set correct `CLIENT_URL` for CORS
- [ ] Enable HTTPS (via reverse proxy)
- [ ] Configure rate limiting appropriately
- [ ] Set up monitoring and alerting
- [ ] Test health endpoints
- [ ] Verify all features work correctly

## Rollback Procedure

If deployment fails:

1. **PM2:**
   ```bash
   pm2 stop healthcare-api
   git checkout <previous-commit>
   npm install
   pm2 restart healthcare-api
   ```

2. **Docker:**
   ```bash
   docker stop healthcare-app
   docker run -d <previous-image-tag>
   ```

---

For additional support, please refer to the README.md or open an issue on GitHub.
