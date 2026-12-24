# Lingora Learning Engine and AI Tutor Specification

**Status:** Design only, for review · **Scope:** Milestone 1 personal, text-first PWA · **Date:** 24 December 2026 · **Decisions:** D1–D13 adopted 24 December 2026

**Sources:** [Lingora PRD v1.0](https://app.notion.com/p/4401bd17ad88813daf68caea3e835ee4) · [Competitive Analysis Report](https://app.notion.com/p/4401bd17ad8881049f28d3781553864b) · [Learning Methodology Report](https://app.notion.com/p/4401bd17ad88819cbde8c190c7b15faf) · [Lingora Amp redesign prototype v1](https://ampcode.com/artifacts/lingora-amp-redesign-b50a284c-3b5b-4905-98ca-81cd4aeb27e4?version=1)

> **Decision status.** Decisions D1–D13 are adopted as recorded in the header and referenced throughout the body. The “Open decisions” table in §12 preserves the original decision log with its conflict and recommendation columns; the adopted statements in the body and §10 are authoritative. The surrounding design specification remains design-only, for review.

> **Architecture reconciliation (24 December 2026).** The architecture review referenced in D13 is complete in [Technical architecture](../engineering/ARCHITECTURE.md) and [ADRs 0001–0012](../adr/README.md). Local learning data stays in Dexie.js/IndexedDB and the deterministic engine keeps logical ownership. Milestone 1 now also uses Neon PostgreSQL via Drizzle for accounts/sessions, backup metadata and usage, and automatic encrypted versioned snapshots in private Cloudflare R2 plus manual JSON export/restore; full cloud sync remains later. Where this document says Milestone 1 has no server database, that exported backups are a later milestone, or that the physical service split is not settled until Milestone 1 (notably §1 scope, §2, §5, §9, and D13), those statements are superseded by the approved architecture. Adopted decisions D1–D13 remain adopted and the original wording below is preserved.

> **Architecture rule.** The AI proposes language judgments and explanations. Deterministic code owns the clock, what counts as evidence, immutable history, coverage, and XP. The learner can inspect and correct both.

## 1. Purpose, outcome, and scope

Lingora turns material Bobby already reads into English he can use without prompting. Milestone 1 tests one loop on a personal, text-first PWA: read a source, save an expression with its sentence and intended sense, discuss it, then use it later in writing for a new situation with the target hidden.

The learning question is whether language from reading becomes available during writing. A situation still prompts the response, so the outcome is **independent written use**, not spontaneous speech, listening ability, or proof of thinking in English.

Milestone 1 includes:

- pasted text or Markdown sources, reading position, and saved expressions;
- Tutor explanations, simpler examples, and Chinese help on request;
- source-supported discussion and natural rephrasing of awkward English;
- delayed, hidden-target, new-context writing reviews;
- local history, deterministic scheduling, basic participation XP, and basic insights;
- one working AI provider with transparent, minimal excerpts sent remotely.

Milestone 1 defers live voice, listening and speaking assessment, media imports, cloud sync, external integrations, knowledge graphs that require manual links, streaks, achievements, leaderboards, and social competition.

This document is a design specification. It defines responsibilities, data contracts, rules, failure behavior, pilot tests, and adopted decisions; it does not select an AI provider or prescribe implementation libraries. The review-test path is: close and reopen the installed PWA, find the source, see why a review is due, complete it without arranging a study session, inspect how the attempt changed the next recommendation, and keep the draft intact when an AI request fails.

## 2. Separation of ownership

| Component | Owns | Must not own | Durable output |
| --- | --- | --- | --- |
| Deterministic Learning Engine | Due selection, schedule, opportunity state, help and re-exposure records, first-response snapshot, outcome mapping, evidence ledger, history replay, metrics, XP ledger, privacy filters, prompt validation | Language judgment, creative scenario generation, feedback prose | Canonical local records and rule outputs |
| AI Tutor | Explanations, source discussion, scenario proposals, hint wording at a requested level, structured judgment proposals, natural feedback, optional memory or link proposals | Clock, due date, evidence counts, XP, history deletion, profile changes, hidden-content access | Validated proposals attached to a task ID and model/prompt version |
| Learner | Draft, hint requests, skip, source reveal, inspect and dismiss corrections, correct inaccurate memories and judgments, choose or override tasks and tutor style | Silent alteration of evidence | User-confirmed edits and overrides |
| Storage and privacy boundary | Local-first records, encrypted/exported backups later, provider disclosure, deletion cascades | Assuming local storage makes a remote request private | Local history; minimal in-flight provider payloads |

For Milestone 1, the local deterministic engine holds all logical ownership above. The physical split of sessions, tutor memory, scheduling, storage, backups, and conflict handling across services is settled before cloud sync, not in Milestone 1 (adopted decision D13).

### Review flow

1. The engine selects at most one due item for Home, oldest due first, and checks the minimum delay, freshness, and re-exposure rules.
2. The engine asks the AI for a scenario proposal using the target, sense, contrast examples, neutral learner context, and used-scenario fingerprints.
3. The engine validates the proposal for schema, target leakage, source leakage, duplicate situations, and freshness before displaying it. It stores the accepted scenario and a private sample answer.
4. The UI shows only the scenario and question, with optional Chinese task help. Source, title, saved expression, notes, and tutor history stay hidden.
5. The learner drafts; the draft autosaves locally. The learner may request a hint, skip, or submit.
6. On first submission, the engine snapshots the draft, freezes it as the first response, records the completion time, and sends the minimal judgment payload to the AI. The judgment job does not see help events.
7. The AI returns a structured judgment with a quoted span, reason, and confidence. The engine validates it and combines it with recorded help and re-exposure events to derive one outcome.
8. The engine writes the evidence record, applies the deterministic schedule rule, writes the XP ledger entry once, and requests feedback. Only now may the source sentence and saved expression reopen.
9. A technical failure creates no outcome. The draft stays editable, the schedule stays unchanged, and a retry is idempotent.
10. Replay restores the same due state for comparison without adding evidence or XP. A corrected judgment triggers deterministic recomputation from history.

The prototype is a scripted interaction reference, not an assessment system: its regex `evaluateResult`, simulated 24-hour clock, and fixed XP display stand in for the contracts below.

## 3. Learner profile

The profile describes who the learner is and what helps them. It is not a proficiency score.

| Field | Content | Rule |
| --- | --- | --- |
| Identity and locale | Name, time zone, UI language, Chinese help preference | Time is stored as UTC instants and displayed in the learner's time zone |
| Goals and context | Why English matters, domains read, desired tasks, all four skills weighted equally | User-authored; AI may suggest edits, never silently overwrite |
| Self-ratings | Bobby's stated B2 overall; reading 7/10, writing/vocabulary/pronunciation 6/10, listening 5/10, grammar 4/10, speaking 3/10 | Context only; never counted as evidence or used to promote an item |
| Preferences | Natural rephrasing by default, correction preferences by activity, tutor mode, explanation length, Chinese on demand, preferred domains | Passed to AI only as the minimum needed for the current job |
| Skill estimates | Separate provisional estimates for reading recognition, listening recognition, written use, spontaneous speech, grammar, vocabulary, pronunciation | Written evidence never promotes listening or speaking; show examples and "insufficient evidence"; label CEFR provisional |
| AI consent | Named provider, tasks sent remotely, retention summary, permission for local-to-remote changes | Required before the first remote request; changing provider requires renewed permission |
| Practice preferences | Available minutes, notification opt-in, favorite activity types, willingness to be interrupted | No fixed study schedule is assumed |

**Profile rules**

- The learner can inspect and edit the profile, correct inaccurate tutor memories, and delete stored data.
- AI can propose a profile update only as an explicit suggestion; in Milestone 1 durable changes require confirmation. A preference inferred from one session never changes schedule, goals, or confidence by itself.
- Tutor mode and personality change tone and scaffolding, not assessment rubrics. The default is natural rephrasing; the learner can override any task and ask for another activity.
- Skill estimates are derived from deterministic evidence counts in each modality and displayed with concrete examples. A single written review is "a starting point," never a CEFR level.

## 4. Knowledge

A **KnowledgeItem** is one expression together with one intended sense, anchored to the exact source sentence where it was saved.

| Field | Meaning |
| --- | --- |
| `item_id`, `expression` | Stable identifier and display form, such as "at scale" |
| `forbidden_forms` | Surface variants that must not appear in a hidden-target scenario |
| `intended_sense` | Plain-English meaning, such as "when something has to work for many people or handle a lot of work" |
| `meaning_zh` | Optional Chinese explanation, shown on request |
| `contrast_examples` | Short examples distinguishing this sense from confusable senses, such as "at scale" (volume) versus "has a scale" (weighing) |
| `source_id`, `source_title`, `source_sentence` | Exact source identity and the sentence containing the selection |
| `source_locator` | Block/paragraph index, character offsets, and reading position for a one-step source jump |
| `saved_at`, `origin` | When and how the item was created: manual selection or accepted AI suggestion |
| `personal_examples` | Optional learner examples kept with the item |
| `links` | Optional related items with reason; manual or AI-suggested and confirmed |
| `status` | `active`, `paused` (learner says it no longer matters), `archived`, or `prompt_quality_review` |

**Knowledge rules**

- The same surface form with a distinct meaning is a separate sense item or variant. "At scale" (large volume) and "a scale" (a weighing device) cannot share one rubric, or a phrase match would produce false positives and false negatives.
- Saving preserves the exact source sentence and precise source location automatically; the learner may check it before saving. Reading or re-reading a source is exposure only, not evidence of recall.
- Encounter history keeps capture, source reading, discussion use, hints, re-exposures, reviews, and outcomes separately. The recent encounter list explains why an item is active or due.
- AI may suggest unfamiliar expressions and recurring errors while reading or discussing. Suggestions are not saved until accepted. Related-item links are optional; no tags, graph, or link syntax is required.
- Search covers exact words, saved meanings, source sentences, and conversations, and every result links back to its source. During a due recall, search excludes hidden items and sources so it cannot leak the target.
- Tutor discussions stay attached to their source and reopen after a due review. Deleting an item stops scheduling and removes it from future prompts. If the learner deletes the whole record, linked evidence and XP entries are deleted with it after confirmation. Splitting or merging senses requires explicit confirmation and never silently merges evidence.

## 5. Memory

Lingora separates the canonical **learning record** from optional **tutor memory**:

| Store | Owner | Contents | May influence |
| --- | --- | --- | --- |
| Learning record | Deterministic engine | Sources, items, scenarios, first drafts, help and re-exposure events, AI judgments, outcomes, revisions, schedule state, XP ledger | Scheduling, evidence, metrics, history inspection, recomputation |
| Tutor memory | Learner-controlled, derived | Stable preferences, helpful explanation styles, personal examples, goals, source-scoped summaries, recurring error notes | Explanation tone, examples, conversation continuity, optional scenario domain; never evidence, schedule, or outcome |

**Tutor memory record:** `memory_id`, `scope` (`learner`, `source`, `item`, or `session`), `claim`, `provenance` (which interaction or learner statement), `created_at`, `review_at` or expiry, `sensitivity`, `user_edited`, and `status`. Session-scoped memory expires by default.

**Memory rules**

- AI proposes memory candidates; the engine validates scope and provenance. Session-scoped and item-local notes may be stored automatically with provenance; durable cross-source or global memories require learner confirmation in Milestone 1 (adopted decision D9). The learner can view, edit, and delete every memory, and corrections apply to future prompts immediately.
- Memory is never evidence: saving "Bobby prefers short examples" cannot change a due date, add an independent use, or award XP. Memory can shape how an explanation is phrased, not whether a first draft used the target.
- Hidden-target isolation is enforced by the engine, not trusted to the model. During recall, the learner-facing UI hides source title, saved phrase, source sentence, notes, prior drafts, feedback, chat summaries, and memories that could reveal the item. Scenario generation receives only an allowlisted neutral context such as domain, audience, or estimated level; judging receives no tutor memory at all. Feedback may use allowlisted memories for tone after the outcome is recorded.
- Local storage is the default and Milestone 1 has no cloud sync. Deletion removes local records, derived memories, and queued prompts. Remote provider retention is governed by the disclosed provider terms; the app minimizes payloads and never claims a remote request is device-private just because history is local.

## 6. Practice

### Activity types

| Activity | Source visible? | Evidence role |
| --- | --- | --- |
| Capture and explain | Yes | Exposure and understanding only; no delayed evidence |
| Source-supported discussion, retell, paraphrase | Yes | Practice with feedback; not a hidden-target delayed test |
| Delayed hidden-target writing | No | Primary evidence of independent written use |
| Focused repair or revision | After feedback | Teaching and diagnostic detail; never upgrades the first outcome |
| Optional post-feedback confidence check | Yes | Self-assessment calibration only; never promotes an item |
| Listening, speaking, shadowing, dictation | Deferred | Need separate unseen audio and unscripted speaking tasks |

### Opportunity lifecycle

| State | Entry | Allowed events | Exit |
| --- | --- | --- | --- |
| `scheduled` | Save or previous outcome sets `next_due_at` | Wait, pause or archive item | `due` when clock and delay rules allow |
| `due` | Eligible for an offer | Offer on Home/Tutor; skip; open review | `drafting`, `skipped` |
| `drafting` | Review started | Autosave draft; request hint; reveal source; skip | `evaluating`, `skipped`, `drafting` later |
| `evaluating` | First submission frozen | Await validated judgment | `completed`, `failed` |
| `completed` | Validated judgment mapped to an outcome | Show feedback; optional separate revision; replay for comparison | Next `scheduled` state |
| `failed` | Timeout, network or invalid provider response | Preserve draft; retry idempotently; record failure event | `drafting` or `completed` |
| `skipped` | Learner chooses skip | Keep item due; keep draft and hint history | New offer later |
| `invalidated` | App leaked target or duplicate prompt | Discard prompt; regenerate; log incident | New offer, schedule unchanged |

### Hidden-target delayed writing contract

A delayed writing opportunity may count only when all conditions hold:

- at least 24 hours have passed since the item was saved or last exposed to the learner, whichever is later;
- the learner has not seen the target, source title, source sentence, notes, or prior chat in this attempt, unless the reveal is recorded as assistance;
- the scenario changes the problem or communicative goal, not just a name or place, and admits a natural target answer without requiring it;
- the scenario and question contain no target form, inflection, quotation from the source, source title, or multiple-choice options;
- the engine has checked a private sample answer and the proposal does not duplicate a used scenario fingerprint;
- the learner-facing screen has no saved-phrase chip, title, transcript preview, or sidebar note that reveals the target.

Library, Reader, and saved-phrase views stay hidden behind an explicit "Reveal source (marks this attempt assisted)" gate. If the learner opens the source, saved phrase, or model before the first submission, the engine records a re-exposure/help event and the attempt can no longer be independent. If the app itself leaks the answer, the prompt is invalidated: nothing is shown or counted, the item stays due, and the engine regenerates (adopted decision D5).

After any re-exposure, the next independent opportunity is eligible no earlier than 24 hours later. A same-session retry or revision never counts as delayed success.

### Deterministic scheduling

Pilot default gaps are **1, 3, 7, 14, and 30 days**, then repeat 30 days while the item remains useful. These are product defaults, not research-derived intervals. Let `level` be the number of consecutive advanced gaps, starting at 0 when an item is saved:

| Event | `level` after | Next due | Reason shown |
| --- | --- | --- | --- |
| Save | 0 | Save time + 1 day | First delayed review |
| Independent use | `min(level + 1, 4)` | Completion time + next gap | You used the expression independently; wait longer |
| Assisted use | 0 | Completion time + 1 day | You used help; retry unaided sooner |
| Clear miss | 0 | Completion time + 1 day | Rebuild from the first gap |
| Valid alternative or inconclusive | unchanged | Completion time + 1 day, different scenario | Recall unresolved; no penalty |
| Skip or technical failure | unchanged | Existing due time unchanged | Keep available; retry when ready |

Consequences of the rule:

- Actual completion times set the next date. A learner returning on day 8 for the first review gets one opportunity; success sets the next gap to 3 days, due day 11. Missed appointments create no catch-up stack and no lateness penalty.
- After uninterrupted independent successes on time, the gaps land on days 1, 4, 11, 25, and 55 after saving. Later independent successes repeat the 30-day gap.
- After two consecutive valid-alternative or inconclusive results for one item, mark `prompt_quality_review` and ask whether the item still matters. Do not change the gap level automatically.
- One due expression is offered at a time. Due items sort deterministically by `next_due_at`, then `saved_at`, then `item_id` (oldest due first). A skipped item stays due with unchanged schedule and draft; it yields to the next oldest due item in the same session, is excluded from automatic offers for the rest of the local day, and can still be resumed manually from Home. It becomes eligible for automatic offers again the next local day (adopted decision D10). The Tutor may open the same review only before revealing material.
- Future interleaving, when more items exist, should alternate unrelated due items and avoid a run of near-synonyms at first exposure.

### Hints

Hints are on request and recorded even if the learner closes the panel before answering.

| Level | Help provided | Example for "at scale" |
| --- | --- | --- |
| 1 | Meaning cue only | "Think about handling very large volumes." |
| 2 | Partial form | "Try a two-word expression beginning with 'at …'." |
| 3 | Model sentence, only if still needed | "Handwritten notes won't work at scale." |

Each request advances at most one level and is logged with its timestamp and text. A hint requested before the first submission marks the attempt assisted, even if the later answer is perfect or the hint panel is dismissed. After an assisted success, the tutor may invite one revision about a different constraint, such as delivery; that revision remains assisted. Hints requested after the first response is frozen are study interactions and do not change the frozen outcome.

### Retries, revisions, skip, and failure

- **First response freeze:** The draft is snapshotted on first submission before any feedback is shown. A later repair, retry, or polished revision is stored separately and never upgrades the outcome or advances the gap.
- **Clear miss stays a miss:** Explanation, recast, and one invited repair can teach the form, but the first misuse remains a clear miss in the evidence record.
- **Explicit recall failure:** Review includes an "I can't recall" action beside Hint and Skip. It records a `clear_miss` deterministically without an AI call, resets the gap, preserves any help history, and invites brief teaching and repair. Typed explicit recall failure may also be returned by the judge as `no_recall`; neither path is ever mapped to Skip (adopted decision D4).
- **Provider failure:** A timeout, network error, or malformed AI response records a technical failure, not an attempt. The draft remains editable, due date and level do not move, no miss is recorded, and retry does not duplicate XP or evidence.
- **Duplicate submission:** Idempotency keys on offer, request, outcome, and completion XP ensure one accepted evaluation and one XP entry per opportunity.
- **Skip:** "Skip for now" keeps the item due, preserves the draft and hint state, records a skipped offer, awards no XP, and never counts as a miss. It yields to the next oldest due item in the same session, is excluded from automatic offers until the next local day, and remains manually resumable from Home (adopted decision D10).
- **Replay:** Replay restores the same due state for outcome comparison. It adds no evidence, no schedule change, and no XP.

## 7. Assessment and evidence

### AI judgment contract

The engine sends the judge the target expression, intended sense, contrast examples, accepted scenario, and frozen first draft. It does not send source metadata, help history, prior attempts, tutor memory, chat, or profile.

```json
{
  "judgment": "appropriate_target | inappropriate_target | valid_alternative | unclear | no_recall",
  "sense_match": true,
  "quoted_span": "exact substring from the frozen draft, or empty",
  "reason": "short rubric-based explanation",
  "confidence": 0.0,
  "recast": "optional natural rewrite",
  "feedback": "optional learner-facing explanation"
}
```

- `appropriate_target`: the target is used with its intended sense and addresses the scenario. `quoted_span` contains the target form; unrelated grammar and typos are ignored for target scoring.
- `inappropriate_target`: the target appears but the sense, form, or use is wrong, such as "The chef weighed each meal at scale." A phrase match alone is never success.
- `valid_alternative`: natural English that addresses the scenario without the target. It leaves recall unresolved, is accepted as good writing, and is never corrected or asked to supply a synonym.
- `unclear`: ambiguous, contradictory, or insufficient evidence; no error is recorded.
- `no_recall`: the learner explicitly says they cannot recall the expression, or uses an equivalent dedicated action.

**Validation and mapping.** The engine rejects malformed output or an enum it does not recognize as a technical failure. For `appropriate_target`, the quoted span must occur in the frozen draft and contain the target or an accepted inflection; otherwise the response is malformed. Low confidence below the adopted pilot threshold of 0.70 maps to `unclear`, never to a miss (adopted decision D6). The threshold is a pilot configuration value, not a research finding, and is reviewed during the first-20 manual audit.

| AI judgment | Help or reveal before first freeze? | Deterministic outcome | Primary numerator | Primary denominator | Schedule action |
| --- | --- | --- | --- | --- | --- |
| `appropriate_target` | No | `independent` | Yes | Yes | Advance one gap only if delayed, fresh, and hidden |
| `appropriate_target` | Yes | `assisted` | No | Yes | Rebuild from first gap; due in 1 day |
| `inappropriate_target` or `no_recall` | Any | `clear_miss` | No | Yes | Rebuild from first gap; due in 1 day; help history preserved |
| `valid_alternative` | Any | `valid_alternative` | No | No | Preserve level; next different situation; two in a row trigger prompt-quality review |
| `unclear` | Any | `inconclusive` | No | No | Preserve level; next different situation; two in a row trigger prompt-quality review |
| Malformed, timeout, network error | Any | No outcome: `technical_failure` event | No | No | No change; preserve draft; retry idempotently |

### Evidence record

Each completed opportunity creates one immutable evidence record with corrections appended, never overwritten:

- Identity and timing: `evidence_id`, `opportunity_id`, `item_id`, `source_id`, `scenario_id` and fingerprint, `scenario_text`, `offered_at`, `started_at`, `first_submitted_at`, `scheduled_gap_days`, `actual_gap_days`, `lateness_days`, `level_before`, `level_after`.
- First response: `frozen_draft`, `draft_sha256`, device and reply length metadata needed only for timing comparability.
- Help and exposure: ordered `help_events` with level, timestamp, and text; ordered `re_exposure_events` with cause; whether each occurred before the first freeze.
- Judgment: provider, model, `prompt_version`, raw response, validated judgment, outcome, and reason code.
- Teaching: optional separate `revision` record, feedback ID, and repair prompt; never part of the first outcome.
- Decision: `next_due_at`, `next_due_reason`, `next_due_rule_version`, XP ledger ID.
- Audit: creation time, correction time, correction reason, and deletion state.

**Corrections and recomputation.** The learner can override a judgment or memory. Correcting an outcome replays deterministic schedule rules from the corrected history forward, recalculates later due dates, and leaves the completion XP entry unchanged. Deleting an opportunity removes its evidence and linked XP, then replays the remaining history. A corrected record never alters the original raw model output, which stays in the audit log.

**XP rule (adopted decision D8).** Award 10 completion XP once per first recorded outcome, including independent, assisted, clear miss, valid alternative, and inconclusive. Award none for skip, technical failure, invalidated prompt, replay, or revision. Correcting an outcome leaves completion XP unchanged; deleting the record removes its linked XP entry. XP is participation only, never proficiency.

### Metrics and coverage

Every metric is shown with its counts and with "insufficient evidence" when its denominator is empty.

| Metric | Definition | Worked example for 10 offers: 4 independent, 2 assisted, 1 clear miss, 2 valid alternatives, 1 skip |
| --- | --- | --- |
| Independent use (primary) | Independent ÷ (independent + assisted + clear misses) among delayed, fresh, hidden-target written attempts | 4/7 = 57% |
| Assessment coverage | Determinate outcomes (independent + assisted + clear misses) ÷ due offers | 7/10 = 70% |
| Independent per offer | Independent ÷ due offers | 4/10 = 40% |
| Completed review rate | All recorded outcomes (including valid alternative and inconclusive) ÷ due offers | 9/10 = 90% |
| Counts shown separately | Independent, assisted, clear miss, valid alternative, inconclusive, skipped, technical failures, invalidated prompts | All eight counts visible |
| Delayed-depth coverage | Results grouped by actual gap bands: 1–2, 3–6, 7–13, 14–29, 30+ days; unique expressions alongside totals | Prevents easy, frequent reviews from masking weak long-delay results |
| Offer and skip visibility | Offers, skips, and completion per offer | A skipped item never enters the primary numerator or denominator but remains visible and lowers offer yield |

Additional rules:

- A rising primary fraction alongside more inconclusive prompts can hide poor elicitation. Show the inconclusive share and prompt-quality flags beside the fractions.
- **Response time proxy (deferred for Milestone 1, adopted decision D11):** once active-time instrumentation is reliable, record median active time to a correct first submission only across comparable prompt lengths, reply lengths, and devices; exclude interruptions and pasted answers; never impose a speed bonus or infer speech.
- **Confidence check (adopted decision D11):** after feedback, optionally ask "Could you use this next week without help?" Compare low, medium, and high predictions with later week-long probes and show mismatches. Confidence guides conversation and never promotes an item.
- **Manual audit:** inspect the first 20 judgments against the source sense and original draft. If a valid alternative is penalized, correct the record and fix the rubric before tuning any intervals. Collect a personal baseline before setting targets.
- **Skill separation:** written review counts only toward written use. Reading recognition, listening recognition, and spontaneous speech remain separate with insufficient evidence where none exists.

## 8. Tutor coordination

### Modes and surfaces

| Mode | Learner intent | Tutor behavior | Engine boundary |
| --- | --- | --- | --- |
| Answer on request | Ask about a selected word or passage | Plain-English explanation, simpler example, Chinese on demand | No schedule or evidence change |
| Suggest | Ask what to do next | Suggest a task or source; explain deterministic due reason | Cannot invent a due date or skip priority rules |
| Coach | Practice with feedback | Prompt, recast, explain, invite one revision | Practice stays separate from delayed evidence |
| Manage a plan | Adjust goals, modes, preferred activities | Propose changes; learner overrides | Profile changes confirmed; engine owns due queue |

The default correction style is natural rephrasing in discussion, with corrections inspectable and dismissible afterward. Correction preferences can vary by activity. Tutor personality changes tone and scaffolding, never the judgment rubric or the hidden-target contract.

| Surface | What shows | Context rule |
| --- | --- | --- |
| Home | Resume source or one due writing task, progress status, why it is due | During a due review hide source title, saved phrase, notes, and previews; show draft saved and hint recorded status |
| Reader and Tutor pane | Selected phrase in view, plain-English meaning, simpler example, Chinese help, save action, discussion | Source visible means practice only; saving anchors sentence and source location |
| Review | "New situation" label, scenario, question, optional Chinese task help, blank composer, Hint, I can't recall, Skip, autosave | Only scenario and question; no source, target, title, notes, or prior chat |
| Feedback | Outcome label, first answer with help tag, "Where you saw it" source sentence, recast or Chinese help, next due reason, completion XP | Source reopens only after the first response is frozen and outcome recorded |
| Insights | Independent use, coverage, counts, insufficient-evidence states, XP participation pill | XP shown separately from proficiency; no single composite score |
| Library and More | Source list, saved phrase with sentence and meaning | Hidden during recall behind an explicit "Reveal source (marks this attempt assisted)" action |

### AI job contracts

| Job | Trigger | Minimal provider input | Output | Deterministic gate |
| --- | --- | --- | --- | --- |
| `explain_selection` | Learner selects an expression | Selected expression, exact sentence, minimal surrounding context, explanation preferences | Meaning, simpler example, Chinese explanation, contrast example | Schema check; stored as explanation, not evidence |
| `discuss_source` | Learner replies or retells | Visible passage, learner message, correction preference | Reply and optional natural recast | Learner can inspect or dismiss recast; practice only |
| `generate_scenario` | Item becomes due | Target, sense, contrast examples, forbidden forms, neutral domain or level, used scenario fingerprints | Scenario, question, private sample answer, fingerprint | Leak, duplicate, freshness, and schema validation; regenerate before display |
| `generate_hint` | Learner requests hint | Target, sense, scenario, next hint level | Cue at that level only | Engine verifies level and leak rules; records help even if panel closes |
| `judge_attempt` | First submission frozen | Target, sense, contrast examples, scenario, frozen draft, fixed rubric | Structured judgment, quoted span, reason, confidence | Schema, quote, and confidence validation; engine maps to outcome |
| `compose_feedback` | Outcome recorded | Frozen draft, validated judgment, scenario, target and sense, source sentence, help state, allowed style memory | Feedback prose, recast, Chinese explanation, repair invite | Engine supplies verdict, next due text, XP, and links; AI cannot change numbers |
| `propose_memory` or `suggest_links` | Optional during discussion | Relevant visible context | Candidate memory or link with reason and scope | Session and item-local notes stored with provenance; global or cross-source memories require learner confirmation; all editable and deletable |

### Coordination invariants

- The engine builds every AI request and never lets the model query storage directly.
- Scenario validation happens before display; first-response freeze happens before feedback; judgment happens before source reveal.
- The judge is blind to help events and tutor memory so assistance cannot bias the linguistic verdict; the engine combines the judgment with help state afterward. Feedback may see help state so it can label the attempt accurately.
- The engine owns every learner-facing number, date, count, and XP value. AI explains a deterministic due reason; it never invents a reason.
- Every AI output stores provider, model, prompt version, and request ID for audit. Re-running a judgment creates a new audited version and never overwrites historical evidence.
- Milestone 1 uses one provider. The contract supports future managed providers, user-supplied keys, gateways, local models, and task-based routing. Moving from local processing to a remote provider requires permission. Offline reading, browsing saved history, and drafting remain available when AI calls fail.

## 9. Context privacy and disclosure

Privacy has two separate boundaries: what the learner sees during recall, and what leaves the device for AI work.

**Learner-facing during a due review:** source list and title are hidden; saved phrase and sentence are hidden; notes, prior chat, previous feedback, and memory summaries that reveal the target are hidden; sidebar saved rows and More knowledge card stay hidden behind an explicit "Reveal source (marks this attempt assisted)" gate; optional Chinese help translates only the scenario question, not the target. Choosing the reveal gate records a re-exposure event and marks the attempt assisted. If the app itself leaks, the prompt is invalidated before display (adopted decision D5).

| AI job | Allowed content sent to provider | Excluded |
| --- | --- | --- |
| Scenario generation | Target form, intended sense, contrast examples, forbidden surface forms, neutral learner context (domain, level), used-scenario summaries/fingerprints | Full source text, source title or author, saved notes, drafts, attempts, feedback, chat, XP, unrelated profile |
| Hint generation | Target, intended sense, scenario, requested hint level | Current draft, source, notes, attempts, chat, profile |
| Attempt judgment | Target, intended sense, contrast examples, scenario, frozen first draft, fixed rubric | Source sentence or title, full source, help events, prior attempts, memory, chat, profile, XP |
| Feedback composition | Frozen draft, validated judgment, scenario, target and sense, source sentence, help state, allowlisted tone preference | Other sources or items, full history, unrelated memories, XP history |
| Explain or discuss | Selected expression, exact sentence and minimal surrounding passage, learner question, needed preference | Unrelated sources, unrelated memory, hidden review context |

**Disclosure and retention rules**

- Before the first remote request, show the named provider, the task categories sent, and a short retention statement. Show an exact "what will be sent" excerpt preview before the first request and before any provider switch, and keep a reviewable preview in settings (adopted decision D7). Require fresh permission before switching provider or moving processing off-device.
- Local history is the default and Milestone 1 has no cloud sync. Explain that local storage does not make a remote request private to the device. Never claim a provider does not train on data without a contractual basis.
- Send only excerpts listed above. Do not send full sources, unrelated history, or private writing to analytics by default.
- Store source text and drafts locally for learner inspection and deletion. Provider-side logs follow the disclosed provider terms. Deleting local history removes derived memories, queued prompts, and schedules; exported backups are a later milestone.
- The learner can inspect and delete stored data, see provider and model used for each AI output, and report a leak or bad judgment from the feedback or history view.

## 10. Pilot defaults and research evidence

Use three labels throughout product discussion:

- **Research-supported:** a finding reported by the cited studies, with their limits.
- **Design inference:** a plausible extension to Lingora that still needs testing.
- **Pilot default:** a configurable Milestone 1 choice, not a finding.

### Research evidence

This is a targeted review, not a systematic search. None of these studies validates this AI tutor, hidden-target writing prompt, or timetable for Bobby.

| Finding | Source | What it supports | Limits and what it does not justify |
| --- | --- | --- | --- |
| Incidental vocabulary gains from reading | [Webb, Uchihara & Yanagisawa meta-analysis](https://eric.ed.gov/?id=EJ1373102), 24 studies | Keep interesting reading central; delayed gains averaged 6%–17% across study conditions | Study averages, not Bobby's odds; reading is exposure, not recall evidence |
| Output after reading improves vocabulary gains | [Meta-analysis of 12 output-task studies](https://doi.org/10.1111/j.1540-4781.2012.01394.x) | Ask for a short explanation or decision; time on task matters | Supports output tasks generally, not hidden-target delayed writing specifically |
| Retrieval of form beats repeated exposure on productive tests | [Yanagisawa experiment](https://www.jstage.jst.go.jp/article/katejournal/30/0/30_11/_article), 18 Japanese university students | Offer the situation before words; keep recognition separate | Invented words paired with pictures; moving to open-ended phrase use is a hypothesis |
| Spacing helps delayed retention | [Kim & Webb, 48 experiments, 3,411 participants](https://doi.org/10.1111/lang.12479) | Schedule attempts rather than resurfacing passages; longer gaps helped delayed tests | Expanding gaps showed no clear advantage over equal gaps; expansion is a burden choice |
| Collocation spacing | [Macis et al., two controlled quasi-experiments](https://repository.mmu.ac.uk/articles/journal_contribution/The_Effect_of_Spacing_on_Incidental_and_Deliberate_Learning_of_L2_Collocations/32462661) | Deliberate collocation study showed strong spacing benefit | Incidental pattern differed; three-week form recall, not free writing |
| Varied retrieval contexts | [Role of variable retrieval](https://doi.org/10.1073/pnas.2413511121) | Vary meaningful situations, audience, or field while keeping the sense | Foreign-word meaning recall; learners preferred constant cues; transfer to phrase production is untested |
| Interleaving | [Nakata & Suzuki](https://waseda.elsevierpure.com/en/publications/mixing-grammar-exercises-facilitates-long-term-retention-effects-/), 115 learners | Future caution against blocked near-synonyms; more errors but better one-week grammar judgments | Indirect evidence for grammar judgments, not phrase selection |
| Written corrective feedback | [Brown et al. Bayesian meta-analysis](https://eric.ed.gov/?id=EJ1500301), 52 controlled studies | Durable, moderate accuracy benefits across feedback types | Accuracy is narrower than independent reuse; not a schedule rule |
| Recasts versus prompts | [Lyster & Saito](https://eric.ed.gov/?id=EJ892626), 15 oral classroom studies | Oral prompts outperformed recasts | Oral findings do not settle AI text feedback; keep natural rephrasing as PRD default and test |
| Deliberate practice | [L2 practice framework](https://tesl-ej.org/wordpress/issues/volume29/ej115/ej115a5/) | Isolate one goal, attempt, compare, revise once, reassess | Theoretical framework; AI feedback is not established expert coaching |
| Automaticity | [DeKeyser eight-week experiment](https://doi.org/10.1017/S0272263197002040) | Track time only as a skill-specific proxy with strict comparability | Artificial grammar, typing confounds; never infer speech or give speed bonuses |
| Self-assessment calibration | [Li & Zhang, 67 studies](https://eric.ed.gov/?id=EJ1293876) | Optional confidence question can guide conversation; correlation 0.466 | Does not justify promotion; compare with later probes and show mismatches |

### Pilot defaults

| Area | Milestone 1 pilot default | Status | How to test or revise |
| --- | --- | --- | --- |
| Gap ladder | 1, 3, 7, 14, 30 days, then repeat 30 while useful | Pilot default built on spacing design inference; report explicitly calls intervals not research-derived | Paired timing test: days 1, 4, 11 versus 1, 6, 11 with an unseen day-18 task |
| Expanding vs equal gaps | Expanding gaps to reduce review burden after success | Research on spacing does not show expanding is superior | Same paired timing test with equal first/last practice and number of offers |
| Minimum delay and freshness | At least 24 hours since save or re-exposure; new problem or communicative goal, not renamed entities | Design inference from retrieval and variable-retrieval evidence | Check off-schedule and re-exposed attempts separately |
| Hidden target and no choices | Free writing with target, source, title, notes, and prior chat hidden; private sample answer validated | Design inference from retrieval practice and competitive review | Manual audit of first 20 judgments and leak incidents |
| Valid alternative and ambiguous cases | Accept, preserve level, retry a different scenario in 1 day; two in a row trigger prompt-quality review | Adopted decision D1: 1-day retry; align outdated prototype copy | Inspect prompt quality if valid alternatives dominate |
| Hint ladder | Meaning cue, then partial form, then model; every hint recorded as assistance | Adopted decision D3; teaching design inference, no study of this exact ladder | Compare assisted outcomes and next unaided use; replace prototype single-step hint |
| Source reveal | Hidden behind an explicit "Reveal source (marks this attempt assisted)" gate; no silent bypass | Adopted decision D5 | Verify source, title, and notes stay hidden and reveal events are recorded |
| Explicit recall failure | "I can't recall" action records clear_miss deterministically; typed equivalent may return no_recall; never mapped to Skip | Adopted decision D4 | Confirm control appears beside Hint and Skip in Review |
| Judge confidence | Values below 0.70 map to unclear, never a miss; judge is blind to help state and memory | Adopted decision D6; pilot configuration | Audit first 20 judgments against source sense and draft; review threshold |
| Skip order | Due items sort by next_due_at, saved_at, item_id; skip yields to the next oldest due item and is excluded from automatic offers until the next local day, with manual resume available | Adopted decision D10 | Check offer yield, automatic re-offer timing, and manual resume |
| Tutor memory | Session and item-local notes may be saved with provenance; global or cross-source memories require confirmation | Adopted decision D9 | Review memory list for accuracy, edit, and deletion behavior |
| Same-session repair | Stored separately; never upgrades first outcome or advances gap | Design inference to protect delayed retrieval | Check whether repairs predict later independent use |
| Discussion correction | Natural rephrasing default; learner can inspect or dismiss | PRD choice; oral prompt evidence is indirect | Feedback test: recast alone versus recast plus one repair request |
| Primary measure | Adopted decision D2: Independent ÷ (independent + assisted + clear misses); show assessment coverage, per-offer yield, all counts | Product measurement design, not validated instrument | Personal baseline and manual rubric audit first; fix prototype coverage labels |
| Chinese help | On demand for explanations, examples, task question, and feedback | PRD preference; effect untested | Track usage and comprehension without treating it as evidence |
| XP | Adopted decision D8: 10 XP once per first recorded outcome, participation only; none for skip, failure, invalidated prompt, replay, revision | Product default | Keep separate from proficiency; review whether completion reward helps return |
| Provider and storage | Adopted decision D7: one AI provider, local-first storage, exact payload preview before first request and provider switch, no cloud sync | PRD and prototype scope | Review payload disclosure and failure recovery before expanding |
| Response time and confidence | Optional post-feedback confidence check in Milestone 1; response-time scoring deferred until active-time measurement is reliable | Adopted decision D11; DeKeyser and Li & Zhang limits | Compare confidence with later week-long probes; no speed bonus |

### Pilot checks and decision rules

1. Collect Bobby's baseline first: returns, skips, active minutes, offer-to-completion rate, and preference for voice.
2. Manually inspect the first 20 judgments against source sense and original draft. Correct any penalized valid alternative and fix the rubric before tuning intervals.
3. Test timing first: pair similarly familiar expressions from comparable sources; randomly assign one per pair to reviews on days 1, 4, 11 and the other to days 1, 6, 11; give both the same unseen day-18 task format; keep first and last practice, number of offers, and final delay constant; log missed visits, hints, actual gaps, and off-schedule results separately; use a fixed pilot schedule only with agreement.
4. Then test feedback: for comparable recurring errors, compare recast alone with recast plus one repair request at similar delays; compare recurrence at the next fresh opportunity, independent use, time, and abandonment. A polished same-turn revision is not the outcome.
5. Choose the simpler policy when results are mixed. Change only if independent use improves across multiple sets without worse coverage or unacceptable effort. Small personal samples guide Bobby's product, not population claims. If good alternatives dominate, revise the situations before changing the schedule; if reviews are started but abandoned, inspect friction and failures first; if he repeatedly chooses voice over workable written reviews, revisit the PRD milestone order.
6. Voice trigger (adopted decision D12): during the first two weeks of baseline, if Bobby chooses voice chat, or records a preference for it, instead of completing a written review on at least half of due-review days with at least five such decisions, move one live voice conversation into Milestone 1 review before expanding the library. Re-evaluate with baseline data; this is a pilot trigger, not a population claim.

## 11. Worked test cases

**Shared setup.** Item "at scale", sense "when something has to work for many people or handle a lot of work", source sentence "Manual checks worked for our prototype, but they broke down at scale." from "When manual checks break down". Saved at T0 = Day 0, 10:00 Asia/Shanghai. Initial `level = 0`; first due = T0 + 24h = Day 1, 10:00. XP rule: 10 completion XP once per first recorded outcome. Decision D1 sets inconclusive retry at 1 day; prototype alignment notes are in section 12.

### TC-01 · Independent delayed use with late return

- **Given:** Item due Day 1, 10:00 at level 0.
- **When:** Learner returns Day 2, 10:00 (T0 + 48h), sees "A nonprofit wants volunteers to handwrite a thank-you note to every donor. They now have a million donors. What would you tell the director?" Writes "Handwritten notes won't work at scale." No hint, no source reveal.
- **AI judgment:** `appropriate_target`, `sense_match: true`, quoted span "at scale", confidence 0.92.
- **Then:** Outcome `independent`. Level 0 → 1. Actual gap 2 days, no lateness penalty. Next due = completion + 3 days = Day 5, 10:00. Feedback reopens source sentence and logs a re-exposure; next independent eligibility is still at least 24 hours later, already covered by 3 days.
- **Ledger:** +10 XP once; independent 1, determinate 1, offer 1; assessment coverage 1/1. Copy: "You used 'at scale' naturally without help. Next try in three days."

### TC-02 · Valid paraphrase

- **Given:** Level 1; due Day 5, 10:00. Scenario: "One volunteer tutors five children. The city wants to reach every school. Write a note to the mayor about the plan."
- **When:** Writes "We'd need thousands of volunteers." No hint.
- **AI judgment:** `valid_alternative`, quoted span "thousands of volunteers", reason: good English that addresses the scenario, target not used.
- **Then:** Outcome `valid_alternative` (inconclusive). Accept the writing; do not correct it or demand a synonym. Level remains 1. Decision D1: next different situation due completion + 1 day. The prototype copy "In 2 days" is outdated and must be updated. Consecutive inconclusive count becomes 1.
- **Ledger:** +10 XP completion; inconclusive count 1; excluded from primary numerator and denominator; still counts as a completed outcome and an offer.

### TC-03 · Form match with wrong sense

- **Given:** Item due; scenario asks what gets harder when a bakery grows from 20 customers to 200 schools.
- **When:** Writes "The chef weighed each meal at scale." AI returns `inappropriate_target`, `sense_match: false`, quoted span "at scale", reason: refers to a weighing device, not operating in large volume.
- **Then:** Outcome `clear_miss`. Level resets to 0; next due completion + 1 day. Feedback explains the sense contrast and invites one repair. Learner writes "The bakery can't keep meals hot at scale." The repair is stored separately; first outcome stays `clear_miss` and level stays 0.
- **Ledger:** +10 XP completion only; clear miss 1 (primary denominator); repair adds no separate outcome and no extra XP.

### TC-04 · Hint then appropriate use

- **Given:** Item due at level 2.
- **When:** Learner requests Hint twice: level 1 meaning cue recorded, then level 2 partial form "at …" recorded. Writes "Meals won't stay hot at scale." No source opened.
- **AI judgment:** `appropriate_target`, quoted span "at scale", confidence 0.9.
- **Then:** Outcome `assisted` because help occurred before the first freeze. Level resets to 0; next due completion + 1 day; source details reopen in feedback. If learner revises the sentence in the same session, revision remains assisted.
- **Ledger:** +10 XP completion; assisted 1 (primary denominator, not numerator); two help events retained; offer 1.

### TC-05 · Explicit inability to recall

- **Given:** Item due; Review shows an explicit "I can't recall" action beside Hint and Skip. If the learner types "I can't remember this expression." instead, the judge may return `no_recall`.
- **When:** Learner chooses the dedicated action (the engine records `clear_miss` deterministically without an AI call), or a validated judge returns `no_recall` for typed self-report.
- **Then:** Outcome `clear_miss`. Level resets to 0; next due completion + 1 day. Tutor gives brief teaching and invites repair; repair is separate and cannot change the first outcome. The action is never mapped to Skip.
- **Ledger:** +10 XP completion; clear miss 1; hint history preserved if any.

### TC-06 · Source re-exposure before first submission

- **Given:** Review open, scenario shown, no hint yet.
- **When:** Learner chooses the explicit "Reveal source (marks this attempt assisted)" gate on hidden Library/Reader or the saved phrase before submitting. The engine records a re-exposure event at that timestamp and makes the source visible. Learner then submits "Handwritten notes won't work at scale."
- **AI judgment:** `appropriate_target`.
- **Then:** Outcome `assisted`, not independent, because exposure occurred before first freeze. Level resets to 0; next due completion + 1 day; next independent eligibility is no earlier than re-exposure + 24h. If the app itself showed the hidden content, outcome is invalidated instead.
- **Ledger:** +10 XP completion; assisted 1; re-exposure event and timestamp retained.

### TC-07 · Leaking or duplicate scenario

- **Given:** Item due; engine asks AI for a new scenario.
- **When:** Proposal contains "What gets hard at scale?" or reuses the earlier nonprofit situation with only the organization renamed.
- **Then:** Deterministic leak scan or duplicate fingerprint rejects the proposal before display. Engine regenerates up to two times. Nothing is offered to the learner, no evidence is recorded, and level and due date do not move. If all attempts fail, opening review shows a technical failure and keeps the item due; no XP and no miss.
- **Ledger:** Prompt incident logged; no offer outcome, no denominator change, no XP.

### TC-08 · Provider timeout then successful retry

- **Given:** Due review in progress; learner submits "Handwritten notes won't work at scale."
- **When:** Provider times out. Engine records `technical_failure`, keeps draft editable, leaves due date and level unchanged, awards no XP, and creates no attempt outcome. Learner retries after service returns; retry succeeds with `appropriate_target`.
- **Then:** Outcome `independent` for the single opportunity; level 0 → 1; next due completion + 3 days. Late duplicate callback is ignored by request ID; retry cannot add a second outcome or XP.
- **Ledger:** +10 XP once; independent 1; technical failure 1 shown separately; one offer, one evidence record.

### TC-09 · Skip and later return

- **Given:** Due review; learner types a partial draft and taps "Skip for now."
- **When:** Skip recorded.
- **Then:** Item stays due; draft and hint state preserved; level and due date unchanged; no XP and no outcome. If another item is due, the next oldest due item is offered in the same session; with only one item, it is excluded from automatic offers until the next local day while Home still shows an explicit "Resume written review" action. The later presentation is a new offer; if learner then completes independently, there is one result for the opportunity but two offers in offer metrics.
- **Ledger:** Skipped offer 1; no primary numerator or denominator entry; offer yield reflects the skip.

### TC-10 · Two consecutive inconclusive results

- **Given:** Two separate due opportunities produce valid alternative or unclear results on different days.
- **When:** Second inconclusive outcome is recorded.
- **Then:** Level is preserved twice; no penalty and no automatic promotion or demotion. Item is flagged `prompt_quality_review` and learner is asked "Does this expression still matter?" If yes, generate a clearer situation in a different domain; if no, pause or archive the item. Learner can also correct the judgments from history.
- **Ledger:** Inconclusive count 2; prompt-quality flag; no primary denominator entry.

### TC-11 · Replay, duplicate submit, and correction

- **Given:** TC-01 outcome exists.
- **When:** Learner taps Replay: due state is restored for comparison; outcome, XP, and evidence are unchanged. If the learner double-submits, the idempotency key returns the existing result. If the learner corrects a historical `clear_miss` to `valid_alternative`, the engine replays schedule rules from that record forward.
- **Then:** Replay and duplicate submit add no evidence and no XP. Correction updates the evidence audit trail and recalculates downstream due dates; completion XP remains 10 because the review was completed. Deleting the record removes its evidence and linked XP and replays the remaining history.
- **Ledger:** No duplicate XP entry; correction reason and timestamp stored.

### TC-12 · Worked aggregate

Ten due offers produce 4 independent, 2 assisted, 1 clear miss, 2 valid alternatives, and 1 skip, with no technical failures.

- Independent use = 4 ÷ (4 + 2 + 1) = **4/7**.
- Assessment coverage = (4 + 2 + 1) ÷ 10 = **7/10**.
- Independent per offer = 4 ÷ 10 = **4/10**.
- Completed review rate = (4 + 2 + 1 + 2) ÷ 10 = **9/10**.
- All counts stay visible: 4 independent, 2 assisted, 1 clear miss, 2 valid alternatives, 0 inconclusive, 1 skip, 0 technical failures, 0 invalidated prompts. Show actual gap bands and unique expressions beside the totals; if the primary denominator is zero, show "insufficient evidence."

## 12. Open decisions

| ID | Decision | Current conflict or gap | Recommendation |
| --- | --- | --- | --- |
| D1 | Next offer after a valid paraphrase or inconclusive result | Methodology report says preserve level and try another situation in 1 day; prototype outcome copy says 2 days | Use 1 day per methodology; update prototype copy or record 2 days as an intentional variant |
| D2 | Coverage and primary metric definitions in Insights | Prototype computes coverage only from independent+assisted and omits clear misses from the determinate set; report includes clear misses in the primary denominator and shows both fractions | Implement §7 formulas: 4/7 primary, 7/10 assessment coverage, 4/10 per offer, all counts; fix prototype labels |
| D3 | Hint ladder in the UI | Prototype's single Hint jumps to a partial-form cue with letters; methodology proposes meaning cue, then partial form, then model | Ship the three-level ladder; level 1 gives only a meaning cue |
| D4 | Explicit "I can't recall" input | Report treats explicit inability to recall as a clear miss; prototype has no control besides Skip | Add a learner action or define typed self-report handling; never silently map it to Skip |
| D5 | Source reveal policy during recall | Prototype hard-locks Library/Reader; report says opening the source marks the attempt assisted | Choose hard lock or an explicit reveal that records assistance; either way, app leaks invalidate |
| D6 | Judgment confidence, blindness, and manual review | AI schema and threshold are new; report asks for manual inspection of first 20 judgments and overrides | Keep judge blind to help state and memory; set a documented confidence threshold; audit first 20 and allow correction |
| D7 | Provider disclosure and payload preview | PRD requires showing provider and excerpt; exact job payloads are specified here but UX disclosure is not designed | Show provider, task, and exact excerpt preview before first request and on provider switch; disclose retention |
| D8 | XP for inconclusive and corrected outcomes | Prototype shows 10 XP for every recorded result; report calls XP a completion reward separate from evidence | Award 10 XP once for any first recorded outcome, none for skip/failure/replay/revision; corrections keep XP, deletion removes linked XP |
| D9 | Tutor memory persistence and confirmation | Milestone 1 must let Bobby correct memories; scope and retention are unspecified | Automatic session and item-local notes with provenance; require confirmation for durable global memories; show edit and delete |
| D10 | Multiple due items and skip order | Report says oldest due first with skip; current prototype has one item and re-offers the skipped item | Decide whether skip yields to the next oldest due item in the same session; define deterministic tie-break |
| D11 | Response time and confidence instrumentation | Report limits both proxies; prototype records neither | Ship optional post-feedback confidence; defer response-time scoring until active-time measurement is reliable |
| D12 | Voice milestone trigger | PRD says move voice earlier if Bobby keeps returning to voice chat instead of written reviews, but no threshold exists | Define trigger from baseline returns, skips, and voice preference before building Milestone 2 |
| D13 | Service ownership for future sync | PRD asks architecture review to decide ownership of sessions, tutor memory, scheduling, local storage, backups, and conflicts | Keep logical ownership with local deterministic engine in Milestone 1; settle physical service split before cloud sync |

