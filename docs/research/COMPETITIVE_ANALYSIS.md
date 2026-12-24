# Competitive Analysis Report

**Status:** Research report. Recommendations, proposed scoring rules, and design judgments are proposals, not approved product decisions.  
**Source:** [Competitive Analysis Report](https://app.notion.com/p/4401bd17ad8881049f28d3781553864b) (Notion, retrieved 24 December 2026)

**Build the return visit first.** Bobby should reopen Lingora, see why one short writing task is due and answer it without seeing the expression he saved. Afterward, show the original sentence, what counted and when the phrase will come back.

[Lingora PRD v1.0](https://app.notion.com/p/4401bd17ad88813daf68caea3e835ee4) · Milestone 1 · Personal web app and installed PWA · 24 December 2026

## The closest substitute already combines reading, AI and review

[LingQ](https://www.lingq.com/blog/lingq-review/) connects imported lessons, vocabulary tracking, AI comprehension chat and spaced exercises. [Reader](https://readwise.io/read) plus [ChatGPT](https://openai.com/index/chatgpt-study-mode/) and [Anki](https://docs.ankiweb.net/studying.html) also cover much of the journey if Bobby moves material between tools and decides what to practice.

**Opportunity to test:** Can Lingora take responsibility for the handoff from an interesting sentence to a later, unprompted use? The reviewed flows did not establish the whole sequence: generate a different situation, hide the target, distinguish a good paraphrase from a miss and explain the next interval. This is a gap in the evidence, not a claim that competitors cannot do it.

## Feature matrix: what each product contributes

The two middle columns describe documented behavior or captured screens. Product links cite the row unless a cell has its own source. The last column is a design judgment. Workspace products are interaction references, not language tutors.

| Product and role | Starting point | Practice or return mechanism | Lingora decision (inference) |
| --- | --- | --- | --- |
| [LingQ](https://www.lingq.com/blog/lingq-review/) · immersive reader | [Import a lesson](https://www.lingq.com/en/), tap for definitions, track vocabulary across texts. | Lesson comprehension chat and spaced multiple choice, blanks and dictation. | Save a whole expression in place. Test it later in free writing before showing any choices. |
| [Readwise Reader](https://docs.readwise.io/reader/guides/ghostreader/custom-prompts) · reader | Ghostreader offers definition prompts for short selections and simplification for longer ones. | [Readwise Daily Review](https://readwise.io/read) brings highlights back by email or in the app. | Keep help beside the text. A resurfaced quotation gives away the answer, so show it after writing. |
| [Speak](https://apps.apple.com/us/app/speak-language-learning/id1286609883) · AI tutor | Simulated real-life speaking situations. | The publisher describes immediate pronunciation and grammar feedback. | Give the learner a role and a reason to reply. Defer speech scoring and keep corrections out of the way. |
| [ChatGPT](https://openai.com/index/chatgpt-study-mode/) · AI tutor | Study mode asks guiding questions calibrated to the learner’s goal and level. | Checks understanding through questions and feedback. | Ask one follow-up about the source. Let Lingora choose the next due task without a new prompt from Bobby. |
| [Anki](https://docs.ankiweb.net/studying.html) · retention | Try an answer before revealing the card back. | Self-rating buttons preview the next interval. Hard can still mean correct. | Keep the interval visible. Separate assisted use from mistakes and avoid making Bobby grade every turn. |
| [Duolingo](https://blog.duolingo.com/guide-to-duolingo-practice-hub/) · gamified learning | Practice groups work by skill, words and prior mistakes. | [Mistakes flow](https://mobbin.com/flows/59fc4768-ccbb-450f-a8b0-f660c9c6fcaf?tab=screens) shows a count and XP on Start. | Offer a bounded task. Award completion XP once, separate from evidence of recall. |
| [Amp](https://ampcode.com/manual) · AI workspace | A thread holds interactions around a task. | Users can save threads and follow up across surfaces. | Resume one discussion from its source. Skip a workspace switcher and cross-device sync. |
| [Cursor](https://cursor.com/changelog/side-chat) · AI workspace | A side chat inherits the main conversation’s context. | The user can revisit it or bring context back into the main thread. | Make Explain a temporary detour. Closing it restores the passage and draft, without a second inbox. |
| [Obsidian](https://help.obsidian.md/links) · knowledge manager | Internal links can address a heading or block. | A link returns to a precise location inside a note. | Generate a source jump for every saved sentence. Require no tags, graph or manual link syntax. |

## Three UX patterns to take into the prototype

1. **Keep the sentence in view.** [Reader’s prompt scopes](https://docs.readwise.io/reader/guides/ghostreader/custom-prompts) distinguish a short lookup from a whole-document question. [Cursor’s side chat](https://cursor.com/changelog/side-chat) keeps a tangent connected. In Lingora, anchor Explain and Save to the selection. Offer Simpler example and 中文 on demand. Keep longer idioms selectable. On narrow screens, dismiss the explanation back to the same line.
2. **Show the size of the task without revealing its content.** In [Mobbin’s Duolingo iOS capture, screens 1–2](https://mobbin.com/flows/59fc4768-ccbb-450f-a8b0-f660c9c6fcaf?tab=screens), a Mistakes badge of 3 opens a list of three exercise types and a “START +6 XP” button. Borrow the single action. Replace the list with “One reply due · You needed a hint last time.” Hide revealing titles, highlights and chat previews until submission. Keep Resume reading secondary.
3. **Make the next date explainable.** [Anki’s answer controls](https://docs.ankiweb.net/studying.html) expose scheduling consequences. After the answer, show “Used independently · next review Friday” with the learner’s own words and a link to the original passage, modeled on [Obsidian’s precise links](https://help.obsidian.md/links). Keep the explanation accessible after reopening.

## User reviews expose a tension between familiarity and novelty

- [Speak, US App Store, j herronov, 30 Nov 2025](https://apps.apple.com/us/app/speak-language-learning/id1286609883) valued bookmarking complete sentences for later study and described difficulty recognizing memorized words in speech. **Implication:** save useful utterances, but never interpret a written result as listening or speaking ability.
- [LingQ, US App Store, cello joe, 24 Nov 2024](https://apps.apple.com/us/app/lingq-learn-languages/id379385811) praised turning web content into lessons in a few taps. [A LingQ forum contributor](https://forum.lingq.com/t/the-best-way-to-save-and-review-phrases-in-lingq-%F0%9F%9A%80/1190466) described manually copying full source sentences into meaning fields. **Implication:** preserve the exact sentence automatically and let Bobby check it before saving.
- [LingQ forum, njericks44, 19 Jan 2025](https://forum.lingq.com/t/lingq-grabbing-weird-sentences-for-srs-review/1006513) found unexpected examples confusing when reviewing selected lessons. **Implication:** explicitly say “New situation” before the task and reveal “Where you saw it” afterward. Novelty should feel deliberate.

## MVP: follow one expression across two visits

**Visit 1 · Capture and discuss.** Paste plain text or Markdown, including personal writing. Save position locally. From “Manual checks break down at scale,” select *at scale*. Explain it in plain English, then save the phrase, sentence and source location together. Ask “Why did the team stop checking each change by hand?” Let Bobby retell the argument. Rephrase awkward English naturally and let him inspect or dismiss suggestions afterward. Treat this as supported practice because the source is visible.

**Visit 2 · Change the setting.** After closing and reopening the installed PWA on a later day, Home offers: “A kitchen that served 20 people now supplies 200 schools. What gets harder, and why?” Provide a blank composer, Hint and Skip. Suppress prompts containing the target. If Bobby reveals the source or takes a cue before answering, record that help even if he closes the panel.

**Proposed scoring rules:** keep one outcome per opportunity, preserve hint history separately and show the evidence behind each decision.

- “Keeping meals hot is harder at scale.” Appropriate, unaided use: extend the interval.
- “It’s harder to keep food hot when you’re making thousands of meals.” Valid alternative: acknowledge the English, mark target evidence inconclusive and try a different setting later. No penalty or promotion.
- Appropriate use after a cue: assisted. Offer another chance sooner. A same-session retry cannot count as delayed success.
- “The chef weighed each meal at scale.” The words match but the intended meaning does not. Explain the distinction and retry sooner. If the judgment is uncertain, mark it inconclusive.
- Skip: keep it available for later. Provider timeout: retain the draft and allow retry without recording a miss, moving the due date or duplicating XP.

**Trust boundary:** store the source, position, draft, attempts, hints and next due reason on the device. Show the named AI provider and the excerpt to be sent. Send only what the task needs. Let Bobby inspect and delete history. Local storage does not make a remote request private to the device.

## Decide whether the loop earns a second visit

**Release check:** use one provider and a real pasted passage. Close the installed PWA, reopen on a later day, start without configuring a session, finish and reopen again. Verify the source jump, position, feedback, next date and one completion reward. Repeat with a valid alternative, a hint and a forced request failure.

**Personal baseline:** divide appropriate unaided uses by assessed delayed new-context attempts (independent + assisted successes + clear target-use errors). For example, 3 independent, 1 assisted and 1 clear error gives 3/5. Show inconclusive answers, skips and technical failures alongside that fraction, outside its denominator. If none qualify, show insufficient evidence. Track how many due offers turn into completed replies so selective skipping cannot masquerade as progress.

**Decision rule:** if good alternatives dominate, revise the situations before changing the schedule. If Bobby starts but abandons reviews, inspect friction and failures. If he repeatedly chooses voice chat over workable written reviews, move voice forward before adding more imports. Otherwise keep text, one provider and basic XP; defer media, cloud sync, integrations, graphs, streaks and social competition.

**Evidence limits:** Firecrawl search and page reads, official documentation and publisher listings, inspected Mobbin previews and selected first-person reviews. Screens are snapshots; anecdotes identify risks, not prevalence. This desk review did not test paid accounts or measure learning outcomes.
