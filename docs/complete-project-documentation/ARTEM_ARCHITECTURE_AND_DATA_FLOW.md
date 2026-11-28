# ARTEM — ARCHITECTURE AND DATA FLOW SPECIFICATION

> **Document Version:** 1.0.0  
> **Audited Date:** November 2026  
> **Target Audience:** System Architects, Lead Engineers, University Viva Examiners, DevOps  
> **System:** Artem AI-Powered Technical & Behavioral Interview Preparation Platform

---

## Table of Contents

1. [High-Level System Architecture](#1-high-level-system-architecture)
2. [Component Layering & Technology Topology](#2-component-layering--technology-topology)
3. [Database Entity-Relationship (ER) Architecture](#3-database-entity-relationship-er-architecture)
4. [End-to-End Sequence & Data Flow Diagrams](#4-end-to-end-sequence--data-flow-diagrams)
   - [4.1 Dual-Token JWT Authentication Flow](#41-dual-token-jwt-authentication-flow)
   - [4.2 Real-Time Live Voice AI Interview Flow](#42-real-time-live-voice-ai-interview-flow)
   - [4.3 Coding Sandbox Execution Flow](#43-coding-sandbox-execution-flow)
   - [4.4 Resume Parsing, ATS Scoring & JD Matcher Flow](#44-resume-parsing-ats-scoring--jd-matcher-flow)
   - [4.5 Question Bank & AI Evaluation Flow](#45-question-bank--ai-evaluation-flow)
   - [4.6 Dynamic 4-Week AI Roadmap Generation Flow](#46-dynamic-4-week-ai-roadmap-generation-flow)
5. [Security, Network & Middleware Topology](#5-security-network--middleware-topology)
6. [Failure Modes & Graceful Degradation Matrix](#6-failure-modes--graceful-degradation-matrix)

---

## 1. High-Level System Architecture

Artem is architected as a modern, decoupled three-tier system comprising a **Single-Page Application (SPA) client**, a **stateless RESTful backend API service**, and **specialized external systems** (MongoDB Atlas, Multi-Provider LLMs, and an optional isolated sandboxed Code Execution Runner).

```
+-----------------------------------------------------------------------------------+
|                                  CLIENT TIER                                      |
|  React 18 + Vite + TypeScript + Tailwind CSS + Zustand + React Query + Monaco     |
|                                                                                   |
|  [ Dashboard ]  [ Live Voice ]  [ Coding IDE ]  [ Resume ATS ]  [ AI Roadmap ]   |
|         |              |              |               |               |           |
|         +--------------+--------------+---------------+---------------+           |
|                                       | (HTTPS / WSS)                             |
+---------------------------------------|-------------------------------------------+
                                        v
+-----------------------------------------------------------------------------------+
|                                 APPLICATION TIER                                  |
|         Node.js v20+ / Express TypeScript Service (Port 5000 / Dynamic)           |
|                                                                                   |
|   [ Security Guard: Helmet, CORS (Credentials), Express-Rate-Limit, Cookies ]     |
|   [ Authentication Middleware: Dual-Token JWT (15m Access, 7d Refresh Rotation) ] |
|   [ Multi-Route Controllers: Auth, Users, Interviews, Coding, Resume, Questions ] |
|                                       |                                           |
|        +------------------------------+-------------------------------+           |
|        |                              |                               |           |
|        v                              v                               v           |
|  [ Multi-Provider AI Engine ]   [ Code Runner Bridge ]      [ Mongoose ORM Pool ]|
|  OpenAI -> Groq -> Gemini       HTTP POST to Runner         MongoDB Atlas Pool    |
+--------|------------------------------|-------------------------------|-----------+
         |                              |                               |
         v                              v                               v
+------------------+          +-------------------+          +----------------------+
|  AI PROVIDERS    |          |  CODE EXECUTOR    |          |  DATA PERSISTENCE    |
|  OpenAI GPT-4o   |          |  Judge0 / Docker  |          |  MongoDB Atlas       |
|  Groq LLaMA-3.3  |          |  Isolated Runner  |          |  10 Indexed Models   |
|  Gemini 2.0      |          |  (Port 5050)      |          |  ACID Transactions   |
+------------------+          +-------------------+          +----------------------+
```

---

## 2. Component Layering & Technology Topology

```mermaid
flowchart TD
    subgraph Frontend["Frontend Layer (React 18 SPA)"]
        UI["UI Primitives & Pages (Tailwind CSS, Framer Motion)"]
        Stores["State Management (Zustand: authStore, themeStore)"]
        Cache["Async Data Layer (React Query v5)"]
        Monaco["Code Editor (Monaco Editor React)"]
        Audio["Web Audio API & AudioWorklet Streamer"]
    end

    subgraph Gateway["Security & Ingress Gateway"]
        CORS["CORS Policy (Origin Whitelist, Credentials: true)"]
        RateLimit["Rate Limiting (express-rate-limit 100 req/15m)"]
        CookieParser["Cookie Parser (HttpOnly, SameSite, Secure)"]
        JWTGuard["Auth Middleware (15m Access Token Guard)"]
    end

    subgraph Backend["Core Express Backend (TypeScript)"]
        Router["REST Route Dispatcher (/api/v1/*)"]
        Controllers["Controllers (Auth, Interview, Coding, Resume, Progress)"]
        AIService["AI Orchestrator (Multi-Provider Fallback Service)"]
        Sanitizer["Data Sanitizer (PII Scrubbing)"]
        Multer["Multer (Memory/Disk Upload Engine)"]
    end

    subgraph External["External Cloud & Execution Services"]
        MongoDB[(MongoDB Atlas)]
        LLM1["OpenAI API (GPT-4o-mini)"]
        LLM2["Groq API (Llama-3.3-70b)"]
        LLM3["Google Gemini API (Gemini 2.0 Flash)"]
        Runner["Sandboxed Code Runner (Judge0/Docker)"]
    end

    UI --> Stores
    UI --> Cache
    UI --> Monaco
    UI --> Audio
    Cache -->|Axios REST Requests| CORS
    Audio -->|Direct Live Session| LLM3

    CORS --> RateLimit
    RateLimit --> CookieParser
    CookieParser --> JWTGuard
    JWTGuard --> Router
    Router --> Controllers
    Controllers --> AIService
    Controllers --> Sanitizer
    Controllers --> Multer
    Controllers --> Runner
    Controllers --> MongoDB

    AIService -->|Primary| LLM1
    AIService -->|Fallback 1| LLM2
    AIService -->|Fallback 2| LLM3
```

---

## 3. Database Entity-Relationship (ER) Architecture

Artem utilizes **MongoDB** via the **Mongoose ODM**. Below is the complete Entity-Relationship Diagram detailing all 10 platform models, their embedded subdocuments, data types, indexes, and referential integrity links.

```mermaid
erDiagram
    User ||--o{ Resume : "uploads"
    User ||--o{ Interview : "completes"
    User ||--o{ Submission : "executes"
    User ||--o| Progress : "tracks"
    User ||--o{ Recommendation : "receives"
    User ||--o{ Notification : "gets"
    User ||--o| Roadmap : "follows"

    CodingProblem ||--o{ Submission : "evaluates"

    User {
        ObjectId _id PK
        string name
        string email UK "Indexed"
        string passwordHash
        string role "user | admin"
        string targetRole
        string experienceLevel "beginner | intermediate | advanced"
        string[] targetCompanies
        string[] skills
        string[] refreshTokens "Hashed / Managed"
        boolean isEmailVerified
        string verificationToken
        string resetPasswordToken
        date resetPasswordExpires
        date createdAt
        date updatedAt
    }

    Resume {
        ObjectId _id PK
        ObjectId userId FK "Indexed"
        string fileName
        string fileUrl
        string parsedContent
        string[] extractedSkills
        number atsScore "0-100"
        object sectionScores "Impact, Brevity, Style, Skills"
        string[] suggestions
        string[] missingKeywords
        date createdAt
        date updatedAt
    }

    Interview {
        ObjectId _id PK
        ObjectId userId FK "Indexed"
        string track "Technical | HR | Behavioral | System Design"
        string difficulty "Beginner | Intermediate | Advanced"
        string status "in_progress | completed | abandoned"
        number durationMinutes
        object[] turns "role, content, audioUrl, timestamp"
        object evaluation "overallScore, metrics, strengths, weaknesses, tips"
        date createdAt
        date updatedAt
    }

    Question {
        ObjectId _id PK
        string category "behavioral | technical | system-design | hr"
        string track "Frontend | Backend | Fullstack | DevOps"
        string difficulty "easy | medium | hard"
        string questionText
        string sampleAnswer
        string[] evaluationCriteria
        string[] tags
        string company
        number frequency "1-10"
        date createdAt
        date updatedAt
    }

    CodingProblem {
        ObjectId _id PK
        string title
        string slug UK "Indexed"
        string difficulty "Easy | Medium | Hard"
        string track "Algorithms | Data Structures | System"
        string description "Markdown"
        object starterCode "python, javascript, typescript, java, cpp"
        object[] testCases "input, expectedOutput, isHidden"
        string[] hints
        string solutionCode
        string[] tags
        number acceptanceRate
        date createdAt
        date updatedAt
    }

    Submission {
        ObjectId _id PK
        ObjectId userId FK "Indexed"
        ObjectId problemId FK "Indexed"
        string code
        string language
        string status "Accepted | Wrong Answer | Time Limit | Error"
        object[] testResults "input, expected, actual, passed, runtime"
        number runtimeMs
        number memoryKb
        date createdAt
        date updatedAt
    }

    Progress {
        ObjectId _id PK
        ObjectId userId FK UK "Indexed"
        number interviewsCompleted
        number averageScore
        number codingSolved
        number streakDays
        date lastActiveDate
        object skillProficiency "Frontend, Backend, System, Behavioral"
        number readinessScore "0-100 Aggregate"
        string[] weakAreas
        object[] history "date, score, activityType"
        date createdAt
        date updatedAt
    }

    Recommendation {
        ObjectId _id PK
        ObjectId userId FK "Indexed"
        string type "question | problem | article | practice"
        string title
        string description
        string targetRef "Route or Resource ID"
        string priority "low | medium | high"
        boolean isDismissed
        date createdAt
        date updatedAt
    }

    Notification {
        ObjectId _id PK
        ObjectId userId FK "Indexed"
        string title
        string message
        string type "system | interview | milestone | alert"
        boolean read
        string link
        date createdAt
        date updatedAt
    }

    Roadmap {
        ObjectId _id PK
        ObjectId userId FK UK "Indexed"
        string targetRole
        string currentLevel
        date targetDate
        object[] weeks "weekNumber, theme, milestones, completed"
        number overallProgress "0-100"
        string status "active | completed | paused"
        date createdAt
        date updatedAt
    }
```

---

## 4. End-to-End Sequence & Data Flow Diagrams

### 4.1 Dual-Token JWT Authentication Flow

Artem implements a strict dual-token strategy. The **Access Token** is short-lived (15 minutes) and stored in memory or secure HTTP-only cookies. The **Refresh Token** is long-lived (7 days) and stored in a secure HTTP-only cookie with cryptographic rotation. If a stolen refresh token is reused, Artem invalidates all refresh tokens for that user immediately.

```mermaid
sequenceDiagram
    autonumber
    actor User as Candidate / User
    participant Browser as React SPA (Client)
    participant AuthRoute as Express Auth Route (/api/auth)
    participant AuthMW as JWT Middleware
    participant UserDB as MongoDB (Users Collection)

    Note over User,Browser: 1. User Login Phase
    User->>Browser: Enters email and password
    Browser->>AuthRoute: POST /api/auth/login { email, password }
    AuthRoute->>UserDB: findOne({ email }).select('+passwordHash +refreshTokens')
    UserDB-->>AuthRoute: Return user document
    AuthRoute->>AuthRoute: bcrypt.compare(password, passwordHash)
    
    alt Password Valid
        AuthRoute->>AuthRoute: generateTokens(userId, role)
        Note right of AuthRoute: Creates 15m Access Token & 7d Refresh Token
        AuthRoute->>UserDB: push new refreshToken into user.refreshTokens
        AuthRoute-->>Browser: Set HTTP-Only Cookies (accessToken, refreshToken) + return User profile
        Browser->>Browser: Update authStore (user: data, isAuthenticated: true)
    else Password Invalid
        AuthRoute-->>Browser: 401 Unauthorized { code: 'INVALID_CREDENTIALS' }
    end

    Note over User,Browser: 2. Authenticated API Call & Token Expiry
    Browser->>AuthMW: GET /api/interviews (Cookies automatically attached)
    AuthMW->>AuthMW: jwt.verify(accessToken, ACCESS_SECRET)
    
    alt Access Token Expired (15 minutes elapsed)
        AuthMW-->>Browser: 401 Unauthorized { code: 'TOKEN_EXPIRED' }
        Note over Browser: Axios Interceptor intercepts 401
        Browser->>AuthRoute: POST /api/auth/refresh-token (Cookies attached)
        AuthRoute->>AuthRoute: jwt.verify(refreshToken, REFRESH_SECRET)
        AuthRoute->>UserDB: findOne({ _id: decoded.id })
        
        alt Refresh Token in user.refreshTokens (Valid Rotation)
            AuthRoute->>AuthRoute: Remove old refreshToken, generate new pair
            AuthRoute->>UserDB: user.refreshTokens.push(newRefreshToken)
            AuthRoute-->>Browser: Set updated HTTP-Only Cookies
            Browser->>AuthMW: Replay original GET /api/interviews request
            AuthMW-->>Browser: 200 OK (Data returned transparently)
        else Refresh Token Missing / Reused (Token Theft Detected!)
            AuthRoute->>UserDB: user.refreshTokens = [] (Revoke ALL sessions)
            AuthRoute-->>Browser: 403 Forbidden { code: 'TOKEN_REUSE_DETECTED' }
            Browser->>Browser: authStore.logout(), redirect to /login
        end
    end
```

---

### 4.2 Real-Time Live Voice AI Interview Flow

The flagship Live Voice Interview operates through dual interaction paradigms: real-time streaming audio (via WebSockets/Web Audio) and conversational turn generation with speech synthesis fallback.

```mermaid
sequenceDiagram
    autonumber
    actor Candidate as Candidate
    participant UI as LiveVoiceInterview.tsx
    participant AudioAPI as Web Audio (AudioWorklet)
    participant Backend as Express Backend (/api/interviews)
    participant AIService as AI Multi-Provider Engine
    participant MongoDB as MongoDB (Interviews Collection)

    Candidate->>UI: Selects Track (e.g. Technical) & Clicks "Launch Voice Mode"
    UI->>Backend: POST /api/interviews/start { track: 'Technical', difficulty: 'Intermediate' }
    Backend->>MongoDB: Create Interview Document (status: 'in_progress')
    Backend-->>UI: Return { interviewId, initialQuestion: "Tell me about your experience..." }
    
    UI->>AudioAPI: Request getUserMedia({ audio: true })
    AudioAPI-->>UI: AudioContext initialized (16kHz PCM Stream)
    UI->>UI: Synthesize AI speech & animate 3D Avatar (speaking: true)

    Note over Candidate,UI: Conversational Turn Loop
    Candidate->>AudioAPI: Candidate speaks response into microphone
    AudioAPI->>UI: Stream raw Float32/Int16 PCM buffers
    UI->>UI: Calculate RMS volume -> Paint Canvas Audio Waveform

    Candidate->>UI: Pauses speaking (VAD silence threshold reached) OR clicks Send
    UI->>Backend: POST /api/interviews/:id/turn { userAudioTranscript, turnNumber }
    Backend->>AIService: generateInterviewTurn(transcript, history, track, difficulty)
    
    alt OpenAI Healthy
        AIService->>AIService: Call GPT-4o-mini (Structured Turn Prompt)
    else OpenAI Fails / Rate Limited
        AIService->>AIService: Fallback to Groq LLaMA-3.3-70b
    end
    
    AIService-->>Backend: Return { interviewerReply, isFollowUp, currentRubricScores }
    Backend->>MongoDB: Append turn to interview.turns array
    Backend-->>UI: Return interviewer text & TTS audio stream
    UI->>UI: Update LiveTranscriptPanel (Candidate + AI bubbles)
    UI->>AudioAPI: Play interviewer audio -> Avatar mouth movement sync

    Note over Candidate,UI: Interview Completion & Deep Rubric
    Candidate->>UI: Clicks "End Interview"
    UI->>Backend: POST /api/interviews/:id/complete
    Backend->>AIService: evaluateInterviewSession(turns, track)
    AIService-->>Backend: Comprehensive Rubric: Score/100, Metrics, Strengths, Weaknesses, Tips
    Backend->>MongoDB: Update interview (status: 'completed', evaluation: rubric)
    Backend-->>UI: Return Final Evaluation Payload
    UI->>UI: Display VoiceInterviewReport modal with scores, charts & retry recommendations
```

---

### 4.3 Coding Sandbox Execution Flow

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Candidate
    participant Monaco as Monaco Editor (Coding.tsx)
    participant Route as Coding Route (/api/problems/:id)
    participant Runner as Isolated Code Executor (Judge0 / Docker)
    participant LocalEval as Deterministic Fallback Engine
    participant DB as MongoDB (Submissions Collection)

    Dev->>Monaco: Types solution (Python / TypeScript / C++)
    Dev->>Monaco: Clicks "Run Code" (Runs sample tests)
    Monaco->>Route: POST /api/problems/:id/run { code, language }
    
    alt Code Executor Available (Port 5050)
        Route->>Runner: POST /execute { code, language, stdin, timeout: 5000 }
        Runner-->>Route: Return { stdout, stderr, exitCode, memoryKb, runtimeMs }
    else Code Executor Offline (Fallback Mode)
        Route->>LocalEval: evaluateLocally(code, sampleTestCases)
        LocalEval-->>Route: Return deterministic test outcomes
    end

    Route-->>Monaco: Return { success: true, testResults: [...] }
    Monaco->>Monaco: Paint Test Results (Green checks / Red diffs, Console output)

    Dev->>Monaco: Clicks "Submit Code" (Formal Grading)
    Monaco->>Route: POST /api/problems/:id/submit { code, language }
    Route->>Route: Fetch ALL test cases (including hidden validation tests)
    Route->>Runner: Execute full test matrix in sandbox
    Runner-->>Route: Full execution profile
    Route->>DB: Create Submission record (status: 'Accepted' | 'Wrong Answer')
    Route->>DB: Update User Progress (codingSolved count, language proficiency)
    Route-->>Monaco: Return Final Submission Assessment & Acceptance Animation
```

---

### 4.4 Resume Parsing, ATS Scoring & JD Matcher Flow

```mermaid
sequenceDiagram
    autonumber
    actor Candidate as Candidate
    participant Page as ResumeAnalyzer.tsx
    participant Route as Resume Route (/api/resume)
    participant Multer as Multer Upload Middleware
    participant Extractor as Text Extractor (pdf-parse / mammoth)
    participant AI as Multi-Provider AI Service
    participant DB as MongoDB (Resumes Collection)

    Candidate->>Page: Drops PDF / DOCX file (up to 5MB)
    Page->>Page: Client-side validation (MIME type, file size <= 5MB)
    Page->>Route: POST /api/resume/upload (multipart/form-data)
    Route->>Multer: Validate file format & stream to memory/disk
    
    alt File is PDF
        Route->>Extractor: pdf-parse(fileBuffer)
    else File is DOCX
        Route->>Extractor: mammoth.extractRawText({ buffer: fileBuffer })
    end
    
    Extractor-->>Route: Extracted Plain Text String
    
    alt Text length < 100 characters (Scanned / Image PDF)
        Route-->>Page: 400 Bad Request { code: 'UNREADABLE_FILE', message: 'We could not read text from this file. Try a text-based PDF or DOCX.' }
    else Text valid (>= 100 characters)
        Route->>AI: analyzeResume(extractedText)
        AI->>AI: Execute Structured ATS Prompt (Impact, Brevity, Style, Skills)
        AI-->>Route: JSON: { atsScore, sectionScores, skills, suggestions, missingKeywords }
        Route->>DB: Create/Update Resume document for user
        Route-->>Page: Return Complete ATS Analysis Payload
        Page->>Page: Render ProgressRings, extracted skills badges & improvement tips
    end

    Note over Candidate,Page: Job Description Matcher Sub-flow
    Candidate->>Page: Pastes Job Description (>= 50 characters)
    Page->>Page: Enable "Match Resume Against JD" button
    Page->>Route: POST /api/resume/:id/match-jd { jobDescription }
    Route->>AI: matchJobDescription(resumeText, jobDescription)
    AI-->>Route: JSON: { matchScore, matchedSkills, missingSkills, tailoredRecommendations }
    Route-->>Page: Return Match Breakdown & Keyword Insertion Plan
```

---

### 4.5 Question Bank & AI Evaluation Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Candidate
    participant QB as QuestionBank.tsx
    participant QRoute as Questions Route (/api/questions)
    participant AI as AI Engine (evaluateAnswer)
    participant DB as MongoDB (Questions & Progress)

    User->>QB: Applies filters (Track: Backend, Difficulty: Medium, Company: Google)
    QB->>QRoute: GET /api/questions?track=Backend&difficulty=medium&company=Google
    QRoute->>DB: Question.find(query).sort({ frequency: -1 })
    DB-->>QRoute: Filtered questions array
    QRoute-->>QB: Render interactive question cards

    User->>QB: Types or speaks answer to Question #42
    QB->>QRoute: POST /api/questions/42/evaluate { userAnswer, audioTranscript }
    QRoute->>AI: evaluateAnswer(questionText, sampleAnswer, criteria, userAnswer)
    AI-->>QRoute: Structured Score: { score: 85, feedback, rubric: { clarity, depth, accuracy } }
    QRoute->>DB: Update User Progress (weakAreas, skillProficiency)
    QRoute-->>QB: Display AI Grader Rubric with model answer comparison
```

---

### 4.6 Dynamic 4-Week AI Roadmap Generation Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Candidate
    participant Page as Roadmap.tsx
    participant Route as Roadmap Route (/api/roadmap)
    participant DB as MongoDB (Progress, Interviews, Roadmaps)
    participant AI as AI Engine (generatePersonalizedRoadmap)

    User->>Page: Navigates to Roadmap / Clicks "Generate Plan"
    Page->>Route: POST /api/roadmap/generate { targetRole: "Full Stack Engineer", weeks: 4 }
    Route->>DB: Aggregate User Interview Scores, Solved Problems & Weak Areas
    DB-->>Route: User Performance Profile (e.g. Weak in System Design, Strong in Frontend)
    
    Route->>AI: generatePersonalizedRoadmap(profile, targetRole, 4)
    Note right of AI: AI synthesizes 4 structured weeks with milestone themes & resource links
    AI-->>Route: JSON: { weeks: [ { weekNumber: 1, theme: "Data Structures Mastery", milestones: [...] }, ... ] }
    Route->>DB: Upsert Roadmap Document for User
    Route-->>Page: Return Structured Roadmap Payload
    Page->>Page: Render Interactive Roadmap Timeline with checkbox progress trackers
```

---

## 5. Security, Network & Middleware Topology

```
[ Incoming Client Request ]
           |
           v
+-------------------------------------------------------------+
| 1. Helmet Security Headers                                  |
|    - Content-Security-Policy (CSP)                          |
|    - X-DNS-Prefetch-Control, X-Frame-Options (DENY)         |
|    - Strict-Transport-Security (HSTS), X-Content-Type       |
+-------------------------------------------------------------+
           |
           v
+-------------------------------------------------------------+
| 2. Dynamic CORS Filtering                                   |
|    - Allowed Origins: localhost:5173, localhost:3000,       |
|      production domains (artem-ai-*.vercel.app)             |
|    - Access-Control-Allow-Credentials: true                 |
+-------------------------------------------------------------+
           |
           v
+-------------------------------------------------------------+
| 3. Express Rate Limiter                                     |
|    - General API: 100 requests per 15 minutes               |
|    - Sensitive Auth (Password reset/login): 10 req / 15 min |
+-------------------------------------------------------------+
           |
           v
+-------------------------------------------------------------+
| 4. Cookie Parser & Body Parsers                             |
|    - Signed / HttpOnly cookies extracted                    |
|    - JSON & URL-encoded payloads parsed (10MB limit)        |
+-------------------------------------------------------------+
           |
           v
+-------------------------------------------------------------+
| 5. Dual-Token JWT Guard                                     |
|    - Validates Bearer Authorization or HttpOnly cookie      |
|    - Injects req.user = { id, role }                        |
|    - Emits 401 on expiration, triggering client rotation     |
+-------------------------------------------------------------+
           |
           v
+-------------------------------------------------------------+
| 6. Route Controllers & Validation                           |
|    - Zod / Manual schema integrity validation               |
|    - Database queries via Mongoose Models                   |
+-------------------------------------------------------------+
           |
           v
+-------------------------------------------------------------+
| 7. Centralized Error Handler                                |
|    - Catches unhandled rejections                           |
|    - Converts Mongo errors (11000 duplicate) to 409 Conflict|
|    - Hides internal stack traces in production              |
+-------------------------------------------------------------+
```

---

## 6. Failure Modes & Graceful Degradation Matrix

| Subsystem | Potential Failure Mode | Detection Mechanism | System Reaction / Fallback Behavior |
|:---|:---|:---|:---|
| **AI LLM Engine** | OpenAI API quota exhausted, 500 error, or timeout | `try / catch` in `chatJSON` / `chat` | Automatic fallback cascade: **OpenAI -> Groq (Llama-3.3) -> Gemini 2.0 Flash**. If all fail, returns cached mock heuristic. |
| **Voice Channel** | Mic permission denied or audio device not found | Browser `getUserMedia` rejection | UI shows friendly diagnostic card with browser mic unblock instructions; activates **Text Mode Fallback** allowing typed answers. |
| **Voice Channel** | WebSocket connection timeout (>10s) or packet drop | WebSocket `onerror` / `onclose` event | Exponential backoff auto-retry (up to 3 attempts); prompts user with retry or text interview button. |
| **Code Executor** | Docker / Judge0 runner offline (Port 5050 unreachable) | `axios` connection refused error | Gracefully switches to **Deterministic Local Evaluator**, verifying basic input/output test assertions. |
| **Resume Parser** | Password-protected or scanned image PDF | `pdf-parse` returns < 100 extracted chars | Rejects upload before calling AI: *"We couldn't read text from this file. Try a text-based PDF or DOCX."* Zero token waste. |
| **Authentication** | Refresh token stolen and attempted in replay attack | Token not found in `user.refreshTokens` list | Immediately wipes **ALL** refresh tokens for that user ID, forcing re-authentication across all devices. |

---
*End of Artem Architecture and Data Flow Specification.*
