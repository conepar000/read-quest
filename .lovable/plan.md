

# Lexis — Implementation Plan (No Auth, Core App)

Skip authentication entirely for now. Build the full app experience with a mock user profile stored in localStorage so we can focus on the reading gamification UI.

## Step 1: Design System & App Shell

- Update CSS variables for dark mode: deep charcoal background, electric blue primary accent
- Add Geist Sans + Mono fonts
- Create app layout with sidebar/top nav (Dashboard, Search)
- Tagline: "Stop Scrolling. Start Ascending."

## Step 2: Connect Supabase & Database

- Connect Supabase (Lovable Cloud)
- Create **`books`** table: title, author, synopsis, cover_url, genre, difficulty_score (1-10), lexical_density, syntactic_complexity, abstractness
- Seed ~30 books across difficulty levels 1-10 with pre-calculated scores and synopses
- RLS: public read access on books

## Step 3: LQ Score Engine + Local Profile

- `calculateLQGain(currentLQ, bookDifficulty)` — ELO-style formula
- Rank title thresholds (Casual Reader → Literary Titan)
- Store user LQ, reading history, and preferences in localStorage (swap to Supabase auth later)
- Animated score counter component using requestAnimationFrame

## Step 4: Dashboard (`/`)

- Large animated LQ score (Geist Mono, `text-6xl`)
- Rank title badge
- Stats row: books completed, avg difficulty, LQ trend
- Reading history list with difficulty badges and LQ earned
- "Next Challenge" recommendation card

## Step 5: Book Search (`/search`)

- Search input querying Supabase books table (ilike on title/author)
- Result cards: title, author, difficulty stars (1-10), genre badge
- Shadow-based depth, no borders

## Step 6: Book Detail (`/book/:id`)

- Title, author, synopsis, difficulty stars
- "The Calculation" breakdown: progress bars for lexical density, syntactic complexity, abstractness with explanations
- "Mark as Read" button → LQ gain calculation → animated score update → save to localStorage history

## New Files

```text
src/
  pages/Dashboard.tsx
  pages/Search.tsx
  pages/BookDetail.tsx
  components/AppLayout.tsx
  components/LQScoreDisplay.tsx
  components/BookCard.tsx
  components/DifficultyBreakdown.tsx
  components/NextChallenge.tsx
  components/ReadingHistory.tsx
  lib/lq-engine.ts
  lib/local-profile.ts
```

