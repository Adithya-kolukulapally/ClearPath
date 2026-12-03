# ClearPath
ClearPath is an AI planning tool that tells students with backlogs exactly what to do next — the optimal clearing order based on prerequisites and exam clashes, upcoming deadlines to track, and which placements or scholarships their backlogs are currently blocking, all generated from their own academic data through one AI-driven analysis.

## Render deployment

Use the Render Blueprint in `render.yaml` to deploy both the API and the static client. In Render, create a Blueprint from this repository and provide `MONGO_URI` and `GEMINI_API_KEY` when prompted. Render generates `AUTH_SECRET` and wires the client's `VITE_API_BASE_URL` to the API service URL. Use the `clearpath-web` URL after both services finish deploying. The previous static-only setup cannot serve `/api/auth/login`.
