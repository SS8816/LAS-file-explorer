# Setup Guide - Well-Log Analysis System

This guide will help you set up and run the Well-Log Analysis System locally.

## Prerequisites

Before starting, ensure you have:

1. **Node.js 18+** and npm installed
2. **PostgreSQL 14+** installed and running
3. **AWS Account** with S3 access configured
4. **Anthropic API Key** for AI features
5. **Docker and Docker Compose** (optional, for containerized deployment)

## Quick Start with Docker (Recommended)

This is the fastest way to get the system running:

### 1. Clone and Configure

```bash
cd one-geo-testing
cp .env.example .env
```

### 2. Edit `.env` file

Add your credentials:

```env
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

### 3. Start all services

```bash
docker-compose up -d
```

This will:
- Start PostgreSQL database
- Run database migrations
- Start the backend API server
- Start the frontend development server

### 4. Access the application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001
- **Health Check**: http://localhost:3001/health

### 5. Stop services

```bash
docker-compose down
```

To remove all data:
```bash
docker-compose down -v
```

---

## Manual Setup (Without Docker)

If you prefer to run services manually:

### Step 1: Database Setup

#### Create PostgreSQL Database

```bash
# Using psql
psql -U postgres

# In psql console
CREATE DATABASE welllog_db;
CREATE USER welllog WITH PASSWORD 'welllog123';
GRANT ALL PRIVILEGES ON DATABASE welllog_db TO welllog;
\q
```

Or using createdb:
```bash
createdb welllog_db
```

### Step 2: Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
```

Edit `backend/.env`:
```env
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://welllog:welllog123@localhost:5432/welllog_db
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name
ANTHROPIC_API_KEY=sk-ant-your-key-here
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

#### Run Database Migrations

```bash
# Build TypeScript
npm run build

# Run migrations
npm run migrate
```

#### Start Backend Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

Backend will be available at: http://localhost:3001

### Step 3: Frontend Setup

Open a new terminal:

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
```

Edit `frontend/.env`:
```env
VITE_API_URL=http://localhost:3001/api
```

#### Start Frontend Server

```bash
npm run dev
```

Frontend will be available at: http://localhost:5173

---

## AWS S3 Setup

### 1. Create S3 Bucket

```bash
aws s3 mb s3://your-welllog-bucket-name --region us-east-1
```

### 2. Configure CORS (if accessing from browser)

Create a file `cors.json`:

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedOrigins": ["http://localhost:5173", "http://localhost:3000"],
    "ExposeHeaders": []
  }
]
```

Apply CORS configuration:

```bash
aws s3api put-bucket-cors --bucket your-welllog-bucket-name --cors-configuration file://cors.json
```

### 3. Create IAM User (if needed)

1. Go to AWS IAM Console
2. Create a new user with programmatic access
3. Attach policy: `AmazonS3FullAccess` (or create a custom policy for your bucket)
4. Save the Access Key ID and Secret Access Key

---

## Anthropic API Setup

1. Sign up at https://console.anthropic.com/
2. Create an API key
3. Add the key to your `.env` file as `ANTHROPIC_API_KEY`

---

## Testing the Installation

### 1. Check Backend Health

```bash
curl http://localhost:3001/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 123.456
}
```

### 2. Test Database Connection

```bash
psql -U welllog -d welllog_db -c "SELECT * FROM wells;"
```

### 3. Access Frontend

Open http://localhost:5173 in your browser.

---

## Using the Application

### 1. Upload a LAS File

1. Click "Upload New Well" or navigate to the Upload page
2. Select a .las file from your computer
3. Click "Upload and Process"
4. Wait for the processing to complete

### 2. View Well Data

1. After upload, you'll be redirected to the well detail page
2. Or click on any well from the home page

### 3. Visualize Data

- Select curves to display from the checkboxes
- Adjust the depth range using the input fields
- Use Plotly controls to zoom, pan, and interact with the chart

### 4. Get AI Interpretation

1. Go to the "AI Interpretation" tab
2. Select curves to analyze
3. Optionally adjust the depth range
4. Click "Generate AI Interpretation"
5. Wait for AI analysis (usually 10-30 seconds)

### 5. Use Chatbot

1. Go to the "Chatbot" tab
2. Type questions about your data
3. Examples:
   - "What's the average gas reading?"
   - "Show me anomalies in the data"
   - "Explain the trends in HC curves"

---

## Troubleshooting

### Database Connection Error

**Error**: `could not connect to server`

**Solution**:
```bash
# Check if PostgreSQL is running
pg_isready

# Start PostgreSQL (macOS)
brew services start postgresql

# Start PostgreSQL (Linux)
sudo systemctl start postgresql
```

### S3 Upload Error

**Error**: `Failed to upload file to S3`

**Solutions**:
1. Check AWS credentials in `.env`
2. Verify bucket exists: `aws s3 ls s3://your-bucket-name`
3. Check IAM permissions for the user
4. Verify AWS region matches your bucket region

### Anthropic API Error

**Error**: `Failed to generate AI interpretation`

**Solutions**:
1. Verify API key is correct
2. Check account has credits: https://console.anthropic.com/
3. Ensure API key has proper permissions

### Port Already in Use

**Error**: `Port 3001 is already in use`

**Solution**:
```bash
# Find process using port
lsof -i :3001

# Kill the process
kill -9 <PID>

# Or change port in backend/.env
PORT=3002
```

### Frontend Not Loading

**Solutions**:
1. Check if Vite dev server is running
2. Clear browser cache
3. Check console for errors (F12)
4. Verify backend is running and accessible

---

## Development Tips

### Backend Development

- Use `npm run dev` for auto-reload on changes
- Check logs in the terminal for debugging
- Use PostgreSQL GUI tools like pgAdmin or TablePlus

### Frontend Development

- Vite provides hot module replacement (HMR)
- Use React DevTools browser extension
- Check Network tab in browser DevTools for API calls

### Database Management

View data:
```bash
psql -U welllog -d welllog_db

# List tables
\dt

# View wells
SELECT id, name, company FROM wells;

# View curves for a well
SELECT name, unit FROM well_curves WHERE well_id = 'your-well-id';

# Check data count
SELECT COUNT(*) FROM well_data;
```

---

## Additional Resources

- LAS File Format: https://www.cwls.org/products/
- Plotly.js Documentation: https://plotly.com/javascript/
- React Query: https://tanstack.com/query/latest
- Anthropic API: https://docs.anthropic.com/

---

## Support

For issues or questions about this take-home assignment, please contact the repository owner or create an issue on GitHub.
