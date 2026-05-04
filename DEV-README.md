# Single-Container Frontend + Backend Architecture

## Overview

This project uses a single Docker container to run both the React frontend (TanStack Start) and the Python FastAPI backend.

The important part is that the frontend is the public entry point. It serves the app on port 8000 and proxies `/api/*` requests to the backend, which runs internally on port 8001. That gives us one container, one public port, and no browser CORS problems.

## Why This Design

### Why a single container

- Hugging Face platform expects one container per app.

### Why not let FastAPI serve the frontend

That was the wrong fit for this codebase.

The frontend is not a plain static React app. It is TanStack Start, which produces a server-rendered Node app. It has a client bundle and a server bundle, and the server bundle needs Node to run. FastAPI can serve static files, but it should not try to act like the TanStack server.

FastAPI also had a path problem. The build output was being copied into `backend/dist`, but the FastAPI code was looking for `/app/dist`. That made the frontend mount fail, so `/` and `/live-record` returned FastAPI 404s instead of the React app.

### Why use the TanStack server

TanStack Start already gives us the correct runtime for the frontend.

It knows how to:

- serve the compiled client assets from `dist/client`
- render app routes from `dist/server/server.js`
- handle client-side navigation correctly

So the clean fix was to let TanStack Start do its job and keep FastAPI focused on the API only.

## What `frontend/server.mjs` does

This file is the key to the final setup.

It starts the TanStack server and also proxies API requests:

```javascript
const backendUrl = process.env.BACKEND_URL || "http://127.0.0.1:8001";
const backendOrigin = backendUrl;

app.all("/api/*", async (c) => {
  const targetUrl = new URL(c.req.url);
  const proxiedRequest = new Request(
    `${backendOrigin}${targetUrl.pathname}${targetUrl.search}`,
    c.req.raw,
  );

  return fetch(proxiedRequest);
});
```

### Why this matters

1. The browser only talks to `http://localhost:8000`.
2. React code can keep using `fetch('/api/v1/transcribe')`.
3. The frontend server forwards that request to the internal FastAPI service.
4. The browser never needs to know about port 8001.

That means no CORS setup, no hardcoded API host in the frontend, and no confusion about which service owns the public routes.

## Port layout

| Service                  | Port | Public? | Role                                   |
| ------------------------ | ---- | ------- | -------------------------------------- |
| Frontend TanStack server | 8000 | Yes     | Serves the UI and proxies API requests |
| FastAPI backend          | 8001 | No      | Handles transcription requests         |

The backend is internal only. The frontend server is what the browser sees.

## Dockerfile structure

The Dockerfile has two stages.

### Stage 1: build the frontend

The first stage uses Node on Alpine to install frontend dependencies and build the TanStack app.

This stage exists so we can copy only the compiled frontend output into the runtime image. We do not want the runtime container to depend on the entire frontend source tree.

### Stage 2: runtime

The runtime image also uses Node, but it includes Python so it can run both processes.

Why this was necessary:

- the frontend server is Node-based
- the backend is Python-based
- both need to run in the same container

The runtime image installs Python into the container, creates a Python virtual environment, installs backend dependencies there, and then starts both processes through a shell script.

## Why a virtual environment was used

Alpine’s Python packaging policy blocks direct global pip installs in the system Python. Creating a venv inside the image is the clean way around that.

This gives us:

- isolated backend dependencies
- a predictable `uvicorn` path
- no interference with the system Python install

## What `start.sh` does

The startup script launches both services:

1. It starts FastAPI with Uvicorn on `127.0.0.1:8001`.
2. It starts the TanStack server on `8000`.
3. It passes the backend URL to the frontend server so `/api/*` requests can be proxied.
4. It keeps both processes alive and shuts both down cleanly when the container stops.

That script is what makes the single-container approach actually work.

## Frontend to backend communication

The frontend code already uses a relative API path:

```ts
fetch("/api/v1/transcribe", {
  method: "POST",
  body: formData,
});
```

That is the right choice because it keeps the frontend independent of the backend host.

In production, the path is handled like this:

1. Browser sends request to `localhost:8000`.
2. TanStack server sees `/api/v1/transcribe`.
3. The proxy forwards it to `127.0.0.1:8001`.
4. FastAPI sends the transcription request to the external ASR service.
5. The response comes back through the same route.

## Why the root route now works

Before this fix, `http://localhost:8000/` returned FastAPI 404 because FastAPI was the wrong server to handle the frontend.

Now the public port belongs to the frontend server, so:

- `/` loads the TanStack app
- `/live-record` resolves correctly
- `/samples` resolves correctly
- `/api/v1/transcribe` is forwarded to FastAPI

That is the main reason this architecture is stable.

## Files involved

- `Dockerfile` builds the frontend, installs Python, and starts both services.
- `frontend/server.mjs` serves the frontend and proxies API requests.
- `backend/app/main.py` is API-only and no longer tries to serve the frontend.
- `start.sh` launches both processes inside the container.
- `.dockerignore` keeps the image small by excluding build and dependency folders.

## Environment variables

- `PORT` controls the public frontend server port.
- `BACKEND_PORT` controls the internal FastAPI port.
- `BACKEND_URL` tells the frontend server where to proxy API calls.
- `ASR_API_KEY` is the backend secret used for the Khaya ASR request.
- `VITE_ASR_API_KEY` is only a frontend build-time value and is separate from the backend secret.

## Build and Run Commands

```bash
docker build -t asr-evaluator .
docker run -p 8000:8000 asr-evaluator
```

## Summary

The final setup is:

- TanStack Start serves the frontend
- FastAPI serves the backend API
- `frontend/server.mjs` connects the two by proxying `/api/*`
- one Docker container runs both processes
- the browser only sees one origin, so there is no CORS pain

This is the correct fit for this repository because the frontend is a server-rendered Node app, not a static site, and the backend should stay focused on API work only.
