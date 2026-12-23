# Claude skills for writing in Ukrainian

[Українська](README.md) · **English**

Two Claude plugins that help write Ukrainian text that doesn't read like a
translation or machine output: no calques, no bureaucratese, no AI clichés.
The technical plugin has seven skills, the fiction plugin nine. You can install
one plugin or both.

The skills themselves are written in Ukrainian and are meant for Ukrainian text.

| Plugin | Purpose |
|---|---|
| `ukrainian-tech-docs` | Technical documentation — a dispatcher and six skills: writing, language check, fact-checking, export, planning, multi-agent review. A work contract before writing, source discipline and uncertainty markers, living language, genre rules (HLD, LLD, ADR, technical specification (ТЗ), how-to and runbook, concept, reference, troubleshooting, postmortem, diagram, plan), questions to adjacent teams, export to .docx, .xlsx, .pdf or email. Inputs to prepare (in Ukrainian): [docs/ukrainian-tech-docs-inputs.md](docs/ukrainian-tech-docs-inputs.md); what each genre is and how to ask for it (in Ukrainian): [docs/ukrainian-tech-docs-genres.md](docs/ukrainian-tech-docs-genres.md) |
| `ukrainian-fiction` | Fiction prose — a dispatcher and nine skills: writing, scene and chapter structure, scene ideas, audit and clean-up, reader test, book setup, character cards, continuity and world catalogues, dialogue simulation with agents (Claude Code only). Language without calques and AI clichés, orthography and euphony, sentence and paragraph, dialogue, scene and chapter structure, audit of a finished text. Also works for checking text that is already written, your own or generated. Book-specific rules (characters, glossary, lore, tone) are not part of the skill; they should come from a book profile |

## Quick start

**Claude Desktop or claude.ai.** With a chat open (not the Code tab), go to
Customize → Plugins → Add → add marketplace `alexgorby/claude-skills`, then
Add next to the plugin you need.

**Claude Code:**

```
/plugin marketplace add alexgorby/claude-skills
/plugin install ukrainian-tech-docs@alexgorby-skills
/plugin install ukrainian-fiction@alexgorby-skills
```

Then just write in Ukrainian: «напиши ADR про …» *(write an ADR on …)*,
«почисти текст» *(clean up the text)*, «перевір факти» *(check the facts)*,
«план готовий» *(the plan is ready)*. The matching skill activates on its own.
Details, updates and Codex — [Installation](#installation).

## What it looks like

> **Before:** Варто зазначити, що резервне копіювання відіграє ключову роль
> у забезпеченні надійності інфраструктури. Здійснення резервного копіювання
> відбувається щоночі за допомогою скрипта `backup.ps1`, що дозволяє мінімізувати
> ризики втрати даних. Таким чином, наше рішення є надійним, масштабованим
> і гнучким.
>
> *("It is worth noting that backup plays a key role in ensuring infrastructure
> reliability. The performing of backup takes place nightly by means of the
> `backup.ps1` script, which allows minimising the risks of data loss. Thus, our
> solution is reliable, scalable and flexible.")*
>
> **After:** Резервну копію щоночі знімає скрипт `backup.ps1`.
> *("The `backup.ps1` script takes a backup every night.")*
>
> **Question to the author:** how much data can this scheme lose (RPO), and how
> long does a restore take? The reliability sentence was removed because it
> stated no fact.

Every finding cites a rule number: `1.1 · S1` is an empty opener, `1.2 · S2` a
verbal noun, `1.9 · S2` a forced triad. The full breakdown and a fiction audit
example (in Ukrainian): [docs/examples.md](docs/examples.md).

## Contents

- [What it can do](#what-it-can-do)
- [Skills in detail](#skills-in-detail)
- [What makes it different](#what-makes-it-different)
- [How it is tested](#how-it-is-tested)
- [Installation](#installation)
- [Repository layout](#repository-layout)
- [Sources](#sources)
- [License](#license)
- [Author](#author)

## What it can do

The matching skill activates on its own when a request resembles one of these. The
skills expect Ukrainian requests; the English in brackets is for orientation
only.

### ukrainian-tech-docs

The package has six skills, each doing one job. A request covering several
jobs at once («підготуй документ для Замовника», *prepare the document for
the customer*) goes to the dispatcher, which names the skills and their order.

| Task | How to ask | Skill |
|---|---|---|
| Write a document of a given genre | «Напиши ADR про вибір …» *(write an ADR on choosing …)*, «покрокова інструкція для …» *(step-by-step guide for …)*, «ТЗ на …» *(specification for …)* | `write` |
| Rewrite a document, turn notes into a note | «Перепиши документ» *(rewrite the document)*, «оформи як нотатку» *(format as a note)* | `write` |
| Translate technical text | «Переклади українською» *(translate into Ukrainian)* | `write` |
| Draft questions to an adjacent team | «Сформулюй питання до мережевиків про …» *(draft questions to the network team about …)* | `write` |
| Clean text of AI clichés, bureaucratese and calques without touching the meaning | «Почисти текст» *(clean up the text)*, «прибери воду» *(cut the fluff)* | `language` |
| Find calques without editing | «Діагностика кальок» *(calque diagnostics)*, «перевір переклад» *(check the translation)* | `language` |
| Check a finished specification | «Перевір ТЗ» *(check the spec)* | `language` |
| Check claims against documentation | «Фактчекінг» *(fact-check)*, «перевір факти» *(check the facts)*, «звір із документацією» *(verify against the docs)* | `factcheck` |
| Build a file for readers outside the team | «Збери docx» *(build a docx)*, «оформи як лист» *(format as an email)* | `export` |
| Draft a work plan and checklist | «Спершу план» *(plan first)*, «склади план» *(make a plan)*, «сплануй» *(plan it)*, or "yes" to a plan offer | `plan` |
| Independent review of a plan or document | «План готовий» *(the plan is ready)*, «перевір незалежно» *(check independently)*, «рецензія HLD» *(HLD review)* | `review` |
| Check that it reads without the author | «Тест читача» *(reader test)*, «чи зрозуміло це без мене» *(is it clear without me)* | `review` |

`review` hands a plan or document to several narrow reviewer agents:
coherence, feasibility, a decision adversary, security, architecture, network
and others. A separate coordinator agent picks the reviewers, and each sees
only the subject, not the conversation that produced it. Findings on a
document also go through an adversary pass, and the main session checks each
one against its source. Where subagents are unavailable, the review runs in
one session and is marked as not independent.

**Genres.** Each has its own structure rules and checklist.

| Genre | What goes in it |
|---|---|
| HLD | Concepts, decisions, trade-offs; no values of a specific build |
| LLD | Values, addresses, parameters and step order following from HLD decisions |
| ADR | One architecture decision with options and the trade-off |
| Specification (ТЗ) | What is needed and how it is accepted: executable items only, no open questions |
| How-to, runbook, procedure | Steps with verification and rollback |
| Step-by-step guide | Actions only, for a reader doing them for the first time: verified prerequisites, step by step |
| Concept | How a component works |
| Reference | Tables, data schemas, codes; no prose |
| Sequence checklist | An overview for a manager, from the event that opens the work to the handover; the status of each step |
| Troubleshooting | A case record, symptom first |
| Postmortem | Closing an incident after service is restored |
| Security document | How the system is protected: access, secrets, network surface, data, supply chain |
| Diagram | Topology and mechanism, legible in print |
| Plan | Goal, work outline, criterion and boundaries; steps with states and evidence go in the checklist. When you ask («спершу план» *(plan first)*) or say "yes" to a plan offer |
| Email, message, note, README | General rules: one document, one task; an email is a slice of the working document for one recipient |

Each genre in detail and how to ask for it (in Ukrainian):
[docs/ukrainian-tech-docs-genres.md](docs/ukrainian-tech-docs-genres.md).

### ukrainian-fiction

| Task | How to ask |
|---|---|
| Write a scene or a chapter | «Напиши сцену …» *(write a scene …)*, «для наступної глави …» *(for the next chapter …)* |
| Clean a chapter of AI clichés | «Почисти главу» *(clean up the chapter)*, «прибери ШІ з тексту» *(remove the AI from the text)* |
| Check a text, your own or generated | «Чи звучить це як ШІ?» *(does this sound like AI?)*, «перевір мій текст» *(check my text)*, «перевір згенерований текст» *(check the generated text)* |
| Find calques | «Діагностика кальок у главі» *(calque diagnostics in the chapter)* |
| Check one level only | «Перевір будову глави» *(check the chapter structure)*, «перевір тільки діалоги» *(check the dialogue only)* |
| Read a chapter as a reader would | «Тест читача» *(reader test)*, «прожени главу очима читача» *(run the chapter past a reader)* |
| Set up a book | «Налаштуй книгу» *(set up the book)*, «перевір профіль книги» *(check the book profile)* |
| Create or check a character card | «Створи картку персонажа» *(create a character card)*, «згенеруй картку» *(generate a card)*, «перевір картку героя» *(check a character card)*, «звір картку з главами» *(check the card against the chapters)* |
| Simulate a conversation between characters with agents (Claude Code only) | «Змоделюй розмову агентами» *(simulate the conversation with agents)*, «хай герої поговорять» *(let the characters talk)*, «гілки діалогу» *(dialogue branches)* |

The audit returns a table of findings, not a rewritten text: the author
decides what to change.

## Skills in detail

What each skill does, what it returns and what it does not do. The skills
answer in Ukrainian, so the request-and-answer examples are in the Ukrainian
README, section «Скіли докладно» ([README.md](README.md#скіли-докладно)); each
item below says what its example shows. The examples come from runs on
02.11.2026 over synthetic texts (a made-up product «Ліхтар», invented notes).

### Dispatcher — `ukrainian-tech-docs`

Takes over when a request covers several jobs at once or it is unclear which
skill fits. It names the skills needed, their order and why; the work itself
is done by those skills. Ambiguous requests are settled by a table: "rewrite
the document" is writing, "clean up the text" is language, "check the spec" is
a specification audit, an unnamed text type gets one question to the owner.
*Example:* "prepare a docx for the customer from a two-sentence HLD draft" —
write, then fact-check only if vendor claims appear, review offered but not
started, export with a full language pass first; plus a question whether to
list open questions before writing.

### Writing — `write`

Writes and edits a document of any genre: HLD, LLD, ADR, specification,
runbook, step-by-step guide, postmortem, email, note, translation, diagram,
questions to an adjacent team.

- **Contract** — seven lines before the first line of text: genre, reader,
  whether the document leaves the team, depth boundary (what stays in the HLD
  and what goes to the LLD), sources, what is out of scope, which stages the
  work goes through. An objection changes a line.
- **Project profile** — one file in your project that gives the glossary, code
  register, source ladder and where the question register lives. No profile —
  the skill says so and invents nothing.
- **Sources** — every platform claim carries a source address where it stands.
  What the sources lack is not in the text: an uncertainty marker or a question
  goes there instead.
- **Forks and questions** — when a decision is not the writer's, the skill
  gives options with the cost of each, an addressee and a recommendation.
- **Self-check** — the genre checklist, a final language pass, a list of claims
  without a source, a marker summary and a stages line.

Writing does not offer a plan: planning starts when you ask for one or say
"yes" to a plan your environment offers.
*Example:* an HLD fragment from a decision record — the contract table with
an explicit depth exception, the fragment, two questions with options and a
recommendation, and the stages line.

### Language check — `language`

Checks a finished text and does not edit it unless asked. Modes:

| Mode | Returns |
|---|---|
| Language audit | A findings table: where, quote, rule number, level (S1 fixed on first occurrence, S2 when it clusters, S3 only in a cleanup), suggested replacement |
| Cleanup ("clean up the text", "cut the fluff") | The cleaned text, a table of what was done and a check that no meaning was lost or added |
| Whole-document audit | An extra table for completeness, genre boundary, security |
| Calque diagnostics (`audit`) | A table of suspects: word, calque type, English original, replacement, confidence; the verdict is yours |
| Specification audit | A table "spec line · what is wrong · suggested fix · source" |
| Final pass | A pass over a finished text before it goes out; writing and export require it |

It does not check facts (`factcheck`) or judge decisions (`review`). A cleanup
that touches a claim or the meaning is writing.
*Example:* "cut the fluff, add no facts" on a three-sentence note — the
evaluative sentence is removed, the table names rule 1.4 (S1 and S2), the
meaning check says nothing was added, and a question asks for a number if
"fast processing" is a real requirement.

### Fact-checking — `factcheck`

Checks claims in a finished text against vendor documentation and project
sources: is the claim true today, for which version and edition. Capabilities,
limits, requirements, compatibility, versions, command parameters; claims with
"always", "only", "automatically", "supported" go first. Returns a table of
claims with status, evidence, source address and the cost of an error; you fill
in the verdict column. It does not edit the text: a fix is a separate writing
job. The exception is a step-by-step guide, where an obvious fix from a source
is made and listed.
*Example:* three claims about «Ліхтар» 2.0 — one confirmed, two refuted with
quotes from the source, verdict column left empty.

### Export — `export`

Prepares a document for a reader outside the team: `.docx`, `.xlsx`, `.pdf`,
email or message. Removes working traces from the final text, formats links,
tables and diagrams, resolves markers. The last step before the build is a
full language pass over the final text; a pass made before later edits does
not count. If the export changes meaning, it is also writing. The plugin hook
stops a turn that built the file without that pass.
*Example:* building `note.docx` — the hook caught that the language pass came
before the text was written to `note.md`; the pass was repeated, and the file
was not rebuilt because the text had not changed.

### Planning — `plan`

Writes a plan and a checklist for work on a document, a script, a
configuration change or a skill, and keeps them up to date while the work
goes on.

- **How it starts.** When you ask («спершу план» *(plan first)*, «склади
  план» *(make a plan)*, «сплануй» *(plan it)*) or say "yes" when the session
  offers a plan. The skill itself does not offer or remind you of a plan: the
  rules of your environment decide when to offer one.
- **Plan and checklist.** The plan holds your task verbatim, the work in
  outline by stages, the described result, the completion criterion, a
  "not doing" boundary and a decision log. It changes rarely, and you approve
  it. The checklist holds the work step by step: number, who does it, state,
  evidence of closing, state history, decision log, surprises. It changes all
  the time: the skill adds, moves and renames steps on its own, and deletes a
  step only on your word.
- **When a separate plan is needed.** When the task outlives a session, has
  several stages, or has a fork that needs research. A stage is a part of the
  work with its own result, which you see before the next stage starts.
  Otherwise a checklist is enough: the task, the criterion and "not doing"
  go in its header.
- **Plan for the plan.** When reading the input is already expensive (a PDF,
  a long transcript, several documents), the skill first only scouts the
  input and writes five lines: what it reads and in what order, what it
  extracts, what it checks against, what the result will look like, what it
  will not do. Full work starts after your answer, and the fifth line moves
  into the plan's "not doing". A small input needs no five lines.
- **States and closing a step.** The default states are not started, in
  progress, done. When a task needs its own decision states, their legend
  goes in the plan and is approved with it. A step moves to a better state
  only with evidence from the same session: a commit, a run, a check of
  expected against actual.
- **Decision logs.** When the goal, result, criterion or work outline
  changes, the skill does not rewrite the plan: it adds a dated entry with the
  reason to the plan's decision log and replans only the affected stages. A
  change you named is approved by your words; a change the skill proposes
  waits for your approval. Decisions the skill makes during the work go to the
  checklist's decision log, and what does not fit into steps goes to
  "surprises".
- **Open questions.** During planning an open question becomes a stage
  "research and choose by criteria <…>": the skill works it out itself when it
  runs the stage. A step "contact the adjacent team" appears only when the
  research showed that only that team can decide, and the question passed the
  contact filter. The request carries at least two options, or says plainly
  what was searched and why there is no second one.
- **Stops.** While running an approved plan, the skill stops and asks you
  only before an irreversible action, on security matters, before an outside
  action (push, email, a request to an adjacent team, publishing), when every
  way forward is a guess, and to approve its own entry in the plan's log.
  Everything else it decides itself and records.
- **Cancelling.** «Без плану» *(no plan)*, «відміна планування», «скасуй план» *(cancel the plan)*, «скасування планування» *(cancel
  planning)*, «план не треба» *(no plan needed)*, «пропускаємо план» *(skip
  the plan)* or "no" to a plan offer stop planning at any step. The skill
  records the step it stopped at, what is done, and the reason: your words or
  a marked assumption. The work then goes on without a plan. "No" to the five
  lines or to a log entry rejects only that item.
- **Where the plan and checklist live.** By default the main copy is a
  Markdown note at the project's standard path, in the task folder; a plan
  from Claude Code plan mode is moved there as the first action. When there
  is no place to save files (a session outside a project, an environment
  without files), all task documents go to artifacts, and the skill tells you
  so in one line. They also live only in artifacts when you or the project
  profile decided so. For viewing, each plan has its own folder among artifacts: the
  plan page, the pages of its checklists and the later documents of the task.
  The skill generates the pages from the same data as the note and never edits
  them by hand. When the tool cannot create folders, the skill publishes the
  pages with the plan name in the title and asks you to move them into the
  plan's folder. In chat the plan and checklist are kept as artifacts, and the
  app's task panel only mirrors the current steps.
- **Review.** An independent review with `review` runs only when you ask
  («план готовий» *(the plan is ready)*), before the plan is approved.
*Example (illustration in the new form, 20.11.2026, not a run):* moving a
queue service from one VM to two to survive a node failure. The plan holds the
task verbatim, two observable criteria (losing a node stops neither intake nor
accepted messages), four stages (clarify what a "node" is, research where the
queue keeps state and pick a scheme by the criteria, move, failure test) and
"not doing" (no queue or client upgrade). The checklist has rows "who · № ·
step · state · evidence" with the default states; step 1.1 waits on you (is a
"node" a host or a VM?), and the failure test becomes "done" only with a
protocol of what was switched off and what was observed.

### Review — `review`

An independent check of a plan or a document by several agents that did not
see the conversation that produced it. A separate coordinator agent picks
narrow reviewers: coherence, feasibility, scope, decision adversary, security,
operations, architecture, network, platform, capacity, requirements, diagrams,
reality check. A plan has a ceiling: up to five reviewers for a short plan, up
to seven for a larger one. For a document, a separate adversary agent checks
every finding (is the quote verbatim, is the severity inflated, is it already
known). A large document is split among reviewers. The main session checks
each finding against its source, rejects false ones with a reason and builds
the report. It does not edit the text: fixes go through writing.

A separate light mode is the **reader test**: one fresh agent reads the
document without context and says what the named reader would not understand.
*Examples:* a four-step plan to move backups to Azure Backup — three blockers
(no trial restore before switching the old script off, no Recovery Services
vault, no passphrase owner) and one finding rejected against Microsoft Learn;
a reader test of a four-step runbook — the document answers one of eight
reader questions.

### ukrainian-fiction

A dispatcher and nine skills: `write`, `scene`, `ideas`, `audit`, `reader`, `setup`, `characters`, `continuity`, `dialogue`. The pack holds no book-specific rules: the book
profile gives them (voice canon, reference passages, glossary, fact canon).
No profile — the skill says what is missing and invents nothing. Plot, turns
and the characters' behaviour are the author's: the skill offers options with
a mechanism and a consequence, not a ready paragraph instead of a question.
Only the author can hand structure over to AI: by an explicit request and a
confirmation, for one scene.

| Function | What it does |
|---|---|
| Structure (`scene`) | Analyses or plans a scene, episode or chapter at plot level |
| Scene ideas (`ideas`) | When there is no plan yet or only a seed: several scene or turn ideas, each with a mechanism, consequence and risk, then the chosen one is developed in dialogue with the author into an outline. The author's request or the book profile sets the mode; the "fully AI" mode starts only on the author's explicit request and confirmation |
| Writing (`write`) | A new scene or an edit in the book's voice; reads the reference passages and the end of the previous chapter first; characters' lines follow their cards, and for choosing phrases it offers a prompt the author runs in different models |
| Audit (`audit`) | A findings table with rule, option and confidence; the author decides what to fix. "Clean up" is an audit with language edits |
| Calque diagnostics (`audit`) | A table of suspects with the norm; edits nothing |
| Reader test (`reader`) | How a reader without context will read the text: a reader agent gets only the chapter text; where the book profile allows, an OpenAI model reads it in parallel; never starts on its own, edits nothing |
| Setup (`setup`) | A wizard sets up the book profile and character cards step by step from the template; checks the book profile and edits nothing in it |
| Character cards (`characters`) | One character's card: create it from the author's words; generate it with the author — the model drafts a psychological portrait for the author to recognise and proposes the rest; the summary shows separately what the author gave and what the model added, and the card is written only after the author approves; check a card against the template without editing; convert a card to the template |
| Continuity (`continuity`) | Checks a chapter against earlier ones and against the state documents the book keeps: who knows what, body and belongings, time, world rules — a table of mismatches for the author's verdict. After a chapter changes, updates the timeline, character state and knowledge state in the form the book already uses. Builds and extends world catalogues, each entry checked against its source and logged. The character mode checks one card against every chapter the character appears in. Never edits chapter text |
| Dialogue simulation (`dialogue`) | Each character is played by a separate agent that knows only what the character knows; a director keeps the conversation near the scene goal; several branches differ in one parameter; knowledge and language checks before the author reads the branches. Two modes: "variations" (branches in parallel in a workflow) and "exact result" (every line is checked and sent back between turns). Gives raw material for lines, does not write the scene. Claude Code with subagents only; in chat the skill says so and offers a dialogue review or a prompt for lines |

*Example:* "does this sound like AI?" on a three-sentence passage — a ready
image, a paired abstraction, a filter word and a Russian calque, each with a
rule number and an option. The full example is in
[docs/examples.md](docs/examples.md).

## What makes it different

- **Asks instead of inventing.** Whatever the text lacks (a number, a name, a
  scene detail) becomes a question to the author, not a plausible insertion.
- **Meaning over style.** After a cleanup the skill compares the result with
  the original: no lost fact, condition, constraint or uncertainty marker.
- **Weighted signs.** Not every sign is a defect: some are fixed on first
  occurrence, others only when they cluster. This keeps the skill from
  scrubbing a living author's voice.
- **Calques in a separate pass.** A table of suspects with the norm and a
  confidence level; the verdict is the author's. Disputed pairs were checked
  against dictionaries.
- **No step gets lost.** Every skill ends with a stages line listing the
  files it actually read, so a skipped stage shows. If a turn built a .docx,
  .xlsx or .pdf without a language pass over the final text, a plugin hook
  stops the turn and asks for that pass.
- **Two genres, two plugins.** Technical text and fiction follow different
  rules: a character's colloquial line or a deliberate repetition in prose is
  a device, not a defect.

## How it is tested

Test sets live in [tests/](tests/). The technical plugin has 24 synthetic
cases: language editing and audit, sources and fact-checking, genres and
export, plus texts that need no edits. Fiction has 6 human-written passages
the skill must not "fix". Criteria were fixed before the first run, and the
executor never sees them.

Did the skill flag something that is not a defect? Open an issue with the
"False positive" template: a confirmed case becomes a counterexample in the
rule itself.

## Installation

### Claude Code

```
/plugin marketplace add alexgorby/claude-skills
/plugin install ukrainian-tech-docs@alexgorby-skills
/plugin install ukrainian-fiction@alexgorby-skills
```

The skills activate on their own when you ask to write, review or clean up
Ukrainian text of the matching genre.

### Claude Desktop and claude.ai

With a chat open (not the Code tab), go to Customize → Plugins, choose Add →
add marketplace and enter `alexgorby/claude-skills` or
`https://github.com/alexgorby/claude-skills` as the URL. Both plugins then
appear on the Browse tab; Add installs the one you need.

Where you add it from matters. A marketplace added from chat is saved to your
claude.ai account, and the plugins work in chat, Claude Code and Cowork (where available). Added
while the Code tab is active, it stays on that computer and chat won't see it.

Updates are manual: Plugins → "⋮" next to the plugin → check for updates → Update.

When you add or update the technical plugin, Claude Desktop warns that it
"contains components that run code". This is the hook
`hooks/check_language_pass.py`. At the end of every Claude turn in sessions on
your computer it reads the current session's transcript. If the turn built a
`.docx`, `.xlsx` or `.pdf` and there was no language pass after the last text
change, the hook sends Claude a request to run one; otherwise it does nothing.
The hook changes no files and makes no network calls. It runs via the `python`
command, so Python must be on `PATH`.

Review agents and the language-pass hook work in both Claude Code and Claude
Desktop chat: a test on 02.11.2026 showed this, although Anthropic's
compatibility table lists them as ignored in chat. claude.ai chat in a browser
has not been tested separately.

Alternatively, upload the skills as archives: Customize → Skills → add custom
skill. `pwsh ./build.ps1` builds them into `dist/`: seven archives for the
technical package, one per skill, each with its own copy of the shared rules.
Archives carry no agents and no hook: the review runs without subagents, and
only the stages line guards the language pass before export. Uploading the
archives has not been tested: a claude.ai support article gives a 200-character
limit for a skill description, and the package's descriptions are longer. Don't
keep the plugin and an uploaded copy of the same skill at once: Claude would see
two identical skills.

### Codex

Codex reads the same marketplace; there is no separate edition for it:

```
codex plugin marketplace add alexgorby/claude-skills
codex plugin add ukrainian-tech-docs@alexgorby-skills
codex plugin add ukrainian-fiction@alexgorby-skills
```

`codex plugin marketplace upgrade` refreshes the marketplace snapshot.

Tested 27.10.2026, Codex 0.164, on the earlier single-skill layout: the skill
activates and reads its rules, but the report follows them only partly. The
six-skill layout has not been tested in Codex as a plugin yet; agents and the
hook likely don't work there.

### Other agents

A skill is a plain folder with `SKILL.md`. The technical skills read the
plugin's shared `shared/` folder, so outside the plugin take the folder from an
archive built by `build.ps1`, which already has `shared/` inside.

## Repository layout

```
.claude-plugin/marketplace.json     plugin catalog
plugins/
  ukrainian-tech-docs/
    .claude-plugin/plugin.json
    skills/ukrainian-tech-docs/     dispatcher: which skill, in what order
    skills/write/                   writing: contract, project profile, stages
    skills/language/                language check and audit
    skills/factcheck/               fact-checking
    skills/export/                  export to .docx, .xlsx, .pdf, email
    skills/plan/                    planning
    skills/review/                  multi-agent review
    shared/                         language.md, evidence.md, genres/, profile template
    agents/                         reviewers for review
    hooks/                          language-pass check before export
  ukrainian-fiction/
    .claude-plugin/plugin.json
    skills/ukrainian-fiction/       dispatcher: which skill to use and in what order
    skills/write/                   writing: scope, book profile, stages
    skills/scene/                   scene, episode and chapter structure
    skills/ideas/                   scene and turn ideas, three modes
    skills/audit/                   audit and clean-up
    skills/reader/                  reader test
    skills/setup/                   book setup wizard, book profile check
    skills/characters/              character cards: create, generate, check, convert
    skills/continuity/              continuity between chapters, state, catalogues
    skills/dialogue/                dialogue simulation with character agents
    shared/                         book profile, findings table, final pass, language, calques, orthography, sentence, dialogue, structure, character card, wizard, templates
    agents/                         reader agent for reader; character, director and knowledge checker for dialogue
    workflows/                      dialogue simulation branches in parallel (dialogue, "variations" mode)
build.ps1                           builds zips for manual upload, one per skill
```

## Sources

The rules are written from scratch in Ukrainian. Some ideas come from research
and other people's skills; English-specific rules were carried over only where
they work for Ukrainian. The full list with links is in the technical plugin's `SOURCES.md` (for the
review, also the "Джерела" section of `skills/review/SKILL.md`) and in the
"Джерела пакета" (Sources) section of the fiction skill's `SKILL.md`.

## License

[MIT](LICENSE): free to use, modify and distribute, keeping the copyright notice.

## Author

[Oleksandr Horbatiuk](https://github.com/alexgorby). Maintenance notes (in Ukrainian): [MAINTAINING.md](MAINTAINING.md).
