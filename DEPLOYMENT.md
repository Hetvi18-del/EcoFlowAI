# EcoFlow AI - Deployment Guide (IBM Cloud)
# ============================================

## Prerequisites
- IBM Cloud Account
- IBM Cloud CLI installed
- Docker (optional)
- Node.js 18+

## 1. IBM Cloud Code Engine Deployment

### Install IBM Cloud CLI
```bash
curl -fsSL https://clis.cloud.ibm.com/install/linux | sh
ibmcloud login --sso
ibmcloud target -r us-south -g Default
```

### Deploy Backend on IBM Cloud Code Engine
```bash
# Build and push to IBM Container Registry
ibmcloud cr login
docker build -t us.icr.io/ecoflow/api:latest ./backend
docker push us.icr.io/ecoflow/api:latest

# Create Code Engine project
ibmcloud ce project create --name ecoflow-ai

# Deploy backend
ibmcloud ce application create \
  --name ecoflow-api \
  --image us.icr.io/ecoflow/api:latest \
  --port 5000 \
  --cpu 1 --memory 4G \
  --min-scale 1 --max-scale 5 \
  --env MONGODB_URI=<your-mongodb-atlas-uri> \
  --env JWT_SECRET=<your-jwt-secret> \
  --env IBM_WATSONX_API_KEY=<your-api-key> \
  --env IBM_WATSONX_PROJECT_ID=<your-project-id> \
  --env NODE_ENV=production
```

### Deploy Frontend on IBM Cloud Static Web Apps
```bash
cd frontend
npm run build
# Deploy to IBM Cloud Object Storage + CDN
ibmcloud cos bucket-create --bucket ecoflow-frontend --region us-south
ibmcloud cos upload-part --bucket ecoflow-frontend --key index.html --part-number 1 --upload-id 1 dist/index.html
```

## 2. MongoDB Atlas Setup
1. Create cluster at mongodb.com/atlas
2. Set IP whitelist: 0.0.0.0/0 (or IBM Cloud IPs)
3. Create DB user
4. Copy connection string to MONGODB_URI env var

## 3. IBM watsonx.ai Setup
1. Go to cloud.ibm.com → Catalog → watsonx.ai
2. Create a watsonx.ai Studio instance
3. Create a project
4. Generate API key
5. Set IBM_WATSONX_API_KEY, IBM_WATSONX_PROJECT_ID, IBM_WATSONX_URL

## 4. Environment Variables Required
See backend/.env.example for all required variables.

## 5. Local Development Setup
```bash
# Clone and setup
git clone <repo-url>
cd ecoflow-ai

# Backend
cd backend
npm install
cp .env.example .env
# Edit .env with your credentials
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

## 6. API Documentation
Base URL: https://api.ecoflow.ai/api
- POST /api/auth/register
- POST /api/auth/login
- GET  /api/complaints
- POST /api/complaints
- GET  /api/analytics/dashboard
- POST /api/ai/chat
- POST /api/ai/classify-waste
- GET  /api/dustbins/nearby
- GET  /api/vehicles/live-locations
