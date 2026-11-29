# Artem interface review

[Run the local app](http://127.0.0.1:5173/) · [Open the editable Figma file](https://www.figma.com/design/H8FlSyZzhJu0G7I0G6cG1i)

## Route checklist

Each check covers the route's rendered heading, visual review and horizontal layout at four viewport sizes. Screenshots show a guest or an isolated QA candidate, depending on the route. The API supplied the signed-in data. Scores in the screenshots belong to a disposable fixture and its practice sessions.

| Checked | URL | Page and contents | Screenshots |
| --- | --- | --- | --- |
| ✓ | `/` | LandingPage · Home, interactive interview example, practice tools, process, FAQ and footer | [desktop](screenshots/desktop-home.jpg) · [laptop](screenshots/laptop-home.jpg) · [tablet](screenshots/tablet-home.jpg) · [mobile](screenshots/mobile-home.jpg) |
| ✓ | `/privacy` | PrivacyPolicy · Privacy policy and return navigation | [desktop](screenshots/desktop-privacy.jpg) · [laptop](screenshots/laptop-privacy.jpg) · [tablet](screenshots/tablet-privacy.jpg) · [mobile](screenshots/mobile-privacy.jpg) |
| ✓ | `/terms` | TermsConditions · Terms and conditions and return navigation | [desktop](screenshots/desktop-terms.jpg) · [laptop](screenshots/laptop-terms.jpg) · [tablet](screenshots/tablet-terms.jpg) · [mobile](screenshots/mobile-terms.jpg) |
| ✓ | `/login` | Login · Email and password sign-in, validation and redirects | [desktop](screenshots/desktop-login.jpg) · [laptop](screenshots/laptop-login.jpg) · [tablet](screenshots/tablet-login.jpg) · [mobile](screenshots/mobile-login.jpg) |
| ✓ | `/register` | Register · Account creation and onboarding | [desktop](screenshots/desktop-register.jpg) · [laptop](screenshots/laptop-register.jpg) · [tablet](screenshots/tablet-register.jpg) · [mobile](screenshots/mobile-register.jpg) |
| ✓ | `/forgot-password` | ForgotPassword · Email entry and local confirmation state | [desktop](screenshots/desktop-forgot-password.jpg) · [laptop](screenshots/laptop-forgot-password.jpg) · [tablet](screenshots/tablet-forgot-password.jpg) · [mobile](screenshots/mobile-forgot-password.jpg) |
| ✓ | `/reset-password` | ResetPassword · New-password and confirmation fields | [desktop](screenshots/desktop-reset-password.jpg) · [laptop](screenshots/laptop-reset-password.jpg) · [tablet](screenshots/tablet-reset-password.jpg) · [mobile](screenshots/mobile-reset-password.jpg) |
| ✓ | `/verify-email` | VerifyEmail · Verification confirmation screen | [desktop](screenshots/desktop-verify-email.jpg) · [laptop](screenshots/laptop-verify-email.jpg) · [tablet](screenshots/tablet-verify-email.jpg) · [mobile](screenshots/mobile-verify-email.jpg) |
| ✓ | `/dashboard` | Dashboard · Readiness, activity, trends and practice shortcuts | [desktop](screenshots/desktop-dashboard.jpg) · [laptop](screenshots/laptop-dashboard.jpg) · [tablet](screenshots/tablet-dashboard.jpg) · [mobile](screenshots/mobile-dashboard.jpg) |
| ✓ | `/practice` | Practice · Topic directory and interview shortcuts | [desktop](screenshots/desktop-practice.jpg) · [laptop](screenshots/laptop-practice.jpg) · [tablet](screenshots/tablet-practice.jpg) · [mobile](screenshots/mobile-practice.jpg) |
| ✓ | `/questions` | QuestionBank · Subject directory, filters, bookmarks, model answers and practice | [desktop](screenshots/desktop-questions.jpg) · [laptop](screenshots/laptop-questions.jpg) · [tablet](screenshots/tablet-questions.jpg) · [mobile](screenshots/mobile-questions.jpg) |
| ✓ | `/coding` | Coding · Problem catalog, filters, code editor, example cases and submissions | [desktop](screenshots/desktop-coding.jpg) · [laptop](screenshots/laptop-coding.jpg) · [tablet](screenshots/tablet-coding.jpg) · [mobile](screenshots/mobile-coding.jpg) |
| ✓ | `/resume` | ResumeAnalyzer · Upload, analysis, scoring breakdown and document actions | [desktop](screenshots/desktop-resume.jpg) · [laptop](screenshots/laptop-resume.jpg) · [tablet](screenshots/tablet-resume.jpg) · [mobile](screenshots/mobile-resume.jpg) |
| ✓ | `/progress` | Progress · Readiness, topic analytics and interview history | [desktop](screenshots/desktop-progress.jpg) · [laptop](screenshots/laptop-progress.jpg) · [tablet](screenshots/tablet-progress.jpg) · [mobile](screenshots/mobile-progress.jpg) |
| ✓ | `/roadmap` | Roadmap · Role settings, skill gaps, weekly tasks and completion state | [desktop](screenshots/desktop-roadmap.jpg) · [laptop](screenshots/laptop-roadmap.jpg) · [tablet](screenshots/tablet-roadmap.jpg) · [mobile](screenshots/mobile-roadmap.jpg) |
| ✓ | `/profile` | Profile · Profile and account settings, security, notifications and danger zone | [desktop](screenshots/desktop-profile.jpg) · [laptop](screenshots/laptop-profile.jpg) · [tablet](screenshots/tablet-profile.jpg) · [mobile](screenshots/mobile-profile.jpg) |
| ✓ | `/ai-interview` | AIInterview · Mock interview selection and launch | [desktop](screenshots/desktop-ai-interview.jpg) · [laptop](screenshots/laptop-ai-interview.jpg) · [tablet](screenshots/tablet-ai-interview.jpg) · [mobile](screenshots/mobile-ai-interview.jpg) |
| ✓ | `/ai-interview/live` | LiveVoiceInterview · Configuration, live workspace, transcript, completion and retake | [desktop](screenshots/desktop-ai-interview-live.jpg) · [laptop](screenshots/laptop-ai-interview-live.jpg) · [tablet](screenshots/tablet-ai-interview-live.jpg) · [mobile](screenshots/mobile-ai-interview-live.jpg) |
| ✓ | `*` | NotFound · Unmatched URL recovery, visited at `/missing-page` | [desktop](screenshots/desktop-missing-page.jpg) · [laptop](screenshots/laptop-missing-page.jpg) · [tablet](screenshots/tablet-missing-page.jpg) · [mobile](screenshots/mobile-missing-page.jpg) |

The router also resolves five authenticated aliases. Each destination was verified at all four sizes.

| Checked | Alias | Destination |
| --- | --- | --- |
| ✓ | `/settings` | `/profile` |
| ✓ | `/interview` | `/ai-interview` |
| ✓ | `/voice` | `/ai-interview/live` |
| ✓ | `/resume-analyzer` | `/resume` |
| ✓ | `/question-bank` | `/questions` |

Features, process and FAQ live on the homepage at `#features`, `#how-it-works` and `#faq`. Interview history is a tab in Progress. Profile and résumé onboarding reuse their existing routes with `?onboarding=true`. The live room handles the setup, conversation and report within one URL.

## Visual review

| Viewport | Screen size | All routes |
| --- | --- | --- |
| Desktop | 1440 × 900 | [Desktop sheet](desktop-overview.jpg) |
| Laptop | 1280 × 800 | [Laptop sheet](laptop-overview.jpg) |
| Tablet | 768 × 1024 | [Tablet sheet](tablet-overview.jpg) |
| Mobile | 390 × 844 | [Mobile sheet](mobile-overview.jpg) |

The Figma file contains editable frames for the [homepage](https://www.figma.com/design/H8FlSyZzhJu0G7I0G6cG1i?node-id=5-20), [dashboard](https://www.figma.com/design/H8FlSyZzhJu0G7I0G6cG1i?node-id=7-22) and [sign-in screen](https://www.figma.com/design/H8FlSyZzhJu0G7I0G6cG1i?node-id=7-86).

### Inside the workflows

- [Question detail and answer tabs](screenshots/desktop-question-detail.jpg)
- [Coding problem and Monaco editor](screenshots/desktop-code-editor.jpg)
- [Résumé upload validation](screenshots/desktop-resume-validation.jpg)
- [Active interview on desktop](screenshots/desktop-active-interview.jpg) · [Active interview on mobile](screenshots/mobile-active-interview.jpg)
- [Interview evaluation report](screenshots/desktop-interview-report.jpg)

## Component inventory

| Area | Components and ownership |
| --- | --- |
| Routes and boundaries | `App.tsx` defines HomeRoute, GuestRoute, ProtectedRoute, NotFound, FullScreenLoader and PageLoader. The guards handle session restoration, profile completion and résumé onboarding. |
| Public site and account access | Brand, AuthLayout, LandingPage, InterviewPreview and SessionSample. The homepage and live room share InterviewQuestion. Native disclosures and anchors handle the FAQ and section navigation. |
| Workspace | AppLayout, Sidebar, TopBar and BottomNav. TopBar owns global search, notifications, theme switching and the profile menu. AppLayout provides route transitions and the scrolling content area. |
| Forms and selections | Button, Input, Textarea, Dropdown and Tabs, plus native selects, checkboxes, role choices, uploads and inline validation in their owning pages. |
| Cards, tables and feedback | Card, CardHeader, CardTitle, Badge, AIBadge, DifficultyBadge, Tooltip, Modal, Dialog, ToastContainer and useToast. Coding and analytics use page-owned tables and lists. |
| Loading and progress | AnimatedNumber, ProgressRing, ProgressBar, CircularProgress, Skeleton, SkeletonCard, SkeletonStat, SkeletonChart and SkeletonList. StateDisplay supplies EmptyState, ErrorState, LoadingState and ScoreCard. The separate EmptyState component also exists. |
| Interview | InterviewQuestion, InterviewerAvatar, AudioWaveform, VoiceControls, LiveTranscriptPanel, VoiceInterviewReport and useGeminiLiveInterview. Stored session state drives prompts, transcript, status and evaluation. |
| Module-specific views | Dashboard owns metrics and readiness details. QuestionBank owns filters and the answer/practice dialog. Coding owns Monaco, coaching and submissions. ResumeAnalyzer owns file selection, retry and analysis. Roadmap owns weekly tasks and role settings. Progress owns analytics tabs. Profile owns settings and onboarding. |
| Motion and interaction utilities | Framer Motion, shared route transitions, CSS transitions and reduced-motion preferences. Existing CursorSpotlight, Magnetic and TiltCard utilities remain in the source tree. |
| Theme, data and assets | Theme tokens in `Client/src/index.css`, shared layout styles in `workspace.css`, public styles in `pages/LandingPage.css`. Zustand holds auth and theme state. TanStack Query and the existing Axios client handle server data. Monaco and Recharts retain their existing roles. |

Warm ivory surfaces, near-black headings, cobalt actions and restrained lime accents connect the public site and workspace. The saved theme preference controls the signed-in interface. On narrow screens, the sidebar gives way to mobile navigation, the profile settings become a horizontal list, and the interview transcript has its own scrolling area.

## Verification

- **Routing and layout** — 76 screen captures and 20 alias checks passed. The route crawl recorded zero uncaught page errors, error-level console messages or horizontal overflow in either the document or workspace content area. [Route results](route-results.json)
- **Account and workspace** — Exercised rejected credentials, guest redirects, registration, password mismatch, real sign-in, profile onboarding, theme switching, search, notifications and readiness details.
- **Practice** — Opened model answers, persisted a bookmark, submitted a practice answer and verified the provider-error feedback. Filtered coding problems, opened Monaco, ran the existing sample preview and persisted a submission through the API. Verified a roadmap task after a reload and opened its role settings.
- **Interviews** — Tested both microphone denial and switching to text during session creation. Submitted two distinct answers, confirmed precisely two candidate turns in the final API response, and opened the evaluation. Verified that an early end shows an unscored summary and a retake creates a new session. [Interaction results](interaction-results.json)
- **Résumé** — Rejected an invalid file, uploaded a valid DOCX to the real API, checked the unavailable-provider response and recovered via the file chooser. The analysis layout was visually reviewed against a stored QA résumé.
- **Build and unit tests** — Client production build and ESLint passed. Vitest passed 17 client tests across four files and 55 server tests across eleven files.

## Service coverage

Interactive checks used a loopback API and disposable MongoDB data. External AI keys were disabled for this run. The interview report used Artem's existing fallback evaluator. Live microphone streaming, provider-generated interview and question grading, and successful AI résumé analysis still require a provider-backed check. The existing coding Run action is a local sample heuristic. Submission persistence was verified separately.

The forgot-password screen changes to a local confirmation, the reset-password screen has no submit handler, and the verification screen displays a static confirmation. Email delivery, reset-token handling and verification-token handling have no end-to-end coverage in this frontend.
