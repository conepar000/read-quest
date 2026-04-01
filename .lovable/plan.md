

# Book Quest — Logo, Color Palette, Google Auth Fix, MVP Polish & Testing

## 1. Logo & Branding Update
- Copy the uploaded `Book_Quest_Logo.jpg` to `src/assets/book-quest-logo.jpg`
- Replace the Zap icon + text in **AppLayout.tsx** header with the logo image
- Replace the Zap icon + text in **Auth.tsx** login page with the logo image
- Replace any other Zap icon branding in **Onboarding.tsx**

## 2. Color Palette Update (from logo)
The logo features a dark navy background (~`#1a1f3d`) with a multicolor book icon (green, blue, red/coral, yellow accents) and clean white text. Update `src/index.css` CSS variables:
- **Background**: shift from charcoal (`230 15% 8%`) to deep navy (`232 40% 11%`)
- **Card/surface**: navy-tinted (`232 35% 14%`)
- **Primary**: keep blue but shift slightly to match logo blue (`215 90% 55%`)
- **Accent colors**: add logo's green (`160 65% 50%`), coral/red (`5 75% 58%`), and gold (`42 90% 55%`) as CSS variables for use in gradients and highlights
- **Border/muted**: navy-tinted variants

## 3. Google Sign-In Fix
The white popup appearing and disappearing is a known issue in the preview environment — Google OAuth works correctly on the published URL. However, I'll also ensure the `handleGoogleSignIn` properly handles the `redirected` case per the Lovable Cloud SDK pattern:
```typescript
const result = await lovable.auth.signInWithOAuth("google", { ... });
if (result.error) { toast.error(...); return; }
if (result.redirected) { return; } // let redirect happen
```
The current code destructures `{ error }` and ignores `redirected`, which may cause issues.

## 4. Add More Books (MVP Expansion)
Create a new migration to seed ~30 additional popular/accessible books across genres to make the library feel complete for an MVP. Include modern bestsellers, YA, and accessible non-fiction alongside the existing classics — titles like *Atomic Habits*, *The Alchemist*, *Sapiens*, *Harry Potter*, *The Hunger Games*, *Educated*, etc.

## 5. MVP Polish
- Ensure all core flows work: signup → onboarding → dashboard → search → book detail → mark read → wishlist → achievements → AI coach
- Verify no dead routes or broken imports

## 6. End-to-End Integrity Testing
After implementation, publish the app and test:
- Email signup + login
- Google OAuth (on published URL)
- Forgot password flow
- Onboarding questionnaire
- Book search, detail view, mark as read
- Wishlist add/remove
- Achievement unlocking
- AI Coach chat
- Reading history with delete

## Technical Details

**Files to modify:**
- `src/assets/book-quest-logo.jpg` — new file (copy from upload)
- `src/index.css` — updated color palette
- `src/components/AppLayout.tsx` — logo image instead of icon
- `src/pages/Auth.tsx` — logo image + fix Google OAuth handler
- `src/pages/Onboarding.tsx` — logo image
- `src/pages/Dashboard.tsx` — update any branding references
- New Supabase migration — seed additional books

**No database schema changes** — only INSERT statements for new books.

