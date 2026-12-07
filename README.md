# ClearPath

**A focused workspace for planning and managing academic backlogs.** ClearPath helps students turn their academic details into a structured study plan, stay on top of study tasks, and get support while preparing for exams.

## What ClearPath offers

- Generate a personalized study plan from student and exam information.
- Save a study profile and track tasks in a persistent workspace.
- Recover a study schedule when plans change or sessions are missed.
- Ask an AI study tutor questions and create topic-based practice quizzes.
- Upload study PDFs, organize notes and flashcards, and review workspace progress.
- Manage an account and export or delete workspace data.

AI-generated explanations and practice questions are study aids. They are not official marking schemes or predictions of exam questions.

## Technology

- **Client:** React 19, Vite
- **API:** Node.js, Express 5
- **Database:** MongoDB with Mongoose
- **AI:** Google Gemini API
- **Deployment:** Render Blueprint (`render.yaml`)

## Run locally

### Requirements

- Node.js and npm
- MongoDB, either a local instance or a MongoDB Atlas connection
- A Gemini API key for AI-powered tutor and quiz features

### Install dependencies

From the repository root, install the API and client dependencies:

```bash
npm install
npm install --prefix ClearPath/server
npm install --prefix ClearPath/client
```

### Configure the API

Create `ClearPath/server/.env` using `ClearPath/server/.env.example` as a template:

```env
MONGO_URI=mongodb://127.0.0.1:27017/clearpath
AUTH_SECRET=replace-with-a-long-random-secret
GEMINI_API_KEY=your-gemini-api-key
```

`MONGO_URI` enables persistent database storage. Without it, the API starts without a database connection, and database-backed features will not be available. `GEMINI_API_KEY` is required for Gemini-powered features; keep it on the server and do not expose it in client-side variables.

### Start the app

In one terminal, start the API:

```bash
cd ClearPath/server
npm start
```

In another terminal, start the Vite development server:

```bash
cd ClearPath/client
npm run dev
```

Open the local URL printed by Vite. During development, Vite proxies `/api` requests to `http://localhost:5000`. The API health endpoint is available at `/api/health` on the API server.

## Available scripts

| Directory | Command | Purpose |
| --- | --- | --- |
| `ClearPath/client` | `npm run dev` | Start the client development server |
| `ClearPath/client` | `npm run build` | Build the client for deployment |
| `ClearPath/client` | `npm run preview` | Preview a production client build locally |
| `ClearPath/client` | `npm run lint` | Run Oxlint |
| `ClearPath/server` | `npm start` | Start the API server |
| `ClearPath/server` | `npm run seed` | Run the server seed script |

## Deployment on Render

The repository includes a Render Blueprint in `render.yaml` that provisions an API service and a static client. In Render, create a Blueprint from the repository and provide the requested `MONGO_URI` and `GEMINI_API_KEY` values. The Blueprint generates `AUTH_SECRET` and configures the client’s `VITE_API_BASE_URL` from the API service URL.

The API exposes `/api/health` as its health check. Configure secrets through Render’s environment settings; do not commit `.env` files or production credentials.

## Repository layout

```text
ClearPath/
├── ClearPath/
│   ├── client/       # React and Vite application
│   └── server/       # Express API, routes, models, and services
├── render.yaml       # Render Blueprint configuration
└── README.md
```

## API overview

The API is organized under these route prefixes:

- `/api/auth` — sign-up, login, and session verification
- `/api/plan` — study plan generation
- `/api/workspace` — study profile, tasks, tutor, quizzes, documents, notes, and flashcards
- `/api/health` — service and database connection status

## Security

Store database credentials, authentication secrets, and AI provider keys in environment variables. Use a unique, strong `AUTH_SECRET` in production. Never commit real secret values or put server credentials in `VITE_` variables, which are included in the client build.
