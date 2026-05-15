## Build and Run Commands To Run With Docker

```bash
docker build -t asr-evaluator_v2 -f Dockerfile.v2 .
docker run -p 7860:7860 asr-evaluator_v2
```

## To Run Without Docker:

1. Start database with docker compose

```bash
docker compose up -d
```

2. Build the frontend_v2

```bash
cd frontend_v2
npm run build
```

3. Run the fastapi server

```bash
cd backend
uvicorn app.main:app --reload
```
