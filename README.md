# WhatsApp & Insta Wrapped of the Year 💬✨

Turn any exported 1-on-1 WhatsApp or Instagram chat into a cute, story-style recap — **100% in your browser**.

## Screenshots (Demo Chat)

| Upload Screen | Intro Slide | Who Ghosts Whom | Summary Card |
| :---: | :---: | :---: | :---: |
| ![Upload Screen](docs/screenshots/upload.png) | ![Intro Slide](docs/screenshots/slide-intro.png) | ![Ghosting Slide](docs/screenshots/slide-ghosting.png) | ![Summary Card](docs/screenshots/slide-summary.png) |

---

## How It Works

```
Export chat (.txt or .zip, without media)
  → Import into WhatsApp Wrapped
    → Parsed locally in your browser (Android & iPhone formats)
      → Stats computed in-memory
        → Swipe or tap through 9 pastel story slides
          → Download the final summary card as a PNG
```

---

## Privacy First 🔒

- **100% client-side:** All file reading (including `.zip` extraction), parsing, and stat calculations happen strictly in browser memory.
- **Zero uploads:** No backend, no database, no analytics, and no external API calls. Your chat data never leaves your device.

---

## What Each Slide Shows & How It's Calculated

1. **Intro** — Both participant names, the start/end dates of the chat, and total days spanned.
2. **Total Chatter** — Total message count, percentage split between both people, who texts more, and the single most active calendar day.
3. **Who Approaches First** — Counts how many times each person started a conversation. A new conversation is counted on the first message and whenever someone texts after **6+ hours of silence**.
4. **Who Ghosts Whom** — Median reply time per person (when replying to the other person) and the longest single wait. **Gaps after obvious goodbyes or good nights** (e.g. `good night`, `gn`, `bye`, `so ja`, `take care`) are **excluded** so overnight sleep doesn't count as ghosting.
5. **Signature Emojis** — Top 3 most-used emojis per person. Uses `Intl.Segmenter` (`grapheme` granularity) so combined ZWJ and skin-tone emojis (like `❤️‍🔥` and `🫶🏽`) are counted as single emojis. Media placeholders and deleted messages are excluded.
6. **Favourite Words** — Top 5 most-used words per person, filtering out URLs, numbers, media/deleted placeholders, and common English & Hinglish filler words (`the`, `is`, `and`, `hai`, `ka`, `ki`, `ko`, etc.).
7. **Night Owl or Early Bird** — 24-hour message distribution per person, peak hour, and chronotype classification (`Night Owl`, `Early Bird`, or `Afternoon Vibes`).
8. **Streak & Busiest Month** — Longest consecutive daily chat streak (calendar days with at least one message) and the month with the highest message volume.
9. **Summary Card** — A shareable recap card combining your top stats, downloadable as a high-resolution PNG.

---

## How to Export a Chat (Without Media)

### Android
1. Open the chat → tap **⋮** (top right) → **More**.
2. Tap **Export chat** → choose **Without media**.
3. Save or share the `.txt` or `.zip` file and upload it into the app.

### iPhone
1. Open the chat → tap the **contact name** at the top.
2. Scroll down → tap **Export Chat** → **Without Media**.
3. Save the `.zip` to Files and upload it into the app.

---

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **Framer Motion** (slide transitions, floating emojis, swipe gestures)
- **JSZip** (client-side `.zip` extraction)
- **html-to-image** (PNG summary card export)
- **Vitest** (unit tests)

---

## Local Setup & Tests

Requires **Node.js 24+** (see `.nvmrc` and `package.json` `engines`).

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run unit tests
npm test

# Type-check and build for production
npm run build
```

---

## Deploying to Vercel

1. Import the `whatsapp-wrapped` repository in [Vercel](https://vercel.com/new).
2. Confirm the Vite project settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Node.js Version:** `24.x`
3. Click **Deploy** (no environment variables are required).

---

## Project Structure

```text
whatsapp-wrapped/
├── docs/screenshots/          # Demo-chat screenshots used in README
├── src/
│   ├── components/
│   │   ├── slides/
│   │   │   └── StorySlides.tsx
│   │   ├── FloatingEmojis.tsx
│   │   ├── StoryPlayer.tsx
│   │   └── UploadScreen.tsx
│   ├── lib/
│   │   ├── __tests__/
│   │   │   ├── parser.test.ts
│   │   │   └── stats.test.ts
│   │   ├── formatters.ts
│   │   ├── parser.ts
│   │   └── stats.ts
│   ├── sample/
│   │   └── demoChat.ts        # Fake sample chat for "Try demo"
│   ├── types/
│   │   └── chat.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .gitignore
├── .nvmrc
└── package.json
```

---

## Current Limits

- **Two-person chats only:** Version 1 is designed for 1-on-1 chats. Uploading a group chat export will display a friendly "coming soon" message.
