# Setup Instructions for Cybersecurity Backend Project

## Prerequisites
- Python 3.12+ installed
- Git Bash or PowerShell

---

## Step-by-Step Setup Commands

### 1. Create Virtual Environment
```bash
py -m venv venv
```

### 2. Activate Virtual Environment

**For PowerShell:**
```powershell
.\venv\Scripts\Activate.ps1
```

**For Git Bash / CMD:**
```bash
source venv/Scripts/activate
```
OR
```cmd
.\venv\Scripts\activate.bat
```

### 3. Upgrade pip
```bash
python -m pip install --upgrade pip
```

### 4. Install Requirements
```bash
cd cybersec_backend
pip install -r requirements.txt
```

### 5. Set Up Environment Variables
Create a `.env` file in the `cybersec_backend` directory with:
```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/cybersec_db

# OpenAI API Key (for LLM agent)
OPENAI_API_KEY=your_openai_api_key_here

# Django Settings
DEBUG=True
SECRET_KEY=your-secret-key-here
ALLOWED_HOSTS=localhost,127.0.0.1

# Supabase (if using)
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key
```

### 6. Run Database Migrations
```bash
python manage.py migrate
```

### 7. Create Superuser (Optional)
```bash
python manage.py createsuperuser
```

### 8. Run the Development Server
```bash
python manage.py runserver
```

The server will start at: **http://localhost:8000**

---

## Testing the API

### Health Check
```bash
curl http://localhost:8000/api/v1/data/health/
```

### Or open in browser:
```
http://localhost:8000/api/v1/data/health/
```

---

## Quick Start (All Commands Together)

```bash
# 1. Create and activate virtual environment
py -m venv venv
.\venv\Scripts\Activate.ps1  # PowerShell
# OR
source venv/Scripts/activate  # Git Bash

# 2. Install dependencies
python -m pip install --upgrade pip
cd cybersec_backend
pip install -r requirements.txt

# 3. Set up database
python manage.py migrate

# 4. Run server
python manage.py runserver
```

---

## Troubleshooting

### PowerShell Execution Policy Error
If you get an error activating the virtual environment in PowerShell:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Missing Python
If `py` command doesn't work, try:
```bash
python -m venv venv
```
or
```bash
python3 -m venv venv
```

### Database Connection Error
- Make sure PostgreSQL is installed and running
- Or use SQLite for development (Django default)
- Update DATABASE_URL in .env file

### Missing OpenAI API Key
- Get your API key from: https://platform.openai.com/api-keys
- Add it to the .env file

---

## Project Structure

```
cybersec_backend/
├── architecture/
│   ├── data_agent/           # Monitor B - Data Collection
│   ├── behavior_agent/       # Monitor A - Behavior Analysis
│   └── risk_decision_agent/  # Risk Decision Engine
├── config/                   # Django settings
├── manage.py                 # Django management script
└── requirements.txt          # Python dependencies
```

---

## Available API Endpoints

Once running, you can access:

- **Health Check**: `GET http://localhost:8000/api/v1/data/health/`
- **Collect Events**: `POST http://localhost:8000/api/v1/data/collect/`
- **Query Events**: `POST http://localhost:8000/api/v1/data/query/`
- **Analyze Events**: `POST http://localhost:8000/api/v1/data/analyze/`
- **Statistics**: `GET http://localhost:8000/api/v1/data/stats/`

See `cybersec_backend/INTEGRATED_PROJECT_GUIDE.md` for detailed API documentation.

---

## Running the Frontend

See **FRONTEND_SETUP.md** for detailed frontend instructions.

### Quick Frontend Setup (in a NEW terminal):
```bash
cd cybersec_frontend
npm install
npm run dev
```

Frontend will run at: **http://localhost:3000**

---

## Next Steps

1. ✅ Set up virtual environment
2. ✅ Install dependencies
3. ✅ Configure environment variables
4. ✅ Run migrations
5. ✅ Start development server (Terminal 1)
6. ✅ Start frontend server (Terminal 2)
7. 🔄 Test API endpoints
8. 🔄 Test dashboard at http://localhost:3000

---

## Need Help?

- Check `cybersec_backend/INTEGRATED_PROJECT_GUIDE.md` for detailed documentation
- Review Django logs in the terminal
- Check `cybersec_backend/architecture/data_agent/README.md` for agent-specific docs
