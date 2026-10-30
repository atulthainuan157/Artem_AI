# Artem AI

Artem AI is a full-stack interview-preparation platform for software developers. It combines structured practice, coding problems, AI-powered interviews, resume analysis, progress tracking, and personalized preparation roadmaps in one application.

## Features

- **Dashboard** - View preparation activity, goals, readiness, and recent work.
- **Practice** - Practice technical and behavioral interview questions.
- **AI Interview** - Run AI-assisted interview sessions and receive feedback.
- **Coding** - Work through coding problems in a Monaco-based editor.
- **Question Bank** - Search and filter questions by subject and difficulty, including subjects such as Computer Networks, DBMS, OOP, C++, Python, DSA, and system design.
- **Resume Analyzer** - Upload a resume and get AI-assisted analysis.
- **Progress tracking** - Monitor interview history, scores, goals, and improvement over time.
- **Roadmap** - Follow a preparation plan tailored to interview readiness.
- **Authentication** - Register, log in, verify email, reset passwords, and manage profiles.
- **Responsive interface** - Light and dark themes with a responsive application shell.

## Technology stack

### Frontend

- React 18
- TypeScript
- Vite
- React Router
- TanStack Query
- Zustand
- Tailwind CSS
- Framer Motion
- Monaco Editor
- Recharts

### Backend

- Node.js
- Express
- TypeScript
- MongoDB with Mongoose
- JWT authentication with HTTP-only cookies
- Zod validation
- Multer file uploads
- Helmet, CORS, and rate limiting
- OpenAI, Groq, or Gemini integrations
- Nodemailer for email
- PDF parsing for resume analysis

## Repository structure

```text
Artem-AI/
├── Client/                 # React/Vite frontend
│   ├── public/             # Static assets
│   └── src/
│       ├── components/     # Shared UI and layout components
│       ├── lib/            # API client and shared utilities
│       ├── pages/          # Application and authentication pages
│       ├── stores/         # Zustand stores
│       └── App.tsx         # Routing and route protection
├── Server/                 # Express/TypeScript backend
│   ├── src/
│   │   ├── config/         # Environment and database configuration
│   │   ├── middleware/     # Authentication, uploads, and error handling
│   │   ├── models/         # Mongoose models
│   │   ├── routes/         # REST API routes
│   │   ├── services/       # AI and other application services
│   │   ├── app.ts          # Express application setup
│   │   ├── seed.ts         # Database seed script
│   │   └── server.ts       # Server entry point
│   ├── uploads/            # Local uploaded files during development
│   └── .env.example        # Backend environment template
└── README.md
```

## Prerequisites

Install the following before starting development:

- Node.js 18 or newer
- npm
- MongoDB 6 or newer, either:
  - a local MongoDB server, or
  - a MongoDB Atlas connection string
- An API key for at least one configured AI provider if using AI features

Optional services:

- SMTP credentials for email verification and password reset emails
- Cloudinary credentials for remote file storage
- A code-execution service if the coding execution workflow is enabled

## Installation

Clone the repository and install dependencies for both applications:

```bash
git clone <repository-url>
cd Artem-AI

cd Server
npm install

cd ../Client
npm install
```

## Environment configuration

### Backend

Copy the example environment file:

```bash
cd Server
copy .env.example .env
```

On macOS or Linux, use:

```bash
cp .env.example .env
```

At minimum, configure the database and JWT secret:

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

MONGODB_URI=mongodb://localhost:27017/artem
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRY=7d
```

Configure one or more AI providers for AI interview and resume-analysis features:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=
GROQ_API_KEY=
GEMINI_API_KEY=
```

The complete list of supported backend variables is available in [`Server/.env.example`](./Server/.env.example).

### Frontend

The frontend uses Vite's development proxy to forward `/api` and `/uploads` requests to `http://localhost:5000`. No frontend environment file is required for the default local setup.

If the backend runs on another host or port, update the proxy target in [`Client/vite.config.ts`](./Client/vite.config.ts) and update `FRONTEND_URL` on the backend.

## Running locally

Start the backend in one terminal:

```bash
cd Server
npm run dev
```

Start the frontend in another terminal:

```bash
cd Client
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in a browser.

The backend health endpoint is available at [http://localhost:5000/api/health](http://localhost:5000/api/health).

## Database seeding

After configuring `MONGODB_URI`, seed the database with the backend seed script:

```bash
cd Server
npm run seed
```

Run the seed script only against a development database. Review [`Server/src/seed.ts`](./Server/src/seed.ts) before using it in any shared environment.

## Available scripts

### Client scripts

Run these commands from `Client/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run test` | Run frontend tests with Vitest |
| `npm run lint` | Run ESLint |

### Server scripts

Run these commands from `Server/`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the API with `tsx` watch mode |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Start the compiled API |
| `npm run seed` | Seed the development database |
| `npm run test` | Run backend tests with Vitest |
| `npm run lint` | Run ESLint for backend source files |

## API overview

The backend serves REST endpoints under `/api`:

| Prefix | Responsibility |
| --- | --- |
| `/api/auth` | Registration, login, logout, email verification, and password reset |
| `/api/users` | User profile and account operations |
| `/api/interviews` | Interview sessions and AI interview workflows |
| `/api/resumes` | Resume upload, parsing, and analysis |
| `/api/questions` | Interview question-bank data |
| `/api/problems` | Coding problems and coding workflows |
| `/api/progress` | Progress, activity, goals, and readiness data |
| `/api/health` | Server health check |

Most application routes require an authenticated session. Authentication is handled by the backend and persisted through cookies.

## Production build

Build the frontend:

```bash
cd Client
npm run build
```

Build the backend:

```bash
cd Server
npm run build
```

Start the compiled backend:

```bash
cd Server
npm start
```

For production deployment:

1. Use a managed MongoDB instance or a secured MongoDB deployment.
2. Set `NODE_ENV=production`.
3. Use a strong, unique `JWT_SECRET`.
4. Set `FRONTEND_URL` to the deployed frontend origin.
5. Configure the AI provider, email, and storage credentials required by enabled features.
6. Do not commit `.env`, API keys, uploaded files, or other secrets.
7. Configure HTTPS and secure cookie settings at the hosting or reverse-proxy layer.

## Testing and verification

Run frontend tests:

```bash
cd Client
npm test
```

Run backend tests:

```bash
cd Server
npm test
```

Run the TypeScript production builds:

```bash
cd Client
npm run build

cd ../Server
npm run build
```

## Security notes

- Keep all secrets in environment variables.
- Never expose provider API keys in frontend code.
- Use a strong production JWT secret instead of the development fallback.
- Restrict `FRONTEND_URL` to trusted origins.
- Review upload limits and storage configuration before deploying resume uploads.
- Do not use the development seed script against production data.

## License

No license has been specified for this repository yet. Add a license before distributing the project or accepting external contributions.
