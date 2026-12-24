# Lingora IA and Flows

**Status:** Design proposal for review; not an approved implementation contract.  
**Source:** [Lingora IA and flows](https://ampcode.com/artifacts/lingora-ia-and-flows-33e5ef9d-957e-45ac-9809-05f5dab27e08?version=1) (Amp artifact `33e5ef9d-957e-45ac-9809-05f5dab27e08`, retrieved 24 December 2026)

**Home should offer one useful writing task before showing yesterday’s notes.** The test is whether Bobby can use an expression from a technical article to advise a nonprofit a day later, without seeing the expression first.

The [PRD](https://app.notion.com/p/4401bd17ad88813daf68caea3e835ee4) defines seven areas. The [research synthesis](https://ampcode.com/artifacts/lingora-research-synthesis-0f43d07b-fda2-4ba9-9c18-8e5beed7b928?version=1) narrows the first test to three connected experiences. Reader belongs to Library, and feedback belongs to a review attempt. Neither needs another navigation tab.

## Seven areas share one learning history

| Area | What lives here | Where it leads |
| --- | --- | --- |
| Home | One due task and its reason, or the last reading position when nothing is due | Start Review, resume Library or ask Tutor |
| Tutor | Conversations, selection help, correction preferences and coaching level | Discuss or retell a passage, inspect or dismiss a rephrase, save to Knowledge |
| Library | Sources, folders and position in Reader. Start with pasted text or Markdown, add media later | Open a passage in Tutor without losing your place |
| Practice | Activities Bobby chooses, such as writing, debate or retelling | Take a source or saved expression into a new conversation. Keep prompted rehearsal separate from delayed evidence |
| Knowledge | Expressions, personal examples, errors, source sentences and encounters | Search by meaning, revisit a source or nominate an item for Review |
| Review | Due queue, hints, attempts, feedback and next date | Return Home or inspect evidence in Insights. Keep recognition, writing and speech separate |
| Insights | Evidence behind estimates, recurring patterns and reports | Reopen an attempt, correct tutor memory or choose more Practice |

Desktop keeps destinations in a rail and Tutor beside the article. On phones, prioritize Home, Reader, Review and Insights, put Tutor beside the selection in reading order, and reserve More for the wider workspace. The prototype exposes only the working paths. During a due review, withhold source previews and past answers even on back navigation.

## One save sets up tomorrow’s task

1. **Reader & Tutor.** Open the sample article, select “at scale,” ask why manual checks failed and save. Keep the sentence, source and plain-English meaning together. Offer a simpler example and Chinese explanation on demand.
2. **Home & Review.** Simulate 24 hours. Home explains that yesterday’s discussion was about growth. Ask for advice about handwritten notes for a million donors. Accept free writing. Chinese can clarify the task; a separate, recorded hint cues the expression without spelling it out.
3. **Feedback & Insights.** Compare the submitted sentence with the source. Explain what worked, what remains unknown and when another situation will appear. Replay from the same due state to compare outcomes without accumulating extra XP.

| Evidence | Tutor response | Pilot next step |
| --- | --- | --- |
| Independent use | “Handwritten notes won’t work at scale.” The phrase fits a different situation. | Extend to 3 days |
| Valid paraphrase | “There aren’t enough volunteers to write that many notes.” Good advice. Target recall remains inconclusive. | Change the prompt in 2 days |
| Use after a hint | The wording works. Record the cue even if Bobby leaves and returns. | Retry unaided in 1 day |
| Skip or request failure | Keep the draft. Give no proficiency judgment or XP. Count a skip separately; a failed request creates no attempt. | Resume the same task |

These gaps are design hypotheses. Show independent uses divided by assessable attempts alongside assessable items divided by due items. With no evidence, show no score. XP rewards completion only. Writing cannot establish spoken fluency.

## The workspace should recede during recall

Use the [Amp Code desktop demo](https://ampcode.com/mac-app-demo/mac-app-demo-poster.jpg) as the primary direction: compact rail, quiet thread, distinct learner messages and a grounded composer. Give reading more space and larger type. Mobbin returned adjacent products for Amp, so the Amp reference comes directly from its site.

- [Strut selection](https://mobbin.com/screens/1301bdca-619b-47d0-b3d3-821a20eab5b2?utm_source=other&utm_medium=ai-assistant&utm_source_platform=mcp) keeps the highlight visible next to assistance. Limit actions to those relevant to the passage.
- [Hilos thread](https://mobbin.com/screens/5073b851-6b41-4c46-b0dc-b24b5b7f7018?utm_source=other&utm_medium=ai-assistant&utm_source_platform=mcp) anchors replies to their source. Keep that connection while reading and remove it during retrieval.
- [Speak feedback](https://mobbin.com/screens/20e92afb-d1b9-47ed-8ef8-d2431ba3d88b?utm_source=other&utm_medium=ai-assistant&utm_source_platform=mcp) puts the verdict near Continue. Keep that proximity, but avoid its binary error treatment for valid alternatives.

**Next test:** After a real day away, ask Bobby to start unaided and explain why the next date changed. The simulated clock and scripted tutor can test navigation and wording only. Installation, real retention and provider accuracy need a separate pilot.
