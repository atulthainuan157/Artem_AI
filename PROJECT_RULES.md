# Artem AI — Project Standards & Anti-Vibe-Product Rules

> **Core Philosophy**: Artem AI is a serious, technical interview-preparation platform engineered for software developers. We build high-utility, reliable, and authentic software. We strictly reject superficial "vibe product" gimmicks, fake social proof, and AI-generated slop.

---

## 1. Visual & Design Non-Negotiables

### No Purple Gradients
- **Rule**: Never use purple, violet, or magenta gradients in buttons, text highlights, glows, backgrounds, or borders.
- **Palette**: Use clean, authoritative neutrals (slate/navy/zinc) paired with purposeful primary blues (`#2563EB`, `#3B82F6`) or crisp monochrome accents. Keep contrast high and borders well-defined.

### No Pill-Shaped Buttons or Badges
- **Rule**: Do not use `rounded-full` for standard buttons, action triggers, or informative badges.
- **Specification**: Use standard structural border radiuses:
  - Buttons: `rounded-md` (6px) or `rounded-lg` (8px).
  - Badges / Tags: `rounded-md` (6px) or `rounded` (4px).
  - *Exception*: Circular icon-only indicators (e.g. status dots or user avatar circles) may use circular containers where geometry demands it, but buttons and badges must remain rectangular with standard corner radiuses.

### No Cursor Animations or Interactive Gimmicks
- **Rule**: Never use custom cursor trails, radial cursor spotlights (`CursorSpotlight`), magnetic cursor tracking (`Magnetic`), or custom PNG cursor pointers.
- **Specification**: Rely exclusively on standard browser cursors (`default`, `pointer`, `text`, `col-resize`).

### No Over-The-Top Scroll Animations or Background Orbs
- **Rule**: No 3D perspective tilting (`rotateX`, `rotateY`), dizzying parallax scroll warps, or floating ambient color orbs.
- **Specification**: UI transitions should be subtle, fast (<200ms), purposeful, and fully respectful of `prefers-reduced-motion`. Let the product interface speak for itself.

### No Emoji Icons
- **Rule**: Never use emoji characters (e.g. 🚀, ✨, 🔥, 💡, 🤖) as UI icons, section badges, or feature bullet points.
- **Specification**: Use clean, scalable SVG vector icons exclusively (Lucide React).

---

## 2. Copywriting & Content Standards

### No Vague Hero Text
- **Rule**: Avoid nebulous startup poetry (e.g. "Supercharge your potential into the stratosphere").
- **Specification**: Hero headlines and subheadings must be concrete, direct, and technically accurate. State exactly what Artem AI is and what it does for the user within 3 seconds of reading.

### No Em Dashes (`—`)
- **Rule**: Do not use em dashes (`—`) in user-facing copy, headers, button labels, or metadata.
- **Specification**: Use standard punctuation: colons, commas, parentheses, or separate concise sentences.

### No AI-Slop Copy
- **Rule**: Avoid generic corporate filler, hyperactive buzzwords, and stereotypical AI phrases (e.g. "delve", "tapestry", "testament", "seamlessly elevate", "game-changing", "unleash").
- **Specification**: Write clean, concise, technical, human copy. Focus on capabilities, accuracy, performance, and real developer workflows.

### No AI-Slop Photos
- **Rule**: Never use AI-generated stock photography (e.g. synthetic smiling faces with artificial lighting or fake conference rooms).
- **Specification**: Use real UI product screenshots, live code editor mockups, data visualizations, and clear technical architecture diagrams.

---

## 3. Social Proof & Metric Integrity

### Zero Fake Reviews
- **Rule**: Never fabricate customer testimonials, quotes, or user reviews. If real user testimonials have not been collected and verified with user consent, omit the section entirely.

### Zero Fake Metrics or Customer Counters
- **Rule**: Never display fabricated statistics (e.g. "100,000+ developers hired", "99.8% pass rate") or animated counting tickers that manufacture artificial activity.
- **Specification**: Only display genuine, verified platform metrics or real user progress statistics derived from their actual practice history.

---

## 4. Pre-Launch Hard Gates

The platform shall NOT launch to production until ALL five of the following requirements are met and verified:

1. [ ] **Custom Domain Connected**: Configured with production SSL/TLS certificate and verified DNS records.
2. [ ] **Favicon Added**: Crisp, lightweight SVG and ICO favicons in place and correctly referenced across all HTML headers.
3. [ ] **"Made with AI" Tag Removed**: Ensure no platform, builder, or framework watermarks ("Made with AI", "Built with AI") exist anywhere in the application or footer.
4. [ ] **Privacy Policy Page Live**: Accessible at `/privacy` covering account data, resume uploads, voice recording, LLM processing, encryption, and deletion rights.
5. [ ] **Terms and Conditions Page Live**: Accessible at `/terms` covering platform terms of service, user rights, data ownership, acceptable use, and limitation of liability.

---

## 5. Engineering Quality: Make No Mistakes

1. **Type Safety**: Zero TypeScript errors (`tsc -b` must pass clean).
2. **Test Verification**: Vitest unit and integration test suite must pass before any commit.
3. **Lint & Code Hygiene**: ESLint must run clean with no dangling unused imports or broken syntax.
4. **Empirical Proof**: Always verify changes by running the test suite and build verification commands before declaring completion.

