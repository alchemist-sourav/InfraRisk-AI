# Deployment Guide

## Quick Start (Docker)

```bash
git clone <repository-url>
cd InfraRisk-AI
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- Health check: http://localhost:8000/health

---

## Manual Deployment

### Backend (Render/Railway)

1. Set Python version: 3.13
2. Build command: `pip install -r requirements.txt`
3. Start command: `uvicorn app:app --host 0.0.0.0 --port $PORT`
4. Root directory: `backend/`
5. Environment variables:
   ```
   DATABASE_URL=postgresql://...
   CORS_ORIGINS=https://your-frontend.vercel.app
   MODEL_PATH=../models/risk_model.pkl
   ```

### Frontend (Vercel)

1. Framework: Next.js
2. Root directory: `frontend/`
3. Build command: `npm run build`
4. Output directory: `.next`
5. Environment variables:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.railway.app
   ```

### Database (Supabase)

1. Create PostgreSQL database
2. Get connection string
3. Set `DATABASE_URL` in backend env
4. Tables auto-create on first startup via `Base.metadata.create_all()`

---

## Environment Variables

| Variable | Service | Required | Description |
|----------|---------|----------|-------------|
| `DATABASE_URL` | Backend | Yes | SQLite/PostgreSQL connection |
| `CORS_ORIGINS` | Backend | Yes | Comma-separated allowed origins |
| `MODEL_PATH` | Backend | No | Path to risk model (default: ../models/) |
| `SECRET_KEY` | Backend | Prod | Session/token signing key |
| `PORT` | Backend | No | Server port (default: 8000) |
| `NEXT_PUBLIC_API_URL` | Frontend | Yes | Backend API base URL |

---

## Model Files

The ML model (`risk_model.pkl`) and metadata (`risk_model_meta.json`) must be accessible to the backend. Options:

1. **Include in Docker image** (current setup)
2. **Mount as volume** in docker-compose
3. **Upload to cloud storage** (S3/GCS) and download on startup
4. **Git LFS** for version control

---

## Health Checks

- `GET /health` — Backend status
- Backend Docker healthcheck included in docker-compose.yml
- Frontend health: Next.js built-in health endpoint at `/_next/`

---

## CI/CD

GitHub Actions workflow (`.github/workflows/ci.yml`) runs on every push:
- Python lint + format (ruff)
- Python tests (pytest)
- TypeScript check
- ESLint
- Production build
- Docker build validation

---

## Production Checklist

- [ ] Set `CORS_ORIGINS` to production frontend URL only
- [ ] Set `SECRET_KEY` to a random 32+ character string
- [ ] Use PostgreSQL instead of SQLite
- [ ] Enable HTTPS on both frontend and backend
- [ ] Set `NODE_ENV=production` on frontend
- [ ] Run `python -m ml.train` to train model with latest data
- [ ] Verify `/health` returns 200
- [ ] Test all API endpoints post-deploy
- [ ] Configure monitoring/alerting
- [ ] Set up database backups
