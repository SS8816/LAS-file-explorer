# Well Log Analysis Application

A full-stack web application for analyzing and visualizing well-log data from LAS (Log ASCII Standard) files. Features AI-powered interpretation, anomaly detection, and interactive data visualization.

## Features

- LAS file upload and parsing (supports LAS 1.2, 2.0, 3.0 formats)
- Interactive well-log visualization with multi-axis plotting
- Real-time curve statistics and anomaly detection
- AI-powered interpretation using Claude/OpenAI/Gemini
- Interactive chatbot for well data analysis
- Paginated data table with CSV export
- Server-side statistics caching for performance
- Support for large datasets (10,000+ data points)

## Technology Stack

### Backend
- Python 3.11
- FastAPI (REST API framework)
- PostgreSQL (database)
- SQLAlchemy (ORM)
- NumPy/Pandas/SciPy (statistical analysis)
- lasio (LAS file parsing)
- boto3 (AWS S3 integration)

### Frontend
- React 18 with TypeScript
- Vite (build tool)
- TanStack Query (data fetching)
- Plotly.js (interactive charts)
- Tailwind CSS (styling)

## Prerequisites

Before running this application locally, ensure you have the following installed:

- Python 3.11 or higher
- Node.js 18 or higher
- PostgreSQL 14 or higher
- AWS account (for S3 file storage)
- Claude API key or OpenAI API key or Gemini API key

## Local Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd one-geo-testing
```

### 2. Backend Setup

#### Create Python Virtual Environment

```bash
cd backend-python
python -m venv venv

# On Linux/Mac:
source venv/bin/activate

# On Windows:
venv\Scripts\activate
```

#### Install Python Dependencies

```bash
pip install -r requirements.txt
```

#### Configure Environment Variables

Create a `.env` file in the `backend-python` directory:

```bash
# Database Configuration
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/welldb

# AWS S3 Configuration
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=us-east-1
S3_BUCKET_NAME=your-bucket-name

# AI Provider Configuration (choose one: anthropic, openai, gemini)
AI_PROVIDER=anthropic

# For Anthropic Claude:
ANTHROPIC_API_KEY=your_claude_api_key

# For OpenAI:
OPENAI_API_KEY=your_openai_api_key

# For Google Gemini:
GEMINI_API_KEY=your_gemini_api_key

# Application Configuration
ENVIRONMENT=development
DEBUG=True
```

#### Setup PostgreSQL Database

```bash
# Create database
createdb welldb

# Or using psql:
psql -U postgres
CREATE DATABASE welldb;
\q
```

#### Run Database Migrations

The application will automatically create tables on first run. Database tables are created via SQLAlchemy models.

#### Start Backend Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The backend API will be available at: http://localhost:8000

API documentation available at: http://localhost:8000/docs

### 3. Frontend Setup

Open a new terminal window.

#### Install Node Dependencies

```bash
cd frontend
npm install
```

#### Configure Environment Variables

Create a `.env` file in the `frontend` directory:

```bash
VITE_API_URL=http://localhost:8000/api
```

#### Start Frontend Development Server

```bash
npm run dev
```

The frontend will be available at: http://localhost:5173

### 4. Verify Installation

1. Open your browser and navigate to http://localhost:5173
2. You should see the application landing page
3. Try uploading a LAS file to verify the complete workflow

## Project Structure

```
one-geo-testing/
├── backend-python/
│   ├── app/
│   │   ├── models/          # SQLAlchemy database models
│   │   ├── routers/         # FastAPI route handlers
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── services/        # Business logic services
│   │   ├── config.py        # Application configuration
│   │   ├── database.py      # Database connection
│   │   └── main.py          # FastAPI application entry point
│   ├── requirements.txt     # Python dependencies
│   └── .env                 # Environment variables (create this)
│
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Page components
│   │   ├── services/        # API client services
│   │   ├── types/           # TypeScript type definitions
│   │   ├── App.tsx          # Main React component
│   │   └── main.tsx         # React entry point
│   ├── package.json         # Node dependencies
│   └── .env                 # Environment variables (create this)
│
└── README.md                # This file
```

## Usage Guide

### Uploading LAS Files

1. Click the "Upload LAS File" button on the home page
2. Select a valid .las file from your computer
3. The system will parse the file, extract metadata, and calculate statistics
4. Processing may take 10-30 seconds for large files (10,000+ data points)

### Viewing Well Data

After upload, click on a well card to view details. Use the tabs to navigate between different features:

- **Visualization**: Interactive charts with curve selection
- **AI Interpretation**: Generate AI analysis of selected curves
- **Chatbot**: Ask questions about the well data
- **Data Table**: Browse paginated raw data with anomaly highlighting

### Visualization Features

- Select multiple curves for visualization (up to 10 recommended)
- Toggle between single-axis and multi-axis chart modes
- Adjust depth range to focus on specific intervals
- Search curves by name (useful for files with 100+ curves)
- View real-time statistics and anomaly detection
- Export chart as PNG image

### Data Table Features

- Paginated view (100 rows per page)
- All curves visible by default (toggle column visibility as needed)
- Sort by any column (depth or curve values)
- Jump to specific depth ranges
- Export current page to CSV
- Anomalies highlighted in red background

### AI Features

**AI Interpretation:**
- Select curves and depth range to analyze
- Include statistics and anomaly detection in analysis
- Generate geological interpretations

**Chatbot:**
- Ask questions about well data using natural language
- Example questions:
  - "What's the average TOTAL_GAS value between 8700-8800 feet?"
  - "Show me anomalies in HC1 readings"
  - "Explain the trend in CO2 levels"
- Conversation history maintained during session

## API Endpoints

### Wells
- `POST /api/wells/upload` - Upload and process LAS file
- `GET /api/wells` - List all wells
- `GET /api/wells/{well_id}` - Get well details
- `DELETE /api/wells/{well_id}` - Delete well

### Data
- `GET /api/wells/{well_id}/data` - Get well data with filtering
- `GET /api/wells/{well_id}/curves/statistics` - Get cached curve statistics

### AI
- `POST /api/wells/{well_id}/interpret` - Generate AI interpretation
- `POST /api/wells/{well_id}/chat` - Chat with AI about well data

### Analytics
- `GET /api/wells/{well_id}/statistics` - Calculate statistics on-demand
- `GET /api/wells/{well_id}/anomalies` - Detect anomalies in curves

Full API documentation available at http://localhost:8000/docs when backend is running.

## Troubleshooting

### Database Connection Issues

If you see database connection errors:

```bash
# Verify PostgreSQL is running
sudo service postgresql status  # Linux
brew services list              # Mac

# Check database exists
psql -U postgres -c "\l" | grep welldb
```

### Port Already in Use

If port 8000 or 5173 is already in use:

```bash
# Backend - change port in startup command:
uvicorn app.main:app --reload --port 8001

# Frontend - Vite will auto-increment to next available port (5174, 5175, etc.)
```

### AWS S3 Upload Failures

Verify your AWS credentials:

```bash
aws configure list
aws s3 ls s3://your-bucket-name
```

Ensure your IAM user has the following permissions:
- `s3:PutObject`
- `s3:GetObject`
- `s3:DeleteObject`

### Missing Python Packages

If you encounter import errors:

```bash
pip install --upgrade -r requirements.txt
```

### Frontend Build Errors

Clear node_modules and reinstall:

```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

## Performance Notes

- Statistics are pre-calculated during upload and cached in the database
- Large LAS files (50,000+ data points) may take 30-60 seconds to process on upload
- After initial processing, all subsequent operations are fast (< 1 second)
- Pagination is server-side, so data tables remain fast even with large datasets
- Chart rendering is optimized using Plotly's efficient rendering

## Data Format Notes

### LAS File Requirements

- Must be valid LAS format (version 1.2, 2.0, or 3.0)
- First curve should be depth (standard LAS convention)
- Null values represented as -9999.0 (or as specified in NULL parameter)
- Files should have .las extension

### Null Value Handling

Null values (-9999.0 by default) are:
- Stored in the database as-is for data integrity
- **Automatically excluded** from all statistical calculations (mean, std, min, max, median, q1, q3)
- **Automatically excluded** from anomaly detection (Z-score and IQR methods)
- Displayed as "-" in the data table

This ensures accurate statistics without null value contamination. The filtering happens in `backend-python/app/services/statistics_service.py` at lines 59, 108, 156, 244-245, and 278.

### LAS Format Flexibility

The application uses the `lasio` library (industry standard for LAS parsing), which handles:
- Different LAS versions (1.2, 2.0, 3.0)
- Various section formats and ordering
- Missing or optional fields
- Different curve naming conventions
- Varying metadata structures

**Important Note:** The parser assumes the first curve is the depth curve (standard LAS convention). If your LAS file has a non-standard structure where depth is not the first curve, the parser may fail.

## License

MIT License

## Support

For issues, questions, or feature requests, please contact shubham882005singh@gmail.com
