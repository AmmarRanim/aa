# Frontend Setup Instructions

## Prerequisites
- Node.js 18+ and npm installed
- Backend server running on http://localhost:8000

---

## Step-by-Step Frontend Setup Commands

### 1. Open a NEW Terminal
Keep your backend terminal running and open a new terminal window.

### 2. Navigate to Frontend Directory
```bash
cd cybersec_frontend
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Run Development Server
```bash
npm run dev
```

The frontend will start at: **http://localhost:3000**

---

## Quick Start (All Commands Together)

```bash
# Navigate to frontend
cd cybersec_frontend

# Install dependencies (first time only)
npm install

# Start development server
npm run dev
```

---

## Available Scripts

- **`npm run dev`** - Start development server (http://localhost:3000)
- **`npm run build`** - Build for production
- **`npm start`** - Start production server
- **`npm run lint`** - Run ESLint

---

## Testing the Frontend

1. Open your browser to: **http://localhost:3000**
2. You should see the cybersecurity dashboard
3. The frontend will connect to the backend API at http://localhost:8000

---

## Running Both Backend and Frontend

### Terminal 1 (Backend):
```bash
cd cybersec_backend
.\venv\Scripts\Activate.ps1  # or activate.bat
python manage.py runserver
```
**Backend runs at:** http://localhost:8000

### Terminal 2 (Frontend):
```bash
cd cybersec_frontend
npm run dev
```
**Frontend runs at:** http://localhost:3000

---

## Troubleshooting

### Port Already in Use
If port 3000 is already in use:
```bash
npm run dev -- -p 3001
```
This will run on http://localhost:3001 instead.

### Module Not Found Errors
```bash
# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Connection to Backend Failed
- Make sure backend is running on http://localhost:8000
- Check backend health: http://localhost:8000/api/v1/data/health/
- Check CORS settings in Django if you get CORS errors

### Node Version Issues
Check your Node.js version:
```bash
node --version
```
Should be 18.x or higher. Update if needed.

---

## Project Structure

```
cybersec_frontend/
├── app/              # Next.js app router pages
├── components/       # React components
├── hooks/           # Custom React hooks
├── lib/             # Utility functions & API clients
├── public/          # Static assets
├── styles/          # CSS/Tailwind styles
└── package.json     # Dependencies & scripts
```

---

## Development Workflow

1. ✅ Start backend server (Terminal 1)
2. ✅ Start frontend server (Terminal 2)
3. 🔄 Make changes to code
4. 🔄 Browser auto-refreshes
5. 🔄 Test features in browser

---

## API Integration

The frontend connects to these backend endpoints:

- `GET /api/v1/data/health/` - Health check
- `POST /api/v1/data/collect/` - Collect events
- `POST /api/v1/data/query/` - Query events
- `POST /api/v1/data/analyze/` - Analyze with LLM
- `GET /api/v1/data/stats/` - Get statistics

Check `lib/` directory for API client code.

---

## Next Steps

1. ✅ Install dependencies
2. ✅ Start development server
3. 🔄 Open http://localhost:3000
4. 🔄 Test dashboard features
5. 🔄 Connect to backend APIs

---

## Need Help?

- Check Next.js docs: https://nextjs.org/docs
- Check React docs: https://react.dev
- Review `cybersec_backend/INTEGRATED_PROJECT_GUIDE.md` for API details
