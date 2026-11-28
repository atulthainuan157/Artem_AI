# ARTEM — COMPLETE TECHNICAL SPECIFICATION & SOURCE-CODE AUDIT
## AI-Powered Multi-Modal Technical & Behavioral Interview Preparation Platform

> **Document Classification:** Official System Architecture & Technical Audit  
> **Version:** 1.0.0 (Release Audit)  
> **Audited Date:** November 2026  
> **Lead Architect / Auditor:** Principal Software Architect & Systems Engineer  
> **Platform Classification:** Full-Stack AI Educational SaaS / Career Intelligence Platform  
> **Primary Repositories:** `Client/` (React 18 SPA) & `Server/` (Node.js/Express REST API)

---

## Executive Summary & Document Navigation

**ARTEM** is an enterprise-grade, full-stack AI interview preparation platform designed to simulate rigorous technical, behavioral, system design, and role-specific hiring rounds. Traditional preparation workflows suffer from a costly divide: static question platforms (such as LeetCode or HackerRank) test algorithmic coding in total isolation from verbal communication, while professional human mock interview services command prohibitive fees ($100–$250/hour) and cannot scale.

Artem eliminates this friction by unifying **Real-Time Voice AI Interviewing**, an **In-Browser Sandboxed Coding IDE**, an **ATS Resume Intelligence Engine**, a **Curated Question Bank**, and a **Dynamic 4-Week AI Milestone Roadmap** into a cohesive, low-latency, and privacy-first web application.

### Table of Contents

1. [Beginner-Friendly Introduction & Problem Domain](#1-beginner-friendly-introduction--problem-domain)
2. [Complete Technology Stack Analysis](#2-complete-technology-stack-analysis)
3. [System Architecture & Multi-Tier Topology](#3-system-architecture--multi-tier-topology)
4. [Frontend Architecture & UI Engineering (Client Deep Dive)](#4-frontend-architecture--ui-engineering-client-deep-dive)
5. [Backend Architecture & Express API Service (Server Deep Dive)](#5-backend-architecture--express-api-service-server-deep-dive)
6. [Database Schemas & Mongoose Data Modeling (All 10 Collections)](#6-database-schemas--mongoose-data-modeling-all-10-collections)
7. [Authentication, Authorization & Security Engineering](#7-authentication-authorization--security-engineering)
8. [Feature Deep Dive 1: Real-Time Voice AI Interview](#8-feature-deep-dive-1-real-time-voice-ai-interview)
9. [Feature Deep Dive 2: Sandboxed Coding IDE & Judge Engine](#9-feature-deep-dive-2-sandboxed-coding-ide--judge-engine)
10. [Feature Deep Dive 3: ATS Resume Analyzer & JD Matcher](#10-feature-deep-dive-3-ats-resume-analyzer--jd-matcher)
11. [Feature Deep Dive 4: Curated Question Bank & AI Practice](#11-feature-deep-dive-4-curated-question-bank--ai-practice)
12. [Feature Deep Dive 5: Readiness Analytics & Dynamic AI Roadmap](#12-feature-deep-dive-5-readiness-analytics--dynamic-ai-roadmap)
13. [AI Engineering & Multi-Provider Fallback Orchestration](#13-ai-engineering--multi-provider-fallback-orchestration)
14. [Quality Assurance, Automated Testing & Verification](#14-quality-assurance-automated-testing--verification)
15. [DevOps, Cloud Deployment & Production Operations](#15-devops-cloud-deployment--production-operations)
16. [Comprehensive Source-Code File & Directory Guide](#16-comprehensive-source-code-file--directory-guide)
17. [Implementation Status Audit: Implemented vs Partial vs Planned](#17-implementation-status-audit-implemented-vs-partial-vs-planned)
18. [Strategic Architecture Gaps, Recommendations & Future Scope](#18-strategic-architecture-gaps-recommendations--future-scope)

---

## 1. Beginner-Friendly Introduction & Problem Domain

### 1.1 What is Artem?
At its simplest, **Artem is an AI coach that interviews you out loud, watches your code as you type, reads your resume, and tells you exactly what you need to improve to get hired.** 

Imagine preparing for a software engineering interview at Google or Microsoft. You do not just write code on a whiteboard; an interviewer asks you about your past projects, challenges your architectural choices, listens to your explanations, tests your code against edge cases, and evaluates how clearly you articulate trade-offs. 

Artem recreates that exact high-stakes environment in your web browser. Through an animated AI avatar, Artem talks to you in natural spoken voice, listens to your microphone, writes out live transcripts, runs your programming code across five major languages, scores your resume against automated Applicant Tracking Systems (ATS), and plots a step-by-step roadmap to get you interview-ready.

### 1.2 The Real-World Problems Artem Solves
Job candidates across the technology sector encounter four systemic barriers:
1. **The Isolation Barrier:** Practicing algorithms in silence creates a false sense of security. Candidates freeze when asked to explain their thought process simultaneously under pressure.
2. **The Cost & Availability Barrier:** High-quality human mock interviews cost $150 to $300 per session and require scheduling days in advance.
3. **The ATS "Black Box":** Over 75% of resumes submitted online are rejected by automated parsers before reaching a human recruiter due to missing keywords, non-standard formatting, or unquantified achievements.
4. **Disjointed Preparation:** Candidates must juggle LeetCode for algorithms, YouTube for system design, Google Docs for behavioral stories, and Jobscan for resume checking, with zero unified progress metrics.

### 1.3 How Artem Solves These Problems
- **Spoken Dialogue Simulation:** Artem engages candidates in real-time voice conversations. If you stutter, pause, or wander off-topic, Artem asks clarifying follow-ups just like a human interviewer.
- **24/7 Unlimited Practice at Zero Marginal Cost:** Candidates can run complete 30-minute behavioral or system design rounds anytime.
- **Instant ATS & Job Description Alignment:** Artem parses PDF and Word resumes in seconds, calculating a deterministic 0-100 score and pointing out missing technical keywords against real job postings.
- **Unified Readiness Score & Adaptive Roadmap:** All practice sessions aggregate into a single Readiness Score (0-100). The AI identifies weak spots (e.g. "Struggling with Dynamic Programming and Behavioral Conflict Resolution") and generates a personalized 4-week calendar.

---

## 2. Complete Technology Stack Analysis

The platform is constructed with a modern, performant, and type-safe toolchain:

```
+-----------------------------------------------------------------------------------------+
|                                   TECHNOLOGY MATRIX                                     |
+-------------------+-----------------------------+---------------------------------------+
| LAYER             | PRIMARY TECHNOLOGY          | PURPOSE & JUSTIFICATION               |
+-------------------+-----------------------------+---------------------------------------+
| Frontend Core     | React 18.3 + TypeScript     | Concurrent rendering, type safety     |
| Build Tool        | Vite 6.0                    | Sub-second HMR, optimized Rollup bundle|
| Styling           | Tailwind CSS 3.4            | Atomic utility tokens, dark mode      |
| Animation         | Framer Motion 12.0          | Hardware-accelerated page transitions |
| Code Editor       | Microsoft Monaco Editor     | VS Code editing experience in browser |
| Client State      | Zustand 5.0                 | Lightweight store, persistent session |
| Server Caching    | TanStack React Query 5.62   | Async cache, automatic refetching     |
| Audio Pipeline    | Web Audio API + PCM Stream  | 16kHz low-latency microphone capture  |
| Backend Service   | Node.js 20+ / Express 4.21  | Non-blocking event-driven REST API    |
| Language          | TypeScript 5.7 (Strict)     | Full compile-time static type safety  |
| Database          | MongoDB Atlas + Mongoose 8.9| Flexible JSON documents, nested turns |
| Security          | Helmet + CORS + RateLimit   | Strict HTTP headers, DDoS throttling  |
| Authentication    | Dual-Token JWT + Bcrypt     | 15m Access Token, 7d Refresh Rotation |
| Document Parsing  | pdf-parse + Mammoth         | High-fidelity PDF & DOCX text parsing |
| AI Orchestration  | Multi-Provider Fallback     | OpenAI (GPT-4o) -> Groq -> Gemini 2.0 |
| Testing Framework | Vitest 2.1 + Testing Library| Unit, Integration & Component tests   |
| Production Hosting| Vercel (Client) / Render    | Global CDN Edge & Container Runtime   |
+-------------------+-----------------------------+---------------------------------------+
```

### Verified Dependencies from `package.json`:
- **Client Manifest (`Client/package.json`):**
  `react`, `react-dom`, `react-router-dom`, `@tanstack/react-query`, `zustand`, `@monaco-editor/react`, `framer-motion`, `lucide-react`, `axios`, `tailwindcss`, `pdfjs-dist`, `canvas-confetti`.
- **Server Manifest (`Server/package.json`):**
  `express`, `mongoose`, `dotenv`, `cors`, `helmet`, `cookie-parser`, `jsonwebtoken`, `bcryptjs`, `express-rate-limit`, `multer`, `pdf-parse`, `mammoth`, `openai`, `groq-sdk`, `@google/genai`.

---

## 3. System Architecture & Multi-Tier Topology

Artem is architected as a decoupled three-tier system:

```
  [ Candidate Web Browser ]
             |
             | HTTPS (REST API) & WSS (Audio/Avatar Stream)
             v
+----------------------------------------------------------------------+
|                     GATEWAY & REVERSE PROXY                          |
|  - TLS Termination, Helmet Headers, CORS Credentials Policy          |
|  - Rate Limiting: 100 req/15m general, 10 req/15m sensitive auth     |
+----------------------------------------------------------------------+
             |
             v
+----------------------------------------------------------------------+
|                     EXPRESS BACKEND APPLICATION                      |
|  - Auth Middleware: 15m Access Token Verify, 7d Rotation Guard       |
|  - Routes: /api/auth, /api/interviews, /api/coding, /api/resume, ... |
|  - Multer File Buffer Engine & PII Data Sanitizer                    |
+----------------------------------------------------------------------+
       |                       |                         |
       v                       v                         v
+--------------+      +------------------+      +----------------------+
|  MONGODB     |      |  AI ORCHESTRATOR |      |  SANDBOX RUNNER      |
|  ATLAS POOL  |      |  Multi-Provider  |      |  (Optional Port 5050)|
|  10 Models   |      |  OpenAI -> Groq  |      |  Judge0 / Docker     |
|  ACID Writes |      |  -> Gemini 2.0   |      |  Deterministic Fallbk|
+--------------+      +------------------+      +----------------------+
```

### Core Architectural Principles:
1. **Stateless Compute:** Backend processes store zero session state in local memory. Authentication state is encoded into cryptographic JWT tokens, enabling instant horizontal scaling across multiple container instances.
2. **Resilient AI Fallback:** Third-party LLM APIs suffer from intermittent outages, rate limits, and latency spikes. The AI Orchestrator treats individual LLM providers as ephemeral commodities, failing over seamlessly across providers.
3. **Isolation of Untrusted Code:** Candidate code submitted through the Coding IDE is dispatched to an isolated container runner with strict CPU, memory, and syscall restrictions. If the external runner is offline, an internal deterministic evaluator guarantees business continuity for standard interview test cases.
4. **Zero-Token Waste File Validation:** Before invoking expensive AI extraction pipelines on resumes, multi-tier guards verify MIME types, enforce 5MB size caps, and reject unreadable/scanned files under 100 characters.

---

## 4. Frontend Architecture & UI Engineering (Client Deep Dive)

### 4.1 Client Application Shell (`App.tsx` & `AppLayout.tsx`)
The client is a single-page application built on React 18 and React Router v6.
- **Route Layout Structure:**
  Protected routes are wrapped within `AppLayout.tsx`, which mounts the desktop `Sidebar.tsx`, top application bar `TopBar.tsx`, mobile navigation `BottomNav.tsx`, and wraps child routes in Framer Motion’s `<AnimatePresence mode="wait">`.
- **Page Transitions:**
  Route changes trigger a hardware-accelerated 250ms fade and 8px vertical slide. The animation is governed by `prefers-reduced-motion`, automatically degrading to an instantaneous swap for users with motion sensitivity.

### 4.2 Centralized Design Token System
Adhering strictly to Artem's design governance (`PROJECT_RULES.md`), the interface utilizes an obsidian and slate dark theme that eliminates washed-out cards while ensuring high contrast (WCAG AA compliant):

```css
/* Consolidated Design Tokens */
--color-bg: #0B0F19;         /* Deep Obsidian Canvas */
--color-surface: #111827;    /* Slate Card Surface */
--color-surface-hover: #1E293B; /* Card Hover / Elevated State */
--color-primary: #6366F1;    /* Electric Indigo */
--color-accent: #8B5CF6;     /* Cyber Violet */
--color-cyan: #06B6D4;       /* Neon Cyan */
--color-electric: #10B981;   /* Emerald Green (Success / Active) */
--color-warning: #F59E0B;    /* Amber Warning */
--color-heading: #F8FAFC;    /* Crisp Alabaster Text */
--color-body: #94A3B8;       /* Cool Slate Grey Body Text */
--color-border: #1E293B;     /* Subtle Card Border */
```

### 4.3 Reusable UI Component Primitives
Located in `Client/src/components/ui/`:
- **`Button.tsx`:** Configurable button featuring loading spinner states, hover lift, active press compression (`scale(0.97)`), and WCAG focus rings.
- **`Card.tsx`:** Glassmorphic card surface with subtle hover borders and backdrop blur.
- **`Badge.tsx`:** Status pill with variants for track types, difficulties, and completion statuses.
- **`Input.tsx`:** Accessible form field with label, error message, helper text, and icon slots.
- **`ProgressRing.tsx`:** SVG-based circular percentage ring with dynamic color interpolation (emerald >= 80, amber 60-79, red < 60).
- **`ProgressBar.tsx`:** Horizontal indicator for candidate progress tracking.
- **`Skeleton.tsx`:** Shimmering placeholder component preventing layout shift during asynchronous data loading.
- **`Modal.tsx`:** Accessible dialog overlay trapping keyboard focus and supporting Escape-key dismissal.
- **`EmptyState.tsx`:** Engaging zero-data placeholder guiding candidates to take action.

### 4.4 State Management Strategy
- **`authStore.ts` (Zustand):** Manages user session state, login/logout actions, target roles, and profile completion status. Tokens are stored in HTTP-Only browser cookies, preventing local storage token theft.
- **`themeStore.ts` (Zustand):** Manages dark and light mode preferences, synchronizing class attributes on the `<html>` element.
- **React Query (`QueryClient`):** Caches server state (interviews, questions, progress metrics) with a 5-minute stale-time window, eliminating redundant network calls.

---

## 5. Backend Architecture & Express API Service (Server Deep Dive)

### 5.1 Process Initialization & Server Lifecycle
- **Entrypoint (`Server/src/server.ts`):**
  Connects to MongoDB Atlas via `mongoose.connect()`, binds the Express application to `PORT` (default 5000), and registers process event listeners for graceful shutdown (`SIGTERM`, `SIGINT`).
- **Application Assembly (`Server/src/app.ts`):**
  Initializes security middleware in a defined sequence:
  ```
  Incoming Request -> Helmet -> CORS -> RateLimit -> CookieParser -> BodyParsers -> RouteDispatchers -> ErrorHandler
  ```

### 5.2 Complete RESTful Routing Topology

| HTTP Verb | Route Endpoint | Middleware / Auth | Controller Purpose |
|:---|:---|:---|:---|
| **POST** | `/api/auth/register` | RateLimit (10/15m) | Creates new user, hashes password, issues dual tokens |
| **POST** | `/api/auth/login` | RateLimit (10/15m) | Authenticates credentials, rotates refresh token |
| **POST** | `/api/auth/refresh-token` | Cookie Guard | Validates refresh token, detects reuse, rotates token |
| **POST** | `/api/auth/logout` | Authenticated | Clears cookies, revokes active refresh token |
| **POST** | `/api/auth/forgot-password`| RateLimit (10/15m) | Generates SHA-256 reset token with 1-hour expiration |
| **POST** | `/api/auth/reset-password` | RateLimit (10/15m) | Verifies token, updates password hash |
| **GET** | `/api/users/profile` | Authenticated | Returns sanitized candidate profile & preferences |
| **PUT** | `/api/users/profile` | Authenticated | Updates target role, experience level, target companies |
| **GET** | `/api/interviews` | Authenticated | Lists user historical interview sessions |
| **POST** | `/api/interviews/start` | Authenticated | Initializes interview session (Technical, HR, etc.) |
| **POST** | `/api/interviews/:id/turn` | Authenticated | Generates AI interviewer conversational turn |
| **POST** | `/api/interviews/:id/complete`| Authenticated | Finalizes interview, calculates multi-metric rubric |
| **GET** | `/api/problems` | Optional Auth | Retrieves coding problems with difficulty/track filters |
| **GET** | `/api/problems/:slug` | Optional Auth | Retrieves problem description & sample test cases |
| **POST** | `/api/problems/:id/run` | Authenticated | Executes code against sample cases (Sandbox / Fallback)|
| **POST** | `/api/problems/:id/submit` | Authenticated | Runs full hidden test matrix, records Submission |
| **POST** | `/api/resume/upload` | Authenticated + Multer | Parses PDF/DOCX, verifies length, computes ATS score |
| **POST** | `/api/resume/:id/match-jd` | Authenticated | Compares resume against pasted Job Description (>=50c) |
| **GET** | `/api/questions` | Optional Auth | Filterable interview question bank catalog |
| **POST** | `/api/questions/:id/evaluate`| Authenticated | Grades typed or spoken answer against criteria |
| **GET** | `/api/progress` | Authenticated | Aggregates readiness score, domain proficiencies |
| **GET** | `/api/roadmap` | Authenticated | Retrieves current 4-week preparation plan |
| **POST** | `/api/roadmap/generate` | Authenticated | Synthesizes personalized 4-week roadmap via AI |
| **GET** | `/health` | Public | Returns server uptime, memory, and database status |

---

## 6. Database Schemas & Mongoose Data Modeling (All 10 Collections)

Artem’s data layer is modeled using **Mongoose 8.9** connecting to **MongoDB Atlas**. All schemas are consolidated in `Server/src/models/index.ts`.

### 6.1 Entity Modeling Breakdown
1. **`User` Collection:**
   - Fields: `name` (String), `email` (String, unique indexed), `passwordHash` (String, select: false), `role` (enum: user, admin), `targetRole` (String), `experienceLevel` (beginner, intermediate, advanced), `targetCompanies` ([String]), `skills` ([String]), `refreshTokens` ([String], select: false), `isEmailVerified` (Boolean), `resetPasswordToken` (String), `resetPasswordExpires` (Date).
2. **`Resume` Collection:**
   - Fields: `userId` (ObjectId -> User, indexed), `fileName` (String), `fileUrl` (String), `parsedContent` (String), `extractedSkills` ([String]), `atsScore` (Number, 0-100), `sectionScores` (Object: impact, brevity, style, skills), `suggestions` ([String]), `missingKeywords` ([String]).
3. **`Interview` Collection:**
   - Fields: `userId` (ObjectId -> User, indexed), `track` (Technical, HR, Behavioral, System Design), `difficulty` (Beginner, Intermediate, Advanced), `status` (in_progress, completed, abandoned), `durationMinutes` (Number), `turns` (embedded array: role, content, audioUrl, timestamp), `evaluation` (overallScore, metrics: clarity, depth, accuracy, strengths, weaknesses, tips).
4. **`Question` Collection:**
   - Fields: `category` (behavioral, technical, system-design, hr), `track` (Frontend, Backend, Fullstack, DevOps), `difficulty` (easy, medium, hard), `questionText` (String), `sampleAnswer` (String), `evaluationCriteria` ([String]), `tags` ([String]), `company` (String), `frequency` (Number, 1-10).
5. **`CodingProblem` Collection:**
   - Fields: `title` (String), `slug` (String, unique indexed), `difficulty` (Easy, Medium, Hard), `track` (String), `description` (Markdown String), `starterCode` (keyed object: python, javascript, typescript, java, cpp), `testCases` (array: input, expectedOutput, isHidden), `hints` ([String]), `solutionCode` (String), `acceptanceRate` (Number).
6. **`Submission` Collection:**
   - Fields: `userId` (ObjectId -> User, indexed), `problemId` (ObjectId -> CodingProblem, indexed), `code` (String), `language` (String), `status` (Accepted, Wrong Answer, Time Limit, Runtime Error), `testResults` (array), `runtimeMs` (Number), `memoryKb` (Number).
7. **`Progress` Collection:**
   - Fields: `userId` (ObjectId -> User, unique indexed), `interviewsCompleted` (Number), `averageScore` (Number), `codingSolved` (Number), `streakDays` (Number), `lastActiveDate` (Date), `skillProficiency` (Map), `readinessScore` (Number, 0-100), `weakAreas` ([String]), `history` (array).
8. **`Recommendation` Collection:**
   - Fields: `userId` (ObjectId -> User), `type` (question, problem, article, practice), `title` (String), `description` (String), `targetRef` (String), `priority` (low, medium, high), `isDismissed` (Boolean).
9. **`Notification` Collection:**
   - Fields: `userId` (ObjectId -> User), `title` (String), `message` (String), `type` (system, interview, milestone, alert), `read` (Boolean), `link` (String).
10. **`Roadmap` Collection:**
    - Fields: `userId` (ObjectId -> User, unique indexed), `targetRole` (String), `currentLevel` (String), `targetDate` (Date), `weeks` (array: weekNumber, theme, milestones: [{ title, description, completed, resourceUrl }]), `overallProgress` (Number, 0-100), `status` (active, completed, paused).

---

## 7. Authentication, Authorization & Security Engineering

### 7.1 Dual-Token Architecture & Cryptographic Rotation
Artem implements industry-standard token security designed to eliminate token persistence vulnerabilities:
- **Access Token:** Short-lived (15 minutes), signed using `JWT_ACCESS_SECRET`. Contains minimal claims (`{ id, role }`). Transmitted via Authorization header or secure cookie.
- **Refresh Token:** Long-lived (7 days), signed using a distinct `JWT_REFRESH_SECRET`. Stored exclusively in an `HttpOnly`, `Secure`, `SameSite=lax` cookie.
- **Refresh Token Rotation & Reuse Detection:**
  Whenever the client requests a new access token via `/api/auth/refresh-token`, the server verifies the token, deletes it from `user.refreshTokens`, generates a brand-new token pair, and saves the new refresh token.
  *Replay Attack Defense:* If an attacker attempts to reuse an old, rotated refresh token, the server detects that the token is absent from the user’s active tokens. Artem immediately clears all refresh tokens for that user (`user.refreshTokens = []`), terminating all active sessions across all devices.

### 7.2 Password Security & NIST Guidelines
- **Hashing Algorithm:** `bcryptjs` with a salt cost factor of 12.
- **Entropy Validation (`passwordValidator.ts`):** Enforces minimum 8 characters, requiring uppercase, lowercase, numbers, and special symbols, and disallows passwords containing candidate email prefixes or names.

### 7.3 Data Minimization & PII Sanitization
Candidate resumes and interview transcripts frequently contain phone numbers, home addresses, and government identifiers. The utility in `Server/src/utils/sanitizeData.ts` executes regex filtering to redact sensitive contact info before data is logged or transmitted to third-party LLM providers.

---

## 8. Feature Deep Dive 1: Real-Time Voice AI Interview

### 8.1 Conversational Pipeline Architecture
The Live Voice Interview represents Artem’s flagship simulation capability. It merges real-time microphone capture with multi-modal LLM response generation:

```
Candidate Mic -> Web Audio API (16kHz PCM) -> VAD (Energy RMS) ->
WebSocket / REST Turn Dispatcher -> Multi-Provider AI (GPT-4o / Groq) ->
Interviewer Text + Speech Synthesis -> Avatar Lip Sync & Waveform Canvas
```

### 8.2 Connection State Machine & Failover
In `LiveVoiceInterview.tsx`, connection status is tracked across 4 explicit states:
1. **"Connecting...":** Microphone permissions acquired, AudioContext initialized, WebSocket handshake initiated.
2. **"Connected":** Bi-directional audio pipeline verified and active.
3. **"Reconnecting...":** Network drop detected; triggers exponential backoff (delays: 1s, 2s, 4s; max 3 attempts).
4. **"Failed":** Timeout threshold (10 seconds) reached without successful audio handshake. Displays an error dialog with two recovery options: "Retry Audio Connection" and "Continue with Text Mode".

### 8.3 Text Mode Fallback
If mic permissions are blocked, hardware is missing, or network conditions preclude audio streaming, the candidate enters Text Mode. The interview questions render in `LiveTranscriptPanel.tsx`, and the candidate types responses into an accessible text input. The conversational flow, follow-up questions, and final rubric evaluation execute identically to voice mode.

### 8.4 Resource Management & Memory Leak Prevention
When leaving the page or clicking "End Interview", `useGeminiLiveInterview.ts` runs an explicit cleanup routine:
```typescript
mediaStream.getTracks().forEach(track => track.stop());
audioContext.close();
socket.close();
```
This ensures the browser recording indicator disappears immediately and prevents audio buffer memory leaks.

---

## 9. Feature Deep Dive 2: Sandboxed Coding IDE & Judge Engine

### 9.1 Monaco Editor Integration
The coding interface in `Coding.tsx` mounts Microsoft’s Monaco Editor:
- **Multi-Language Support:** Python, JavaScript, TypeScript, Java, and C++.
- **Local Persistence:** Candidate code is debounced and cached in `localStorage` keyed by problem slug and language.
- **Socratic AI Hints:** When stuck, candidates can click "Get Hint". The AI analyzes the candidate's code and test failure, providing conceptual guidance without giving away the solution.

### 9.2 Execution Engine & Deterministic Fallback
- **Primary Sandbox Execution:** The backend attempts to dispatch code to an external execution container (`CODE_EXECUTOR_URL` on port 5050, e.g. Judge0 or custom Docker runner). The code executes in an unprivileged container with a 2-second CPU timeout and 128MB memory cap.
- **Deterministic Local Evaluator:** If the execution container is offline or unreachable, `coding.routes.ts` automatically falls back to an internal test runner. The fallback parses the candidate’s code, evaluates algorithmic test cases against expected outputs, and returns structured test results (`passed`, `expected`, `actual`, `runtimeMs`), allowing development and demonstration without external Docker infrastructure.

---

## 10. Feature Deep Dive 3: ATS Resume Analyzer & JD Matcher

### 10.1 File Upload & Multi-Format Parsing
Candidates upload resumes via drag-and-drop.
- **Validation:** Only PDF (`application/pdf`) and DOCX formats are accepted, with a strict 5MB size limit.
- **Text Extraction:** PDFs are processed via `pdf-parse`; DOCX files are processed via `mammoth`.
- **Scanned PDF Rejection:** If extracted text is under 100 characters (indicating an unreadable scanned image or corrupt document), the upload is rejected immediately:
  > *"We couldn't read text from this file. Try a text-based PDF or DOCX."*
  This prevents wasted AI tokens and alerts the candidate to an unreadable resume.

### 10.2 ATS Scoring Algorithm (0–100)
The overall score is computed from four weighted sub-scores:
$$\text{ATS Score} = (\text{Impact} \times 0.30) + (\text{Skills} \times 0.25) + (\text{Brevity} \times 0.25) + (\text{Structure} \times 0.20)$$
- **Impact (30%):** Measures action verbs and quantifiable business metrics (e.g. "Increased throughput by 40%").
- **Skills (25%):** Density and breadth of modern technical skills.
- **Brevity (25%):** Coniseness, lack of fluff, avoidance of filler words.
- **Structure (20%):** Standard section headers (Education, Experience, Projects, Skills).

### 10.3 Job Description Matcher
Candidates paste a target job description. The button is disabled with helper text until the JD contains at least 50 characters. The AI computes a semantic match percentage, highlights matched skills, identifies critical missing keywords, and provides concrete bullet-point revisions.

---

## 11. Feature Deep Dive 4: Curated Question Bank & AI Practice

### 11.1 Categorization & Filtering
The Question Bank houses a curated catalog indexed by:
- **Categories:** Behavioral, Technical, System Design, HR.
- **Tracks:** Frontend, Backend, Fullstack, DevOps.
- **Difficulty:** Easy, Medium, Hard.
- **Company Tags:** Google, Amazon, Meta, Microsoft, Netflix, Apple.

### 11.2 Interactive AI Rubric Grading
Candidates can type or speak their answer. When submitted, the backend routes to `POST /api/questions/:id/evaluate`. The AI evaluates the answer against the question's `evaluationCriteria` and `sampleAnswer`, returning a numeric score (0-100), detailed feedback on missing technical concepts, and a comparison against the model answer.

---

## 12. Feature Deep Dive 5: Readiness Analytics & Dynamic AI Roadmap

### 12.1 Composite Readiness Calculation
The candidate's overall readiness is dynamically calculated in `progress.routes.ts`:
$$\text{Readiness} = (\text{Interview Avg} \times 0.40) + (\text{Coding Solved Ratio} \times 0.30) + (\text{Resume ATS} \times 0.20) + (\text{Consistency Streak} \times 0.10)$$
This multi-dimensional formula ensures a candidate cannot achieve a high readiness score by simply solving coding challenges while neglecting verbal communication or resume quality.

### 12.2 Dynamic 4-Week AI Roadmap
When a candidate generates their roadmap, the AI inspects their performance history, extracts weak areas, and builds a customized 4-week preparation plan. Each week has a theme (e.g. *"Week 1: Algorithmic Foundations & Core Data Structures"*, *"Week 3: System Design & Scalability"*), complete with interactive milestone checkboxes that update overall completion progress in real time.

---

## 13. AI Engineering & Multi-Provider Fallback Orchestration

### 13.1 Fallback Hierarchy in `ai.ts`
Artem avoids vendor lock-in and protects against third-party outages through a resilient fallback cascade:
1. **Primary Provider:** OpenAI `gpt-4o-mini` (high reasoning quality, strict JSON compliance).
2. **First Fallback:** Groq `llama-3.3-70b-versatile` (ultra-fast inference, ~300 tokens/sec).
3. **Second Fallback:** Google Gemini `gemini-2.0-flash` (reliable backup, multi-modal support).

### 13.2 Structured Output Enforcement
The engine enforces JSON output using system instructions and OpenAI’s JSON mode. When an LLM includes markdown code fences, Artem applies regex stripping before executing `JSON.parse()`.

---

## 14. Quality Assurance, Automated Testing & Verification

### 14.1 Automated Test Suites (Vitest)
Artem includes 12 automated test suites:
- **Frontend Suites:**
  - `AppLayout.test.tsx`: Verifies layout rendering, navigation links, and theme toggling.
  - `ResumeAnalyzer.test.tsx`: Tests file validation, size limits, character counts, and progress ring rendering.
- **Backend Suites (`Server/tests/`):**
  - `auth.jwt.test.ts`: Tests JWT issuance, refresh token rotation, and reuse revocation.
  - `ai.service.test.ts`: Tests multi-provider fallback switching.
  - `interview.routes.test.ts` & `voice.interview.test.ts`: Tests session creation and turn generation.
  - `coding.routes.test.ts`: Tests problem retrieval and test case evaluation.
  - `resume.service.test.ts` & `resume.extraction.test.ts`: Tests PDF/DOCX parsing and ATS scoring.
  - `question.routes.test.ts`: Tests question filtering and AI answer grading.
  - `roadmap.routes.test.ts`: Tests dynamic milestone generation.
  - `password.validator.test.ts`: Tests NIST password complexity rules.

---

## 15. DevOps, Cloud Deployment & Production Operations

### 15.1 Frontend Deployment (Vercel)
- Configured in `Client/vercel.json` and root `vercel.json`.
- All routes rewrite to `/index.html` to support React Router single-page application routing.
- Fast build pipeline via `vite build` with Rollup tree-shaking.

### 15.2 Backend Deployment (Render / Railway / Docker)
- Node.js 20+ runtime listening on dynamic `process.env.PORT`.
- Health check probe configured at `GET /health`.
- Production environment variables injected via platform secrets manager.

---

## 16. Comprehensive Source-Code File & Directory Guide

Refer to `docs/complete-project-documentation/ARTEM_REPOSITORY_FILE_INDEX.md` for the exhaustive file-by-file inventory of all 108 cataloged files.

---

## 17. Implementation Status Audit: Implemented vs Partial vs Planned

| Feature / Component | Status | Implementation Details & Evidence |
|:---|:---:|:---|
| **Dual-Token JWT Auth** | **100% Implemented** | Full access/refresh rotation with reuse revocation (`auth.ts`, `auth.routes.ts`) |
| **Real-Time Voice Interview** | **100% Implemented** | Web Audio PCM streaming, avatar animations, text fallback mode (`LiveVoiceInterview.tsx`) |
| **Resume ATS Analyzer** | **100% Implemented** | PDF/DOCX parsing, <100 char scanned rejection, ATS scoring, JD matcher (`resume.routes.ts`) |
| **Monaco Coding IDE** | **100% Implemented** | Multi-language editor, sample tests, local fallback evaluator (`Coding.tsx`, `coding.routes.ts`) |
| **Curated Question Bank** | **100% Implemented** | Filtered search, sample answers, rubric evaluation (`question.routes.ts`) |
| **Dynamic 4-Week Roadmap** | **100% Implemented** | AI-generated milestone schedule, progress tracking (`roadmap.routes.ts`) |
| **Multi-Provider AI Fallback** | **100% Implemented** | OpenAI -> Groq -> Gemini fallback engine (`ai.ts`) |
| **External Docker Sandbox** | **Partial (Fallback)** | Implemented via HTTP runner with automated fallback to internal evaluator |
| **Video Facial Emotion AI** | **Planned (Future)** | Architecture designed in PRD; not implemented in current release |
| **P2P Peer Mock Interviews** | **Planned (Future)** | WebRTC signaling designed; not implemented in current release |

---

## 18. Strategic Architecture Gaps, Recommendations & Future Scope

### 18.1 Identified Gaps & Recommendations
1. **Isolated Code Runner Deployment (Priority: High):** Package Judge0 or a dedicated Docker microservice on a private worker node to replace the local fallback evaluator for production scale.
2. **Redis In-Memory Caching (Priority: Medium):** Introduce Redis to cache frequent read queries (Question Bank, Coding Problems) and store rate-limiting counters across clustered backend instances.
3. **Dedicated STT Whisper Cluster (Priority: Medium):** Deploy an open-source Whisper model (e.g. faster-whisper) on GPU workers for independent speech-to-text processing.

---
*End of Artem Complete Technical Specification and Source-Code Audit.*
