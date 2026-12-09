# WillFlow: Redesign Brief (PRD for design)

> Written from the code on `main` (Dec 2026). It describes what the app does today, every screen and state, the data each screen shows, and what the redesign should fix. Give the whole document to the designer.

---

## 1. Product in one paragraph

**WillFlow is a real-time AI voice coach.** You talk out loud to an animated AI coach, and it plays a role (interviewer, party guest, debate partner, language tutor) while it coaches you. During the conversation the app counts your filler words ("um", "like") and long pauses, guesses your emotional tone, and shows pronunciation fixes. Afterwards you get a report, earn XP, keep a daily streak and see your progress over time. The voice runs on Google Gemini Live, in the browser, with your microphone.

**Tagline in the app today:** "AI-Powered Confidence Coach"

**Who it's for**
- **Job seekers** practising interviews (behavioural STAR answers, debrief at the end).
- **Language learners** practising conversation and pronunciation in 8 languages.
- **Socially anxious people** practising small talk, with a breathing exercise first.
- **Anyone who wants to speak more fluently**, with fewer fillers and less hesitation.

**Core loop:** Pick a scenario → set it up → have a live voice conversation → read the report → earn XP and keep your streak → come back tomorrow (daily resources and streak).

**Platform:** Responsive web app (React + Tailwind). It must work on desktop and mobile browsers. It needs the microphone.

---

## 2. Brand and visual system today (keep, evolve or replace: designer's call)

| Token | Value | Use today |
|---|---|---|
| Brand blue ("Vandar Poel's Blue") | `#064f6e` (scale 50–900, 50 = `#e8f1f4`, 900 = `#041e2a`) | Nav bar, primary buttons, selected states |
| Accent orange ("Yellow Orange") | `#f99d1b` (100 `#fee8c4`, 400 `#fbb24d`, 600 `#d9820a`) | Record/go, Quick Start, streak pill. Always dark text on it, never white |
| Paper ("Sulphur Yellow") | `#f5ecc2`, light `#fffdf3`, line `#e3d49b` | Page background, soft cards |
| Ink | `#0d2530` | Body text |

- The palette is from Sanzo Wada, *A Dictionary of Colour Combinations*, no. 151.
- **Fonts:** Figtree (UI, body) and Zen Kaku Gothic New (display, headings).
- **Icons:** Font Awesome 6.
- **Scenario colour code:** blue = Professional, orange = Language, sulphur/paper = Social, ink = Fluency drill. Custom scenarios pick one of the four.
- **Motion:** fade-in, fade-in-up, scale-in, a subtle bounce and an audio "wave". All motion is switched off under `prefers-reduced-motion`.
- **Accessibility already in place:** visible focus ring (3px brand blue), aria-live for live alerts, and greetings tagged with `lang` and `dir="auto"`.

**Inconsistency to fix:** Many screens still use generic Tailwind slate, red, green, purple, indigo, yellow and orange instead of the palette. Examples: the analytics charts (orange, yellow and purple lines), the resource tiles (purple, blue, orange and teal), the pronunciation card (a blue→indigo gradient), the "Start Practice" button (slate-900), the "End Session" button (red), and the white cards on the paper background. The redesign should apply one system everywhere.

**Logo today:** an orange rounded square with a "wave-square" icon, next to the word "WillFlow". It is a placeholder, so a real mark is welcome.

---

## 3. Information architecture

The app has **no URL routes** today. Views switch inside one page, and several key views are modals. The redesign should propose a proper structure, for example tabs or a sidebar with real pages.

```
Auth (logged out)
 ├─ Sign up (default)
 ├─ Log in
 ├─ Forgot password
 └─ Reset password (code + new password)

App (logged in), with a top nav bar always visible
 ├─ Dashboard (home)
 │   ├─ → Session Setup → Live Session → Session Summary (modal)
 │   ├─ → Quick Start (skips setup, goes straight to a Fluency Booster live session)
 │   ├─ → Create Custom Scenario
 │   ├─ → Resource viewer (modal: video / podcast / article)
 │   ├─ → Analytics
 │   └─ → Session History → Session Report (modal) / Resume session
 ├─ Coach avatar editor (opened from the avatar in the nav)
 └─ Log out
```

**Navigation today:** the logo goes home, the avatar opens the avatar editor and the power icon logs you out. Every other screen is reached from cards on the dashboard and closed with "Back to Dashboard". There is no way to reach History or Analytics from the nav bar, and **no settings or profile page**.

---

## 4. Screens: content, actions and states

### 4.1 Auth screen
**Purpose:** create an account or sign in. Accounts are local to the browser for now, with no real backend.

**Layout today:** a centred card with a blue header (logo, "WillFlow", "AI-Powered Confidence Coach") and the form below it.

**Four views**
| View | Fields | Primary button | Secondary links |
|---|---|---|---|
| Sign up (default) | Full name, Email, Password (show/hide), Confirm password (show/hide) | Create Account | "Already have an account? Log In" |
| Log in | Email, Password (show/hide), "Forgot?" link | Sign In | "Don't have an account? Sign Up" |
| Forgot password | Email | Send Recovery Code | "Back to Login" |
| Reset password | Email (locked), Recovery code, New password | Reset Password | "Back to Login" |

**States to design**
- **Live email checking:** a spinner while checking, then a green check or a red cross.
- **Typo suggestion:** "Did you mean name@gmail.com?" as a tappable link.
- **Messages under the email field:** "This account already exists", a domain error, or a soft note ("Using an unrecognized domain. Verification might be slower.").
- **Banners:** an error banner (red) and a success banner (green).
- **Loading:** the button reads "Processing…" with a spinner.
- **Disabled:** the button is disabled until the email is valid.
- **Error messages:** "Full Name is required.", "Password must be at least 6 characters long.", "Passwords do not match.", "Incorrect password.", "No account found with this email."

**Opportunity:** there is no landing or marketing page and no onboarding. A new user lands straight on sign-up with no explanation of what the app does. Consider a short welcome and onboarding flow: pick your goal (interview, language, social, fluency), allow the microphone, and meet your coach.

---

### 4.2 Global nav bar (logged in)
- **Logo + "WillFlow":** goes home.
- **Pill (desktop only):** 🔥 "{n} Day Streak" | ⭐ "Level {n}".
- **User's name** (hidden on small screens).
- **Round avatar button:** opens the coach avatar editor.
- **Log out button:** a power icon.

---

### 4.3 Dashboard (home)
Two columns on desktop: the main area is 2/3 wide and a social panel is 1/3. It stacks on mobile.

**Main column, top to bottom**

1. **Progress hero card**
   - Avatar (96px) with a "Lvl N" badge.
   - Heading: "Keep it up, {name}!". Subheading: "You're making great progress on your fluency journey."
   - **Quick Start** button (orange, bolt icon), hidden on mobile today.
   - XP progress bar (blue→orange gradient), labelled "Level N" and "{x} XP to next level".
   - Level thresholds: 0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500 XP.

2. **Weekly Activity card**
   - A 7-day bar chart of minutes practised per day, with labels Sun–Sat and a hover tooltip ("12m").
   - A "View Analytics" link.

3. **Stats row** (two tiles)
   - 🔥 Day Streak: the count.
   - 🕒 "History & Stats": the number of sessions completed. Clicking it opens Session History.

4. **"Start a Practice Session"**: a grid of scenario cards (see 4.4) plus a dashed **"Create custom scenario"** card.

5. **"Daily Resources"**
   - 3 AI-generated items per day, cached for the day, each tailored to the user's level and weak spots.
   - Each card shows: a coloured icon tile (type icon), the title, a ✨ "AI generated" mark, the category, the duration and a "+{xp} XP" badge.
   - States: "Curating…" while loading, and "Check back tomorrow for new resources." when empty.
   - Fallback items: "The Art of Small Talk", "Top 10 Tech Interview Questions", "Intonation & Stress", "Body Language Basics".

**Side column: Friends panel** (see 4.11)

---

### 4.4 Scenario card (a component)
- **Content:** an icon tile in the category colour, a category label (Professional / Language / Social / Fluency drill / Custom), the title, a description and a "Start session →" affordance.
- **Custom scenarios** also get a delete (trash) button, which asks for confirmation.

**The four built-in scenarios**
| Title | Category / colour | Description | What happens |
|---|---|---|---|
| Job Interview | Professional / blue | "Practise behavioural and role-specific questions for the job you want, with a debrief at the end." | A hiring manager called "Alex" asks your role, then "Tell me about yourself", then 3–4 behavioural questions, one role-specific question and your questions for them. It ends with a debrief: 2 strengths and 2 things to improve. Beginner and intermediate levels get "Quick note:" tips after each answer. |
| Language Tutor | Learning / orange | "Conversation, grammar and pronunciation practice in eight languages, at your level." | A tutor converses in the chosen language, gives gentle corrections and pronunciation tips. How much English it uses depends on the level. |
| Social Confidence | Social / sulphur | "Calm your nerves with a breathing exercise, then practise starting a conversation at a party." | First a 4-7-8 breathing exercise, which is a full-screen visual. Then a role-play with "Sam" at a house party. "Coach here:" feedback comes after about 5 exchanges. |
| Fluency Booster | Fluency / ink | "A fast, friendly debate to cut hesitation and filler words." | A playful debate on a light topic (cats or dogs, and so on). You argue for about 30 seconds, the coach rebuts, and every 3 rounds you get a fluency note. Sides swap after about 4 rounds. |

---

### 4.5 Session Setup
Reached by tapping a scenario. Single column, max width about 640px.

- **Header:** "Back to Dashboard", the scenario icon tile, the title and "Configure your session preferences."
- **Language to Practice** (highlighted card): a 4×2 grid of **language cards**. Each card shows the greeting in the native script, large (Hello, Hola, Bonjour, Hallo, Hoi, 你好, Привет, مرحبا), the English name and the native name. A selected card turns blue with a check. **This is shown for every scenario, not only the tutor.**
- **Coach's Voice:** a gender filter (All / Male / Female) and a grid of voices, each with a name and style:
  - Puck: Neutral, Clear
  - Charon: Deep, Authoritative
  - Kore: Calm, Soothing
  - Fenrir: Energetic, Intense
  - Zephyr: Friendly, Higher Pitch
  - Aoede: Professional, Elegant

  There is no voice preview today, and a "play sample" control would help.
- **Difficulty:** Beginner / Intermediate / Advanced. Each has a description in the data ("Simple words, slower pace, helpful tips." / "Natural conversation, standard vocabulary." / "Complex topics, fast pace, strict feedback."), but the descriptions aren't shown today.
- **Recording Profile:** Standard / Studio quality (✨). Helper text: "Studio profile applies advanced EQ and normalization for crystal-clear playback."
- **Customize Coach's Focus:** a free-text box. Placeholder: "e.g., 'Focus on technical business vocabulary' or 'Be more critical about my pronunciation'".
- **"Start Practice"** button (▶).

**Also in the data but not in the UI:** a speech speed setting (Slow 0.8× / Normal 1.0× / Fast 1.2×). Decide whether to show it.

**Opportunities:**
- The form is long. Smart defaults, an "advanced options" section, and remembering the last-used settings would shorten it.
- Request microphone permission before the session starts, here rather than mid-call.

---

### 4.6 Live Session (the hero screen: spend the most design effort here)
A large panel that is about 650px tall on desktop. Above it is an "← Abort Session" link.

**Left/main area**
- **Header:** the scenario icon and title, and a status dot with text (connecting / connected / disconnected / error / "Calming Exercise"). On the right is an **"End Session"** button.
- **Animated coach character** (SVG, about 150–180px), drawn from the user's avatar settings. It reacts to the audio:
  - **Speaking:** lip-sync, a head bob and a blue voice ring.
  - **Listening:** leans in, raises its brows, nods, and shows an orange ring that follows the user's voice.
  - **Idle:** breathes, blinks and lets its eyes drift.
  - **Connecting:** sleepy eyes and a dashed, rotating ring.
  - **Breathing exercise:** eyes closed, shoulders rising and falling.
  - **Emotion:** softer and more empathetic if the user sounds nervous, brighter if they sound confident.
- **Caption under the coach:** "Your coach is joining…" / "Coach is speaking" / "Your turn. I'm listening" / "Breathe with me" / "Session paused".
- **Perception chips:** "You sound {confident / hesitant / nervous / excited / neutral / frustrated}" with an icon, and "Intent: {…}".
- **Live toasts** (2 seconds each): "Filler word detected" (orange) and "Long pause" (blue).
- **Transcript:** chat bubbles. User bubbles are dark and right-aligned; coach bubbles are white and left-aligned. It auto-scrolls, and scrolling up loads older messages ("Scroll up for more").
- **Bottom bar:** a mic input level visualiser and the text "Listening…" / "Coach Speaking" / "Breathe with your Coach".

**Right sidebar (320px), "Fluency Metrics"**
- **Two counters:** Fillers and Hesitations. Each pulses when it goes up, and turns orange or red above a threshold.
- **"Pronunciation Coach":** the latest fix as a featured card (the word in quotes, a "Live Fix" badge and the correction). The empty state reads "Waiting for Speech".
- **"Previous Corrections":** a list of up to 15 earlier fixes.

**Overlays and states**
- **Connecting:** a spinner, "Connecting to AI Coach", and "Establishing live voice stream… Please grant microphone access if prompted."
- **Error or disconnected:** "Connection Failed" or "Session Disconnected", the error message, and the buttons **Retry Connection** and **Exit Session**.
- **Breathing exercise:** a full-panel overlay with an expanding/contracting orb and the phases "Inhale Deeply / Fill your lungs with confidence", "Hold Your Breath / Center your thoughts" and "Exhale Slowly / Release all tension".

**Missing controls to consider:** mute, pause, a "save and finish later" option (the data model already supports `saved` sessions), a timer, hiding the transcript (voice-first focus mode), a mobile layout where the sidebar becomes a bottom sheet, and an "End session" confirmation.

---

### 4.7 Session Summary (modal after a session; also reused as the "Session Report" from History)
- **Header:** "Session Complete!" (or "Session Report" when opened from History) and "+{XP} XP Earned", with decorative stars and a trophy.
  - XP formula: 10 per minute + 50, plus 20 if the tone was Confident or Excited.
- **Four tabs: Overview, Grammar, Tips, Transcript.**
  - **Overview:**
    - Hesitation Score (big number, "Lower is better").
    - Fillers, Awkward Pauses, Fluency (0–100) and Tone (dominant emotion).
    - **Download Recording** (a .wav file).
    - **"Next Steps":** 2–3 suggested scenarios to try next.
  - **Grammar:** cards with ✗ Original → ✓ Improved and the rule that was broken. Empty state: "Perfect Grammar!".
  - **Tips:** numbered "Coaching Insight" cards. Empty state: "No specific tips available."
  - **Transcript:** the full conversation as bubbles.
- **Footer:** "Back to Dashboard".

**Data also available but not shown:** pace (words per minute), filler words per minute, vocabulary score (0–100) and intent.

> ⚠️ The AI analysis that fills Grammar, Fluency, Vocabulary and Tips exists (`services/feedbackEngine.ts`) but **isn't connected yet**, so today those tabs usually show their empty states. Design the full state; the engineers will connect it.

**Opportunity:** turn this into a proper, celebratory results page:
- A score or grade.
- A comparison with your last session ("3 fewer fillers than last time").
- A level-up moment.
- Streak continuation.
- A playable recording with the transcript synced to it.

---

### 4.8 Session History
- **Header:** "Back to Dashboard", "Session History" and "Review and resume your past conversations."
- **List of sessions, newest first.** Each row shows:
  - The scenario title.
  - A difficulty badge.
  - The date and time.
  - The duration ("4m 32s").
  - The filler count.
  - A "SAVED" tag for unfinished sessions.
  - Actions: **Transcript** (opens the Session Report modal) and **Resume** (continues the conversation with its context).
- **Empty state:** "No History Yet / Complete a session to see it here."
- **Opportunity:** filters (by scenario, date or language), search, and a small score per row.

---

### 4.9 Performance Analytics
- **Header:** "Performance Analytics", "Deep dive into your fluency, confidence, and growth metrics." and "{n} Sessions Analyzed".
- **Four KPI cards:**
  - Total Practice (hours).
  - Avg Fillers/Min ("Improving" if under 3).
  - Confidence Rate (% of sessions where the tone was Confident or Excited).
  - Vocab Growth (points, "Steady").
- **Three line charts** covering the last 10 sessions:
  - "Fluency Trends": fillers per minute, lower is better.
  - "Confidence Arc": an emotion score from 0 to 100.
  - "Vocabulary & Complexity": cumulative points.

  Each chart has hover tooltips. With fewer than 2 sessions it shows "Complete more sessions to see trends".
- **"AI Insights" card:** two short sentences of advice based on the numbers.
- **Empty state:** "No Analytics Available / Complete a few sessions to generate insights."
- **Opportunity:**
  - Merge this with History into one "Progress" area.
  - Add per-scenario and per-language breakdowns, a streak calendar or heatmap, and personal bests.

---

### 4.10 Create Custom Scenario
- **Header:** "Back to Dashboard", "Create Custom Scenario", "Design a unique practice session tailored to your needs." and a **Save Scenario** button.
- **Fields:**
  - **Scenario Title** (placeholder "e.g., Salary Negotiation").
  - **Description** ("What is the goal of this session?").
  - **System Instructions (AI Persona):** a long text field. Help text: "Describe how the AI should behave. Be specific about the role, tone, and starting line." The placeholder is a stubborn-landlord example.
  - **AI Voice:** 6 chips.
  - **Tile colour:** 4 swatches (Blue, Orange, Sulphur, Ink).
  - **Icon:** 13 options (briefcase, language, cheers, bolt, book, heart, plane, code, gavel, stethoscope, user-tie, comment, coffee).
- **Live preview** of the card.
- **Validation:** today it is a browser `alert("Please fill in all fields")`. Replace it with inline errors.
- **Opportunity:** templates or examples, AI help ("describe it in one line and we'll write the persona"), and a way to edit an existing custom scenario (today you can only delete).

---

### 4.11 Friends panel (dashboard side column)
- **Tabs:** Partners | Leaderboard.
- **Partners tab:**
  - An "Add Friend" button opens an inline form ("Enter Username", then **Add**).
  - Each row shows the friend's avatar, an online dot, their name, "Lvl N", "Online" or "Last seen {x}", and a call button that appears on hover.
- **Leaderboard tab:** friends ranked by level, with a crown for #1 and "#2", "#3" and so on after that. Each row shows XP and level.
- **Empty state:** "No friends yet."

> ⚠️ This is a **mock** today. Adding a friend creates a fake person with a random level and online status. The call button does nothing, and leaderboard XP is random. The user isn't on their own leaderboard. Design it as a real feature (invite link, the user ranked among friends, practise-together or challenge), or treat it as lower priority.

---

### 4.12 Coach Avatar editor
- **Header:** "Customize Your Coach", "Design the AI persona you'll be practicing with." and "Back to Dashboard".
- **Left:** a large live preview ("Live Preview").
- **Right:** three tabs.
  - **Body & Face:** presentation (male / female), skin tone (5 swatches) and background colour (5).
  - **Hair & Head:** style (bald, short, spiky, curly, long, bun) and hair colour (5, hidden when bald).
  - **Style & Extras:** clothing colour (5) and accessory (none, glasses, headset).
- **Actions:** Cancel and **Save Coach**.

**Note:** this one avatar is used both as **the user's profile picture** in the nav and friends list, and as **the coach character** in live sessions. That is confusing, so the redesign should separate "my profile" from "my coach" or explain the link. The swatch colours (default blue `#3B82F6` and so on) are off-palette.

---

### 4.13 Resource viewer (modal)
- **Header:** a coloured band with the type icon, the title, a category pill and a close button.
- **Body by type:**
  - **Video:** an AI-generated image with an audio player on top of it. This is not real video; it is narrated audio over a still image. If generation fails: "Playback unavailable".
  - **Podcast:** a cover tile, the title, "AI Coach & Student", an audio player and a description.
  - **Article:** "{n} min Read • AI Generated" and the generated text.
- **Loading:** "Generating Content… / AI is creating your personalized lesson." (generation takes a few seconds).
- **Footer:** 🏆 "Completion Reward +{xp} XP" and **Complete Resource ✓**.

---

## 5. Data the UI can show (for content-rich designs)

- **User:** name, email, avatar, XP, level (1–10), streak (days), sessions completed, last session date, friends, history.
- **Session settings:** language, difficulty, voice, audio quality, custom focus text (and speed, not yet exposed).
- **Session report:**
  - Duration, filler count, fillers per minute, awkward-pause count, hesitation score, pace (WPM).
  - Dominant emotion (Confident / Excited / Neutral / Hesitant / Nervous / Frustrated) and intent.
  - Fluency score, vocabulary score, grammar corrections (original / correction / rule), confidence tips.
  - Full transcript and the audio recording.
- **Live, during a session:** input and output audio levels, coach speaking or listening, breathing phase, emotion and intent, filler and pause events, pronunciation tips (word + correction).
- **Languages:** English, Spanish, French, German, Dutch, Chinese (Mandarin), Russian, Arabic. **Arabic is right-to-left and Chinese is CJK**, so test greetings and transcripts in both.

---

## 6. Known UX problems to solve in the redesign

1. **No real navigation or URLs.** History, Analytics and settings are hidden behind dashboard cards, and the back button and deep links don't work.
2. **The dashboard is crowded:** hero, chart, stats, scenarios, resources and friends all on one page. The main action (start practising) isn't the clear focus, and Quick Start is hidden on mobile.
3. **The palette isn't applied consistently** (see §2). The page is paper-coloured, but many cards are white, slate or colourful.
4. **The live session is a fixed-height box on desktop** and doesn't adapt well to mobile. The 320px sidebar stacks under the chat on phones.
5. **The setup form is long** for a "just let me talk" product. The language picker shows for every scenario.
6. **The summary is a cramped modal** for what should be a rewarding moment. Several tabs are usually empty for now.
7. **The avatar is used for both the user and the coach.**
8. **Social features are fake.**
9. **No onboarding, no profile or settings page, and no microphone pre-check.**
10. **Inconsistent icon and badge styles**, and many ALL-CAPS micro-labels.
11. **Native dialogs** (`alert`, `confirm`) for validation and deletion.

---

## 7. Design requirements and constraints

- **Responsive:** design mobile (375px) and desktop (1280–1440px) for every main screen. A tablet layout is a nice extra.
- **Voice-first:** the live session must work with eyes mostly off the screen. Give it big, calm, glanceable states (coach speaking, your turn, paused) and avoid busy movement.
- **Accessibility:** WCAG AA contrast (orange needs dark text), visible focus states, reduced-motion variants for the coach, breathing orb and toasts, and screen-reader announcements for live alerts. Don't rely on colour alone for state.
- **Internationalisation:** RTL support (Arabic) and CJK glyphs in transcripts and greetings.
- **Tone of voice:** warm, encouraging and calm, never judgmental. Use British spelling in the copy ("Practise", "colour").
- **Tech:** React 19, Tailwind 3 and Font Awesome today. A design that maps cleanly to Tailwind tokens and reusable components is preferred.

---

## 8. What to ask Claude Design to produce

1. A **design system**: colour tokens (light, and ideally dark), type scale, spacing, radius, shadows, and these components: buttons, inputs, chips, tabs, cards, badges, toasts, modals or sheets, progress bar, stat tile, chart style and empty states.
2. A **new navigation and information architecture** (for example a bottom tab bar on mobile and a sidebar on desktop: Home · Practise · Progress · Profile).
3. **High-fidelity screens** (mobile and desktop):
   - Welcome and onboarding.
   - Auth (4 views).
   - Home.
   - Scenario library.
   - Session setup.
   - **Live session** (connecting, coach speaking, your turn, breathing exercise, error).
   - Session results.
   - Progress (history and analytics).
   - Custom scenario builder.
   - Resource viewer.
   - Friends and leaderboard.
   - Coach customisation.
   - Profile and settings.
4. **Key states** for each: loading, empty, error and success.
5. A **logo or wordmark** idea for WillFlow.
