# Lingora PRD v1.0

**Status:** Approved v1.0 after drafting (Bobby). The body below preserves the original drafted text, including its "Draft for review" note; the release sequence, acceptance tests, and open visual direction it labels as proposals remain proposals unless separately approved.

**Source:** [Lingora PRD v1.0](https://app.notion.com/p/4401bd17ad88813daf68caea3e835ee4) (Notion, retrieved 24 December 2026)

**Architecture follow-up (24 December 2026):** The architecture review called for in this PRD is complete in [Technical architecture](../engineering/ARCHITECTURE.md) and the 12 accepted [ADRs](../adr/README.md). The “preferred stack is Nuxt, Go, Railway, Mastra and Better Auth” paragraph below preserves the earlier preference: Milestone 1 defers Go, adds Turborepo + pnpm, Reka UI + Tailwind v4, Neon PostgreSQL + Drizzle, automatic encrypted snapshots in private Cloudflare R2, and Cloudflare DNS, while keeping Dexie.js/IndexedDB as the local learning-data record and full cloud sync later. The approved PRD text below is preserved.

Lingora helps Bobby think in English by turning material he already enjoys into opportunities to use English without prompting. I recommend testing that idea with a text-based web app before adding live voice.

**Draft for review.** Based on Bobby’s five discovery rounds, Q1–38. Design the whole product now, build it in milestones, and use it personally before opening it to others. The release sequence and acceptance tests below are proposals.

## The tutor takes care of what happens next

Bobby rates himself B2 overall: reading 7/10, writing, vocabulary and pronunciation 6/10 each, listening 5/10, grammar 4/10 and speaking 3/10. These are self-ratings. All four skills matter equally. Practice needs to fit around daily life without a fixed study schedule.

Bobby already reads technical documentation, watches videos and talks with ChatGPT. He often recognizes expressions on the page but misses them in speech or struggles to retrieve them. He stopped using isolated vocabulary drills. His tutor should remember what happened, choose a useful next activity and explain why it chose it.

## The first release tests whether a phrase comes back later

1. Paste an article or personal writing into the web app, optionally in Markdown. Save the source and reopen it at the last reading position.
2. Select an expression such as *at scale*. Get a plain-English explanation, a simpler example or Chinese help on demand. Save the original sentence alongside the expression.
3. Discuss the source in text or retell it. The tutor naturally rephrases awkward English and lets Bobby inspect or dismiss corrections afterward.
4. Record the attempt, any hints and the next review locally. On a later visit, Home offers a new situation without revealing the target phrase. For example: “Your app just grew from a small team to millions of users. What gets harder?”
5. If Bobby uses the phrase appropriately without a hint, space out the next review. If he needs help, offer a cue and another opportunity sooner. A valid alternative phrasing is inconclusive evidence about the target, never an English error.

**Release test:** Close and reopen the installed PWA. Bobby can find the source, see why a review is due, complete it without organizing a session, and inspect how the attempt changed the next recommendation. A failed AI request preserves his draft and never counts as a failed exercise.

This milestone includes one working AI provider and a basic XP reward for completing a review. It defers live voice, media imports, cloud sync, integrations and social competition. If Bobby keeps returning to voice chat instead of completing written reviews, move voice up before expanding the library.

## The full workspace connects seven areas

| Area | What Bobby can do |
| --- | --- |
| Home | Resume work, see progress and due reviews, start a conversation or choose a recommended source. |
| Tutor | Ask about the current selection anywhere. Switch between answering on request, suggesting, coaching and managing a plan. Override any task, customize tutor personalities and choose corrections by activity. Default to natural rephrasing. |
| Library | Import URLs, YouTube links, podcasts, audio, films and subtitles where available and permitted, PDFs, EPUBs, pasted text, conversations and personal writing. Discover AI, programming and entertainment content. Use folders, tags, collections, topic spaces and optional AI organization. |
| Practice | Combine conversation, role-play, debate, shadowing, dictation, reading aloud, retelling, paraphrasing, guided writing, picture description, contextual recall, grammar, comprehension and direct English thinking exercises. |
| Knowledge | Save items manually or let AI suggest unfamiliar expressions and recurring errors. Link related items in a graph. Keep source context, personal examples and encounter history. Search by exact words or meaning across content and conversations. |
| Review | Schedule spaced practice from prior attempts. Track reading recognition, listening recognition, written use and spontaneous speech separately. Offer opt-in mobile review notifications. |
| Insights | Show concrete examples behind skill estimates, recurring mistakes and weekly or monthly reports. Let Bobby correct inaccurate tutor memories. |

Use ChatGPT as a conversation reference, Readwise Reader for reading and Cursor for assistance in context. Explore Amp Code as a visual direction alongside the earlier Linear reference. The visual choice remains open.

## Progress means independent use in new situations

The primary proposed measure is the share of assessed delayed attempts where Bobby uses the target appropriately without a hint in a new context. Show the counts of assisted, skipped and inconclusive attempts separately. Establish a personal baseline before setting targets. Written results alone cannot establish spoken fluency or prove that Bobby thinks in English.

Pair that measure with real tasks, such as explaining a technical trade-off aloud without a script. Track response time, fluency, pronunciation, listening accuracy, reading speed with comprehension, writing quality, tone, grammar and vocabulary. Label CEFR estimates as provisional and show insufficient evidence where appropriate.

Build toward XP, levels, streaks, challenges, achievements, rewards and opt-in leaderboards. Keep game scores separate from proficiency. Public rankings should never reveal private writing, mistakes or recordings.

## Milestones expand the same learning loop

| Milestone | What becomes possible |
| --- | --- |
| 1. Personal web app and PWA | Complete the text release test above. |
| 2. Listening and speaking | Reuse saved language in live conversation and listening practice. Pick voice controls and feedback timing through a prototype. |
| 3. Connected workspace | Expand imports, browser capture, search, knowledge links, reports and game mechanics. Add optional sync and mobile reminders. |
| 4. Public readiness | Test account isolation, deletion, sync conflicts and cost controls before inviting others. Add opt-in rankings, Anki, Obsidian, Notion and permission-scoped MCP connections. |

## Local storage and remote AI need separate controls

Keep learning history on the device by default. Make cloud sync optional. Turning sync off does not prevent remote AI requests. Show what content goes to which provider, minimize excerpts, and let Bobby inspect and delete stored data. Ask before retaining voice recordings or sharing content with integrations.

The preferred stack is Nuxt, Go, Railway, Mastra and Better Auth. The architecture review should decide which service owns sessions, tutor memory and review scheduling, plus local storage, backups and conflict handling. Plan for managed AI, user-supplied keys, multiple providers, compatible gateways, local models and task-based routing. Require permission before switching from local processing to a remote provider.

## Review the first milestone before architecture

Does a pasted article, a written discussion and a later review give Bobby enough reason to return? If yes, use that journey as the first architecture and design brief. If speaking is essential to that test, bring one live conversation into the first milestone and defer the XP reward.
