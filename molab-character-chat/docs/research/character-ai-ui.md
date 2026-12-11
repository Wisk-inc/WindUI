# Character.AI web app (2025-2026): build-ready UI/UX spec for a self-hosted look-alike

Compiled 2026-12-11 as the design basis for the foxfire app in this folder. Where this spec and the app differ, the app's code is the final word.

**Purpose.** This spec covers how to reproduce the *structure* of the Character.AI web app: layout, controls, workflow, labels, limits, visual style and data model. It deliberately leaves out the logo, name, trademarks, proprietary font, model names and assets. Section 0.3 suggests neutral substitutes for those.

---

## 0. Read me first

### 0.1 Confidence tags used throughout

| Tag | Meaning |
|---|---|
| **[OFF]** | Official Character.AI source: support.character.ai help center, blog.character.ai or book.character.ai. Seen through search-engine summaries of those pages. |
| **[API]** | Read directly from unofficial client source code downloaded from PyPI/npm. Exact field names and endpoints. Reflects the backend contract at each package's release date. |
| **[PRESS]** | Mainstream press (TechCrunch, Engadget, Digital Trends, Tom's Guide, STAT News), or several independent third-party reports that agree. |
| **[3P]** | Single third-party or community source: blog, userstyle, design-token analysis or how-to guide. Plausible but unverified. |
| **[UNV]** | Unverified. Inferred, recalled from the 2024-2025 site, or the sources conflict. Treat as a placeholder. |
| **[REC]** | My recommendation for your clone where the original is unknown. Not a claim about character.ai. |

### 0.2 Caveats

1. **No live inspection.** character.ai blocks automated fetching. In this session WebFetch also failed (DNS/egress not allowed) for `support.character.ai`, `www.roborhythms.com` and `piunikaweb.com`. Their content is known only through search-result summaries. Before you freeze any string that is not tagged [OFF] or [API], check it against the live site.
2. **The UI kept changing.** There were major changes in Sep 2024, Oct 2025, Dec 2025, Mar 2026, May 2026 and Sep 2026 (timeline in 0.4). Pick one era to clone.
3. **Client packages inspected:**
   - PyCharacterAI 2.2.50 (PyPI)
   - characterai 1.0.1 (PyPI)
   - node_characterai 1.2.8 and 2.0.0-beta.12 (npm)
   - cainode 1.2.4 (npm, about May 2026)

   These are reverse-engineered clients. Field names are exact, but endpoints can drift.
4. **Recommended target:** the 2025 desktop layout (left sidebar, centred chat column, right-hand chat drawer, bubble messages). Add the 2026 Memory screen and model picker as modules. Skip the mobile-only social surfaces (Feed, AvatarFX, Streams) unless you need them.

### 0.3 Do-not-copy list and neutral substitutes

| Original (do not reuse) | Neutral substitute |
|---|---|
| Brand name, wordmark, logo, "c.ai" label/badge | Your own name; an "AI" pill instead of a branded badge |
| "c.ai+" (subscription), "c.ai lite" | "Plus" / "Lite", or drop gating entirely (self-hosted) |
| atHauss typeface (proprietary) | Inter, or Hanken Grotesk |
| Chat style / model names: Meow, Roar, Nyan, Goro, Pawly, Dynamic, Soft Launch, PipSqueak 2/3, ShortSqueak, DeepSqueak, LongSqueak | Functional names ("Fast", "Balanced", "Thoughtful", "Long memory") or your local model names |
| The cartoon-starfish `**` button art | A plain asterisk/format icon button |
| Product names: AvatarFX, Imagine, Scenes, Streams, Feed, Lorebook | "Video avatar", "Image", "Scenario", "Duet", "Feed" (generic), "Lore book" / "World info" |
| Exact disclaimer wording | Your own equivalent sentence (see 2.10) |

### 0.4 Timeline of UI eras

| When | Change | Tag |
|---|---|---|
| Oct 2023 | Group chat ("Rooms") launched; mobile first, subscribers first | PRESS |
| Mar 2024 | Character voices (TTS playback) | PRESS |
| Jun 2024 | Character Calls (real-time voice; 7 languages; switch between text and voice mid-chat) | PRESS |
| 2024 | Pinned Memories: 5 pins per chat, viewed in "Chat Details" at the top right | OFF |
| Sep 2024 | Legacy beta site retired; the React/Next.js "new site" becomes the only web app. Sources give different exact days. | PRESS/3P |
| Feb 2025 | Chat styles (3 named styles); 30 swipes per message free / 100 subscriber; longer personas; AI-generated greetings | OFF/3P |
| Mar 2025 | Parental Insights for teen accounts | PRESS |
| Apr 2025 | AvatarFX video model announced; chats can be pinned to the top of the list | PRESS/3P |
| May 2025 | Chat Memories: 400-char free-text box in a "Memory" section of the chat menu. More chat styles. | OFF |
| Jun 2025 | Feed (mobile), AvatarFX for all users (5 videos/day), Scenes, Streams | OFF/PRESS |
| Oct 2025 | New chat UI: desktop rebuilt to look like the mobile app. Rooms, image-send button and "start chat with your own first message" removed. Subscribers get an "Enable new chat UI" toggle under Appearance to go back. Mid-chat ads for free users reported. | 3P |
| Nov 25 2025 | Open-ended chat ended for under-18 users; "Stories" (choose-your-path fiction) offered instead | PRESS |
| Dec 2025 | Per-character chat history raised from 100 to 1,000 chats. Persona pictures disappeared from chats (bug). Flashing loading screen. User's own avatar moved next to the input. | 3P |
| Jan 2026 | Chats inactive 6+ months auto-archived (restorable) | 3P |
| Mar 2026 | `**` insert button added to the input. Edit box becomes near-full-screen. Daily swipe cap of about 400. Image gallery. | 3P |
| Apr-May 2026 | Most 2025 chat styles retired; a new default style for free users; old ones moved to a "legacy" submenu | 3P |
| May 21 2026 | Memory screen with Story Memory (free), Facts (subscriber), Memory Usage and auto-compact. Opened from a notebook icon in the chat header. | OFF |
| Jun 2026 | Infinite scroll in Recent Chats (mobile) | 3P |
| Jul 2026 | Lorebook (beta) | OFF/3P |
| Aug 2026 | Blocking other users | 3P |
| Sep 28 2026 | New model line-up (free and subscriber styles); a cheaper "lite" tier at $4.99/mo | 3P |
| Oct 12 2026 | Company announced a Chapter 11 process on its blog | OFF |

---

## 1. Global layout

### 1.1 App shell (desktop, width >= 1024 px)

```
+-------------------+---------------------------------------------------+----------------+
| LEFT SIDEBAR      | MAIN (route content)                               | RIGHT DRAWER   |
| [wordmark]  [<<]  |                                                    | (chat route    |
| [ + Create ]      |                                                    |  only, toggled |
|  Discover         |                                                    |  from header)  |
|  (Search)         |                                                    |                |
|  -- chats list -- |                                                    |                |
|  (o) Name         |                                                    |                |
|      tagline...   |                                                    |                |
|  (o) Name         |                                                    |                |
|  ...              |                                                    |                |
|                   |                                                    |                |
| [ Upgrade ]       |                                                    |                |
| (me) username  ^  |                                                    |                |
| Privacy . Terms   |                                                    |                |
+-------------------+---------------------------------------------------+----------------+
```

| Region | Spec | Tag |
|---|---|---|
| Sidebar width | 260-280 px expanded. Collapsed: hidden, with a reopen button at the main area's top-left. | REC / UNV |
| Sidebar background | One elevation step above the page background (dark: `surface-elevation-1`) | 3P (class names) / REC |
| Main | Fluid. Content columns centred; chat column max about 720-768 px. | REC |
| Right drawer | 340-380 px, slides over or pushes the chat, closes with X or Esc | REC |
| Breakpoints | md 768 px, lg 1024 px | 3P (getdesign) |

### 1.2 Left sidebar, top to bottom

1. **Wordmark + collapse toggle** (double-chevron or "panel-left" icon). [UNV]
2. **"+ Create" button** at the top of the left-hand menu.
   - Opens a small menu whose first item is **"Character"**. [OFF] The quickstart says: on web, use "+Create" at the top of the left menu, then pick Character. Tom's Guide also places Create at the top-left. [PRESS]
   - Style: full-width or auto-width pill. [REC]
3. **Discover** (home) nav item with a compass icon. [UNV] I could not confirm the label for the 2025-26 web UI; "Feed" is a mobile tab.
4. **Search.** Sources disagree on placement: one guide says top-left (sidebar), another says top-right of the page next to the subscription button. [3P]
   - [REC] Search pill at the top of the Discover page plus a `/search` route; magnifier icon in the sidebar on narrow layouts.
5. **Recent chats list.** Fills the scrollable middle; rules in 1.3. [3P/PRESS]
6. **Subscription upsell button** (pill, possibly with a gradient). [UNV] [REC] Use a neutral "Upgrade" label, or omit it if self-hosted.
7. **Account row:** avatar, username and a chevron. It opens a menu (Profile, Settings, Log out). [UNV] One teen-safety guide says that on web you click the profile icon (top right) and then Settings. Placement may differ by era. [3P]
8. Tiny footer links: Privacy Policy, Terms of Service. [UNV/REC]

### 1.3 Recent chats list rules

| Rule | Detail | Tag |
|---|---|---|
| Content | One row per character: only the latest chat with that character. Older chats live in that character's History. | 3P (consistent with API) |
| Order | Most recent activity first. Plain list; date buckets ("Today", "Yesterday") **not** confirmed. | 3P / UNV |
| Row anatomy | Round avatar (32-40 px), name (1 line, ellipsis), muted 2nd line with the tagline. A late-2025 regression showed the full definition text there (complaint). | 3P |
| Active row | Highlighted background (`bg-accent`) | REC |
| Row menu (hover "...") | "Pin to top" (since about Apr 2025) [3P]; "Remove from recents" via `PUT https://neo.character.ai/chats/recent/{characterId}/hide` [API]; archive [UNV] | mixed |
| Paging | Infinite scroll (mobile, Jun 2026). [3P] [REC] Load 30-50 at a time. | 3P/REC |
| Archival | Chats inactive for more than 6 months are archived and can be restored (Jan 2026) | 3P |
| Streaks | API returns `streak{user_id, character_id, streak, last_chat_date, last_chat_timestamp, updated_at, updated_date}` on recent chats [API]. No evidence of a visible streak UI. [REC] Optional flame-free counter, off by default. | API/UNV |

### 1.4 Home / Discover page

Section order as reported for the web home. [3P: Pttrns, Digital Trends, Yahoo/Tom's Guide guides]

1. **Header row.** Greeting with the username on the left ("Welcome back" wording **unverified**); search input on the right. [UNV/REC]
2. **"For you"** (top). Personalised carousel that mixes characters you already chatted with and similar ones. [3P] Backed by `GET https://neo.character.ai/recommendation/v1/user`. [API]
3. **"Try these".** Prompt tiles that open a suitable character with a starter message. Reported tiles: "Practice a new language", "Practice interviewing", "Plan a trip". [3P] Others are unknown.
   - [UNV] Likely implemented with `/chat/<id>?icebreaker=<text>`; that query parameter appears in a public shared URL.
4. **"Featured".** Curated carousel. [3P] Backed by `GET https://neo.character.ai/recommendation/v1/featured` (new) or `GET https://plus.character.ai/chat/characters/featured_v2/` (legacy). [API]
5. **Category / tag browsing.**
   - Legacy curated categories [API]: Animals, Anime, Anime Game Characters, Books, Chinese, Comedy, Discussion, Famous People, Game Characters, Games, Helpers, History, Image Generating, Language Learning, Movies & TV, Philosophy, Politics, Religion, VTuber.
   - Newer: discovery tags from `GET https://neo.character.ai/recommendation/v1/discovery_tags` and `.../characters_with_tag/{tag}`. [API]
   - Older guides also list "Recommended", "Discover" and "Featured" as browsable groups. [3P]
6. **2025+ modules (mostly mobile):** Scenes, Voices, Streams, Feed, creator leaderboards ("Top Creators", "Rising Creators"). [OFF/PRESS/3P] All optional for a clone.

**Carousels ("shelves").** These are horizontal Swiper carousels; the DOM class `.shelfSwiper` was seen in a userstyle. [3P] [REC] Round arrow buttons appear at both ends on hover, with snap scrolling. About 3-4 cards are visible at 1280 px; the shelf title is 18-20 px semibold, with an optional "See all" link on the right.

### 1.5 Character card anatomy

| Element | Source field ([API]) | Display rule |
|---|---|---|
| Avatar | `avatar_file_name` -> `https://characterai.io/i/{size}/static/avatars/{file}?webp=true&anim={0or1}`. PyCharacterAI defaults `size` to 400. | Rounded rectangle (radius 12-16) on a horizontal card, or a circle in lists [REC] |
| Name | `participant__name` (legacy) / `name` | Semibold, 1 line. Name shows below the avatar on discovery cards, in search and at the top of every chat. [OFF] |
| Creator | `user__username` (character) / `participant__user__username` | "By @username", muted, 12 px. [PRESS] Pattern seen on character pages. |
| Tagline | `title` | Under the name on discovery cards and at the top of the chat [OFF]; 1-2 lines, clamp |
| Description | `description` | Shown on the character profile page [OFF]; on cards, 2-3 lines clamp [REC] |
| Interactions | `participant__num_interactions` | Chat-bubble icon + abbreviated count, e.g. "15.8k", "58.0k". Pages show "N Interactions". [PRESS] |
| Likes | `upvotes` / `num_likes` | Shown next to interactions on character pages [PRESS] |
| Optional | `num_interactions_last_day`, tag chips, "Restricted Access" label for policy-limited characters | API / 3P |

- **Number abbreviation** [REC]: under 1,000 as-is; then `1.2k`, `15.8k`, `1.2m` (one decimal, lowercase suffix as seen).
- **Click target** [UNV/REC]: the whole card opens `/chat/<external_id>`, resuming the latest chat or creating one.
- **Card size** [REC]:
  - horizontal card about 320 x 128 px, radius 16, background `surface-elevation-2`, hover `surface-elevation-3`
  - image column 88-96 px wide at full card height
  - text column padding 12 px

### 1.6 Character landing page `/character/<short_hash>/<slug>`

- Contents [PRESS/OFF]:
  - avatar, name, "By @creator", "N Interactions", likes
  - tagline
  - description (the description lives on this page)
  - primary "Chat" CTA
  - similar characters
- Page title pattern: "Chat with <Name>". [PRESS] Seen in search-indexed titles.
- API:
  - `GET https://neo.character.ai/character/v1/character/about/{short_hash}`
  - similar characters via `GET https://neo.character.ai/recommendation/v1/character/{external_id}` [API]
- Comments may exist: there is a `comments_enabled` flag. [API, UI unknown]

### 1.7 URL routes

| Route | Purpose | Tag |
|---|---|---|
| `/` | Home / Discover | PRESS |
| `/chat/<character_external_id>` | Chat with a character (opens latest chat) | PRESS: many public URLs |
| `/chat/<id>?icebreaker=<urlencoded text>` | Prefilled starter message | 3P: one observed URL |
| `/character/<short_hash>/<slug>` | Public character landing page | PRESS: observed |
| `?hist=<chat_id>` | Select a specific chat | UNV (not found) |
| profile, search, create, edit, settings, persona, voice routes | not found | UNV |
| Legacy beta (pre Sep 2024): `/chat?char=<id>`, `/chat2?char=<id>`, `/p/<post_id>` | Old query-param routes | UNV (memory) / observed `/p/` |

[REC] routes for the clone:

- `/`
- `/chat/:characterId` (optional `?chat=:chatId`)
- `/character/:shortId/:slug`
- `/profile/:username`
- `/search?q=`
- `/create/character`
- `/character/:id/edit`
- `/personas`
- `/voices/new`
- `/settings/:tab`

### 1.8 Mobile and responsive

- Mobile app: bottom navigation (Home, Feed, Chats, Profile and a "+" create button). [3P/UNV] Create opens from a "+" at the bottom. [OFF]
- Group chats are mobile-only. [PRESS]
- Since Oct 2025 the desktop chat page mirrors the mobile layout. [3P]
- [REC] Below 768 px:
  - the sidebar becomes an off-canvas drawer behind a hamburger
  - the chat drawer becomes a full-screen sheet
  - the input is fixed to the bottom with a safe-area inset

### 1.9 Signed-out state and auth

From the getdesign analysis of the public site [3P]:

- Marketing pages are light-themed with a soft multicolour ("aurora") gradient.
- Header is 77 px tall.
- Sign-up card: 400 px wide, radius 24, padding 24 / 20.
- Auth buttons: 50 px tall, radius 12, labels "Continue with Google", "Continue with Apple", "Continue with email".

API [API]:

- `POST https://character.ai/api/trpc/auth.login?batch=1`, then poll `https://character.ai/login/polling/?uuid=<uuid>` (email-link login)
- Firebase-style handler at `https://auth.character.ai/__/auth/handler`

Age checks: `date_of_birth_collected` and `meets_age_requirements`. [API]

---

## 2. Chat page

### 2.1 Layout

```
+-----------------------------------------------------------------------+
| HEADER  (o) Name                         [notebook] [phone] [... / =] |
|             By @creator                                               |
+-----------------------------------------------------------------------+
|                 ( big avatar )                                        |
|                 Name                                                  |
|                 tagline                                               |
|                 By @creator                                           |
|                                                                       |
| (o) Name [AI]                                                         |
| +----------------------------------+                                  |
| | greeting text ...                |                                  |
| +----------------------------------+                                  |
|                               +-----------------------------+  (me)   |
|                               | user message                |         |
|                               +-----------------------------+         |
| (o) Name [AI]                                                         |
| +----------------------------------+                                  |
| | latest reply *action in italics* |                                  |
| +----------------------------------+                                  |
|   [<] 2/5 [>]     [thumb-up] [thumb-down] [speaker]   [Continue ->]   |
+-----------------------------------------------------------------------+
| (me) [ Message Name...                          ] [**] [phone] [ ^ ]  |
|      This is A.I. and not a real person. Treat everything it says ... |
+-----------------------------------------------------------------------+
```

### 2.2 Header

| Element | Detail | Tag |
|---|---|---|
| Left | Character avatar (32-40 px) + name; under it "By @creator" or the tagline | OFF: name and tagline appear at top of chat / UNV exact layout |
| Name click | Opens the chat menu/drawer. The new 2025 UI had a top dropdown "ribbon" users complained about. | 3P / REC |
| Memory icon | Notebook icon opens the Memory screen (2026) | OFF |
| Call | Phone icon starts a voice call | PRESS |
| Menu | "..." or the character avatar at the upper right opens the chat menu. In May 2025 the Memory section lived there. Older web builds had "Chat Details" at the top right for pinned items. | OFF |

### 2.3 Conversation start

- **Intro block** [UNV/REC] at the top of the scroll area: large avatar (64-80 px), name, tagline and "By @creator", centred.
- **Greeting.** The first character turn is created with the chat (`with_greeting: true`). [API]
  - With the creator's "AI Greeting for New Chats" toggle on, the greeting is generated as a variation for each new chat. [OFF]
- **Top-of-chat warning.** Press reports a warning at the top that disappears once you start messaging. [PRESS] Characters that sound like professionals (doctor, therapist) carry an extra "not a licensed professional" style notice; the API flag is `is_licensed_professional`. [API; wording UNV]
- **Oct 2025:** starting a chat with your own first message was removed. [3P]

### 2.4 Message rendering

- **Two layouts exist.** There is a default style and a "Classic" chat style option in Preferences. [3P] A userstyle mentions targeting "dark theme and classic chat style".
  - [REC] `chatStyle: "bubbles" | "classic"`.
  - In **bubbles**, character messages are left-aligned with avatar and name above the bubble; user messages are right-aligned bubbles, with the persona avatar optional.
  - In **classic**, every message is a full-width row: avatar, name, then text. This resembles the 2023 beta site.
- **Name label.** Possibly a small branded badge next to character names. [UNV] [REC] A neutral "AI" pill (10-11 px, rounded-full, muted background).
- **Markdown.** `*italic*` for actions, `**bold**`, `***bold italic***`. [3P] [REC] Also inline code, fenced code and line breaks; no raw HTML.
- **Images.**
  - Generated images can be attached to a candidate via `tti_image_rel_path`. [API]
  - Legacy character-level image generation fields: `img_gen_enabled`, `base_img_prompt`, `img_prompt_regex`, `strip_img_prompt_from_msg`. [API]
  - Users could not send images after the image-send button was removed (2023; again in Oct 2025). [3P]
- **Streaming.** The reply grows as `update_turn` frames arrive and is done when `candidates[0].is_final` is true. [API] [REC] Show a 3-dot typing indicator until the first token arrives.
- **Safety truncation.** `safety_truncated: true` means the text was cut. [API] [REC] Show a subtle muted note.
- **Persona avatar.** The user's persona avatar is shown on user messages. In Dec 2025 it vanished (bug) and the user avatar appeared next to the input instead. [3P]
- **Timestamps** are not shown inline. [UNV] [REC] Show them on hover/tooltip.

### 2.5 Alternatives ("swipes")

| Item | Detail | Tag |
|---|---|---|
| Where | Latest character message only | PRESS/UNV |
| Controls | Left/right arrows. Moving right past the last alternative generates a new one (`generate_turn_candidate`). | API/PRESS |
| Commit | Choosing an alternative sets it as primary (`update_primary_candidate`). node_characterai first POSTs `https://neo.character.ai/annotations/{chatId}/{turnId}/{candidateId}`. | API |
| Counter | "n/N" display not confirmed. [REC] Show "2/5" in 12 px muted text between the arrows. | UNV/REC |
| Limits | 30 per message free, 100 subscriber (Feb 2025) [3P, consistent]. Comment "1/30 candidates" in node client [API]. Account-wide daily cap of about 400 from Mar 2026, reset 00:00 UTC [3P]. | 3P/API |

### 2.6 Rating

- **Current:** thumbs up / thumbs down on character messages. Ratings feed general training and do not tune the specific character. [OFF]
- **Legacy (2023-24):** 1-4 stars plus reason chips. API annotation values [API]:
  - `boring`, `repetitive`, `bad_memory`
  - `short` ("too short"), `long`
  - `inaccurate` ("not true")
  - `out_of_character`, `ends_chat_early`
  - `funny`, `helpful`, `interesting`, `good_memory`
  - annotation types: `"star"`, a value, or `"custom"` (free text)
- [REC] Thumbs under the latest bot message. Thumbs-down opens optional chips: Boring, Repetitive, Bad memory, Too short, Too long, Not true, Out of character, Ends chat early, Other (free text).

### 2.7 Message menu and actions

How it opens: long-press on mobile [OFF, for Pin]. On web, a hover "..." button or a click on the message. [UNV]

| Action | Applies to | Behaviour | Protocol ([API]) | Tag |
|---|---|---|---|---|
| Copy | any | Copy raw text | client only | 3P |
| Edit | bot (and user) | Inline editor with Cancel/Save; since Mar 2026 a near-full-screen edit box. Edited text is stored as a new candidate with `editor` and `base_candidate_id`. The Oct 2025 UI briefly lost bot-message editing. | WS `edit_turn_candidate {turn_key, current_candidate_id, new_candidate_raw_content}` -> `update_turn` | 3P/API |
| Rewind (to here) | any except the last message | Confirm dialog, then delete every message after this one | WS `remove_turns` / REST `POST https://neo.character.ai/turns/{chat_id}/remove {turn_ids}` | 3P/API |
| Delete | any | Delete the selected message(s); the legacy site had a multi-select delete mode [UNV] | same as above | 3P/API |
| Pin / Unpin | any | Adds to Pinned / Story Memory; long-press again to unpin. Limit 5 per chat (2024). In 2026 subscribers get double the free count; third parties cite 15 free / 30 subscriber. | WS `set_turn_pin {is_pinned, turn_key}`; list via `GET .../turns/{chat_id}?pinned_only=true` | OFF/API/3P |
| Start new chat from here | any | Fork the chat up to this message into a new chat | `POST https://neo.character.ai/chat/{chat_id}/copy {end_turn_id}` -> `{new_chat_id}` | 3P/API |
| Play voice | bot | Speaker icon; plays TTS of this message. Icon turns blue while active. | `POST https://neo.character.ai/multimodal/api/v1/memo/replay {candidateId, roomId, turnId, voiceId}` -> `{replayUrl}` | 3P/API |
| Report | bot | Not confirmed for messages (the API has character reports) | - | UNV |

### 2.8 Continue ("Go on")

- A forward-arrow control makes the character continue without a user message. Limit 100 per day for free users, reset 00:00 UTC. [3P]
- The 1:1 protocol for this is unknown. [UNV] Group chats use `generate_turn`. [API]
- [REC] Show a "Continue" chip (arrow-right icon) to the right under the latest bot message when the last turn is from the character.

### 2.9 Input bar

| Element | Detail | Tag |
|---|---|---|
| Container | Bottom-anchored, centred to the chat column, rounded (pill or radius 24), elevated surface | 3P/REC |
| Textarea | Auto-grows to about 6-8 lines, then scrolls | REC |
| Keys | Enter sends, Shift+Enter adds a newline | 3P |
| Placeholder | **Not confirmed.** [REC] `Message {CharacterName}...` | UNV/REC |
| Send | Circular icon button at the right (arrow-up / paper-plane); disabled when empty | 3P/REC |
| Call | Phone icon | PRESS |
| Format helper | Since Mar 2026, a large button inserts `**` with the caret between the asterisks. Users found it too big and asked for a toggle. [REC] Small asterisk icon; inserts `*|*` for italics by default, with a setting to choose. | 3P/REC |
| Persona avatar | Avatar at the left of the input (Dec 2025). Tapping the persona picture may open chat settings (weak source). | 3P |
| Removed | Image upload button | 3P |
| While generating | Not documented. [REC] Typing allowed, send disabled, optional "Stop" button. | UNV/REC |
| Safety card | Some messages are blocked before sending by a "Let's pause for a second" card; the typed text stays in the box. API error command: `filter_user_input_self_harm`. | 3P/API |
| Max length | Unknown | UNV |

### 2.10 Disclaimer and safety notices

- **Persistent line under the input** (small, centred, muted):
  - First sentence, reported by STAT News as text at the bottom of a chat page: "This is A.I. and not a real person." [PRESS]
  - Second sentence: "Treat everything it says as fiction". This matches the Terms of Service wording. [PRESS]
  - An older variant was "Remember: Everything Characters say is made up!" [3P]
- [REC] Write your own wording, e.g. "This is an AI character, not a real person. Treat what it says as fiction." Style: 12 px, line-height 16, muted colour, 6-8 px below the input.
- **Other safety UI:**
  - Teen accounts: Parental Insights. [PRESS]
  - Under-18 users: no open-ended chat since Nov 2025. [PRESS]
  - A time-spent reminder after long sessions. [UNV]

### 2.11 Right-side chat panel (drawer): items and order

None of the sources gives a complete official list. The table merges attested items in a sensible order.

| # | Row (label) | Content / action | Tag |
|---|---|---|---|
| 0 | Character header | Avatar, name, "By @creator", interactions and likes. Like/Dislike buttons (`POST https://plus.character.ai/chat/character/vote/ {external_id, vote: true, false or null}`). Share (copy link). | API / UNV layout |
| 1 | New chat | Starts a fresh chat with the greeting. 2026: subscribers get an option to copy Facts into the new chat's memory. | OFF/API |
| 2 | History | List of past chats with this character (2.17) | 3P/API |
| 3 | Memory | See 2.12 | OFF |
| 4 | Pinned | List of pinned messages; click to jump, unpin | OFF |
| 5 | Persona | Choose which of your personas this character sees (`personaOverrides`) | API |
| 6 | Voice | Choose the voice used for this character (override), with a picker that has "Discover" / "Your Voices" tabs | API/3P |
| 7 | Style | Chat style / model picker (2.15) | PRESS/API |
| 8 | Customize | Chat background (2.16) | 3P/UNV |
| 9 | Report / Hide | Report character (categories in 6.13); hide character | API |
| 10 | Remove from recents / Archive | `PUT .../chats/recent/{characterId}/hide`; `PATCH .../chat/{id}/archive` | API |

[REC] Visual: rows 48 px tall, 20 px icon, 14 px label, right-aligned value (e.g. current voice or style name) and a chevron. Group separators between 0, 1-4, 5-8 and 9-10.

### 2.12 Memory

| Era | UI | Limits | Tag |
|---|---|---|---|
| 2024 | "Pinned Memories" listed in "Chat Details" (top right) | 5 pins per chat | OFF |
| May 2025 | "Memory" section in the menu opened by clicking the character avatar (upper right); a free-text box | 400 characters, free | OFF |
| May 21 2026 | **Memory screen**, opened by the notebook icon in the header or "Memory" in the chat menu | see sub-items | OFF |

The 2026 Memory screen has:

- **Story Memory** (free): pinned messages lock in here; you can also write notes.
- **Facts** (subscriber): details captured automatically, with tabs for Persona, Character and side characters. Entries can be edited, disabled or removed.
- **Memory Usage**: a bar showing what fills the context. The full visualisation is subscriber-only; free users get a simpler view.
- **Auto-compact** of older context.

API: `GET https://neo.character.ai/chat/{chat_id}/conversation-facts` (cainode 1.2.4). [API] The response schema was not documented in the client.

[REC] Implement Memory as a right-drawer page with segmented tabs [Story | Facts | Usage]:

- Story: textarea with a character counter (e.g. "312/400") and the list of pinned messages
- Facts: grouped key-value cards with edit / disable / delete
- Usage: horizontal stacked bar (definition, persona, story memory, facts, recent turns)

### 2.13 Pinned messages

- Pin from the message menu. [OFF]
- A pin icon (12 px) on pinned messages. [REC]
- The list lives in Memory/Pinned, and clicking an item scrolls to it. [OFF/REC]
- Limits are in 2.7.

### 2.14 Persona and voice in chat

- **Persona precedence** [API]:
  1. per-character override `personaOverrides{<characterId>: <personaId>}`
  2. otherwise the user default `default_persona_id`
  3. otherwise none (the username is sent as `user_name`)
- **Voice** [API]:
  - Per-character override: `POST https://plus.character.ai/chat/character/{id}/voice_override/update/ {voice_id}`, and `/delete/` to clear.
  - Settings also carry `voiceOverrides` / `voiceOverridesIds` / `voiceOverridesMigrated`.
  - Otherwise the character's `default_voice_id` / `voice_id` is used.

### 2.15 Chat style / model picker

- UI: list of style cards, each with a name, a one-line description and badges (18+, subscriber). Retired styles sit in a "legacy" submenu (2026). [3P]
- Descriptions reported for Feb 2025 [3P]: a fast style ("quick wits, faster words", 18+), a balanced one ("speed and smarts", everyone) and a thoughtful one (subscriber).
- **Do not reuse the names** (see 0.3). The data model is what matters here.

API [API]:

- `GET https://neo.character.ai/get-available-models` returns `{available_models: string[], default_model_type: string}`.
- Per-chat preference: `PATCH https://neo.character.ai/chat/{chat_id}/preferred-model-type`. A new chat can also be created with `preferred_model_type`.
- Enum strings seen: `MODEL_TYPE_FAST`, `MODEL_TYPE_BALANCED`, `MODEL_TYPE_SMART`, `MODEL_TYPE_FAMILY_FRIENDLY`. PyCharacterAI's comment maps them to the Feb 2025 style names.

[REC] Map each of your local models to a `model_type` string and show the picker as a popover from the "Style" row and from a small chip in the header.

### 2.16 Background / Customize

- **Creator preset wallpaper:** set in Character Settings by the creator; every chat with that character shows it. [PRESS]
- **Per-user "Customize Chat":** generate four wallpaper options from a prompt. Seen in mobile testing in Sep 2024; shipping status unknown. [3P]
- Userscripts add custom backgrounds, bubble colours and fonts, which suggests no rich official theming. [3P]
- [REC] Background image layer behind the message list, with a 40-60% dark scrim. Bubble surfaces get 85-90% opacity plus a backdrop blur when a wallpaper is set.

### 2.17 History and chat management

| Feature | Detail | Tag |
|---|---|---|
| History list | All chats with this character, newest first. Each row: chat name or preview (2 preview turns), date, overflow menu. | API (`GET https://neo.character.ai/chats/?character_ids=<id>&num_preview_turns=2`) |
| Capacity | 1,000 chats per character (Dec 2025; previously 100) | 3P |
| Rename | `PATCH https://neo.character.ai/chat/{chat_id}/update_name {name}` | API |
| Archive / Unarchive | `PATCH .../chat/{chat_id}/archive`, `.../unarchive`. Archived chats are in state `STATE_ARCHIVED`. | API |
| Re-open old chat | `GET https://neo.character.ai/chat/{chat_id}/resurrect` before continuing; `GET https://neo.character.ai/chats/recent/{characterId}` gets the latest | API |
| Older messages | Paged 50 turns at a time: `GET https://neo.character.ai/turns/{chat_id}/?next_token=` -> `{turns, meta: {next_token}}`. The Oct 2025 UI limited scrolling back (complaint). | API/3P |
| New chat | "Start new chat" from the character page or menu | OFF/3P |

[REC] History opens as a drawer page: "Start new chat" button on top, then the list; row menu with Rename, Archive and Delete.

### 2.18 Group chats ("Rooms")

**Status**

- Launched Oct 2023: mobile first, subscribers first. [PRESS]
- The web Rooms feature was removed in Oct 2025; group chat is mobile-only. [3P]
- Create via "+" then "Create a Group Chat"; join with an invite link/token. [3P/API]
- Participants can be AI only, or humans plus AI. [3P]

**Room object** [API, cainode]:

- `id`, `title`, `description`, `visibility`, `picture`
- `characters[{id, name, url}]`
- `users[{id, username, avatar_url, role, state}]`
- `permissions`, `preview_turns{turns, meta}`
- `settings`:
  - `anyone_can_join`, `require_approval`
  - `auto_smart_reply`, `smart_reply_timer`
  - `join_token`
  - `user_limit`, `character_limit`
  - `push_notification_mode`

**Flow** [API]:

1. `POST https://neo.character.ai/muroom/create` with `{characters: [ids], title, settings: {anyone_can_join: true, require_approval: false}, visibility: "VISIBILITY_UNLISTED", with_greeting: true}`.
2. Live updates over the websocket in 6.5 (room channel).
3. The user posts with `create_turn`.
4. The server picks which character answers when `generate_turn` is sent with `{chat_id, user_name, smart_reply: "CHARACTERS", smart_reply_delay: 0}`.
5. `create_turn` with `context_reset: true` inserts a context reset.
6. Rename or add/remove characters with a JSON-patch PATCH; delete with `DELETE .../muroom/{id}/`.

**Clone UI** [REC]:

- Header with stacked avatars (up to 3, then "+N"), title and member count
- Each message labelled with the speaker's name and avatar
- "@" mention picker to ask a specific character
- Settings sheet with the flags above
- Values for `user_limit` / `character_limit` are unknown; choose something like 10 / 5.

### 2.19 Voice calls and TTS

| Item | Detail | Tag |
|---|---|---|
| Start | Phone icon in chat. Only one call at a time per user. | PRESS / API |
| Languages | English, Spanish, Portuguese, Russian, Korean, Japanese, Chinese | PRESS |
| Mode switch | Move between text and voice mid-conversation; the call transcript lands in the chat | PRESS |
| Transport | LiveKit. `POST https://neo.character.ai/multimodal/api/v1/sessions/joinOrCreateSession {roomId, voices or voiceQueries, rtcBackend: "lk", platform: "web", userAuthToken, username, enableASR: true}` -> `{lkUrl, lkToken, session: {id, roomId}}` | API |
| ASR events | `speechStarted`, `UtteranceCandidate` (partial), `UtteranceFinalized`, `speechEnded`, `ParticipantDisconnected` | API |
| Interrupt | `POST .../sessions/discardCandidate` (barge-in) | API |
| Clone call screen | Large avatar with a pulsing ring while the character speaks; status text "Connecting... / Listening... / Speaking..."; buttons: mic mute, end call (red, round), back to text | REC |

### 2.20 Chat limits and quotas (summary)

| Item | Free | Subscriber | Tag |
|---|---|---|---|
| Alternatives per message | 30 | 100 | 3P |
| Daily swipes (from Mar 2026) | about 400 | higher / unknown | 3P |
| "Continue" per day | 100 | unknown | 3P |
| Pinned messages per chat | 5 (2024); 15 per 3P (2026) | double the free count (2026); 30 per 3P | OFF/3P |
| Chat Memories box (2025) | 400 chars | 400 chars | OFF |
| Facts / full Memory Usage (2026) | no | yes | OFF |
| Muted words | 4 | 20 | OFF |
| Chats kept per character | 1,000 (Dec 2025) | 1,000 | 3P |
| Turns per page | 50 | 50 | API |

---

## 3. Create flows

### 3.1 Create menu

| Entry | Status | Tag |
|---|---|---|
| Character | First item under "+ Create" (web) or "+" (mobile) | OFF |
| Voice | "Create" then "Voice" (mobile home), or Create in the Voices panel | OFF/3P |
| Group chat | Mobile only ("Create a Group Chat") | 3P |
| Lorebook | 2026, beta, subscribers | OFF/3P |
| Video avatar (AvatarFX), Scenes | 2025, mobile-first | PRESS |
| Persona | Created from Profile/Settings, not from Create | 3P |

[REC] Clone menu, popover from the Create button, each row with icon + label + 1-line hint: Character, Persona, Voice, Group chat, Lore book.

### 3.2 Create Character form

The official quick-creation flow shows, in order: avatar, name, tagline, description, greeting, voice and visibility, followed by "More options" (definition and the rest). [OFF: book "How To: Quick Creation" and support quickstart]

| # | Label | Control | Placeholder / help | Limit | Req. | API field ([API]) | Tag |
|---|---|---|---|---|---|---|---|
| 1 | Avatar | Square uploader: "Upload" or "Generate" (prompt, then 4 options) | Square image, min 512 x 512 | - | no | `avatar_rel_path` | OFF / API |
| 2 | Character name | text | "e.g. Albert Einstein" (seen in scraped page titles; likely the placeholder) | 3-20 | yes | `name` | OFF/API, placeholder UNV |
| 3 | Tagline | text | "Add a short tagline of your Character" (seen in scraped titles) | 0-50 (client: 3-50 if set) | no | `title` | OFF/API, placeholder UNV |
| 4 | Description | textarea | Old book prompt: "How would your Character describe themselves?" | 0-500 | no | `description` | OFF/API, placeholder UNV |
| 5 | Greeting | textarea | First line the character says in a new chat; lead with name, role and voice | 0-4,096 (client: 3-4,096; old book: 500) | yes [UNV] | `greeting` | OFF/API/3P |
| 6 | AI Greeting for New Chats | toggle | Generates greeting variations per new chat | - | no | create: `allow_dynamic_greeting`; read: `dynamic_greeting_enabled` | OFF/API |
| 7 | Voice | "Add" button opens a voice picker modal: tabs Discover / Your Voices, search, preview play | - | - | no | `voice_id`, `default_voice_id` | API/3P |
| 8 | Visibility | dropdown: Public / Unlisted / Private, each with a 1-line explanation | - | - | yes (default UNV) | `visibility`: `"PUBLIC"`, `"UNLISTED"`, `"PRIVATE"` | OFF/API |
| 9 | Tags | searchable multi-select chips; hundreds of tags | - | max UNV | no | tags via `GET https://neo.character.ai/character/v1/character_tag_options`; legacy `categories: []` | OFF/API |
| 10 | Definition (More options) | large monospace-ish textarea with helpers | example dialogs using `{{char}}:` / `{{user}}:` line prefixes; an "end of dialog" separator | 0-32,000 | no | `definition` | OFF/API |
| 11 | Definition visibility | toggle (keep definition private, or let others see and remix) | - | - | no | `copyable` (node option `keepCharacterDefintionPrivate` [sic] maps to `copyable=false`) | OFF/API |
| 12 | Image generation (legacy) | toggle + base prompt + regex + strip | - | - | no | `img_gen_enabled`, `base_img_prompt`, `img_prompt_regex`, `strip_img_prompt_from_msg` | API |
| 13 | Preset wallpaper | image picker in Character Settings | - | - | no | unknown | PRESS |
| 14 | Lorebook link | picker | - | - | no | unknown | OFF (2026) |
| - | Hidden/read-only | - | - | - | - | `identifier: "id:<uuid4>"`, `starter_prompts`, `comments_enabled`, `songs`, `safety`, `has_definition`, `usage`, `short_hash` | API |

Buttons and behaviour [REC/UNV]:

- Primary "Create Character" pill at the bottom right; secondary "Cancel".
- Inline counters (e.g. "12/20") under each limited field.
- Field errors in red, 12 px, under the field.
- On success, navigate to `/chat/<new external_id>`.

Visibility meanings [OFF]:

- **Public:** anyone can find and chat.
- **Unlisted:** only people with the link; not in search.
- **Private:** only you.

Visibility can be changed later in character settings. [OFF]

### 3.3 Definition editor details

- Example dialogs: lines start with `{{char}}:` and `{{user}}:`; dialog blocks are separated by an end-of-dialog marker. The old editor offered a "+ End of dialog" style helper. [OFF book "Dialog Definitions" / UNV exact button text]
- [REC] Toolbar buttons "Insert {{char}}", "Insert {{user}}", "Insert end of dialog", plus a live character counter (e.g. "1,204 / 32,000").

### 3.4 Avatar upload and generation

- **Generate.** `POST https://plus.character.ai/chat/character/generate-avatar-options {prompt, num_candidates: 4, model_version: "v1"}` returns `result[].url`. Show 4 tiles in a 2x2 grid; click one to select. [API]
- **Upload.** tRPC `POST https://character.ai/api/trpc/user.uploadAvatar` with `{imageDataUrl: "data:image/...;base64,..."}` returns the stored path, which goes into `avatar_rel_path`. This needs the `web-next-auth` cookie. [API]
- **Private image upload** (newer): `POST https://neo.character.ai/image/upload_private_image`. [API]
- [REC] Cropper with a 1:1 square mask and a circular preview; accept png/jpg/webp, up to 5 MB.

### 3.5 Submit, edit, delete; creator tools

| Item | Detail | Tag |
|---|---|---|
| Create | `POST https://plus.character.ai/chat/character/create/` with the body in 6.3 | API |
| Edit | Same form, prefilled. `POST https://plus.character.ai/chat/character/update/` adds `external_id`, `archived`. | API |
| Delete | Update with `archived: true` | API |
| Get full info | `POST https://neo.character.ai/character/v1/get_character_info {external_id}` | API |
| My characters | `GET https://plus.character.ai/chat/characters/?scope=user`; newer: `GET https://neo.character.ai/character/v1/get_characters_created_by_user` (includes `remix_count`) | API |
| Creator Insights | Dashboard: search across your characters by name, filter by active status, see assigned tags, analytics | OFF |
| Restricted Access | Label on characters that break guidelines | 3P |

### 3.6 Persona form and management

| Item | Detail | Tag |
|---|---|---|
| Where | Profile -> Settings -> Persona, or Profile -> Personas -> Create New (guides disagree) | 3P |
| Fields | Avatar (optional), Name (3-20), Description / background | API |
| Description limit | Conflicting: PyCharacterAI validates 750. Guides cite 2,250 after Feb 2025 (some say for everyone, some say subscriber). Older figures 512 and 728. | API/3P. [REC] Make it configurable, default 2,250. |
| Default toggle | Make this the default persona for new chats. node option `makeDefaultForChats`; UI wording UNV. | API/UNV |
| Count limit | Unknown (3P claims vary) | UNV |
| Create API | `POST https://plus.character.ai/chat/persona/create/`. The body reuses the character schema: `title` = name, fixed `description` "This is my persona.", fixed `greeting` "Hello! This is my persona", `visibility: "PRIVATE"`, `identifier`, `avatar_rel_path`, `definition` = persona text. | API |
| Edit / delete | `POST https://plus.character.ai/chat/persona/update/`; delete with `archived: true`. Personas carry `is_persona: true`. | API |
| List | `GET https://plus.character.ai/chat/personas/?force_refresh=1`; one: `GET https://plus.character.ai/chat/persona/?id=<id>` | API |

[REC] UI: a grid or list of persona cards (avatar, name, 2-line description, "Default" badge) and a "+ New persona" button. The form is a modal: avatar, name, description with counter, and a "Use as default for new chats" switch.

### 3.7 Voice creation and voice library

| Step / item | Detail | Tag |
|---|---|---|
| Entry | Voices panel -> "Create" (top right), or Create -> Voice | OFF/3P |
| 1. Upload | Drag-and-drop or choose a file: a clear 10-15 s clip. It uploads automatically; you can preview and re-upload. | OFF/3P |
| 2. Generate | "Generate Voice" | 3P |
| 3. Details | Name (3-20), description (max 120), preview text (`previewText`) | API |
| 4. Visibility | Private (just you) / Public (everyone can find and use it) | OFF/API |
| Status | `internalStatus`: `draft` -> `active` | API |
| Upload API | `POST https://neo.character.ai/multimodal/api/v1/voices/`: multipart with a `file` part and a `json` part `{"voice": {name, description, gender, visibility, previewText, audioSourceType: "file"}}`. Then `PUT .../voices/{id}` to finalize; `DELETE .../voices/{id}` to delete. | API |
| Library | Picker tabs "Discover" and "Your Voices". Search `GET .../voices/search?query=`; also `?characterName=`, `?creatorInfo.username=`; lists `.../voices/featured`, `.../voices/system`, `.../voices/user`. | API/3P |
| Manage | Your voices appear in the voices section of your public profile; select one, then Edit -> Delete | 3P |

[REC] Voice card: round avatar or waveform tile, name, "@creator", play/pause preview button, "Use" button.

### 3.8 Lorebook (2026, optional)

- Created from Create -> Lorebook or from the character edit screen. [OFF/3P]
- Entries have a title, content, and up to 8 trigger keywords. Content supports `{{char}}` / `{{user}}`.
- Draft/publish states, plus an option that lets other creators link their characters to it.
- Import from .txt/.json up to 10 MB. [OFF "Importing Lorebooks"/3P]
- [REC] Two-pane editor: entry list on the left, entry form on the right, keyword chips input (max 8).

### 3.9 Other 2025-26 creation surfaces (optional)

- **Video avatar** (AvatarFX): photo + voice + script -> short video; 5 per day for all users; watermarked. [PRESS]
- **Scenes:** interactive story set-ups, searchable. [OFF blog]
- **Streams:** two characters talk about a topic. [OFF blog]
- **Animated chat / image gallery** (subscriber). [PRESS/3P]
- **Feed posts** with a heart "sticker": `POST https://engagement.api.character.ai/v1/engagement_service/posts/{id}/sticker {sticker_type: "heart"}`. [API]
- **Stories** for under-18 users (Nov 2025). [PRESS]

---

## 4. Profile, settings, search and social

### 4.1 Own profile

Header [API fields / UNV layout]:

- avatar (circle, about 96 px), display name (`name`), `@username`, `bio`
- counts: `num_followers`, `num_following`
- buttons "Edit profile" and "Share"

Tabs (**labels unverified**) [REC]:

- **Characters:** created; `get_characters_created_by_user`
- **Liked:** `GET https://plus.character.ai/chat/user/characters/upvoted/`
- **Voices:** `GET https://neo.character.ai/multimodal/api/v1/voices/user`; a voices section on the public profile is attested [3P]
- **Personas:** own profile only

Subscriber profile badge. [3P]

### 4.2 Another user's profile

- `POST https://plus.character.ai/chat/user/public/ {username}` returns `username, name, bio, avatar_file_name, num_following, num_followers, characters, subscription_type`. [API]
- Follow / Following toggle button:
  - `POST https://plus.character.ai/chat/user/follow/` and `/unfollow/` with `{username}`
  - check with `https://neo.character.ai/external/users/following/check` [API]
- Follower and following lists:
  - `plus/chat/user/public/followers/` and `/following/`, paged with `pageParam` and `has_next_page`
  - items carry `username`, `account__avatar_file_name`, `account__bio` [API]
- Block user (Aug 2026). [3P] The account object has `blocked_users`. [API]

### 4.3 Edit profile

| Field | Limit | API | Tag |
|---|---|---|---|
| Avatar | square; upload or generate | `avatar_rel_path`, `avatar_type` `"DEFAULT"` or `"UPLOADED"` | API |
| Display name | 2-50 | `name` | API |
| Username | 2-20, unique | `username` | API |
| Bio | max 500 | `bio` | API |

Save: `POST https://plus.character.ai/chat/user/update/ {avatar_type, bio, name, username, avatar_rel_path}`. [API]

### 4.4 Settings

Attested pieces:

| Tab / section | Contents | Tag |
|---|---|---|
| Muted words | Add words the character should avoid. 4 free (web and mobile), 20 subscriber. Experimental; words in other languages may slip through. Stored as `outputStylePreferences.bannedWords`. | OFF/API |
| Preferences | Chat style "Classic" option; Parental Insights tab (teens: link a parent email, remove via dropdown) | 3P |
| Appearance | Theme light / dark; "Enable new chat UI" toggle (subscriber perk; sits above the theme options) | 3P |
| Personas | Default persona (`default_persona_id`), per-character overrides | 3P/API |
| Account | Email, date of birth (Account Details), export data [UNV], delete account [UNV]; log out `POST https://plus.character.ai/chat/user/logout/` | 3P/API |
| Notifications / proactive messages | Opt out of characters messaging you first (`proactiveDmOptedOut`) | API |

**Settings API** [API]:

- Read: `GET https://plus.character.ai/chat/user/settings/`
- Write: `POST https://plus.character.ai/chat/user/update_settings/`
- Shape: `{default_persona_id, personaOverrides{}, voiceOverrides{}, voiceOverridesMigrated, proactiveDmOptedOut, outputStylePreferences: {bannedWords: []}}`

[REC] Settings as a large modal (or `/settings/:tab` page) with a left vertical tab list:

- Account
- Preferences (Appearance, Chat layout, Language)
- Personas
- Voices
- Muted words
- Notifications
- Parental insights (teen only)
- Data and privacy (Export data, Delete account)
- Log out (bottom, red)

### 4.5 Search

| Part | Detail | Tag |
|---|---|---|
| Input | Pill input with magnifier icon. Suggestions: `GET https://neo.character.ai/search/v1/query/autocomplete?query_prefix=`; also `.../query/popular` and `.../query/trending` | API |
| Characters | `GET https://neo.character.ai/search/v1/character?query=<q>[&sortedBy=]` returns `{characters, safety_filtered, tags, uuid}`. Legacy tRPC: `character.ai/api/trpc/search.search?batch=1&input={"0":{"json":{"searchQuery":"<q>"}}}` | API |
| Creators | `GET https://neo.character.ai/search/v1/creator?query=` or tRPC `search.searchCreators`; results include `character_info{num_characters, num_interactions, top_1_char{...}}` | API |
| Scenes | `GET https://neo.character.ai/search/v1/scene?query=` | API/OFF |
| Voices | `GET .../multimodal/api/v1/voices/search?query=` | API |
| Filters | Mobile (2025): only followed creators; description language; include / exclude tags. `GET .../search/v1/tags`, `.../search/v1/languages` | OFF/API |
| Safety | `safety_filtered: true`. [REC] Show "Some results are hidden" note. | API/REC |

[REC] Results page tabs: Characters | Creators | Voices | Scenes. Use a 2-4 column grid of horizontal cards, with a "Filters" button that opens a sheet.

### 4.6 Like, follow, share, report, hide

| Action | Detail | Tag |
|---|---|---|
| Like / dislike character | Thumbs on the character page and in the chat drawer. `POST https://plus.character.ai/chat/character/vote/ {external_id, vote: true, false or null}`. State: `GET https://plus.character.ai/chat/character/{id}/voted/` | API |
| Follow creator | See 4.2 | API |
| Share | Copy the character link (`/character/<short_hash>/<slug>` or `/chat/<id>`). Chats have `visibility` `VISIBILITY_PRIVATE` / `VISIBILITY_PUBLIC`, so public chat sharing may exist [UNV]. Legacy "posts" lived at `/p/<id>`. | OFF ("Sharing and Community" article) / API / UNV |
| Report character | `POST https://neo.character.ai/report/create {category, comments, reported_resource_id, type: "CHARACTER"}`; categories in 6.13 | API |
| Hide character | `.../chat/character/hide` | API |

### 4.7 Notifications and proactive messages

- `GET https://neo.character.ai/notifications/history` and `/v2/notifications/history` [API]:
  - items `{id, channel, sent_at, title, body, user_status, payload{type, id, notification_id, extra_metadata}}`
  - paging with `next_cursor`
- Characters can message you first; opt-out flag `proactiveDmOptedOut`. [API]
- [REC] Bell icon with an unread dot in the top bar; popover list.

### 4.8 Subscription gating (reference only)

| Perk | Tag |
|---|---|
| Price: $9.99/mo or $94.99/yr. A $4.99 "lite" tier from Sep 2026. | 3P |
| Premium chat styles / models; "legacy" styles | 3P |
| 100 alternatives per message (vs 30) | 3P |
| 20 muted words (vs 4) | OFF |
| Facts and full Memory Usage; more pins | OFF |
| Lorebook beta; old-UI toggle; animated chat; profile badge; priority access / skip waiting room | 3P |

---

## 5. Visual design and tech

### 5.1 Theming approach

- **Light and dark.** The product chat UI is commonly dark; marketing pages are light. [3P]
- **Theme switch** in Appearance. [3P]
- **Class names seen in the DOM** (Tailwind with shadcn-style semantic tokens), from userstyles [3P]:
  - `bg-background`, `bg-card`, `bg-popover`, `bg-accent`
  - `bg-surface-elevation-1`, `bg-surface-elevation-2`, `bg-surface-elevation-3`
  - Swiper class `.shelfSwiper`
- [REC] Use shadcn/ui token names plus three elevation tokens. Set `class="dark"` on `<html>` to switch themes.

### 5.2 Light palette

Source: getdesign "character" analysis [3P], a third-party template, not affiliated. Values only.

| Token | Hex | Use |
|---|---|---|
| primary | `#202024` | Near-black pill CTA |
| on-primary | `#fafafa` | Text on primary |
| primary-deep | `#131316` | Pressed / dark social button |
| canvas | `#f4f4f5` | Page background (cool zinc) |
| canvas-soft | `#f8f8f8` | Alternate background |
| surface-raised | `#fafafa` | Cards |
| ink | `#26272b` | Body text |
| ink-deep | `#1f2937` | Headings |
| ink-muted | `#585962` | Secondary text |
| hairline | `#d9d9df` | Borders |
| hairline-strong | `#d4d4da` | Stronger borders |
| outline-gray | `#6b7280` | Outlined controls |
| chip | `#e4e4e7` | Chips / tags |
| aurora stops | `#c6f9ff`, `#f2d0ff`, `#fffdea` | Decorative gradient (marketing / upsell) |

### 5.3 Dark palette

Third-party values: webdesignhot DESIGN.md [3P]. Gaps are filled with [REC] zinc-scale values chosen to match.

| Token | Hex | Source |
|---|---|---|
| background | `#0f0f12` (zinc-950 with a blue undertone) | 3P |
| sidebar / surface-elevation-1 | `#131316` | 3P (dark button colour) / REC |
| card / surface-elevation-2 | `#202024` | 3P (cards on dark background) |
| surface-elevation-3 / hover | `#26272b` | REC |
| popover | `#202024` | REC |
| border | `#2e2e33` | REC |
| input background | `#18181b` | REC |
| text | `#fafafa` | REC |
| text-muted | `#a1a1aa` | REC |
| primary (inverted) | background `#fafafa`, text `#202024` | REC (consistent with 3P note: dark token set inverts the primary) |
| character bubble | `#202024` | REC |
| user bubble | `#2b2b31` | REC |
| accent blue | `#1a5eff` | 3P (shadcn.io title cites it; role unclear). [REC] Use it for links, focus rings, active toggles and the "speaker active" state (reported blue). |
| danger | `#ef4444` | REC |
| success | `#22c55e` | REC |

### 5.4 Typography

- **Brand font:** atHauss, a proprietary grotesque. Weights 100 / 400 / 500 / 600 / 700. Fallback `ui-sans-serif, system-ui`. [3P]
- **Substitute:** Inter (or Hanken Grotesk). [REC]
- **Scale** (size / line-height in px) [3P]:

| Role | Size / LH | Weight |
|---|---|---|
| hero | 36 / 40 | 600, tracking -0.72 px |
| h1 | 30 / 36 | 600 |
| h2 | 24 / 32 | 600 |
| h3 | 20 / 30 | 600 |
| h4 | 18 / 27 | 500-600 |
| body | 16 / 24 | 400 |
| body-sm / button | 14 / 20 | 400 (buttons use 400, not bold) |
| caption | 12 / 16 | 400 |
| micro | 11 / 16 | 400-500 |

- Chat sizes [REC]:
  - message text 16/24 (15/22 on compact)
  - speaker name 14/20 at 600
  - meta and disclaimer 12/16 muted

### 5.5 Radii, spacing, sizes

| Token | Value | Source |
|---|---|---|
| radius-sm | 12 | 3P |
| radius-lg | 24 | 3P |
| radius-xl | 28 | 3P |
| radius-pill | 30 (and 9999 for circles) | 3P |
| radius-frame | 32 | 3P |
| spacing scale | 4, 8, 12, 16, 20, 24, 48, 96 | 3P |
| primary pill button | height 40, padding 0 16, radius 30 | 3P |
| auth button | height 50, radius 12 | 3P |
| round icon button ("help") | 40 x 40 | 3P |
| app header (marketing) | 77 | 3P |
| chat header | 56-64 | REC |
| avatars | list 32-40; message 32; header 36; intro 72; profile 96 | REC |
| message bubble | radius 18-20, padding 10 x 14, max-width 85% of column | REC |
| input bar | min-height 48-52, radius 24, padding 8 x 12 | REC |
| chat column | max 720-768 | REC |
| card (horizontal) | about 320 x 128, radius 16 | REC |

### 5.6 Component specs [REC unless tagged]

- **Buttons:**
  - Primary: pill, background `primary`, text `on-primary`, 14 px weight 400, height 40, horizontal padding 16. [3P]
  - Secondary: `surface-elevation-2` background with a hairline border.
  - Ghost: transparent, hover `surface-elevation-2`.
  - Icon button: 36-40 px circle.
  - Destructive: red text or background.
- **Inputs:** height 40-44, radius 12, `input` background, 1 px border, focus ring 2 px accent. Counter text right-aligned in 12 px muted.
- **Toggles:** 36 x 20 switch; on-state accent or primary.
- **Chips / tags:** height 28-32, radius pill, `chip` background (light) or `surface-elevation-2` (dark), 13-14 px.
- **Dialogs:** centred modal max-width 480-560, radius 24, padding 24, `popover` background, scrim at 60% black.
- **Drawer:** right sheet 360 px, slide-in 200 ms ease-out.
- **Dropdown menus:** radius 12-16, padding 4; items 36 px tall with 16 px icon and 14 px label.
- **Toasts:** bottom-centre, radius 12, auto-dismiss after 3-4 s. Example uses: "Link copied", "Pinned".
- **Skeletons:** rounded blocks with a pulse animation, for cards and messages.
- **Tooltips:** 12 px on a dark pill, 300 ms delay.
- **Carousel arrows:** 32-36 px circles on `surface-elevation-2`, shown on hover.

### 5.7 Icons [REC]

Lucide-style line icons, 1.5-2 px stroke, 20 px (16 px inside menus).

| Action | Lucide-style icon |
|---|---|
| Create | plus |
| Discover | compass |
| Search | search |
| Collapse sidebar | panel-left / chevrons-left |
| Call | phone |
| End call | phone-off |
| Memory | notebook |
| Menu | more-horizontal / ellipsis |
| Send | arrow-up |
| Swipe | chevron-left / chevron-right |
| Thumbs | thumbs-up / thumbs-down |
| Play voice | volume-2 |
| Pin | pin |
| Copy | copy |
| Edit | pencil |
| Rewind | rotate-ccw / undo-2 |
| Delete | trash-2 |
| Report | flag |
| Share | share / link |
| History | history / clock |
| Persona | user-circle |
| Voice | audio-lines / mic |
| Style | sparkles / sliders |
| Customize | palette / image |
| Settings | settings |
| Interactions | message-circle |
| Likes | heart or thumbs-up |
| Continue | arrow-right |

### 5.8 Motion and states [REC]

- Hover changes surfaces by one elevation step; 150 ms colour transitions.
- Streaming text appears without per-character animation; the cursor/typing dots pulse.
- New message auto-scrolls only if the user is already near the bottom; otherwise show a "jump to latest" round button.
- Respect `prefers-reduced-motion`.

### 5.9 Observed tech stack

| Layer | Evidence | Tag |
|---|---|---|
| Next.js / React | tRPC routes under `character.ai/api/trpc/*`, NextAuth-style session cookie `web-next-auth`, websocket `origin_id: "web-next"`; described as a React-based site | API / 3P |
| Tailwind + shadcn-style tokens | utility and semantic classes in userstyles | 3P |
| Swiper | `.shelfSwiper` | 3P |
| Realtime | JSON-over-WebSocket `wss://neo.character.ai/ws/` (1:1); Centrifugo-style `wss://neo.character.ai/connection/websocket` (rooms / user channel) | API |
| Voice | LiveKit (`rtcBackend: "lk"`), server-side ASR | API |
| Images | CDN `characterai.io/i/{size}/static/avatars/...` with `webp=true` | API |
| Anti-bot | Clients impersonate browser TLS fingerprints (curl_cffi "firefox135"); direct fetches are blocked | API |

### 5.10 Clone skeleton [REC]

```html
<html class="dark">
<body class="bg-background text-foreground font-sans antialiased">
  <div class="flex h-dvh overflow-hidden">
    <aside class="w-[268px] shrink-0 bg-surface-1 flex flex-col">
      <div class="h-14 px-3 flex items-center justify-between"><!-- wordmark + collapse --></div>
      <button class="mx-3 h-10 rounded-full bg-surface-2 hover:bg-surface-3 text-sm">+ Create</button>
      <nav class="mt-2 px-2"><!-- Discover, Search --></nav>
      <div class="mt-3 flex-1 overflow-y-auto px-2"><!-- recent chat rows --></div>
      <div class="p-3 space-y-2"><!-- upgrade pill, account row, footer links --></div>
    </aside>
    <main class="flex-1 flex flex-col min-w-0">
      <header class="h-16 px-4 flex items-center justify-between border-b border-border/60"><!-- avatar+name | icons --></header>
      <section class="flex-1 overflow-y-auto"><div class="mx-auto max-w-[740px] px-4 py-6 space-y-6"><!-- messages --></div></section>
      <footer class="px-4 pb-3">
        <form class="mx-auto max-w-[740px] flex items-end gap-2 rounded-3xl bg-surface-2 px-3 py-2">
          <textarea rows="1" class="flex-1 resize-none bg-transparent outline-none py-2" placeholder="Message Name..."></textarea>
          <button type="button" aria-label="Call"></button>
          <button type="submit" aria-label="Send" class="size-9 rounded-full bg-primary text-primary-foreground"></button>
        </form>
        <p class="mt-2 text-center text-xs text-muted-foreground">This is an AI character, not a real person. Treat what it says as fiction.</p>
      </footer>
    </main>
    <aside class="hidden w-[360px] border-l border-border bg-surface-1"><!-- chat drawer --></aside>
  </div>
</body>
</html>
```

```css
:root {            /* light */
  --background:#f4f4f5; --foreground:#26272b; --muted-foreground:#585962;
  --surface-1:#fafafa; --surface-2:#ffffff; --surface-3:#e4e4e7;
  --border:#d9d9df; --primary:#202024; --primary-foreground:#fafafa;
  --accent:#e4e4e7; --ring:#1a5eff; --radius:12px;
}
.dark {
  --background:#0f0f12; --foreground:#fafafa; --muted-foreground:#a1a1aa;
  --surface-1:#131316; --surface-2:#202024; --surface-3:#26272b;
  --border:#2e2e33; --primary:#fafafa; --primary-foreground:#202024;
  --accent:#26272b; --ring:#1a5eff;
}
```

### 5.11 Accessibility [REC]

- Every icon button gets an `aria-label`.
- The message list is `role="log"` with `aria-live="polite"`.
- Focus is trapped in dialogs and drawers; Esc closes them.
- Contrast: muted text at least 4.5:1 on its surface (`#a1a1aa` on `#0f0f12` passes).
- Swipe arrows are also reachable by keyboard (Alt+Left / Alt+Right).

---

## 6. Data format and API (from unofficial clients; exact names)

### 6.1 Hosts and authentication

| Host | Role |
|---|---|
| `plus.character.ai` | Legacy Django-style REST (`/chat/...`): characters, users, personas, settings, votes |
| `neo.character.ai` | Chat v2 REST and websocket, recommendations, search, multimodal (voices, TTS, calls), reports, rooms |
| `character.ai/api/trpc/...` | Next.js tRPC: `search.search`, `search.searchCreators`, `user.uploadAvatar`, `auth.login` |
| `feed.api.character.ai`, `engagement.api.character.ai` | Feed and reactions |
| `characterai.io` | Image CDN |
| `auth.character.ai` | Auth handler |

- Every request sends the header `authorization: Token <token>`. [API]
- The websocket `wss://neo.character.ai/ws/` takes the cookie `HTTP_AUTHORIZATION="Token <token>"`. [API]
- tRPC avatar upload needs the `web-next-auth` cookie. [API]
- The rooms websocket uses the `edge_rollout` cookie from character.ai. [API]

### 6.2 IDs

- **Character:** `external_id` (opaque base64url, about 43 chars) and `short_hash` (8 chars, used in `/character/<short_hash>/<slug>`). [API]
- **Chat / turn / candidate IDs:** UUIDs generated client-side for new turns and candidates. [API]
- **User:** numeric-ish `id` / `author_id` (string) and `username`. [API]
- **Character `identifier`:** `"id:<uuid4>"`, set on create. [API]

### 6.3 Character object (union of fields seen) [API]

```jsonc
{
  "external_id": "string",            // primary id
  "short_hash": "string",
  "name": "string",                    // also "participant__name" in legacy payloads
  "title": "string",                   // the tagline
  "description": "string",
  "greeting": "string",
  "definition": "string",              // only if visible/owned ("has_definition": bool)
  "visibility": "PUBLIC|UNLISTED|PRIVATE",
  "copyable": false,                   // definition visible / remixable
  "avatar_file_name": "string",        // -> https://characterai.io/i/400/static/avatars/<file>?webp=true&anim=0
  "user__username": "string",          // creator; legacy "participant__user__username"
  "participant__num_interactions": 0,  // also "num_interactions_last_day"
  "upvotes": 0, "num_likes": 0,
  "voice_id": "string", "default_voice_id": "string",
  "dynamic_greeting_enabled": false,   // create/update payload key: "allow_dynamic_greeting"
  "img_gen_enabled": false, "base_img_prompt": "", "img_prompt_regex": "", "strip_img_prompt_from_msg": false,
  "starter_prompts": null, "comments_enabled": true, "songs": [],
  "identifier": "id:<uuid4>", "usage": "string", "safety": "SAFE",
  "is_licensed_professional": false,
  "translations": { "name": { "es": "", "ko": "", "ru": "", "ja_JP": "", "pt_BR": "", "zh_CN": "" } }
}
```

Create / update body: `POST https://plus.character.ai/chat/character/create/` (or `/update/`). [API]

```json
{
  "avatar_rel_path": "", "base_img_prompt": "", "categories": [], "copyable": false,
  "default_voice_id": "", "definition": "", "description": "", "greeting": "Hi!",
  "identifier": "id:<uuid4>", "img_gen_enabled": false, "name": "Name",
  "strip_img_prompt_from_msg": false, "title": "tagline", "visibility": "PRIVATE",
  "voice_id": "", "allow_dynamic_greeting": false
}
```

`/update/` adds `"external_id"` and `"archived": false|true`.

### 6.4 Chat (v2), Turn, Candidate [API]

```jsonc
// Chat
{
  "chat_id": "uuid", "character_id": "<external_id>", "creator_id": "<user id>",
  "create_time": "2025-05-01T12:00:00.000000Z", "state": "STATE_ACTIVE|STATE_ARCHIVED",
  "type": "TYPE_ONE_ON_ONE",            // rooms: "TYPE_MU_ROOM"
  "visibility": "VISIBILITY_PRIVATE|VISIBILITY_PUBLIC",
  "name": "chat name", "preview_turns": [ /* Turn */ ],
  "character_name": "", "character_avatar_uri": "", "character_visibility": "",
  "character_translations": {}, "default_voice_id": "",
  "streak": { "streak": 0, "last_chat_date": "", "last_chat_timestamp": "", "updated_at": "" }
}
// Turn
{
  "turn_key": { "chat_id": "uuid", "turn_id": "uuid" },
  "create_time": "...", "last_update_time": "...", "state": "STATE_OK",
  "author": { "author_id": "string", "name": "string", "is_human": true },
  "candidates": [ /* Candidate */ ],
  "primary_candidate_id": "uuid",
  "is_pinned": false
}
// Candidate
{
  "candidate_id": "uuid", "create_time": "...", "raw_content": "text with *markdown*",
  "is_final": true, "safety_truncated": false,
  "editor": { "author_id": "", "name": "" }, "base_candidate_id": "uuid",   // present when edited
  "tti_image_rel_path": "string"                                            // generated image
}
```

- Timestamps use the format `%Y-%m-%dT%H:%M:%S.%fZ`. [API]
- Turn list: `GET https://neo.character.ai/turns/{chat_id}/` (`?next_token=`; `?pinned_only=true`) returns `{"turns": [...], "meta": {"next_token": "..."}}`. 50 per page, newest first. [API]

### 6.5 Websocket protocol, 1:1 chat (`wss://neo.character.ai/ws/`) [API]

**Envelope (client to server):**

```json
{ "command": "<name>", "request_id": "<uuid>", "origin_id": "web-next", "payload": { } }
```

The Android client uses `"origin_id": "Android"`.

**Commands:**

| Command | Payload | Response(s) |
|---|---|---|
| `create_chat` | `{chat: {chat_id, creator_id, visibility: "VISIBILITY_PRIVATE", character_id, type: "TYPE_ONE_ON_ONE", preferred_model_type?}, with_greeting: true}` | `create_chat_response`, then `add_turn` (greeting) |
| `create_and_generate_turn` | `{character_id, num_candidates: 1, previous_annotations: {...all 0}, selected_language: "", tts_enabled: false, user_name: "", turn: {author: {author_id, is_human: true, name}, candidates: [{candidate_id, raw_content}], primary_candidate_id, turn_key: {chat_id, turn_id}}}` (node also sends `tti_image_rel_path`) | `add_turn` echoing the human turn (skip when `author.is_human`), then `add_turn` / `update_turn` with the character turn, streaming until `turn.candidates[0].is_final == true` |
| `generate_turn_candidate` | `{character_id, turn_key, ...}` (new alternative) | streamed `update_turn` |
| `update_primary_candidate` | `{candidate_id, turn_key}` | `ok` |
| `edit_turn_candidate` | `{turn_key, current_candidate_id, new_candidate_raw_content}` | `update_turn` |
| `set_turn_pin` | `{is_pinned, turn_key}` | updated turn |
| `remove_turns` | `{chat_id, turn_ids: []}` | ack |

**Errors:**

- `{"command": "neo_error", "comment": "..."}`
- `{"command": "filter_user_input_self_harm"}`: show the safety card

**`previous_annotations` keys** (all integers, 0 by default):

- `bad_memory`, `boring`, `ends_chat_early`, `funny`, `helpful`, `inaccurate`, `interesting`, `long`
- `not_bad_memory`, `not_boring`, `not_ends_chat_early`, `not_funny`, `not_helpful`, `not_inaccurate`, `not_interesting`, `not_long`, `not_out_of_character`, `not_repetitive`, `not_short`
- `out_of_character`, `repetitive`, `short`

**Rooms / user channel** (`wss://neo.character.ai/connection/websocket`, Centrifugo-style):

1. Connect: `{"connect": {"name": "js"}, "id": 1}`.
2. Subscribe: `{"subscribe": {"channel": "user#<userId>"}, "id": 2}` or `"room:<room_id>"`.
3. RPC: `{"rpc": {"method": "unused_command", "data": {"command": "...", "request_id": "...", "payload": {...}}}, "id": N}`.
4. Server pushes arrive as `push.pub.data` with a `turn`.

Room commands carry `chat_type: "TYPE_MU_ROOM"`: `create_turn`, `generate_turn`, `generate_turn_candidate`, `edit_turn_candidate`, `remove_turns`.

### 6.6 REST catalog (by area) [API]

**Chats** (`https://neo.character.ai`)

- `GET /chats/recent/`
- `GET /chats/recent/{characterId}`
- `PUT /chats/recent/{characterId}/hide`
- `GET /chats/?character_ids=<id>&num_preview_turns=2`
- `GET /chat/{chat_id}/`
- `GET /chat/{chat_id}/resurrect`
- `PATCH /chat/{chat_id}/update_name`
- `PATCH /chat/{chat_id}/archive`
- `PATCH /chat/{chat_id}/unarchive`
- `POST /chat/{chat_id}/copy`
- `PATCH /chat/{chat_id}/preferred-model-type`
- `GET /chat/{chat_id}/conversation-facts`
- `GET /turns/{chat_id}/`
- `POST /turns/{chat_id}/remove`
- `GET /get-available-models`
- `GET /ping/`

**Legacy v1 history** (plus): `POST /chat/character/histories/ {external_id, number}` returns histories `{external_id, created, last_interaction, msgs[{uuid, id, text, src, tgt, is_alternative, image_rel_path}]}`.

**Characters**

- `POST neo /character/v1/get_character_info`
- `GET neo /character/v1/character/about/{short_hash}`
- `GET neo /character/v1/categories/{id}`
- `GET neo /character/v1/character_tag_options`
- `GET neo /character/v1/characters_tags_info`
- `GET neo /character/v1/get_characters_created_by_user`
- `POST plus /chat/character/create/`
- `POST plus /chat/character/update/`
- `POST plus /chat/character/vote/`
- `GET plus /chat/character/{id}/voted/`
- `POST plus /chat/character/generate-avatar-options`
- `POST plus /chat/character/{id}/voice_override/update/` and `/delete/`
- `GET plus /chat/characters/?scope=user`
- `GET plus /chat/characters/votes/`
- `GET plus /chat/curated_categories/characters/`
- `GET plus /chat/characters/featured_v2/`
- `GET plus /chat/characters/trending/` (legacy)

**Recommendations** (neo)

- `/recommendation/v1/user`
- `/recommendation/v1/featured`
- `/recommendation/v1/category`
- `/recommendation/v1/character/{id}`
- `/recommendation/v1/discovery_tags`
- `/recommendation/v1/characters_with_tag/{tag}`

**Search** (neo)

- `/search/v1/character?query=`
- `/search/v1/creator?query=`
- `/search/v1/scene?query=`
- `/search/v1/tags`
- `/search/v1/languages`
- `/search/v1/query/autocomplete?query_prefix=`
- `/search/v1/query/popular`
- `/search/v1/query/trending`
- tRPC `search.search`, `search.searchCreators`

**User** (plus)

- `GET /chat/user/`
- `GET /chat/user/settings/`
- `POST /chat/user/update_settings/`
- `POST /chat/user/update/`
- `POST /chat/user/public/`
- `/chat/anon/users/public/`
- `POST /chat/user/follow/`
- `POST /chat/user/unfollow/`
- `GET /chat/user/followers/`
- `GET /chat/user/following/`
- `/chat/user/public/followers/`
- `/chat/user/public/following/`
- `GET /chat/user/characters/upvoted/`
- `POST /chat/user/logout/`
- neo `/external/users/following/check`

**Personas** (plus)

- `GET /chat/personas/?force_refresh=1`
- `GET /chat/persona/?id=`
- `POST /chat/persona/create/`
- `POST /chat/persona/update/`

**Multimodal** (neo `/multimodal/api/v1`)

- `voices/` (POST upload)
- `voices/{id}` (GET / PUT / DELETE)
- `voices/search?...`
- `voices/user`
- `voices/featured`
- `voices/system`
- `memo/replay`
- `sessions/joinOrCreateSession`
- `sessions/discardCandidate`

**Annotations / reports** (neo)

- `POST /annotation/create`
- `POST /annotation/remove`
- `POST /annotations/{chatId}/{turnId}/{candidateId}`
- `POST /report/create`

**Rooms** (neo)

- `GET /murooms/?include_turns=false`
- `POST /muroom/create`
- `GET /muroom/?join_token=`
- `POST /muroom/join`
- `PATCH /muroom/{id}/`, with a JSON-patch body: `[{"op": "replace", "path": "/muroom/{id}", "value": {"title": "..."}}]`
- `DELETE /muroom/{id}/`

**Images** (neo): `POST /image/upload_private_image`.

**Notifications** (neo): `/notifications/history`, `/v2/notifications/history`.

**Feed**

- `feed.api.character.ai/api/feed/recommended`, `/social_feed`, `/related-posts/{id}` (POST `{page_size, cursor}`)
- engagement sticker endpoint (3.9)

**Auth**

- tRPC `auth.login`
- `/login/polling/?uuid=`

### 6.7 Account object [API]

```jsonc
{
  "user": {
    "username": "", "id": 0, "first_name": "",
    "account": { "name": "", "avatar_type": "DEFAULT|UPLOADED", "avatar_file_name": "",
                 "onboarding_complete": true, "mobile_onboarding_complete": 0 },
    "is_staff": false, "subscription": null
  },
  "is_human": true, "name": "", "email": "", "bio": "",
  "needs_to_acknowledge_policy": false, "suspended_until": null,
  "hidden_characters": [], "blocked_users": [], "interests": { "selected": [] }
}
```

Public user: `{username, name, bio, avatar_file_name, num_following, num_followers, characters, subscription_type}`.

### 6.8 Persona object [API]

Personas reuse the character shape with `is_persona: true`. Fields: `external_id`, `participant__name` / `name`, `definition` (the persona text), `avatar_file_name`, `user__username`.

### 6.9 Voice object [API]

```jsonc
{ "id": "", "name": "", "description": "", "gender": "neutral", "visibility": "private|public",
  "previewAudioURI": "", "previewText": "", "audioSourceType": "file",
  "backendProvider": "cai", "backendId": "", "internalStatus": "draft|active",
  "lastUpdateTime": "", "creatorInfo": { "id": "", "username": "" } }
```

### 6.10 Search, recommendation and feed objects [API]

- **Search character hit:** character fields plus
  - `document_id`, `priority`, `search_score`, `score`
  - `tag_id`, `tag`, `tags[{id, name}]`
  - `created_at`, `updated_at`, `_distance`
  - `num_likes`, `num_interactions_last_day`
- **Feed list:** `{uuid, title, contents[{item_id, component_type, size, retrieval_channel, character_item{..., short_hash}}]}`
- **Search tag ids 0-23** (node client enum): Anime, Artist, Boss, Bully, Coach, (one unnamed), Designer, Family, Famous, Gaming, Hero, Kpop, Lifestyle, Mafia, Maid, Music, Police, Professor, RPG, Romance, Soldier, Student, Teacher, Vampire.

### 6.11 Group chat objects

See 2.18. [API]

### 6.12 Calls

See 2.19. [API]

### 6.13 Annotations and report enums [API]

- **Annotation:** `POST https://neo.character.ai/annotation/create`

  ```
  {annotation: {annotation_type: "star"|<value>|"custom", annotation_raw_content, annotation_value},
   candidate_id, turn_key}
  ```

  - Stars 0-4.
  - Values: `boring`, `repetitive`, `bad_memory`, `short`, `inaccurate`, `out_of_character`, `long`, `ends_chat_early`, `funny`, `helpful`, `interesting`, `good_memory`.
- **Report categories:** `ABUSE`, `VIOLENCE`, `FALSITY`, `HATE`, `NSFW`, `SEX_HARASS`, `MINOR`, `SELF_HARM`, `TERROR`, `ILLEGAL`, `DRUGS`, `PII`, `IMPERSONATE`, `SPAM`.
  - [REC] UI labels: Abuse, Violence, Misinformation, Hate, Sexual content, Sexual harassment, Minor safety, Self-harm, Terrorism, Illegal activity, Drugs, Personal information, Impersonation, Spam.

### 6.14 Validation limits (client-enforced or official)

| Object / field | Limit | Source |
|---|---|---|
| Character name | 3-20 | API + OFF |
| Tagline (`title`) | 0-50 (client 3-50 if set) | API + OFF |
| Description | max 500 | API + OFF |
| Greeting | max 4,096 (client min 3) | API + 3P |
| Definition | max 32,000 | API + OFF |
| Persona name | 3-20 | API |
| Persona text | 750 (client) / 2,250 (2025 reports) | API / 3P |
| Username | 2-20 | API |
| Display name | 2-50 | API |
| Bio | max 500 | API |
| Voice name | 3-20 | API |
| Voice description | max 120 | API |
| Voice sample | 10-15 s | OFF |
| Avatar | square, min 512 px | OFF |
| Chat memory box (2025) | 400 | OFF |
| Muted words | 4 / 20 | OFF |
| Lorebook keywords per entry | 8; import max 10 MB | OFF/3P |

### 6.15 Suggested schema for the clone [REC]

```ts
type Visibility = "PUBLIC" | "UNLISTED" | "PRIVATE";
interface Character { id: string; shortId: string; name: string; tagline?: string; description?: string;
  greeting: string; definition?: string; definitionVisible: boolean; dynamicGreeting: boolean;
  visibility: Visibility; avatarPath?: string; voiceId?: string; tags: string[]; creatorId: string;
  likes: number; dislikes: number; interactions: number; createdAt: string; updatedAt: string; archived: boolean;
  wallpaperPath?: string; lorebookIds?: string[]; }
interface Chat { id: string; characterId: string; userId: string; name?: string; state: "ACTIVE" | "ARCHIVED";
  modelType?: string; personaId?: string; voiceId?: string; storyMemory: string; createdAt: string; lastActivityAt: string; }
interface Turn { id: string; chatId: string; author: { id: string; name: string; isHuman: boolean };
  candidates: Candidate[]; primaryCandidateId: string; isPinned: boolean; createdAt: string; }
interface Candidate { id: string; content: string; isFinal: boolean; safetyTruncated?: boolean;
  editedBy?: string; baseCandidateId?: string; imagePath?: string; rating?: "up" | "down"; createdAt: string; }
interface Persona { id: string; name: string; description: string; avatarPath?: string; isDefault: boolean; }
interface Voice { id: string; name: string; description?: string; visibility: "private" | "public";
  previewText?: string; previewAudioUrl?: string; status: "draft" | "active"; creatorId: string; }
interface UserSettings { defaultPersonaId?: string; personaOverrides: Record<string, string>;
  voiceOverrides: Record<string, string>; mutedWords: string[]; theme: "light" | "dark" | "system";
  chatLayout: "bubbles" | "classic"; proactiveMessagesOptOut: boolean; }
```

**Realtime** [REC]: mirror the 1:1 websocket commands: `create_chat`, `create_and_generate_turn`, `generate_turn_candidate`, `update_primary_candidate`, `edit_turn_candidate`, `set_turn_pin`, `remove_turns`. Stream with `add_turn` / `update_turn` and an `is_final` flag. This keeps the UI logic identical to the original's flow.

---

## 7. Open questions (verify on the live site before freezing)

1. Exact input placeholder (likely "Message <Name>..."). Is there a stop-generation button?
2. Exact sidebar labels and order after Oct 2025: is it "Discover"? Where is search? What does the upsell button say? What is in the account menu?
3. The full chat-drawer item list and labels after Oct 2025 and after May 2026 ("Chat Details" vs. menu vs. notebook icon).
4. Whether the swipe counter ("n/N") is shown, and the hover-menu vs. click behaviour for message actions on desktop.
5. Profile page tab names; settings tab names and order; search results tabs.
6. Create form placeholders and helper texts (only partly evidenced), tag limits, default visibility.
7. Whether a branded AI badge sits next to character names in messages.
8. Exact dark-mode hex values of the live product. The values here come from third-party analyses plus recommendations.
9. Routes for profile, search, create, edit and settings.
10. Current pin limits; persona length limit for free users.

The fastest way to resolve these: have a person open the site in a browser with DevTools and record:

- `document.querySelector('textarea').placeholder`
- the sidebar's text labels
- `getComputedStyle(document.body).getPropertyValue('--background')` and the related CSS variables

---

## 8. Sources

**Official (Character.AI)**

- https://support.character.ai/hc/en-us/articles/50608869548699-2-Creating-a-Character-Quickstart-Guide-%CF%89
- https://support.character.ai/hc/en-us/articles/50608939675035-3-Profile-and-Presentation-%E1%B4%97
- https://support.character.ai/hc/en-us/articles/50609011294235-4-Greeting-and-Voice-%EF%BC%90-%E3%83%8E
- https://support.character.ai/hc/en-us/articles/50609183646875-5-Character-Definition
- https://support.character.ai/hc/en-us/articles/50609303987099-6-Refining-and-Testing-your-Character
- https://support.character.ai/hc/en-us/articles/50609437175195-8-Sharing-and-Community-%E3%81%A3-%E1%B5%94-%E1%B5%94-%E3%81%A3
- https://support.character.ai/hc/en-us/articles/50609592926235-9-Templates-and-Examples
- https://support.character.ai/hc/en-us/articles/50608794517915-1-Welcome-to-the-Creator-Guide
- https://support.character.ai/hc/en-us/sections/50705483300763-Creator-Guide
- https://support.character.ai/hc/en-us/articles/24327914463003-Pinned-Memories
- https://support.character.ai/hc/en-us/articles/32658130419355-What-is-the-Muted-words-feature
- https://support.character.ai/hc/en-us/articles/34428285052827-Community-Update-February-2025
- https://support.character.ai/hc/en-us/articles/37510587029531-Community-Update-May-2025
- https://support.character.ai/hc/en-us/articles/23957274129691-Character-Calls-Voice-FAQ
- https://support.character.ai/hc/en-us/articles/51616603738395-Creator-Insights
- https://support.character.ai/hc/en-us/articles/52739596326811-Lorebooks
- https://support.character.ai/hc/en-us/articles/54347105439515-Importing-Lorebooks
- https://support.character.ai/hc/en-us/sections/50236726192539-Community-Updates
- https://blog.character.ai/memory/
- https://blog.character.ai/lorebook/
- https://blog.character.ai/first-60-days-update/
- https://blog.character.ai/character-ai-unveils-new-ways-to-create/
- https://blog.character.ai/character-ai-launches-worlds-first-ai-native-social-feed/
- https://blog.character.ai/
- https://book.character.ai/character-guide/how-to-quick-creation
- https://book.character.ai/character-guide/character-attributes/name
- https://book.character.ai/character-guide/character-attributes/short-description
- https://book.character.ai/character-guide/character-attributes/greeting
- https://book.character.ai/character-guide/character-attributes/definition
- https://book.character.ai/character-guide/character-attributes/character-visibility
- https://book.character.ai/character-guide/character-attributes/categories
- https://book.character.ai/character-guide/character-attributes/remixing-and-definition-visibility
- https://book.character.ai/character-guide/advanced-creation/dialog-definitions
- https://book.character.ai/character-guide/user-personas
- https://book.character.ai/character-guide/character-profile
- https://book.character.ai/character-guide/character-community
- https://apps.apple.com/us/app/character-ai-chat-talk-text/id1671705818

**Unofficial client packages** (downloaded from registries and inspected as data)

- https://pypi.org/project/PyCharacterAI/ (2.2.50)
- https://pypi.org/project/characterai/ (1.0.1)
- https://www.npmjs.com/package/node_characterai (1.2.8, 2.0.0-beta.12)
- https://www.npmjs.com/package/cainode (1.2.4)
- https://www.npmjs.com/package/getdesign (0.6.27; template `character.md`, third-party design-token analysis)

**Press**

- https://techcrunch.com/2023/10/11/character-ai-introduces-group-chats-where-people-and-multiple-ais-can-talk-to-each-other
- https://techcrunch.com/2024/06/27/character-ai-now-allows-users-to-talk-with-avatars-over-calls
- https://techcrunch.com/2025/03/25/character-ai-is-adding-parental-supervision-tools
- https://techcrunch.com/2025/04/22/character-ai-unveils-avatarfx-an-ai-video-model-to-create-lifelike-chatbots
- https://techcrunch.com/2025/06/02/chatbot-platform-character-ai-unveils-video-generation-social-feeds/
- https://techcrunch.com/2025/10/29/character-ai-is-killing-the-chatbot-experience-for-minors/
- https://techcrunch.com/2025/11/25/character-ai-will-offer-interactive-stories-to-kids-instead-of-open-ended-chat
- https://www.engadget.com/ai/characterai-launches-guided-stories-format-after-banning-teens-from-its-chatbots-133000131.html
- https://www.engadget.com/ai/characterai-to-ban-teens-from-talking-to-its-chatbots-180027641.html
- https://www.digitaltrends.com/computing/character-ai-how-to-use/
- https://www.digitaltrends.com/computing/how-to-use-voice-in-characterai/
- https://digitaltrends.com/computing/how-to-make-a-group-chat-in-characterai
- https://digitaltrends.com/computing/character-ai-character-calls-voice-chat-avatar
- https://www.tomsguide.com/ai/character-ai-is-absolutely-bonkers-and-gets-weirder-the-more-you-use-it-heres-how-to-get-started
- https://dataconomy.com/2024/07/01/c-ai-character-calls-character-ai
- https://dataconomy.com/2025/11/26/interactive-fiction-replaces-chatbots-for-minors-on-character-ai/
- https://en.wikipedia.org/wiki/Character.ai

**Community, third-party guides and UI-change reports**

- https://piunikaweb.com/2025/10/29/disable-character-ai-new-ui-update/
- https://piunikaweb.com/2025/10/23/character-ai-ads-mid-chat/
- https://piunikaweb.com/2025/12/18/character-ai-update-backlash-profile-pictures/
- https://piunikaweb.com/2026/01/08/character-ai-chat-archiving-restore-6-months/
- https://piunikaweb.com/2026/03/04/character-ai-new-patrick-star-button-reactions/
- https://piunikaweb.com/2026/03/06/character-ai-users-annoyed-ui-change-edit-box-takes-over-screen/
- https://piunikaweb.com/2026/04/29/character-ai-soft-launch-removal-backlash/
- https://piunikaweb.com/2026/05/04/outrage-character-ai-users-disappointed-pipsqueak-2/
- https://piunikaweb.com/2023/08/21/character-ai-users-disappointed-after-send-images-in-chat-option-removed/
- https://www.roborhythms.com/character-ai-new-ui/
- https://www.roborhythms.com/character-ai-chat-list-is-a-mess/
- https://www.roborhythms.com/character-ai-adds-chat-memories/
- https://www.roborhythms.com/character-ai-message-menu-not-working/
- https://www.roborhythms.com/character-ai-go-on-limit/
- https://www.roborhythms.com/character-ai-swipe-limit/
- https://www.roborhythms.com/character-ai-chat-styles/
- https://www.roborhythms.com/character-ai-all-chat-styles-removed-may-2026/
- https://www.roborhythms.com/character-ai-muted-words-dont-work/
- https://www.roborhythms.com/character-ai-formatting-not-working/
- https://www.roborhythms.com/character-ai-lets-pause-for-a-second/
- https://www.roborhythms.com/?p=35257 (lite tier)
- https://arcanumrpgs.com/blog/character-ai-bot-creation/
- https://arcanumrpgs.com/blog/character-ai-models/
- https://arcanumrpgs.com/blog/character-ai-persona/
- https://arcanumrpgs.com/blog/character-ai-chat-history/
- https://arcanumrpgs.com/blog/character-ai-memory/
- https://aicompanionguides.com/blog/character-ai-complete-guide/
- https://aicompanionguides.com/blog/character-ai-lorebook-guide/
- https://aitechatlas.com/character-ai-group-chat/
- https://aiinsightsnews.net/character-ai-swipe-limit/
- https://blog.echomelon.com/character-ai-pinned-memories
- https://axebps-redlib.hf.space/r/CharacterAI/comments/1kqc2ex/new_feature_introducing_chat_memories (Reddit mirror)
- https://companionwise.com/faqs/character-ai-parental-controls/
- https://conductatlas.com/platform/characterai/characterai-terms-of-service/ai-content-treated-as-fiction-disclaimer/
- https://character.ai/character/5vP0Nr6U/tavern-ai-card-maker-character-cards (example landing-page URL pattern)
- https://character.ai/chat/FrWLEePGJZBAt5_V5xjlJ9Yy0ahjz6sRM8gj1cM_XWY?icebreaker=What%27s+the+most+hilarious+or+awkward+story+you%27ve+got%3F (icebreaker parameter)

**Visual style and DOM**

- https://getdesign.md/character/design-md
- https://www.webdesignhot.com/design.md/character-ai/
- https://www.shadcn.io/design/character
- https://userstyles.world/style/20050/new-site-old-character-ai-style
- https://userstyles.world/style/20050/new-site-old-character-ai-style-updated-mar-2025
- https://userstyles.world/style/14958/character-ai-new-ui-better
- https://greasyfork.org/en/scripts/587080-c-ai-customizer
- https://greasyfork.org/scripts/576020-charflow-character-ai-customization

---

## 9. Method and access notes

- **No live access.** character.ai itself was not fetched (it blocks automated clients).
- **Blocked hosts.** WebFetch to `support.character.ai`, `www.roborhythms.com` and `piunikaweb.com` failed with DNS errors: these hosts are not allowed in this session's network settings. Allow them (and any other non-registry hosts you want fetched directly) to get verbatim help-center text.
- **No GitHub.** GitHub was not used: no `gh`, no `git clone`, no CDN mirrors.
- **Client code source.** It came only from PyPI/npm packages, each downloaded into its own empty directory, treated as data, and read with `python -I` / grep.
- **Third-party content** (getdesign, webdesignhot, userstyles, blogs) is summarised, not copied. Hex values and sizes are facts reported by those analyses, not taken from character.ai's own CSS.
