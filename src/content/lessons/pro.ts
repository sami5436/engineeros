import type { LessonSeed } from "../types";

// In strings below, the section sign stands in for a backtick so code fences need no escaping.
const md = (s: string): string => s.replace(/§/g, "\x60");

export const proLessons: LessonSeed[] = [
  {
    skillId: "pro-technical-writing",
    title: "Technical Writing and Design Docs",
    objective: "Write a short design doc that a reader can act on without a meeting.",
    explanation: md(`Good technical writing starts with the **reader**: who are they, what do they already know, and what decision or action do you want from them? Put the answer first (conclusion or recommendation at the top), then support it.

A design doc that works for most changes is 1 to 3 pages:

§§§text
Title / Author / Status / Date
1. Context: the problem and why now (2-4 sentences)
2. Goals and non-goals: what success means, what is out of scope
3. Proposal: the design, with a diagram or interface sketch
4. Alternatives considered: and why each was not chosen
5. Risks and open questions
6. Rollout and testing plan
§§§

Habits that make writing clearer:
- One idea per paragraph. Lead with the point, then evidence.
- Prefer concrete numbers to adjectives: "adds 2 KB of flash" beats "small".
- Define terms and acronyms on first use.
- Use active voice and short sentences. Replace "it was decided" with who decided.
- Use lists for parallel items and tables for comparisons.
- Read it as the reviewer: where would they ask "why?" Answer it in the doc.

The **non-goals** and **alternatives** sections are what prevent scope creep and repeated debates, because they record what you chose not to do and why.`),
    whyItMatters: "Written design is how a SWE II scales their influence: reviewers can comment asynchronously, decisions are recorded, and the next engineer understands why the code looks the way it does.",
    estimatedMinutes: 45,
    exercise: md(`Pick a small past or hypothetical change (for example, adding retry logic to a sensor read, or a ring buffer for log messages). Do not use confidential material.

1. Write a one-page design doc using the template above.
2. Add one diagram (ASCII or a drawing tool) and one comparison table of two alternatives.
3. Give it to a peer, or reread it after a day, and mark every sentence that needed rereading. Rewrite those.

**Done when:** the doc has all six sections, the recommendation appears in the first paragraph, and a reader could state the goal and the chosen option after reading only the first half page.`),
    advancedChallenge: md(`Take a doc you wrote and cut it by 30 percent without losing any decision-relevant information. Then add a "How we will know it worked" section with two measurable success criteria.`),
    resourceIds: ["google-tech-writing", "staffeng"],
    questions: [
      {
        type: "mcq",
        prompt: "What is the main purpose of a 'Non-goals' section in a design doc?",
        options: [
          "To list features you forgot",
          "To state what is deliberately out of scope so scope does not creep",
          "To list bugs in the current system",
          "To assign blame",
        ],
        answer: "To state what is deliberately out of scope so scope does not creep",
        explanation: "Non-goals record what the design will not solve, which stops reviewers from expanding the scope and keeps the debate focused.",
      },
      {
        type: "truefalse",
        prompt: "In a design doc, the recommendation should be placed at the top rather than saved for the end.",
        answer: "true",
        explanation: "Readers decide whether to read on from the opening, so state the conclusion first and then support it.",
      },
      {
        type: "fill",
        prompt: "Before you write, decide who the ___ is and what you want them to do.",
        answer: "audience|reader",
        explanation: "Content, depth and vocabulary all depend on who will read the document.",
      },
      {
        type: "mcq",
        prompt: "Which sentence is better technical writing?",
        options: [
          "The change makes things a lot faster.",
          "The change reduces boot time from 480 ms to 310 ms on the dev board.",
          "Performance was improved by us.",
          "Boot is now much better than before.",
        ],
        answer: "The change reduces boot time from 480 ms to 310 ms on the dev board.",
        explanation: "Concrete measured numbers are verifiable and unambiguous. Vague adjectives leave the reader guessing.",
      },
    ],
    flashcards: [
      { front: "What goes in the 'Alternatives considered' section?", back: "The other realistic options and the reason each was not chosen, so reviewers do not re-propose them and the trade-offs are recorded." },
      { front: "What is the first question to ask before writing a doc?", back: "Who is the reader and what decision or action do I want from them?" },
      { front: "Why prefer numbers over adjectives?", back: "Numbers can be checked and compared, while words like fast or small mean different things to different readers." },
    ],
  },
  {
    skillId: "pro-code-reviews",
    title: "Code Reviews",
    objective: "Review and submit changes in a way that improves code health and keeps the team moving.",
    explanation: md(`A code review is a quality gate and a teaching channel. A widely used standard (from Google's engineering practices) is: **approve a change once it definitely improves the overall code health of the system, even if it is not perfect.** Do not block on personal preference, and do not let the codebase decay either.

**As a reviewer**, look in roughly this order:
1. **Design**: does this belong here, does it fit the architecture?
2. **Functionality**: does it do what the author intends, including edge cases, error paths and concurrency?
3. **Tests**: do they exist and would they fail if the code were wrong?
4. **Readability and naming**, comments that explain *why*.
5. **Style**: defer to the formatter and linter.

Label comments so priority is clear: §Nit:§ (optional polish), §Optional:§, §Question:§, or a plain comment that must be addressed. Explain the reason, offer an alternative, and critique the code, not the person.

**As an author**: keep changes **small and focused**, write a description that says what and why, self-review the diff first, run the tests before requesting review, and respond to every comment (done, or a reasoned disagreement). Respond quickly: slow reviews are a team-wide tax.

§§§text
Suggested comment shape:
"Question: can this buffer be written from the ISR? If so, the index
update needs to be atomic. Could we add a test with a concurrent push?"
§§§`),
    whyItMatters: "Reviewing well is a core SWE II to senior expectation, and getting changes approved quickly depends on small diffs and clear descriptions. In firmware, a missed race or error path in review often becomes a field bug.",
    estimatedMinutes: 45,
    exercise: md(`1. Take an open source pull request or a sample diff you wrote yourself (no employer code). Review it using the order above and write 5 or more comments, each labelled (Nit, Question, etc.) with a reason.
2. Write a pull request description for one of your own small changes using: **What**, **Why**, **How tested**, **Risks**.
3. Review your own diff line by line before sending, and note what you would have been asked.

**Done when:** you have at least one comment on design, one on tests, one on error handling, and your own PR description answers what, why, how tested and risk in under 150 words.`),
    advancedChallenge: md(`Write a personal review checklist for firmware changes (ISR safety, shared state, stack usage, error codes, units, magic numbers, logging in hot paths). Apply it to three diffs and refine it by deleting items that never found anything.`),
    resourceIds: ["google-eng-practices", "git-book"],
    questions: [
      {
        type: "mcq",
        prompt: "According to the Google review standard, when should a reviewer approve a change?",
        options: [
          "Only when it is perfect",
          "When it definitely improves the overall code health, even if not perfect",
          "When the reviewer would have written it the same way",
          "After three rounds of comments, always",
        ],
        answer: "When it definitely improves the overall code health, even if not perfect",
        explanation: "Perfection blocks progress, and personal preference is not a reason to block. The bar is a clear improvement in code health.",
      },
      {
        type: "truefalse",
        prompt: "Small, focused changes are generally easier to review and merge than large mixed ones.",
        answer: "true",
        explanation: "Small changes get faster and better reviews, and they are easier to revert or bisect.",
      },
      {
        type: "fill",
        prompt: "Prefix an optional style suggestion with '___:' so the author knows it need not block merge.",
        answer: "Nit",
        explanation: "'Nit:' labels minor polish so priority is clear.",
      },
      {
        type: "mcq",
        prompt: "Which review comment is best?",
        options: [
          "This is wrong.",
          "Why would you do it like that?",
          "Question: if read() fails here, the caller sees 0 as a valid value. Could we return an error instead?",
          "I would never write this.",
        ],
        answer: "Question: if read() fails here, the caller sees 0 as a valid value. Could we return an error instead?",
        explanation: "It is specific, explains the concern and the consequence, and proposes an alternative without attacking the author.",
      },
    ],
    flashcards: [
      { front: "What order should a reviewer look at things?", back: "Design first, then functionality and edge cases, then tests, readability and naming, and style last (automated where possible)." },
      { front: "What should a PR description contain?", back: "What changed, why, how it was tested, and any risks or follow-ups." },
      { front: "Why label comments as Nit, Question and so on?", back: "It shows which comments must be addressed and which are optional, which prevents arguments over trivia and unclear blocking." },
    ],
  },
  {
    skillId: "pro-git-internals",
    title: "Git Internals",
    objective: "Explain how git stores history and use rebase, merge and bisect confidently.",
    explanation: md(`Git is a content-addressed object store plus pointers.

**Objects** live in §.git/objects§, named by a hash of their content:
- **blob**: file contents.
- **tree**: a directory listing of names to blobs and trees.
- **commit**: points to a tree, parent commit(s), author, message.
- **tag** (annotated): a named pointer with metadata.

**Refs** are small files that name commits. A branch is just a movable pointer to a commit, and §HEAD§ says which branch (or commit) you are on. Commits are **immutable**: "changing" a commit creates a new one.

§§§text
git cat-file -p HEAD            # print the commit object
git cat-file -p HEAD^{tree}     # print its tree
git log --oneline --graph --all
git reflog                      # where HEAD has been: your safety net
§§§

**Merge vs rebase.** §merge§ joins two histories with a merge commit and preserves what happened. §rebase§ replays your commits on a new base, producing **new commits** and a linear history. Never rebase commits that others have based work on (published shared history).

**Bisect** finds the commit that introduced a bug by binary search: mark a good and a bad commit and git checks out the midpoint each step. It can be automated with a test script: §git bisect run ./test.sh§ (exit 0 means good, 1 to 127 except 125 means bad, 125 means skip).

Useful recoveries: §git reflog§ to find lost commits, §git restore§ for files, §git revert§ to undo a published commit with a new commit.`),
    whyItMatters: "Knowing the model lets you recover from bad rebases, untangle messy branches, and use bisect to find a regression across hundreds of commits in minutes. These skills show up in every debugging session on a long-lived firmware codebase.",
    estimatedMinutes: 45,
    exercise: md(`In a scratch repo (§git init§):

1. Make three commits. Use §git cat-file -p§ on a commit, then its tree, then a blob, and follow the chain by hand.
2. Create a branch, add commits on both branches, and merge once, then redo the same scenario with rebase. Compare §git log --graph§ output.
3. Create 20 commits where a test script starts failing at commit 13. Use §git bisect run§ with a script that exits non-zero when the bug is present to find it automatically.
4. Make a bad §git reset --hard§ on purpose and recover with §git reflog§.

**Done when:** bisect reports the exact commit you planted, and you recovered the "lost" commit from the reflog.`),
    advancedChallenge: md(`Use §git rebase -i§ (in your scratch repo only) to split one commit into two, squash a fixup, and reorder. Then explain in writing why force-pushing the result to a shared branch would harm teammates, and what §--force-with-lease§ changes.`),
    resourceIds: ["git-book"],
    questions: [
      {
        type: "mcq",
        prompt: "In git, what is a branch?",
        options: [
          "A full copy of the repository",
          "A movable pointer (ref) to a commit",
          "A folder in the working tree",
          "A kind of tag object",
        ],
        answer: "A movable pointer (ref) to a commit",
        explanation: "A branch is a small ref file naming a commit. Creating branches is cheap because nothing is copied.",
      },
      {
        type: "truefalse",
        prompt: "Rebasing replays your commits as new commits, so it changes their hashes.",
        answer: "true",
        explanation: "Commits are immutable and identified by content including parents, so a new base means new commit objects.",
      },
      {
        type: "fill",
        prompt: "Git stores file contents as ___ objects.",
        answer: "blob",
        explanation: "A blob holds a file's bytes, a tree maps names to blobs and trees, and a commit points to a tree.",
      },
      {
        type: "mcq",
        prompt: "What does git bisect do?",
        options: [
          "Splits a commit into two",
          "Binary searches history to find the commit that introduced a change in behavior",
          "Merges two branches halfway",
          "Compresses the repository",
        ],
        answer: "Binary searches history to find the commit that introduced a change in behavior",
        explanation: "Given a known good and bad commit, bisect checks out midpoints so you find the culprit in about log2(n) steps.",
      },
    ],
    flashcards: [
      { front: "What are the four git object types?", back: "Blob (file contents), tree (directory), commit, and annotated tag." },
      { front: "When is rebase unsafe?", back: "On commits that have been pushed and that others may have based work on, because rebasing rewrites them into new commits." },
      { front: "How do you recover a commit you think you lost?", back: "Look in git reflog for the old HEAD position and create a branch or reset to that hash." },
    ],
  },
  {
    skillId: "pro-reading-specs",
    title: "Reading Technical Specifications",
    objective: "Extract the facts you need from a datasheet, reference manual or RFC quickly and reliably.",
    explanation: md(`Specs are written to be complete, not to be read front to back. Read them with a goal.

**Strategy**
1. Start with the **overview and block diagram** to orient yourself, then the **table of contents** to find the chapter you need.
2. Go to the specific section (a peripheral chapter, a protocol state machine) and read the **register or message description** closely.
3. Cross-check the **electrical characteristics** (min, typical, max), **timing diagrams**, and **footnotes**.
4. Check the **errata** document for known silicon or spec bugs affecting your part and revision.
5. Verify against reality: read back registers, scope the signal, or capture the packet.

**Register tables**: note offset, width, access type (RW, RO, W1C, W1S), **reset value**, and bit fields. W1C (write one to clear) bits behave differently from ordinary bits, and read-modify-write on them can clear flags unintentionally.

**Design with limits**: use the **minimum and maximum** columns for worst-case design, not typical values.

**RFC and standards language**: RFC 2119 defines MUST (absolute requirement), SHOULD (recommended, with valid reasons to differ), and MAY (optional). Many specs follow that vocabulary.

§§§text
Notes template while reading:
Question I need answered:  ...
Section / page:            ...
Fact (with units):         ...
Conditions / caveats:      ...
Confirmed by test? y/n
§§§`),
    whyItMatters: "Most embedded bugs trace back to a misread register, timing parameter or protocol detail. Engineers who can find and verify the answer in the manual themselves unblock their work and become the person others ask.",
    estimatedMinutes: 45,
    exercise: md(`Choose any public datasheet or reference manual for a part you can access (a microcontroller UART or timer chapter, an I2C sensor datasheet, or an RFC like a simple protocol). Do not use anything confidential.

1. Write down three questions (for example: what is the maximum I2C clock, what is the reset value of a control register, what does bit X do).
2. Answer each with the page or section, the value with units, and any caveat.
3. Find the errata or revision notes for the part, and list any item that could affect a design.
4. Write a one-paragraph summary of one section in your own words.

**Done when:** each answer cites a section and has units, and you can say which value you would use for worst-case design.`),
    advancedChallenge: md(`Choose a spec feature, write a 10-line pseudo-code driver for it directly from the manual (init sequence, status polling, error handling), and list every assumption you could not confirm from the document alone.`),
    resourceIds: ["arm-developer", "devicetree-spec"],
    questions: [
      {
        type: "mcq",
        prompt: "In RFC 2119 vocabulary, what does MUST mean?",
        options: [
          "A recommended but optional behavior",
          "An absolute requirement of the specification",
          "A behavior that is allowed but rare",
          "A deprecated behavior",
        ],
        answer: "An absolute requirement of the specification",
        explanation: "MUST is an absolute requirement. SHOULD is a strong recommendation and MAY is truly optional.",
      },
      {
        type: "truefalse",
        prompt: "For worst-case design you should rely on the typical values in a datasheet rather than min and max.",
        answer: "false",
        explanation: "Typical values describe nominal parts. Reliable designs must hold at the guaranteed minimum and maximum.",
      },
      {
        type: "fill",
        prompt: "Check the ___ document for known bugs in the silicon revision you use.",
        answer: "errata",
        explanation: "Errata list confirmed deviations from the manual, along with workarounds.",
      },
      {
        type: "mcq",
        prompt: "A status register bit is marked W1C. What does that mean?",
        options: [
          "Write one to clear the bit",
          "Write one to set the bit",
          "The bit is read only",
          "The bit is reserved",
        ],
        answer: "Write one to clear the bit",
        explanation: "W1C bits are cleared by writing 1. Writing 0 leaves them unchanged, which affects how you write to the register.",
      },
    ],
    flashcards: [
      { front: "Why check the reset value of a register?", back: "It tells you the state after reset, so you know what you must configure and can verify the hardware came up as expected." },
      { front: "What is the first thing to read in an unfamiliar datasheet?", back: "The overview and block diagram, then the table of contents to jump to the section for your task." },
      { front: "Why verify a spec fact on real hardware?", back: "Manuals can be wrong or out of date, and your setup may differ. A register read or scope capture confirms what actually happens." },
    ],
  },
  {
    skillId: "pro-software-architecture",
    title: "Software Architecture Basics",
    objective: "Reason about modules, coupling and interfaces and record decisions in a short ADR.",
    explanation: md(`Architecture is the set of decisions that are **expensive to change later**: how the system is split into modules, who depends on whom, and what the interfaces promise.

Principles that carry most of the weight:
- **High cohesion**: things that change together live together.
- **Low coupling**: modules depend on narrow, stable interfaces rather than on each other's internals.
- **Dependency direction**: high-level policy should not depend on low-level detail. Application logic should depend on an interface such as §IStorage§, not on a specific flash driver, so you can swap or fake the driver.
- **Layering**: for example application, services, hardware abstraction layer (HAL), drivers. Dependencies point one way, down.
- **Interfaces as contracts**: document ownership, threading context (ISR or task), error behavior, and timing.

Signs of trouble: a change in one module forces edits in many, circular includes, a "utils" dumping ground, and globals shared across layers.

Record major choices in an **ADR** (Architecture Decision Record): a one-page note with Context, Decision, Alternatives, Consequences, and Status. It tells future engineers why, not just what.

§§§text
ADR-007: Use a fixed-size message queue between sensor task and logger
Status: Accepted
Context: Logger must never block the sensor task.
Decision: Bounded queue, drop-oldest policy, count drops.
Alternatives: unbounded heap queue (rejected: no bound), direct call (rejected: blocks).
Consequences: Data can be lost under load; drop counter exposed in diagnostics.
§§§`),
    whyItMatters: "SWE II work includes making changes that fit a larger design and explaining why. Clear module boundaries are also what make host-side unit testing of firmware possible.",
    estimatedMinutes: 45,
    exercise: md(`Pick a small system you know (or invent a sanitized one): a battery-powered sensor node that samples, filters, stores and transmits data.

1. Draw the modules and the allowed dependency arrows. Make sure no arrow goes upward.
2. Define one interface between layers in C++ (pure virtual class or concept) and list its contract: threading context, error behavior, ownership of buffers.
3. Write one ADR (format above) for a real decision in the design.
4. Identify one place that is tightly coupled and propose how to decouple it.

**Done when:** the diagram has no cycles, the interface has a written contract, and the ADR lists at least two alternatives and the consequences of your choice.`),
    advancedChallenge: md(`Write the unit-test double (fake) for your interface so the application layer can be tested on the host. Then list what you would need to change to support a second hardware platform, and measure how many files you would touch.`),
    resourceIds: ["embedded-artistry", "cpp-core-guidelines", "google-tech-writing"],
    questions: [
      {
        type: "mcq",
        prompt: "What does low coupling between modules mean?",
        options: [
          "Modules have many dependencies on each other's internals",
          "Modules interact through narrow interfaces and know little about each other's internals",
          "Modules are all in one file",
          "Modules never communicate",
        ],
        answer: "Modules interact through narrow interfaces and know little about each other's internals",
        explanation: "Low coupling lets one module change without forcing changes in others.",
      },
      {
        type: "truefalse",
        prompt: "High-level application logic should depend on an interface rather than on a specific hardware driver.",
        answer: "true",
        explanation: "Depending on an abstraction lets you swap or fake the driver, which improves portability and testability.",
      },
      {
        type: "fill",
        prompt: "ADR stands for Architecture Decision ___.",
        answer: "Record",
        explanation: "An Architecture Decision Record captures context, the decision, alternatives and consequences.",
      },
      {
        type: "mcq",
        prompt: "Which is a sign of poor architecture?",
        options: [
          "A change in one module regularly forces edits in many others",
          "Modules have clear interface documentation",
          "Dependencies point in one direction",
          "A fake implementation exists for tests",
        ],
        answer: "A change in one module regularly forces edits in many others",
        explanation: "That pattern shows high coupling and unclear boundaries.",
      },
    ],
    flashcards: [
      { front: "What is cohesion?", back: "How closely the contents of a module relate to one purpose. High cohesion means things that change together live together." },
      { front: "What should an interface contract specify besides function signatures?", back: "Threading or ISR context, ownership and lifetime of buffers, error behavior and timing expectations." },
      { front: "What sections does an ADR have?", back: "Title and status, context, decision, alternatives considered, and consequences." },
    ],
  },
  {
    skillId: "pro-decision-making",
    title: "Engineering Decision-Making",
    objective: "Choose between options with an explicit trade-off analysis and match the effort to how reversible the decision is.",
    explanation: md(`Most decisions do not deserve a week of analysis, but a few do. The first question is **how hard is this to undo?**

- **Reversible ("two-way door")**: a naming scheme, an internal function signature, a logging format. Decide quickly, ideally by the person closest to the work, and adjust later.
- **Irreversible or costly to reverse ("one-way door")**: a wire protocol shipped to devices, a public API, a hardware part selection, a data format on disk. Slow down, write it up, get review.

For a real choice, use a lightweight **decision matrix**:
1. State the decision and the deadline for making it.
2. List the options, including "do nothing".
3. Choose 4 to 6 criteria that matter (cost, schedule, risk, performance, maintainability) and weight them.
4. Score each option, and write one line of evidence per score.
5. Sanity check: does the winner match your intuition? If not, find out why. Either the weights or your intuition is missing something.

§§§text
Criteria (weight)   Option A   Option B
Time to ship (3)       4          2
Risk (3)               2          4
Maintainability (2)    3          3
Weighted total        24         24  -> tie: decide on risk, ask owner
§§§

Then **decide, record, and commit**. Write down what would make you revisit the decision (a trigger), so you neither relitigate it constantly nor ignore new facts. Disagree and commit once the decision is made.`),
    whyItMatters: "Moving to SWE II means owning decisions, not only implementing them. Showing a clear trade-off and a revisit trigger builds trust and speeds up approvals.",
    estimatedMinutes: 30,
    exercise: md(`Choose a real decision you face in a personal or open source project (for example: which RTOS to use for a hobby board, or how to structure a config format). Not employer material.

1. Classify it as reversible or costly to reverse and say why.
2. Build a decision matrix with 3 options (one of them "do nothing") and 4 weighted criteria with a line of evidence per score.
3. Write a 5-sentence decision note: decision, reason, main trade-off accepted, risk, and revisit trigger.

**Done when:** every score has evidence, the note names the trade-off you accepted, and a revisit trigger is stated.`),
    advancedChallenge: md(`Take a decision you made earlier and run a short retrospective: what did you know then, what did you learn since, and would you decide differently. Write the "what I would check earlier next time" list.`),
    resourceIds: ["staffeng", "google-tech-writing"],
    questions: [
      {
        type: "mcq",
        prompt: "A decision is easy to reverse and low impact. What is the best approach?",
        options: [
          "Hold a long review with all stakeholders",
          "Decide quickly, ideally by the person closest to the work, and adjust later if needed",
          "Postpone until more data arrives",
          "Escalate to management",
        ],
        answer: "Decide quickly, ideally by the person closest to the work, and adjust later if needed",
        explanation: "Cheap-to-reverse decisions should not consume heavy process. Speed has more value than perfect certainty.",
      },
      {
        type: "truefalse",
        prompt: "Including 'do nothing' as an option in a decision matrix is useful.",
        answer: "true",
        explanation: "It sets a baseline and sometimes shows that the cost of change outweighs the benefit.",
      },
      {
        type: "fill",
        prompt: "A decision that is costly to undo is often called a one-way ___.",
        answer: "door",
        explanation: "The one-way door / two-way door metaphor distinguishes irreversible from reversible decisions.",
      },
      {
        type: "mcq",
        prompt: "What should a decision record include so the team does not relitigate it endlessly?",
        options: [
          "Only the final choice",
          "The reasoning, the accepted trade-off, and a trigger for revisiting",
          "Everyone's opinion verbatim",
          "A list of who disagreed",
        ],
        answer: "The reasoning, the accepted trade-off, and a trigger for revisiting",
        explanation: "Capturing reasons and revisit triggers lets people trust the decision and know when new facts justify reopening it.",
      },
    ],
    flashcards: [
      { front: "What is the first question when facing a decision?", back: "How hard is it to reverse? That determines how much analysis and review it deserves." },
      { front: "What does 'disagree and commit' mean?", back: "Voice your concerns during the decision, then fully support the outcome once it is made." },
      { front: "Why list a revisit trigger?", back: "It names the evidence that would justify changing the decision, which prevents both endless relitigating and ignoring new facts." },
    ],
  },
  {
    skillId: "pro-estimating",
    title: "Estimating Work",
    objective: "Break work into tasks and give a range with assumptions instead of a single guess.",
    explanation: md(`An estimate is a **forecast with uncertainty**, not a promise. A single number hides the uncertainty, so give a **range** and the assumptions behind it.

**Method**
1. **Break down** the work until each piece is small enough to reason about (often a day or two). Include the invisible work: design, tests, code review turnaround, integration, documentation, and hardware bring-up or lab time.
2. For each piece estimate **optimistic (O)**, **most likely (M)** and **pessimistic (P)**. A common combination is the three-point (PERT) estimate: **(O + 4M + P) / 6**. For O=2, M=4, P=12 days: (2 + 16 + 12) / 6 = 5 days.
3. Sum the pieces, and keep the spread so you can say "5 to 8 days".
4. List **assumptions and unknowns** ("hardware available by Tuesday", "driver already works") and add explicit spikes for the biggest unknowns.
5. **Track estimate versus actual** after the work. Your own history tells you your bias (most people underestimate by a consistent factor).

§§§text
Task: add retry to sensor read
Range: 3-5 days (likely 4)
Includes: implementation, unit tests, review, HIL run
Assumes: test rig available; no change to bus driver
Risk: intermittent bus faults may need extra analysis (+2 days)
Next check-in: end of day 2
§§§

Re-estimate when you learn something. Telling the team early that a range has moved is better than a surprise at the deadline.`),
    whyItMatters: "Reliable estimates build trust and let teams plan around you. Giving ranges with assumptions is a visible mark of maturity moving from SWE I to SWE II.",
    estimatedMinutes: 30,
    exercise: md(`1. Pick a feature you could build in a week (personal project is fine). Break it into 6 to 12 tasks including tests and review.
2. Write O, M and P for each and compute the PERT value and the total range.
3. List three assumptions and one spike for your biggest unknown.
4. Do the work, log actual time per task, and compute your actual versus estimate ratio.

**Done when:** you have a table of estimate versus actual for every task and a one-line learning (for example "I underestimate testing by about 2x").`),
    advancedChallenge: md(`Keep an estimate log for four weeks of real tasks, compute your median ratio of actual to estimate, and apply it to your next estimate. Write down whether the range included the actual outcome each time.`),
    resourceIds: ["staffeng", "google-tech-writing"],
    questions: [
      {
        type: "mcq",
        prompt: "Using the PERT formula (O + 4M + P) / 6, what is the estimate for O=2, M=4, P=12 days?",
        options: ["4 days", "5 days", "6 days", "7 days"],
        answer: "5 days",
        explanation: "(2 + 4*4 + 12) / 6 = 30 / 6 = 5 days.",
      },
      {
        type: "truefalse",
        prompt: "An estimate is a commitment that must never change.",
        answer: "false",
        explanation: "An estimate is a forecast. As you learn more you should update it and communicate the change early.",
      },
      {
        type: "fill",
        prompt: "To calibrate your estimating, track your estimates against the ___ time taken.",
        answer: "actual|actuals",
        explanation: "Comparing estimates with actuals reveals your systematic bias.",
      },
      {
        type: "mcq",
        prompt: "Which of these is most often missing from an estimate?",
        options: [
          "Typing the code",
          "Testing, review turnaround, integration and hardware time",
          "The feature name",
          "The author's name",
        ],
        answer: "Testing, review turnaround, integration and hardware time",
        explanation: "The invisible work around coding is where most underestimates come from.",
      },
    ],
    flashcards: [
      { front: "Why give a range instead of one number?", back: "A range communicates uncertainty honestly and lets others plan for the spread." },
      { front: "What should accompany every estimate?", back: "The assumptions it depends on and the main risks, so it is clear what would invalidate it." },
      { front: "When should you re-estimate?", back: "When you learn something that changes the scope, risk or effort, and you should share the update right away." },
    ],
  },
  {
    skillId: "pro-risk-communication",
    title: "Communicating Technical Risks",
    objective: "Raise a technical risk clearly with its likelihood, impact, mitigation and the decision you need.",
    explanation: md(`Raising a risk well turns worry into something a team can act on. Raise it **early**, in **plain language**, and say what you need.

A risk is a possible problem. Describe it with:
- **What could happen** (the event), and **why** you think so (evidence).
- **Impact**: what it costs (schedule slip, field failures, safety, cost) in concrete terms.
- **Likelihood**: low, medium or high, with a reason. Rough **exposure = likelihood x impact** helps prioritize.
- **Mitigation**: what reduces likelihood or impact, and its cost.
- **Ask and date**: what decision or help you need, by when.

§§§text
Risk: Flash write during OTA may be interrupted by brownout, leaving the device unbootable.
Evidence: Brownout reset seen 3 times in lab during writes on the dev board.
Impact: Bricked units in the field; recovery requires physical access.
Likelihood: Medium (battery units at low charge).
Mitigation: Dual-bank update with rollback (about 4 days), or block OTA below 30% battery (1 day, partial).
Ask: Decide between the options by Thursday so it fits this release.
§§§

**Escalate** when the risk is outside your authority to fix, mitigations are not working, or the decision date is approaching. Escalation is not failure: it is giving the right people time to decide. Use facts, not alarm, and separate what you **know** from what you **suspect**. Follow up in writing and update the risk as it changes, including when it is closed.`),
    whyItMatters: "Teams get hurt more by risks that surface late than by risks that were known. Clear, evidence-based communication makes you the engineer people trust with critical work.",
    estimatedMinutes: 30,
    exercise: md(`1. Think of a technical risk in a personal or open source project (or invent a realistic one: unverified third-party library, no hardware for testing, a tight deadline).
2. Write it using the five-part format (what, impact, likelihood, mitigation, ask and date) in under 120 words.
3. Write a two-sentence escalation message for the same risk to a manager who has no technical background.
4. Ask a peer what they would do after reading it. If they are unsure, rewrite.

**Done when:** a reader can state the risk, the proposed mitigation and the decision you need without asking you a question.`),
    advancedChallenge: md(`Create a simple risk register for a project (table: risk, exposure, owner, mitigation, next review date), and review it in a 10-minute weekly slot for three weeks, updating or closing items each time.`),
    resourceIds: ["staffeng", "google-tech-writing"],
    questions: [
      {
        type: "mcq",
        prompt: "Which risk statement is most useful?",
        options: [
          "I am worried about the OTA update.",
          "OTA may brick devices if power drops during a flash write (seen 3 times in lab). Decision needed by Thursday: dual-bank or battery gating.",
          "OTA is risky and someone should look at it.",
          "Everything might break.",
        ],
        answer: "OTA may brick devices if power drops during a flash write (seen 3 times in lab). Decision needed by Thursday: dual-bank or battery gating.",
        explanation: "It gives the event, evidence, impact and the specific decision and date, so someone can act.",
      },
      {
        type: "truefalse",
        prompt: "It is better to raise a risk early, even if it is uncertain, than to wait until you are completely sure.",
        answer: "true",
        explanation: "Early notice leaves time for mitigation. State what you know and what you suspect so uncertainty is clear.",
      },
      {
        type: "fill",
        prompt: "Risk exposure is roughly likelihood multiplied by ___.",
        answer: "impact",
        explanation: "Combining how likely and how costly a risk is helps prioritize which to address first.",
      },
      {
        type: "mcq",
        prompt: "When is escalation appropriate?",
        options: [
          "Never, you should fix everything yourself",
          "When the fix is outside your authority, mitigations are failing, or the decision date is near",
          "Only after the deadline has been missed",
          "Whenever you are slightly unsure",
        ],
        answer: "When the fix is outside your authority, mitigations are failing, or the decision date is near",
        explanation: "Escalation gives the people who can decide or allocate resources the time and facts to do so.",
      },
    ],
    flashcards: [
      { front: "What are the five parts of a clear risk statement?", back: "What could happen, impact, likelihood, mitigation options, and the ask with a date." },
      { front: "How should you separate fact from suspicion?", back: "Say explicitly what you observed (evidence) and what you infer or suspect, so readers can judge confidence." },
      { front: "Why follow up a risk in writing?", back: "It creates a shared record, avoids misunderstandings, and lets others track status and decisions." },
    ],
  },
  {
    skillId: "pro-status-updates",
    title: "Effective Status Updates",
    objective: "Write a concise update that lets a reader see progress, blockers and next steps in under a minute.",
    explanation: md(`A status update exists so that someone who is **not** in your head can make decisions or stop worrying. Keep it short, consistent and honest.

A reliable structure:
- **Done** since last update (outcomes, not activity).
- **Next** (what you will do before the next update).
- **Blocked / needs help** (who, what, by when).
- **Risks or changes** to the date or scope.

Principles:
- Lead with the **headline** and a **status**: on track, at risk, or blocked, with a one-line reason.
- Report **outcomes**: "ring buffer merged and tested at 1 MHz sample rate" beats "worked on buffer".
- Be specific and **quantify** where possible.
- Raise slips **early**. At risk reported a week ahead is a conversation; reported on the due date is a surprise.
- Make asks explicit, with a name and a date.
- Keep the format stable so readers know where to look.

§§§text
Status: At risk (OTA test rig delayed 2 days)
Done: Ring buffer merged; unit tests pass; 8 hr soak test clean.
Next: Hook up logger task; start HIL run when the rig is ready.
Blocked: Need test rig access from Dana by Wed to keep Friday date.
Risk: If the rig slips past Wed, demo moves to next Tuesday.
§§§

Skip details nobody needs. Link to the PR or doc for readers who want more.`),
    whyItMatters: "Predictable, honest updates build trust and free you from unplanned check-in meetings. Managers allocate help based on what you report, so unclear updates lead to missed support.",
    estimatedMinutes: 15,
    exercise: md(`1. Write a status update for a real or imagined task using the Done, Next, Blocked, Risk format. Keep it under 80 words.
2. Rewrite it as a single two-sentence message for a chat channel.
3. Have someone read only the first line and tell you what they understood. Revise the first line until they get it right.

**Done when:** the headline gives the status and reason, every blocker names a person and a date, and the update is under 80 words.`),
    advancedChallenge: md(`Send a short written update every weekday for two weeks in the same format, then review what you wrote: which items were activity rather than outcome, and which risks you only mentioned late. Tighten your habits from the review.`),
    resourceIds: ["google-tech-writing", "staffeng"],
    questions: [
      {
        type: "mcq",
        prompt: "Which 'Done' line is best?",
        options: [
          "Worked on the ring buffer.",
          "Ring buffer merged, 12 unit tests pass, 8 hour soak test clean.",
          "Busy with the buffer all week.",
          "Looked into some things.",
        ],
        answer: "Ring buffer merged, 12 unit tests pass, 8 hour soak test clean.",
        explanation: "It reports outcomes with evidence rather than just activity.",
      },
      {
        type: "truefalse",
        prompt: "If a deadline is slipping, you should report it as soon as you know rather than on the due date.",
        answer: "true",
        explanation: "Early notice gives others time to adjust scope, add help or change plans.",
      },
      {
        type: "fill",
        prompt: "A blocker in a status update should name who can unblock it and by ___.",
        answer: "when|date",
        explanation: "A named owner and a date turn a complaint into an actionable request.",
      },
      {
        type: "mcq",
        prompt: "What should come first in a status update?",
        options: [
          "A chronological diary of the week",
          "The headline status (on track, at risk, blocked) and one-line reason",
          "A list of every file changed",
          "Apologies",
        ],
        answer: "The headline status (on track, at risk, blocked) and one-line reason",
        explanation: "Readers should understand the situation from the first line and read further only if they need detail.",
      },
    ],
    flashcards: [
      { front: "What are the four sections of a simple status update?", back: "Done, Next, Blocked or needs help, and Risks or changes to dates or scope." },
      { front: "Outcome vs activity: what is the difference?", back: "An outcome is a result you can verify (merged, tested, measured). Activity is just time spent, like 'worked on X'." },
      { front: "Why keep the update format stable?", back: "Readers learn where to find each piece of information and can scan updates quickly." },
    ],
  },
  {
    skillId: "pro-debugging-method",
    title: "Debugging Methodology",
    objective: "Debug with a repeatable loop of reproduce, isolate, hypothesize and verify instead of guessing.",
    explanation: md(`Debugging is applied scientific method. Random changes feel productive but obscure the cause. Use a loop:

1. **Reproduce.** Find the smallest reliable way to trigger the failure. If it is intermittent, increase the rate (stress, loops, tighter timing) and record the failure rate. Not reproducible means not yet understood.
2. **Observe and gather evidence.** Logs, asserts, a debugger, sanitizers (§-fsanitize=address,undefined,thread§), register dumps, scope or logic analyzer traces. Write down exactly what you see, not what you expect.
3. **Isolate.** Narrow down by **bisecting** the problem space: git bisect over commits, disabling half the features, a minimal test case, swapping hardware.
4. **Hypothesize.** State a specific, falsifiable guess: "the ISR writes this index while the task reads it."
5. **Predict and test.** Decide what you would see if the hypothesis is true, then run an experiment that can disprove it. Change **one thing at a time**.
6. **Fix the cause, not the symptom**, then verify with the original reproduction, and add a regression test or assert.

Habits that save hours: keep a **debug log** of experiments and results, take a break when stuck, explain the problem aloud (rubber duck), question your assumptions (is the build really what you flashed? is the clock what you think?), and check what **changed recently**.

§§§text
Debug log
Symptom: 1 in 200 boots hangs after "init sensors"
Repro:   loop reset x500 (fails ~2 per run)
H1: I2C bus stuck low. Test: scope SDA at hang -> SDA high. Rejected.
H2: sensor init timeout too short. Test: raise to 100 ms -> 0 failures in 500. Likely.
§§§`),
    whyItMatters: "Most of an engineer's time goes to finding why something does not work. A disciplined method makes you faster and also produces the notes and tests that stop the same bug coming back.",
    estimatedMinutes: 45,
    exercise: md(`Write a small C++ program with a hidden intermittent bug of your choice, such as a data race on a shared counter, a use-after-free, or an off-by-one in a ring buffer index. Hand it to yourself a day later (or a peer) with only the symptom.

1. Create a reproduction that fails reliably and record the failure rate.
2. Keep a debug log with at least three hypotheses, each with a test and a result.
3. Use at least one tool (a sanitizer, GDB breakpoint or watchpoint, or logging).
4. Fix it and add a regression test or assert.

**Done when:** the fix is verified by your original reproduction passing many runs in a row, and your log shows each rejected hypothesis with evidence.`),
    advancedChallenge: md(`Take a failure that only occurs in an optimized build and find it by comparing -O0 and -O2 behavior with sanitizers, then write a short postmortem: symptom, root cause, why tests missed it, and the preventive check you added.`),
    resourceIds: ["gdb-docs", "clang-sanitizers", "valgrind-docs"],
    questions: [
      {
        type: "mcq",
        prompt: "What is the first step when debugging a failure?",
        options: [
          "Change code until it works",
          "Find a reliable way to reproduce it",
          "Rewrite the module",
          "Blame the compiler",
        ],
        answer: "Find a reliable way to reproduce it",
        explanation: "Without a reproduction you cannot tell whether a change fixed anything.",
      },
      {
        type: "truefalse",
        prompt: "When testing a hypothesis you should change several things at once to save time.",
        answer: "false",
        explanation: "Changing one thing at a time keeps cause and effect clear. Multiple changes make the result impossible to attribute.",
      },
      {
        type: "fill",
        prompt: "git ___ performs a binary search over commits to find which one introduced a bug.",
        answer: "bisect",
        explanation: "git bisect narrows the culprit commit in about log2(n) steps.",
      },
      {
        type: "mcq",
        prompt: "Which hypothesis is best?",
        options: [
          "Something is wrong with timing.",
          "The ISR updates head_ while the task reads it unprotected; adding a critical section should remove the failures.",
          "The hardware is bad.",
          "Maybe it is a software issue.",
        ],
        answer: "The ISR updates head_ while the task reads it unprotected; adding a critical section should remove the failures.",
        explanation: "It is specific and falsifiable: it predicts an outcome of a concrete experiment.",
      },
    ],
    flashcards: [
      { front: "What is the debugging loop?", back: "Reproduce, observe, isolate, hypothesize, test one change at a time, fix the cause, verify and add a regression test." },
      { front: "What should you do with an intermittent bug?", back: "Make it more frequent with stress or loops, and measure the failure rate so you can tell if a change helps." },
      { front: "Why keep a debug log?", back: "It records hypotheses and results so you do not repeat experiments and can explain the root cause afterward." },
    ],
  },
  {
    skillId: "pro-ownership",
    title: "Taking Ownership",
    objective: "Drive a problem to closure, including the unglamorous last 10 percent, and keep stakeholders informed.",
    explanation: md(`Ownership means the outcome is **your** responsibility, not just the task you were handed. A task ends when the code is merged; an outcome ends when the problem is actually gone and people know it.

What it looks like in practice:
- **Define done** at the start: what is the observable result, who verifies it, and how?
- **Follow through** on the last 10 percent: documentation, a test, cleaning up temporary code, telling affected people, closing the ticket.
- **Close the loop**: when someone reports a bug or asks for help, tell them the result, even if the answer is "won't fix, here is why".
- **Fix the class of problem**, not only the instance: add an assert, test, lint check or doc so it cannot recur.
- **Make dependencies visible**: if you wait on someone, follow up politely with a specific ask and date, and plan the work around it.
- **Say no or renegotiate early** when you cannot deliver, with a proposal.
- **Own mistakes** quickly: say what happened, the impact, the fix and the prevention.

§§§text
Closure checklist
[ ] The original symptom is gone (verified with the reproduction)
[ ] Regression test or assert added
[ ] Docs / comments updated
[ ] Reporter and affected users told
[ ] Follow-up tickets filed for what I deliberately left out
[ ] Temporary code and debug flags removed
§§§

Ownership is not doing everything yourself. It means making sure the right things happen, including asking for help promptly.`),
    whyItMatters: "Teams promote engineers who can be handed an ambiguous problem and who will finish it. Ownership is the clearest difference between a task executor and a SWE II.",
    estimatedMinutes: 30,
    exercise: md(`Pick a small improvement in a personal or open source project that has been sitting undone (a flaky test, missing docs, a confusing error message).

1. Write the definition of done in 2 to 3 bullets before you start.
2. Do the work and walk through the closure checklist above.
3. Write a 3-sentence closing note: what changed, how you verified it, and what was deliberately not done (with a follow-up issue).

**Done when:** every checklist item is ticked or has a stated reason, and the closing note exists.`),
    advancedChallenge: md(`Choose a recurring annoyance (for example a test that fails once a week). Instead of working around it again, drive it to a permanent fix: reproduce, root cause, fix, regression check, and write a short summary for the team.`),
    resourceIds: ["staffeng", "google-tech-writing"],
    questions: [
      {
        type: "mcq",
        prompt: "Which best describes ownership of a bug fix?",
        options: [
          "Merging the patch and moving on",
          "Verifying the symptom is gone, adding a regression check, and informing the reporter",
          "Waiting for someone else to confirm",
          "Closing the ticket without comment",
        ],
        answer: "Verifying the symptom is gone, adding a regression check, and informing the reporter",
        explanation: "Ownership covers the outcome: the problem is solved, cannot silently return, and the people affected know.",
      },
      {
        type: "truefalse",
        prompt: "If you cannot meet a commitment, it is better to renegotiate early with a proposal than to stay silent until the deadline.",
        answer: "true",
        explanation: "Early notice gives others time to adapt, and a proposal shows you are managing the problem.",
      },
      {
        type: "fill",
        prompt: "Define '___' for a task before you start, so everyone agrees what finished looks like.",
        answer: "done",
        explanation: "A shared definition of done avoids misunderstandings about scope and completion.",
      },
      {
        type: "mcq",
        prompt: "After fixing a bug caused by a missing null check, what is the best way to fix the class of problem?",
        options: [
          "Add the check and say nothing",
          "Add the check, a regression test, and an assert or static analysis rule where practical",
          "Rewrite the module",
          "Add a comment saying be careful",
        ],
        answer: "Add the check, a regression test, and an assert or static analysis rule where practical",
        explanation: "Automated checks prevent recurrence far more reliably than hoping people remember.",
      },
    ],
    flashcards: [
      { front: "What is the difference between finishing a task and owning an outcome?", back: "A task ends when the work is delivered. An outcome ends when the problem is verifiably solved and the right people know." },
      { front: "What should you do when you wait on someone else?", back: "Make the dependency visible, follow up with a specific ask and date, and plan other work meanwhile." },
      { front: "How should you handle your own mistake?", back: "Say it promptly: what happened, the impact, the fix, and what will prevent it next time." },
    ],
  },
  {
    skillId: "pro-mentoring",
    title: "Mentoring and Teaching",
    objective: "Help a teammate learn through pairing, questions and specific feedback without taking over their work.",
    explanation: md(`Mentoring multiplies your impact: a teammate who learns to solve a class of problems saves you from solving it repeatedly.

**Principles**
- **Ask before telling.** "What have you tried? What do you expect to happen?" builds their reasoning and reveals what they already know. Then give hints before answers.
- **Match the level.** A new hire needs more direction, a peer needs a sounding board. Check understanding by having them explain it back.
- **Pairing**: use a driver and navigator model. The learner drives (types), you navigate with questions. Resist grabbing the keyboard.
- **Review as teaching**: explain *why* in comments, link to docs, and praise good decisions specifically.
- **Delegate real work** with support, and let them make small recoverable mistakes.
- **Be consistent and kind**: set clear expectations, be available at predictable times, and respect their time and pace.

**Feedback model**: SBI (Situation, Behavior, Impact) keeps feedback specific and about observable actions.

§§§text
Situation: In yesterday's design review,
Behavior:  you showed the failure data before the proposal,
Impact:    so the room agreed on the problem first and the discussion was short.
Next time: keep that order, and try putting the recommendation in the first slide.
§§§

Give positive feedback as often as constructive feedback, give it soon after the event, and keep criticism private. Teaching also strengthens your own understanding, so explaining a concept in writing is a good test of whether you know it.`),
    whyItMatters: "Mentoring is an expected SWE II to senior skill and a main way to build influence. Teams with strong onboarding and shared knowledge ship faster and depend less on any one expert.",
    estimatedMinutes: 30,
    exercise: md(`Find someone to help: an intern, a newer teammate, a friend learning C++, or an online community question.

1. Hold a 30 minute pairing session where they drive and you ask questions rather than dictate. Write down three questions you asked instead of giving the answer.
2. Give one piece of feedback using SBI, in writing.
3. Ask them for feedback on how you helped, and write one thing you will change.

**Done when:** you have three questions recorded, one SBI note, and one change you will make in how you help.`),
    advancedChallenge: md(`Create a small onboarding guide for a topic you know well (for example how to build, flash and debug a project): prerequisites, a first task with expected output, common errors with fixes. Ask a newcomer to follow it and fix every place they got stuck.`),
    resourceIds: ["staffeng", "google-eng-practices"],
    questions: [
      {
        type: "mcq",
        prompt: "A teammate asks how to fix a bug. What is the best first response for their learning?",
        options: [
          "Take over the keyboard and fix it",
          "Ask what they have tried and what they expected, then give hints",
          "Send them documentation without comment",
          "Tell them to figure it out alone",
        ],
        answer: "Ask what they have tried and what they expected, then give hints",
        explanation: "Questions develop their reasoning and show what they already know, and hints keep ownership with them.",
      },
      {
        type: "truefalse",
        prompt: "Good feedback is specific, tied to observable behavior and its impact.",
        answer: "true",
        explanation: "The SBI model describes the situation, the behavior and the impact, avoiding vague judgments about the person.",
      },
      {
        type: "fill",
        prompt: "In the SBI feedback model, S, B and I stand for Situation, Behavior and ___.",
        answer: "Impact",
        explanation: "Impact describes the effect the behavior had, which makes the feedback concrete.",
      },
      {
        type: "mcq",
        prompt: "During pair programming with a learner, who should drive (type)?",
        options: [
          "You, so it is faster",
          "The learner, while you navigate with questions",
          "Nobody, just talk",
          "Whoever is more senior",
        ],
        answer: "The learner, while you navigate with questions",
        explanation: "Typing is how the learner builds skill, and guiding with questions helps them reason.",
      },
    ],
    flashcards: [
      { front: "What does SBI stand for?", back: "Situation, Behavior, Impact: a feedback format that describes the context, the observable action and its effect." },
      { front: "Why ask before telling when mentoring?", back: "It shows what they already understand, builds their problem-solving, and avoids giving answers they cannot reuse." },
      { front: "How can mentoring help the mentor?", back: "Explaining a concept exposes gaps in your own understanding and sharpens your communication." },
    ],
  },
  {
    skillId: "pro-swe2-senior",
    title: "Toward SWE II and Senior",
    objective: "Describe how scope, ambiguity and influence grow with level and build a concrete plan for your next level.",
    explanation: md(`Exact expectations differ by company, so use your employer's career ladder as the authority. A common pattern across ladders is that the **scope, ambiguity and independence** of the work grow with level.

- **SWE I** (early career): well-defined tasks, learns the codebase and team practices, asks for help appropriately, delivers quality code with guidance.
- **SWE II**: owns features end to end with little supervision, breaks down ambiguous tasks, writes design docs for medium changes, reviews others' code well, debugs independently, and communicates status and risk without being asked.
- **Senior**: owns larger systems or cross-team problems, makes sound architecture decisions, handles significant ambiguity, mentors others, and improves how the team works.

Growth levers:
1. **Scope**: from a task, to a feature, to a system.
2. **Ambiguity**: from "do X" to "make this better", where you define the problem.
3. **Influence**: through writing, reviews, mentoring and example, not authority.
4. **Reliability**: people trust that your commitments hold and you raise problems early.

§§§text
Next-level plan (quarterly)
Gap:       I do not yet write design docs for cross-module changes.
Evidence:  Last two features were designed verbally.
Action:    Write a design doc for the next medium feature; get review.
Support:   Ask my lead for a reviewer and a deadline.
Check:     Review of the doc + one reviewer comment on clarity.
§§§

Make growth visible: keep a short **brag document** of outcomes with impact, ask your manager what the next level requires, and request projects that stretch scope.`),
    whyItMatters: "Promotion and satisfaction both improve when you know what is expected and collect evidence for it. Turning vague ambition into a specific gap and action plan is itself a SWE II skill.",
    estimatedMinutes: 30,
    exercise: md(`1. Read your employer's ladder (or a public one) and highlight the expectations for the next level in three areas: technical scope, communication, and teamwork or mentoring.
2. For each, write one piece of evidence you already have and one gap.
3. Write a quarterly plan with three actions (using the format above) that would close the gaps.
4. Start a brag document with your last five accomplishments, each with the impact (numbers where possible).

**Done when:** you have three gap-evidence-action rows and a brag document with five entries, none of which contain confidential details.`),
    advancedChallenge: md(`Take your manager (or a mentor) through the plan and ask which one action would matter most. Adjust the plan from their answer and set a check-in date one month away.`),
    resourceIds: ["staffeng", "google-eng-practices", "google-tech-writing"],
    questions: [
      {
        type: "mcq",
        prompt: "Which best describes how work typically changes from SWE I to SWE II?",
        options: [
          "Only the salary changes",
          "More independence: owning features end to end and breaking down ambiguous tasks",
          "Fewer code reviews",
          "Less communication",
        ],
        answer: "More independence: owning features end to end and breaking down ambiguous tasks",
        explanation: "Most ladders describe growth in scope, ambiguity handled and independence at each level.",
      },
      {
        type: "truefalse",
        prompt: "Your employer's own career ladder is the authority on expectations for each level.",
        answer: "true",
        explanation: "Levels differ across companies, so the ladder and your manager define what is expected where you work.",
      },
      {
        type: "fill",
        prompt: "A running list of your accomplishments and their impact, used as promotion evidence, is often called a ___ document.",
        answer: "brag",
        explanation: "A brag document records outcomes with impact so you can show evidence of growth.",
      },
      {
        type: "mcq",
        prompt: "Which is an example of increasing influence without authority?",
        options: [
          "Telling others what to do",
          "Writing a clear design doc and giving thorough reviews that improve the team's work",
          "Working more hours",
          "Avoiding meetings",
        ],
        answer: "Writing a clear design doc and giving thorough reviews that improve the team's work",
        explanation: "Influence grows through work others can learn from and rely on: writing, reviewing and mentoring.",
      },
    ],
    flashcards: [
      { front: "What three things typically grow with level?", back: "Scope (task to feature to system), ambiguity handled, and influence beyond your own code." },
      { front: "What is a good structure for a growth plan item?", back: "Gap, evidence for it, concrete action, support needed, and how you will check progress." },
      { front: "Why keep a brag document?", back: "It collects outcomes and impact as they happen so you have specific evidence for reviews and promotion discussions." },
    ],
  },
];
