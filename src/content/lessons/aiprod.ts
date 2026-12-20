import type { LessonSeed } from "../types";

const F = "```";

export const aiprodLessons: LessonSeed[] = [
  {
    skillId: "ai-prompts",
    title: "Writing Effective Engineering Prompts",
    objective: "Write prompts that give your approved assistant the context, constraints and output format it needs to return checkable answers.",
    explanation: `A good engineering prompt has four parts: **context** (language standard, platform, relevant types), **task** (one clear job), **constraints** (what must not happen) and **output format** (what you will check). Vague prompts produce plausible but generic code. Specific prompts produce output you can compile and test.

For embedded C++ the constraints matter most: no heap allocation after init, no exceptions, no RTTI, C++17, must be callable from a task but not an ISR. State them every time, because the assistant cannot guess your build flags.

Add a small example of the input and expected output when behavior is subtle. Ask for assumptions to be listed, so you know what to verify.

${F}
Context: C++17, bare-metal Cortex-M, no heap, no exceptions.
Task: write a fixed-capacity ring buffer of {{element_type}} with capacity {{N}}.
Constraints: no dynamic allocation, single producer single consumer, no locks.
Output: header-only class, then a list of your assumptions, then 3 unit test cases.
${F}

Treat the answer as a draft from a fast junior colleague. It is never evidence on its own: compile it, run the tests, and read it. If a result is wrong, refine the prompt (add the missing constraint) instead of arguing in chat.

Use Poolside (or your approved assistant) for work code only inside the approved environment, and use public or personal code when you practice.`,
    whyItMatters: "Prompt quality decides whether you spend two minutes editing a good draft or twenty rewriting a bad one. Tracking rework time per task makes the gain measurable.",
    estimatedMinutes: 30,
    exercise: `Pick a small utility from a public C++ project or your own side project (for example a ring buffer or a string split). Write two prompts for reimplementing it: a vague one-liner and a structured one with context, constraints, output format and an example. Run both in your approved assistant.

Compile both results with warnings on (-Wall -Wextra) and run a few tests of your own. Count compile errors and the edits needed.

Record a productivity experiment: estimated time without AI, actual time with AI, and time spent verifying.

Done when: you have both outputs compiled and tested, and a note saying which prompt part saved the most rework.`,
    advancedChallenge: "Build a personal prompt skeleton for embedded C++ tasks with your standard constraints pre-filled. Use it on five tasks and refine it each time a missing constraint caused bad output.",
    resourceIds: ["poolside-docs", "claude-docs"],
    questions: [
      { type: "mcq", prompt: "Which prompt part most reduces rework for embedded C++?", options: ["A polite greeting", "Explicit constraints (no heap, no exceptions, C++17)", "A longer task description", "Asking for a shorter answer"], answer: "Explicit constraints (no heap, no exceptions, C++17)", explanation: "The assistant cannot see your build flags or platform limits, so you must state them." },
      { type: "truefalse", prompt: "If the assistant's code looks right, you can skip compiling it.", answer: "false", explanation: "Plausible code often fails to compile or hides wrong assumptions. Always compile and test." },
      { type: "fill", prompt: "Asking the assistant to list its ___ tells you what to verify.", answer: "assumptions", explanation: "Listed assumptions become your checklist of things to confirm." },
      { type: "mcq", prompt: "The output was wrong because of a missing constraint. Best next step?", options: ["Repeat the same prompt", "Add the constraint and rerun", "Accept it and patch by hand silently", "Switch to a longer chat"], answer: "Add the constraint and rerun", explanation: "Fixing the prompt makes the improvement reusable." },
    ],
    flashcards: [
      { front: "Four parts of a good engineering prompt?", back: "Context, task, constraints, output format." },
      { front: "Why list constraints every time?", back: "The assistant cannot see your build flags, platform or rules, so it will guess." },
      { front: "How should you treat AI output?", back: "As an unverified draft: compile, test and read it." },
    ],
  },
  {
    skillId: "ai-context-mgmt",
    title: "Managing Context in AI Sessions",
    objective: "Keep each AI session focused by choosing what to include, chunking large inputs and resetting when context drifts.",
    explanation: `An assistant only knows what is in its context window: your prompt, attached files and earlier turns. More context is not always better. Irrelevant files dilute the signal, and long sessions accumulate stale assumptions and contradictions.

**Include**: the function under change, the types it uses, the header of any API it calls, and the exact error text. **Leave out**: unrelated modules, whole files when one function matters, and old dead ends.

**Chunk** big problems. Instead of "refactor the driver", work on one function at a time, with a short summary of the decisions so far at the top of each new prompt.

**Reset** when answers start ignoring earlier constraints or repeating mistakes. Start a new session and paste a compact brief you wrote yourself:

${F}
Goal: {{one sentence}}
Decisions so far: {{bullets}}
Relevant code: {{function and types only}}
Open question: {{what you need now}}
${F}

Writing the brief forces you to understand the state of the work, which is half the value. Context also has a privacy side: only put work code into the environment your employer approved, and never include credentials or customer data even there.

When practicing, use open-source code so you can share context freely.`,
    whyItMatters: "Focused sessions give faster, more accurate answers and fewer retries. You can measure it as prompts per solved task.",
    estimatedMinutes: 30,
    exercise: `Choose a bug or small change in a public project such as fmtlib or FreeRTOS kernel (read only, or on a fork). Solve it twice: once dumping several whole files into context, once with a minimal brief (one function, its types, the error).

Count how many turns each took and how accurate the first answer was. Record a productivity experiment with estimated, actual and verification time.

Done when: you have turn counts for both approaches and a one-paragraph conclusion about what to include.`,
    advancedChallenge: "Write a reusable session brief template and use it to hand a half-finished task to a fresh session. Measure whether the new session reaches the same state without re-explaining.",
    resourceIds: ["poolside-docs", "claude-docs"],
    questions: [
      { type: "mcq", prompt: "What should you include for a bug in one function?", options: ["The whole repository", "The function, its types and the exact error", "Only a description in words", "Every file that mentions it"], answer: "The function, its types and the exact error", explanation: "Minimal, relevant context gives the best signal." },
      { type: "truefalse", prompt: "A longer session always produces better answers.", answer: "false", explanation: "Stale assumptions and noise accumulate, so resetting with a brief often helps." },
      { type: "fill", prompt: "When a session drifts, start a new one with a short written ___.", answer: "brief|summary", explanation: "A compact brief carries the decisions without the noise." },
      { type: "mcq", prompt: "Which item should never go into any prompt?", options: ["An open-source function", "Credentials or customer data", "A compiler error from a public repo", "Your own side-project code"], answer: "Credentials or customer data", explanation: "Secrets and customer data never belong in prompts, even in approved tools." },
    ],
    flashcards: [
      { front: "What does chunking mean?", back: "Splitting a big task into small steps with a summary of decisions carried forward." },
      { front: "When should you reset a session?", back: "When answers ignore earlier constraints or repeat mistakes." },
      { front: "Minimum context for a bug question?", back: "The relevant function, its types and the exact error text." },
    ],
  },
  {
    skillId: "ai-codebase-exploration",
    title: "Exploring an Unfamiliar Codebase with AI",
    objective: "Use your approved assistant to map modules, entry points and call paths, then confirm the map against the real code.",
    explanation: `Joining a large C++ or RTOS codebase means finding where things start and how they connect. An assistant can speed this up by summarizing directories, listing likely entry points (main, task creation, interrupt handlers) and sketching call paths. But it summarizes what it is shown, so its map is only as good as the files provided.

A reliable loop:

1. **Orient**: ask for a directory-level summary from the tree listing.
2. **Find entry points**: ask where execution starts (reset handler, main, task entry functions).
3. **Trace one path**: pick one feature and ask for the call chain with file and function names.
4. **Verify**: open every named file and symbol yourself. Use grep, go-to-definition or a call-graph tool to confirm each link.

${F}
Here is the directory tree and the file {{file}}.
List the entry points, the tasks created, and the call chain from {{event}} to {{handler}}.
Mark every claim you are inferring rather than reading directly.
${F}

Reject any function name you cannot find with search. A confident but invented symbol is the main failure mode. Keep a notes file of confirmed facts, and use the assistant for questions, not as your source of truth.

Inside the approved environment you can do this on work code. For practice, use an open-source RTOS.`,
    whyItMatters: "Onboarding to a new module is slow. Verified maps cut the time to a first correct change and are easy to measure in hours.",
    estimatedMinutes: 45,
    exercise: `Clone the FreeRTOS kernel or Zephyr (public). Ask your approved assistant to map how a task is created and first scheduled. Then confirm each function and file it names using grep and your editor's go-to-definition.

Count claims that were correct, partly wrong and invented. Record a productivity experiment: estimated time to map it by hand, actual time, and verification time.

Done when: you have a verified call chain and a tally of correct versus wrong claims.`,
    advancedChallenge: "Repeat the exercise on a second RTOS and have the assistant compare the two task-creation paths. Verify every difference against the source.",
    resourceIds: ["freertos-docs", "zephyr-docs", "poolside-docs"],
    questions: [
      { type: "mcq", prompt: "How do you confirm a function the assistant named?", options: ["Trust it if the name sounds right", "Search for it in the real code", "Ask the assistant again", "Ignore it"], answer: "Search for it in the real code", explanation: "Invented symbols are the main failure mode, so grep every one." },
      { type: "truefalse", prompt: "An AI-generated call graph is automatically accurate if the code compiles.", answer: "false", explanation: "The code compiling says nothing about whether the described call graph is right." },
      { type: "fill", prompt: "Ask the assistant to mark claims it is ___ rather than reading.", answer: "inferring|guessing", explanation: "Separating inference from observation shows what to check first." },
      { type: "mcq", prompt: "Good first step when exploring a new repo?", options: ["Request a rewrite", "Orient from the directory tree", "Delete unused files", "Run a formatter"], answer: "Orient from the directory tree", explanation: "A tree-level summary gives structure before diving in." },
    ],
    flashcards: [
      { front: "Main risk when mapping code with AI?", back: "Confident but invented functions, files or call paths." },
      { front: "Four-step exploration loop?", back: "Orient, find entry points, trace one path, verify in the real code." },
      { front: "Where does the map's accuracy come from?", back: "The files you provide, plus your own verification." },
    ],
  },
  {
    skillId: "ai-architecture-discovery",
    title: "Architecture Discovery from Code",
    objective: "Derive component diagrams and data-flow descriptions from source with AI help, then validate them against the code.",
    explanation: `Architecture docs rot, and the code is the truth. An assistant can help turn code into a first-draft component diagram or data-flow description, which you then correct. The output is a hypothesis about the design, not documentation you can ship unchecked.

Useful inputs: headers (the public surface of each module), the build files (which targets depend on which), and the task or thread setup. Ask for **components**, **responsibilities**, **dependencies** and **data flow between tasks** (queues, shared buffers, events).

${F}
From these headers and the build file, produce:
1. A component list with one-line responsibilities.
2. A dependency list (A depends on B because {{evidence}}).
3. A Mermaid-style text diagram of data flow between tasks.
Cite the file for every edge. Mark unknowns instead of guessing.
${F}

Validate by checking each edge: does module A really include or call B? Compare with include graphs from your build tooling or a dependency tool. Look for what the diagram omits, such as ISR-to-task handoffs and shared state, because those matter most for RTOS bugs.

Require a file citation for every edge. An edge with no citation is a guess and must be checked or removed.

Practice on a public RTOS or library. At work, run it only in your approved environment and keep resulting diagrams in your normal internal docs.`,
    whyItMatters: "A verified architecture sketch shortens design reviews and onboarding. You can time how long a diagram takes versus hand-drawing it.",
    estimatedMinutes: 45,
    exercise: `Pick a small public C++ library or the Zephyr kernel timer subsystem. Provide headers and build files to your approved assistant and request a component and data-flow description with file citations.

Check every edge against the code with grep and the include graph. Fix the diagram and note the edges that were wrong.

Record a productivity experiment: estimated, actual and verification time.

Done when: you have a corrected diagram where every edge has a confirmed file reference.`,
    advancedChallenge: "Generate the diagram twice from different subsets of files and diff the results. Explain each disagreement by consulting the source.",
    resourceIds: ["zephyr-docs", "cmake-docs", "poolside-docs"],
    questions: [
      { type: "mcq", prompt: "What should every edge in a generated diagram have?", options: ["A color", "A file citation", "A version number", "A timestamp"], answer: "A file citation", explanation: "Citations make each claim checkable." },
      { type: "truefalse", prompt: "A generated architecture diagram is documentation you can publish without review.", answer: "false", explanation: "It is a hypothesis about the design until verified against the code." },
      { type: "fill", prompt: "Which RTOS-specific flows are easy to miss: ISR-to-___ handoffs?", answer: "task", explanation: "ISR-to-task handoffs are critical for RTOS correctness and often omitted." },
      { type: "mcq", prompt: "Best inputs for a component diagram?", options: ["Only the README", "Headers and build files", "Only test files", "Commit messages"], answer: "Headers and build files", explanation: "Headers show public surfaces and build files show dependencies." },
    ],
    flashcards: [
      { front: "What is an AI-generated diagram?", back: "A hypothesis about the design that must be validated against code." },
      { front: "Which inputs reveal dependencies?", back: "Headers, includes and build target definitions." },
      { front: "Which flows do people miss?", back: "ISR-to-task handoffs and shared state." },
    ],
  },
  {
    skillId: "ai-ticket-analysis",
    title: "Analyzing Tickets with AI",
    objective: "Turn a ticket into clarifying questions, risks and acceptance criteria using your approved assistant inside the approved environment.",
    explanation: `A ticket is rarely a complete spec. Before coding, extract the **ambiguities**, **risks** and **testable acceptance criteria**. An assistant is good at this because it reads quickly and asks the questions you might skip. It does not know your system, so the questions it raises need your judgment.

Useful output sections:

- **Restatement** of the goal in one sentence (to catch misunderstanding).
- **Open questions** for the author or stakeholders.
- **Risks** (timing, memory, interrupt context, backward compatibility).
- **Acceptance criteria** written as checks you can run.
- **Out of scope**.

${F}
Ticket summary (written by me, no internal names): {{summary}}
Produce: restatement, open questions, risks for a C++ RTOS component, acceptance criteria as testable statements, and what is out of scope.
${F}

**Privacy**: real tickets are internal company documents. Use them only with your employer-approved assistant, in the approved environment, and follow your company policy. Outside it, practice with public issue trackers or invented tickets.

Then verify: send the open questions to a human, and check that every acceptance criterion maps to a concrete test or measurement. Drop any criterion you cannot test.`,
    whyItMatters: "Catching an ambiguity before coding avoids rework later. Count questions found before coding versus surprises found after.",
    estimatedMinutes: 30,
    exercise: `Take a public GitHub issue from Zephyr or FreeRTOS kernel (or invent a ticket). Ask your approved assistant for restatement, open questions, risks and acceptance criteria.

Check each criterion: can you describe a test for it? Rewrite the ones that are not testable. At work, apply the same steps to a real ticket only inside the approved environment.

Record a productivity experiment: estimated time to analyze by hand, actual time, and verification time.

Done when: you have acceptance criteria where each maps to a named test or measurement.`,
    advancedChallenge: "Compare the assistant's questions with what the issue discussion eventually revealed. Score how many real ambiguities it caught and how many were noise.",
    resourceIds: ["poolside-docs", "google-eng-practices"],
    questions: [
      { type: "mcq", prompt: "What makes an acceptance criterion good?", options: ["It is long", "It is testable", "It uses jargon", "It mentions the assistant"], answer: "It is testable", explanation: "Criteria should map to a test or measurement." },
      { type: "truefalse", prompt: "You may paste a real internal ticket into any public AI chat tool.", answer: "false", explanation: "Internal tickets are company documents. Use only the employer-approved environment." },
      { type: "fill", prompt: "Ambiguities from the analysis should be sent to a ___ for answers.", answer: "human|person|stakeholder|author", explanation: "The assistant cannot answer questions about your system or intent." },
      { type: "mcq", prompt: "Which is a typical RTOS risk to list?", options: ["Font size", "Behavior in interrupt context", "Logo color", "Meeting length"], answer: "Behavior in interrupt context", explanation: "Interrupt context, timing and memory are key RTOS risks." },
    ],
    flashcards: [
      { front: "Five parts of ticket analysis?", back: "Restatement, open questions, risks, acceptance criteria, out of scope." },
      { front: "Where can real tickets be analyzed?", back: "Only in your employer-approved assistant and environment." },
      { front: "What to do with open questions?", back: "Ask a human; the assistant cannot answer them." },
    ],
  },
  {
    skillId: "ai-implementation-planning",
    title: "Implementation Planning Before Coding",
    objective: "Produce a step plan, file list and test plan with your assistant before writing any code, and check it against the codebase.",
    explanation: `Jumping straight to code is how you end up with a large unreviewable diff. Ask for a plan first. A good plan lists **ordered steps**, **files to touch**, **interfaces that change**, a **test plan** and **rollback or risk notes**. Each step should be small enough to compile and test on its own.

${F}
Task: {{task}}
Constraints: C++17, no heap after init, existing public API must not break.
Given these files: {{file list}}.
Give: numbered steps (each independently buildable), files touched per step, new or changed interfaces, tests per step, and risks.
Do not write code yet.
${F}

Then review the plan like a design review:

- Does each named file and function actually exist? Check.
- Is the order safe (does step 3 need something from step 5)?
- Are tests defined before the change they cover?
- Is anything missing: error paths, timeouts, ISR safety?

Edit the plan yourself. The assistant drafts, you decide. Then implement step by step, building and testing after each step, and commit in the same small units.

A plan also gives you something to estimate against: compare planned steps with what actually happened to learn where estimates fail.`,
    whyItMatters: "Small, tested steps cut review time and rework. Compare estimated and actual time per task to see where planning pays off.",
    estimatedMinutes: 45,
    exercise: `Choose a small feature in your own side project or a public C++ project (for example adding a timeout parameter to a function). Get a plan from your approved assistant without code. Verify every named file and function exists.

Implement step by step, building and testing after each step. Record a productivity experiment: estimated time, actual time, and verification time.

Done when: each plan step was built and tested separately and you listed where the plan was wrong.`,
    advancedChallenge: "Ask for a second plan using a different decomposition, compare both, and justify your choice in a short written note.",
    resourceIds: ["poolside-docs", "google-eng-practices"],
    questions: [
      { type: "mcq", prompt: "What should each plan step be?", options: ["As large as possible", "Independently buildable and testable", "Written as code only", "Optional"], answer: "Independently buildable and testable", explanation: "Small verified steps keep diffs reviewable." },
      { type: "truefalse", prompt: "A generated plan needs no checking because no code was written.", answer: "false", explanation: "Plans can reference files or functions that do not exist and can order steps unsafely." },
      { type: "fill", prompt: "Ask for the plan before any ___.", answer: "code", explanation: "Planning first keeps you in control of design." },
      { type: "mcq", prompt: "What do you do after the plan is drafted?", options: ["Execute blindly", "Review it like a design and edit", "Delete it", "Ask for more steps forever"], answer: "Review it like a design and edit", explanation: "The assistant drafts and you decide." },
    ],
    flashcards: [
      { front: "What goes in an implementation plan?", back: "Ordered steps, files, interface changes, tests and risks." },
      { front: "Why plan before code?", back: "Avoids large unreviewable diffs and catches design issues early." },
      { front: "First check on a plan?", back: "Confirm every named file and function exists." },
    ],
  },
  {
    skillId: "ai-debugging",
    title: "Debugging with AI",
    objective: "Use an assistant to generate hypotheses and minimal repros, and confirm each hypothesis with evidence from the real system.",
    explanation: `An assistant is a good source of **hypotheses**, not of conclusions. Give it the symptom, the exact error text, the relevant function and what you already ruled out, then ask for a ranked list of possible causes, each with a way to test it.

${F}
Symptom: {{symptom}} (exact output: {{error text}}).
Code: {{function and types}}.
Already ruled out: {{list}}.
Give 5 hypotheses ranked by likelihood. For each: what evidence would confirm or reject it, and the cheapest experiment to run.
${F}

Then run the experiments yourself: add a log, set a watchpoint in gdb, run under a sanitizer, or bisect with git. The assistant can help build a **minimal repro**: strip the failing case down until removing anything makes the bug vanish.

Rules of thumb:

- A fix that "looks plausible" is a hypothesis until a test fails before and passes after.
- Prefer experiments that distinguish between hypotheses.
- If the assistant's theory contradicts the evidence, trust the evidence.
- Write a regression test for the bug.

Do this on work code only in the approved environment, and never include secrets or customer data in the symptom text. Practice on open-source bugs.`,
    whyItMatters: "Hours-to-root-cause is a direct productivity number. Experiment-driven debugging avoids confident wrong fixes that cost more later.",
    estimatedMinutes: 45,
    exercise: `Write a small C++ program with a deliberate bug (an off-by-one, a use-after-free or a data race) in your own side project. Give your approved assistant the symptom only and ask for ranked hypotheses with experiments.

Run the experiments (gdb, ASan or TSan) and decide which hypothesis was true. Add a regression test. Record a productivity experiment: estimated, actual and verification time.

Done when: the bug is fixed, a test fails before the fix and passes after, and you noted which hypotheses were wrong.`,
    advancedChallenge: "Take a real closed bug from a public C++ project, reproduce it from the issue, and use the assistant to build a minimal repro. Compare with the real fix commit.",
    resourceIds: ["gdb-docs", "clang-sanitizers", "poolside-docs"],
    questions: [
      { type: "mcq", prompt: "What is an assistant's best role in debugging?", options: ["Declaring the cause", "Generating testable hypotheses", "Replacing tests", "Hiding errors"], answer: "Generating testable hypotheses", explanation: "Hypotheses are cheap to generate and must be confirmed by experiment." },
      { type: "truefalse", prompt: "If the assistant's theory contradicts your evidence, trust the theory.", answer: "false", explanation: "Evidence from the real system wins." },
      { type: "fill", prompt: "A minimal ___ strips the failing case down to the smallest example.", answer: "repro|reproduction", explanation: "Smaller repros make causes obvious and tests easy." },
      { type: "mcq", prompt: "How do you prove a fix works?", options: ["It looks plausible", "A test fails before and passes after", "The assistant agrees", "The build is green"], answer: "A test fails before and passes after", explanation: "Only a before/after test shows the fix addresses the bug." },
    ],
    flashcards: [
      { front: "What should hypotheses come with?", back: "A cheap experiment that confirms or rejects each." },
      { front: "What is a minimal repro?", back: "The smallest program that still shows the bug." },
      { front: "Which tools confirm memory or race theories?", back: "ASan, UBSan, TSan, Valgrind and gdb." },
    ],
  },
  {
    skillId: "ai-root-cause",
    title: "Root-Cause Analysis with AI",
    objective: "Separate symptom from cause using 5 whys and fault trees, with an assistant as a questioning partner and evidence as the judge.",
    explanation: `Fixing a symptom (adding a null check, increasing a stack size) often hides the real defect. Root-cause analysis keeps asking why until you reach something you can change to prevent the whole class of failure.

**5 whys** example for a watchdog reset: the task missed its deadline, because it blocked on a mutex, because a lower-priority task held it, because priority inheritance was not enabled, because the mutex was created as a binary semaphore. The fix is in the design, not a longer watchdog timeout.

**Fault trees** list possible causes as branches (AND/OR) so you can tick each off with evidence.

${F}
Failure: {{symptom}}. Known facts (verified): {{facts}}.
Build a 5-whys chain and a fault tree. For every node, state the evidence I should collect to confirm it. Mark nodes that are speculation.
${F}

The assistant can propose branches you missed. It cannot confirm any of them. Each "because" needs evidence: a trace, a log line, a register value, a failing test.

Stop when the cause is something you control and a change would prevent recurrence. Then add a regression test or monitor, and write a short note: symptom, cause, evidence, fix, prevention.

Use real incident data only inside the approved environment.`,
    whyItMatters: "Real root-cause fixes reduce repeat incidents. Track recurrence rate and time spent on repeat failures.",
    estimatedMinutes: 45,
    exercise: `Take a public bug with a good write-up (for example a closed priority-inversion or race issue in a public RTOS) or a past bug in your own project. Ask your approved assistant to build a 5-whys chain and a fault tree from the facts only.

For each node, find the evidence in the issue or code. Mark nodes confirmed, rejected or unverified. Record a productivity experiment: estimated, actual and verification time.

Done when: every node is labelled with evidence and you can state the root cause and a prevention step.`,
    advancedChallenge: "Write a postmortem-style note for the bug in under one page, and have the assistant critique it for places where a symptom was mistaken for a cause.",
    resourceIds: ["memfault-interrupt", "freertos-docs", "poolside-docs"],
    questions: [
      { type: "mcq", prompt: "Which is a root-cause fix?", options: ["Doubling the watchdog timeout", "Enabling priority inheritance on the mutex", "Adding a sleep", "Ignoring the reset"], answer: "Enabling priority inheritance on the mutex", explanation: "It removes the cause of the unbounded blocking rather than hiding the symptom." },
      { type: "truefalse", prompt: "A node in a fault tree is confirmed once the assistant agrees with it.", answer: "false", explanation: "Nodes need evidence such as traces, logs or tests." },
      { type: "fill", prompt: "The technique of repeatedly asking why is called the 5 ___.", answer: "whys", explanation: "It drives from symptom to a controllable cause." },
      { type: "mcq", prompt: "When do you stop asking why?", options: ["After exactly five", "When the cause is controllable and a change prevents recurrence", "When tired", "When the assistant stops"], answer: "When the cause is controllable and a change prevents recurrence", explanation: "Five is a guide, not a rule." },
    ],
    flashcards: [
      { front: "Symptom vs cause?", back: "A symptom is what you observe; the cause is what you can change to prevent it." },
      { front: "What does a fault tree show?", back: "Possible causes as AND/OR branches you tick off with evidence." },
      { front: "What closes an RCA?", back: "A fix plus a regression test or monitor to prevent recurrence." },
    ],
  },
  {
    skillId: "ai-test-generation",
    title: "Generating Tests with AI",
    objective: "Use an assistant to propose edge cases and draft tests, then review and mutate them to confirm they actually catch bugs.",
    explanation: `Assistants are good at listing edge cases quickly: empty input, maximum size, wraparound, negative values, concurrent access. They are also good at producing test boilerplate. The danger is tests that pass for the wrong reason: they assert what the code does, not what it should do.

${F}
Here is the function and its documented behavior: {{signature and contract}}.
List edge cases by category (boundary, error, state, concurrency).
Then write {{test framework}} tests for each, with the expected value derived from the contract, not from running the code.
${F}

Review checklist:

- Is each expected value justified by the contract?
- Does each test fail when the behavior is broken? Verify with **mutation**: change a < to <=, remove a check, flip a return, and make sure at least one test fails.
- Are tests deterministic (no sleeps, no timing luck)?
- Do they cover the error paths, not only the happy path?

Run the tests under ASan and UBSan. For property-based ideas, ask for invariants (for example "push then pop returns the same value") and implement them as randomized loops.

Coverage numbers help only if assertions are meaningful. A test with no asserts is worse than none.

Use work code only in the approved environment. Practice on open-source functions.`,
    whyItMatters: "Meaningful tests catch regressions at lower cost. Track bugs caught by generated tests and time saved writing boilerplate.",
    estimatedMinutes: 45,
    exercise: `Pick a small function from fmtlib or your own project with a clear contract. Have your approved assistant list edge cases and draft tests.

Review each expected value against the documentation. Then mutate the function in three ways and confirm tests fail. Run under ASan and UBSan. Record a productivity experiment: estimated, actual and verification time.

Done when: all three mutations are caught and you removed or fixed any test that passed under mutation.`,
    advancedChallenge: "Add a randomized property test for an invariant and run it for a million iterations under sanitizers.",
    resourceIds: ["clang-sanitizers", "cppreference", "poolside-docs"],
    questions: [
      { type: "mcq", prompt: "How do you check a generated test is meaningful?", options: ["It compiles", "Mutate the code and see it fail", "It is long", "It has comments"], answer: "Mutate the code and see it fail", explanation: "A test that survives a bug-introducing mutation is not protecting anything." },
      { type: "truefalse", prompt: "Expected values may be taken from running the current code.", answer: "false", explanation: "That only asserts current behavior, including bugs. Use the contract." },
      { type: "fill", prompt: "Randomized tests check ___ such as push then pop returns the same value.", answer: "invariants|properties", explanation: "Invariants hold across all inputs." },
      { type: "mcq", prompt: "Which should generated tests avoid?", options: ["Boundary cases", "Sleeps for timing luck", "Error paths", "Sanitizer runs"], answer: "Sleeps for timing luck", explanation: "Timing-dependent tests are flaky." },
    ],
    flashcards: [
      { front: "Where do expected values come from?", back: "The documented contract, never from running the code under test." },
      { front: "What is mutation checking?", back: "Deliberately breaking code to confirm the tests fail." },
      { front: "Which categories of edge cases?", back: "Boundary, error, state and concurrency." },
    ],
  },
  {
    skillId: "ai-code-review",
    title: "AI-Assisted Code Review",
    objective: "Use focused review prompts for memory, concurrency and RTOS issues as a second pair of eyes before human review.",
    explanation: `Use the assistant as a pre-review pass on your own diff. It finds some real problems and misses others, so it supplements the human reviewer and never replaces one.

Narrow checklists beat "review this". Run separate passes:

- **Memory and lifetime**: ownership, dangling references, buffer bounds, leaks, use after move.
- **Concurrency**: data races, lock ordering, missing volatile or atomics, shared state between ISR and task.
- **RTOS**: blocking calls in ISR context, priority inversion, stack depth, unbounded waits.
- **API and style**: error handling, const-correctness, naming.

${F}
Review this diff only for {{category}} issues in C++17 on an RTOS.
For each finding: file and line, why it is a problem, a concrete failing scenario, and a suggested fix.
If you are unsure, say so. Do not invent line numbers.
${F}

Triage each finding: reproduce it (test, sanitizer, static analysis) or reject it with a reason. Expect false positives. A finding with no concrete scenario is noise.

Do not let the assistant's "looks good" lower your guard. Also use it to check your own code against the Core Guidelines or your team's checklist.

At work, send diffs only to the approved assistant inside the approved environment. For practice, review open-source pull requests.`,
    whyItMatters: "Catching defects before human review shortens review cycles. Measure defects found pre-review and review rounds per change.",
    estimatedMinutes: 45,
    exercise: `Find a merged public pull request in a C++ or RTOS project that was later fixed for a bug. Give your approved assistant the original diff with a concurrency pass and a memory pass.

Triage every finding: confirm with reasoning, test or sanitizer, or reject. Compare with the actual later fix. Record a productivity experiment: estimated review time, actual, and verification time.

Done when: each finding is labelled confirmed or rejected with a reason and you noted whether the real bug was caught.`,
    advancedChallenge: "Build a review checklist file from your triage results (what it caught, what it missed) and reuse it on your next three pull requests.",
    resourceIds: ["cpp-core-guidelines", "google-eng-practices", "poolside-docs"],
    questions: [
      { type: "mcq", prompt: "Why run separate review passes?", options: ["To use more tokens", "Narrow checklists find more than a generic request", "It is required", "Reviews are shorter"], answer: "Narrow checklists find more than a generic request", explanation: "Focused prompts direct attention to specific bug classes." },
      { type: "truefalse", prompt: "AI review can replace human code review.", answer: "false", explanation: "It misses issues and produces false positives. It is a pre-review aid." },
      { type: "fill", prompt: "A finding without a concrete failing ___ is probably noise.", answer: "scenario|case", explanation: "Concrete scenarios are testable." },
      { type: "mcq", prompt: "A typical RTOS-specific review item?", options: ["Blocking call in ISR context", "Indent width", "Comment spelling", "Branch name"], answer: "Blocking call in ISR context", explanation: "Blocking in an ISR is a classic RTOS defect." },
    ],
    flashcards: [
      { front: "Review passes to run?", back: "Memory and lifetime, concurrency, RTOS, API and style." },
      { front: "How to handle findings?", back: "Reproduce or reject each with a reason." },
      { front: "Who has the final say on a change?", back: "The human reviewer and your own verification." },
    ],
  },
  {
    skillId: "ai-refactoring",
    title: "Safe AI-Assisted Refactoring",
    objective: "Refactor in small steps behind passing tests, using an assistant for mechanical edits and reviewing every diff.",
    explanation: `A refactor changes structure without changing behavior. The only way to know behavior stayed the same is tests. So the rule is: **tests first, then tiny steps**.

Workflow:

1. Make sure characterization tests exist for the code. If not, write them first (the assistant can draft them, you check them).
2. Pick one transformation: extract function, rename, replace raw pointer with a smart pointer or span, split a class.
3. Ask for that single change and nothing else.
4. Build with warnings, run tests and sanitizers, review the diff.
5. Commit. Repeat.

${F}
Refactor only this: {{one transformation}} in {{function}}.
Do not change behavior, public signatures or formatting elsewhere.
Output a unified diff only.
${F}

Review the diff for accidental behavior changes: dropped error handling, changed evaluation order, altered integer types, lost const or volatile, changed inlining that affects timing in an ISR.

On embedded targets also compare binary size and run timing-critical tests, because a behavior-preserving change can still break a deadline.

Large "rewrite it cleaner" requests are the failure mode. If a step breaks tests, revert it and shrink the step.

Use work code only in the approved environment. Practice on a copy of an open-source module.`,
    whyItMatters: "Safe refactors reduce maintenance cost without incidents. Track regressions per refactor and time per step.",
    estimatedMinutes: 60,
    exercise: `Take a messy function in your own side project or a fork of a small public library. Write characterization tests, then do five single-transformation refactors with your approved assistant, running tests and sanitizers after each.

Commit each step. Record a productivity experiment: estimated time by hand, actual time, and verification time.

Done when: all tests pass after every step, the history shows five small commits, and you listed any accidental behavior change caught in review.`,
    advancedChallenge: "Refactor a function used in a timing-critical path and measure code size and execution time before and after.",
    resourceIds: ["cpp-core-guidelines", "clang-sanitizers", "poolside-docs"],
    questions: [
      { type: "mcq", prompt: "What must exist before a refactor?", options: ["A new design doc", "Tests covering current behavior", "A bigger prompt", "A new branch name"], answer: "Tests covering current behavior", explanation: "Tests are the only proof that behavior stayed the same." },
      { type: "truefalse", prompt: "Ask for a full rewrite in one step to save time.", answer: "false", explanation: "Large rewrites hide behavior changes. Use small steps." },
      { type: "fill", prompt: "Tests that capture current behavior before changing it are called ___ tests.", answer: "characterization", explanation: "They pin down behavior so changes can be detected." },
      { type: "mcq", prompt: "A step breaks tests. What now?", options: ["Edit the tests to pass", "Revert and shrink the step", "Keep going", "Disable the tests"], answer: "Revert and shrink the step", explanation: "Smaller steps localize the cause." },
    ],
    flashcards: [
      { front: "Refactor rule?", back: "Tests first, then one small transformation at a time." },
      { front: "What to check in a refactor diff?", back: "Dropped error handling, changed types, lost const or volatile, changed evaluation order." },
      { front: "Extra embedded check?", back: "Binary size and timing, since behavior-preserving changes can break deadlines." },
    ],
  },
  {
    skillId: "ai-documentation",
    title: "Generating Documentation with AI",
    objective: "Draft READMEs, API docs and design notes from code, then correct them against what the code really does.",
    explanation: `Documentation is a good use of an assistant because the source of truth is in front of it. The risk is docs that describe what the code ought to do, or invented features.

Useful targets: README (build, run, test), API comments (parameters, preconditions, thread and ISR safety, error behavior), and design notes (why this design, alternatives, limits).

${F}
From this header and implementation: {{files}}.
Write Doxygen-style comments for each public function: purpose, parameters, return values, error behavior, thread safety, whether callable from an ISR.
Only state what the code shows. Put anything uncertain in a list called "Needs confirmation".
${F}

Verification:

- Follow the README yourself on a clean checkout. Does it build and run?
- Check each documented precondition against the code.
- Check claims about thread or ISR safety yourself, because those are the most dangerous to get wrong.
- Remove marketing language and anything that merely restates the name.

Good docs explain the **why** and the **limits**, which the code cannot show. Add those yourself.

Keep docs next to the code and update them in the same change. For style, the technical writing courses are a good reference.

Use work code only in the approved environment. Practice on your own projects.`,
    whyItMatters: "Current docs reduce questions and onboarding time. Track time to write docs and questions asked afterward.",
    estimatedMinutes: 30,
    exercise: `Choose a small module in your own side project with no docs. Ask your approved assistant for API comments and a README. Follow the README from a clean checkout. Check each documented precondition and thread-safety claim in the code.

Record a productivity experiment: estimated time to write by hand, actual, and verification time.

Done when: the README works from a clean checkout and every thread-safety claim is confirmed or removed.`,
    advancedChallenge: "Write a one-page design note with the assistant that includes alternatives considered and known limits, then have a colleague or your future self find an inaccuracy.",
    resourceIds: ["google-tech-writing", "poolside-docs"],
    questions: [
      { type: "mcq", prompt: "Which doc claim is most dangerous if wrong?", options: ["Author name", "Thread or ISR safety", "File length", "Indentation style"], answer: "Thread or ISR safety", explanation: "Wrong safety claims lead to races and crashes." },
      { type: "truefalse", prompt: "Generated READMEs need no testing.", answer: "false", explanation: "Follow them on a clean checkout to confirm the steps work." },
      { type: "fill", prompt: "Put uncertain claims in a list called Needs ___.", answer: "confirmation|verification", explanation: "It separates verified facts from guesses." },
      { type: "mcq", prompt: "What do good docs add beyond the code?", options: ["The why and the limits", "Longer names", "More comments per line", "Slogans"], answer: "The why and the limits", explanation: "Intent and limits cannot be read from code." },
    ],
    flashcards: [
      { front: "How to verify a README?", back: "Follow it on a clean checkout." },
      { front: "What does API doc need for RTOS code?", back: "Thread safety and whether it is callable from an ISR." },
      { front: "What should you add by hand?", back: "The why, alternatives and limits." },
    ],
  },
  {
    skillId: "ai-log-analysis",
    title: "Log Analysis with AI",
    objective: "Summarize logs, find anomalies and reconstruct timelines safely, using only approved tools for real logs.",
    explanation: `Logs from a long run can be thousands of lines. An assistant can summarize patterns, group repeated messages and help reconstruct a **timeline**: what happened, in what order, across tasks.

**Privacy first**: real device or production logs may contain proprietary names, identifiers, addresses or credentials. Analyze them only inside the employer-approved environment, redact first, and never paste them into public tools. For practice, use public sample logs or ones from your own side projects.

Useful steps:

1. **Redact** sensitive tokens.
2. **Reduce**: filter by time window, level or task before sending.
3. **Ask for structure**: timeline, first error, repeating patterns, anomalies versus baseline.
4. **Verify**: find the cited lines in the original file with grep. Check timestamps and ordering yourself.

${F}
Here is a filtered log excerpt ({{n}} lines, redacted).
Give: a timeline of events by task, the first anomalous event, repeated patterns with counts, and hypotheses with evidence line numbers.
Quote lines exactly. Say if the excerpt is not enough.
${F}

Counts and line numbers from an assistant can be wrong, so recompute them with grep or awk. For large logs, write a small script to extract the numbers and let the assistant explain them.

A hypothesis from logs is still a hypothesis. Confirm with a repro or a trace.`,
    whyItMatters: "Faster log triage shortens time to diagnosis. Measure minutes from first alert to first confirmed hypothesis.",
    estimatedMinutes: 30,
    exercise: `Generate a log from your own side project (a multi-threaded C++ program printing timestamps and task names, with one injected fault). Ask your approved assistant for a timeline and first anomaly.

Verify its quoted lines and counts with grep and awk. At work, apply the same steps to real logs only inside the approved environment after redaction.

Record a productivity experiment: estimated, actual and verification time.

Done when: every line quoted by the assistant was checked against the file and the injected fault was found.`,
    advancedChallenge: "Write a small script that turns a raw log into a compact event table, then have the assistant analyze the table instead of the raw text. Compare accuracy.",
    resourceIds: ["gdb-docs", "poolside-docs"],
    questions: [
      { type: "mcq", prompt: "Before analyzing real device logs you should:", options: ["Paste them anywhere", "Redact and use only the approved environment", "Email them", "Post them publicly"], answer: "Redact and use only the approved environment", explanation: "Logs can hold proprietary or sensitive data." },
      { type: "truefalse", prompt: "Counts reported by the assistant should be recomputed.", answer: "true", explanation: "Counts and line numbers can be wrong. Use grep or awk." },
      { type: "fill", prompt: "Filter by time window or task to ___ the log before analysis.", answer: "reduce|shrink|filter", explanation: "Smaller excerpts are cheaper, safer and more accurate." },
      { type: "mcq", prompt: "A hypothesis from logs is confirmed by:", options: ["The assistant's confidence", "A repro or trace", "A longer log", "A summary"], answer: "A repro or trace", explanation: "Logs suggest causes. A repro or trace confirms." },
    ],
    flashcards: [
      { front: "Four log-analysis steps?", back: "Redact, reduce, ask for structure, verify in the original." },
      { front: "What to recompute yourself?", back: "Counts, line numbers and timestamp order." },
      { front: "Where may real logs be analyzed?", back: "Only in the approved environment, after redaction." },
    ],
  },
  {
    skillId: "ai-build-automation",
    title: "Build and Test Automation with AI",
    objective: "Have your assistant draft build, flash and test scripts, then review and dry-run them before trusting them.",
    explanation: `Build glue is ideal for assistant help: CMake snippets, shell scripts that configure, build, flash and run tests, and CI steps. It is also risky, because scripts can delete files, flash the wrong target or hide failures.

Ask for scripts that are **safe by default**:

${F}
Write a bash script for {{task}}.
Requirements: set -euo pipefail, no rm -rf outside the build directory, print every command before running, a --dry-run flag, exit nonzero on any failure, quote all variables.
Explain each section briefly.
${F}

Review checklist:

- Read every line. What does each command do, and on which paths?
- Run with --dry-run, then in a scratch directory.
- Run **shellcheck** if available.
- Check that failures are not swallowed (pipes, || true).
- Confirm flash commands target the intended board or file.
- Check that no secrets or absolute personal paths are hard-coded.

For CMake, verify the generated flags against the compiler docs and confirm that warnings and sanitizers are on in debug builds.

Never run a script you have not read, and never let it touch hardware or production resources before a dry run.

Use work toolchains only in the approved environment. Practice with an open-source project's build.`,
    whyItMatters: "Reliable one-command builds save minutes on every iteration. Measure the minutes saved per day and failures caught by the script.",
    estimatedMinutes: 45,
    exercise: `In a public C++ project or your side project, ask your approved assistant for a script that configures with CMake, builds with warnings, runs tests and reports results, with a dry-run mode.

Read every line, run shellcheck, run dry-run, then run in a scratch clone. Record a productivity experiment: estimated, actual and verification time.

Done when: the script fails loudly on a deliberately broken test and its dry-run output matches what it later does.`,
    advancedChallenge: "Add a sanitizer build matrix (ASan plus UBSan, TSan) to the script and make it summarize which configuration failed.",
    resourceIds: ["cmake-docs", "poolside-docs"],
    questions: [
      { type: "mcq", prompt: "Which flag set makes a bash script safer?", options: ["set -euo pipefail", "set +e", "set -x only", "none"], answer: "set -euo pipefail", explanation: "It stops on errors, undefined variables and pipe failures." },
      { type: "truefalse", prompt: "Run a generated script before reading it to save time.", answer: "false", explanation: "Scripts can delete files or flash the wrong target. Read first, dry-run next." },
      { type: "fill", prompt: "A ___ flag prints actions without performing them.", answer: "dry-run|dry run", explanation: "Dry runs let you inspect behavior safely." },
      { type: "mcq", prompt: "What to check about flash commands?", options: ["Target board and file are correct", "Color output", "Line count", "Function names"], answer: "Target board and file are correct", explanation: "Flashing the wrong target can brick or corrupt hardware." },
    ],
    flashcards: [
      { front: "Safe script defaults?", back: "set -euo pipefail, quoted variables, dry-run, loud failures." },
      { front: "Tool to lint shell scripts?", back: "shellcheck." },
      { front: "Before running a generated script?", back: "Read every line, then dry-run in a scratch directory." },
    ],
  },
  {
    skillId: "ai-reusable-scripts",
    title: "Turning One-Off Help into Reusable Scripts",
    objective: "Convert a successful assistant interaction into a documented, tested script or tool that others can run without the assistant.",
    explanation: `The best output of an AI session is often not the answer but the tool that makes the answer repeatable: a script that parses a map file, summarizes stack usage, or extracts a register table. Once it exists, it runs in seconds, deterministically, with no assistant in the loop.

Promote a one-off to a tool when you have done it **twice**. Steps:

1. **Generalize**: replace hard-coded paths and values with arguments.
2. **Specify**: write the usage and expected input/output in a header comment.
3. **Test**: add a few fixture inputs with known outputs, including a malformed one.
4. **Harden**: clear error messages, nonzero exit codes, no silent failures.
5. **Document**: a short README with an example.
6. **Review**: read all of it. The script now represents you.

${F}
Turn this working one-off into a CLI tool: {{script}}.
Add argparse-style options, input validation, helpful errors, and a test file with fixtures including malformed input.
Keep dependencies to the standard library.
${F}

Compare the tool's output to the original manual result to confirm they match. Keep tools small and single-purpose.

Mind licensing and policy: scripts you write at work belong in the team repo under normal review. Do not copy proprietary samples into public repos.`,
    whyItMatters: "A reusable tool amortizes effort across every future use. Count uses and minutes saved per use.",
    estimatedMinutes: 45,
    exercise: `Pick a repetitive task from a public project or your side project (for example summarizing sizes from a map file or listing TODOs by file). Get a one-off script from your approved assistant, then harden it into a tool with options, fixtures and a README.

Verify the tool matches the manual result on three inputs. Record a productivity experiment: estimated, actual and verification time.

Done when: the tool has tests including a malformed input case and reproduces your manual result.`,
    advancedChallenge: "Package the tool so a teammate can run it in one command, and gather feedback on what was unclear.",
    resourceIds: ["python-docs", "poolside-docs"],
    questions: [
      { type: "mcq", prompt: "When should a one-off become a tool?", options: ["Never", "After doing it about twice", "Only if long", "Only if AI wrote it"], answer: "After doing it about twice", explanation: "Repeated tasks justify the investment." },
      { type: "truefalse", prompt: "Fixtures should include malformed input.", answer: "true", explanation: "Error handling is part of a reliable tool." },
      { type: "fill", prompt: "Replace hard-coded paths with command-line ___.", answer: "arguments|args|options", explanation: "Parameters make the tool general." },
      { type: "mcq", prompt: "How do you confirm the tool is right?", options: ["It runs", "Matches the known manual result", "Output looks tidy", "It is short"], answer: "Matches the known manual result", explanation: "Compare against a trusted baseline." },
    ],
    flashcards: [
      { front: "Steps to harden a script?", back: "Generalize, specify, test, harden, document, review." },
      { front: "Why a tool beats re-asking the assistant?", back: "Fast, deterministic and usable by others." },
      { front: "Where do work scripts belong?", back: "In the team repo under normal code review." },
    ],
  },
  {
    skillId: "ai-evaluating-code",
    title: "Evaluating AI-Generated Code",
    objective: "Review generated code for correctness, style, performance and hidden assumptions before it enters your codebase.",
    explanation: `Generated code looks confident whether or not it is right. Evaluate it like code from an unknown contributor.

**Correctness**: does it compile with your flags? Do tests pass, including edge cases? Does it handle errors, not just the happy path?

**Hidden assumptions**: typical ones in embedded C++ are heap allocation, exceptions, \`std::string\` or iostream use, recursion, unbounded loops, blocking calls, assuming 32-bit \`int\`, assuming little-endian, and ignoring alignment and volatile.

**Style and fit**: does it match your codebase's naming, error-handling convention and standard version?

**Performance**: worst-case time and stack use matter more than average. Look for hidden allocation and copies.

**Safety**: integer overflow, signed shifts, uninitialized variables, lifetimes.

${F}
Review the code you just wrote against these constraints: {{constraints}}.
List every assumption it makes, every place it can allocate, block or throw, and any undefined behavior risk.
${F}

Asking the assistant to critique its own output finds some issues, but it shares its blind spots. Your checks are the compiler with -Wall -Wextra -Werror, static analysis, sanitizers and tests.

Rule: you own every line you commit. If you cannot explain it, do not merge it.`,
    whyItMatters: "Catching hidden assumptions early avoids field failures. Track defects per generated change and review time.",
    estimatedMinutes: 30,
    exercise: `Ask your approved assistant to write a small embedded-style routine (for example a CRC or a fixed-size queue) for your own project. Evaluate it with the checklist: compile with -Wall -Wextra -Werror, run under sanitizers, list every hidden assumption.

Compare against a known-good implementation from an open-source library. Record a productivity experiment: estimated, actual and verification time.

Done when: you have a written list of assumptions found and every issue is fixed or consciously accepted.`,
    advancedChallenge: "Run a static analyzer (clang-tidy or cppcheck) on the generated code and classify each warning as real, false or style.",
    resourceIds: ["cpp-core-guidelines", "clang-sanitizers", "poolside-docs"],
    questions: [
      { type: "mcq", prompt: "Which is a hidden assumption in embedded code?", options: ["Using heap allocation", "Using const", "Using namespaces", "Using comments"], answer: "Using heap allocation", explanation: "Many embedded systems forbid or restrict dynamic allocation." },
      { type: "truefalse", prompt: "Confident-sounding code is more likely to be correct.", answer: "false", explanation: "Tone is unrelated to correctness." },
      { type: "fill", prompt: "You own every ___ you commit.", answer: "line", explanation: "If you cannot explain it, do not merge it." },
      { type: "mcq", prompt: "Which tool flags undefined behavior at runtime?", options: ["UBSan", "A formatter", "A spell checker", "A linker"], answer: "UBSan", explanation: "UndefinedBehaviorSanitizer instruments code to detect UB." },
    ],
    flashcards: [
      { front: "Evaluation axes?", back: "Correctness, hidden assumptions, style, performance, safety." },
      { front: "Common embedded assumptions to check?", back: "Heap, exceptions, recursion, blocking calls, int width, endianness." },
      { front: "Who owns committed AI code?", back: "You do, every line." },
    ],
  },
  {
    skillId: "ai-hallucinated-apis",
    title: "Preventing Hallucinated APIs",
    objective: "Ground generated code in real headers and docs and use compile-first checks to catch invented functions and wrong signatures.",
    explanation: `A hallucinated API is a function, macro, class or option that looks right but does not exist, or exists with a different signature, in your version. In embedded work this is common because vendor HALs and RTOS ports vary between versions and configurations.

**Ground the assistant**: provide the actual header or doc excerpt and tell it to use only symbols that appear there.

${F}
Use ONLY the functions declared in the header below. If something you need is not declared, say so instead of inventing it.
Header: {{paste public header text}}
Task: {{task}}
${F}

**Compile first**: the compiler is the cheapest hallucination detector. Build immediately and read each "not declared" or "no matching function" error.

**Verify semantics, not just names**: a function can exist but behave differently from what the assistant says (blocking vs non-blocking, ISR-safe vs not, units in ticks vs milliseconds). Read the official docs for each call.

Check versions: an API may exist in a newer kernel or library release than the one you use. Check config macros such as configUSE_* flags in FreeRTOS.

Also watch for invented compiler flags, CMake commands and gdb commands. Run the help output of the tool to confirm.

Do not paste proprietary headers outside the approved environment. Practice with public headers.`,
    whyItMatters: "Each invented API costs debugging time. Track how many generated symbols failed to compile or differed from docs.",
    estimatedMinutes: 30,
    exercise: `Ask your approved assistant (with no headers provided) to write a FreeRTOS or Zephyr snippet that creates a task and a queue. Compile against the public headers and list every error. Then repeat with the real headers provided and the "use only these symbols" rule.

Read the docs to check units and ISR-safety of each call. Record a productivity experiment: estimated, actual and verification time.

Done when: you have error counts for both runs and a doc-verified list of semantics for each API used.`,
    advancedChallenge: "Build a script that extracts all declared function names from a header and flags any symbol in generated code that is absent from it.",
    resourceIds: ["freertos-docs", "zephyr-docs", "cppreference"],
    questions: [
      { type: "mcq", prompt: "Cheapest hallucination detector?", options: ["The compiler", "A meeting", "Another prompt", "Intuition"], answer: "The compiler", explanation: "Undeclared or mismatched symbols fail at compile time." },
      { type: "truefalse", prompt: "If a function name compiles, its behavior must match the assistant's description.", answer: "false", explanation: "Semantics such as blocking, ISR safety and units still need doc checks." },
      { type: "fill", prompt: "Tell the assistant to use ___ symbols from the provided header.", answer: "only", explanation: "Restricting to provided symbols limits invention." },
      { type: "mcq", prompt: "What else can be hallucinated besides functions?", options: ["Compiler flags and CMake commands", "Nothing", "Only comments", "Only variable names"], answer: "Compiler flags and CMake commands", explanation: "Tool options can be invented too. Check the help output." },
    ],
    flashcards: [
      { front: "What is a hallucinated API?", back: "A function or option that looks real but does not exist or differs in your version." },
      { front: "How to ground the assistant?", back: "Provide the real header or doc and restrict it to those symbols." },
      { front: "Beyond names, what to verify?", back: "Semantics: blocking, ISR safety, units and version." },
    ],
  },
  {
    skillId: "ai-verification",
    title: "Verification and Validation Gates",
    objective: "Build a standard gate of tests, static analysis and sanitizers that all AI-assisted changes must pass before review.",
    explanation: `Trust in AI output should come from **gates**, not from impressions. Define a standard sequence every AI-assisted change passes before you ask for human review.

A practical gate list for C++:

1. **Compile** with warnings as errors (-Wall -Wextra -Werror) on every target configuration.
2. **Unit tests**, including edge and error cases, with at least one test that fails without the change.
3. **Sanitizers**: ASan and UBSan on host builds, TSan for threaded code. Valgrind where sanitizers are unavailable.
4. **Static analysis**: clang-tidy or cppcheck, plus any MISRA or coding-standard checker your team uses.
5. **Target checks**: binary size, stack usage, timing on real or simulated hardware.
6. **Human review** of the diff, line by line.

${F}
make verify   # builds, tests, sanitizers, static analysis in one command
${F}

Put the gate in one script or CI job so it is cheap to run and impossible to skip. Record failures: which gate caught which AI mistake. That log tells you where to focus review.

**Validation** asks a different question from verification: not "did we build it right" but "did we build the right thing". Check behavior against the ticket's acceptance criteria.

A green gate is necessary, not sufficient. Read the code anyway.`,
    whyItMatters: "Gates turn AI speed into safe speed. Track defects escaping to review or production, and gate runtime.",
    estimatedMinutes: 60,
    exercise: `In a public project or your side project, create a single verify script that runs compile with -Werror, tests, ASan plus UBSan, and clang-tidy or cppcheck. Then introduce three deliberate AI-style mistakes (an off-by-one, a use-after-free, a data race) and see which gate catches each.

Record a productivity experiment: estimated, actual and verification time.

Done when: each of the three mistakes is caught by at least one gate and you have a table of mistake versus catching gate.`,
    advancedChallenge: "Add the gate to CI and add a size and stack-usage budget check that fails the build when exceeded.",
    resourceIds: ["clang-sanitizers", "valgrind-docs", "cmake-docs"],
    questions: [
      { type: "mcq", prompt: "Which sanitizer is for data races?", options: ["ASan", "TSan", "UBSan only", "MSan only"], answer: "TSan", explanation: "ThreadSanitizer detects data races." },
      { type: "truefalse", prompt: "A green gate means you can skip reading the code.", answer: "false", explanation: "Gates are necessary but not sufficient." },
      { type: "fill", prompt: "Verification asks if we built it right. ___ asks if we built the right thing.", answer: "validation", explanation: "Validation checks against needs and acceptance criteria." },
      { type: "mcq", prompt: "Why put all gates in one script?", options: ["Cheap to run and hard to skip", "Fewer files", "Looks neat", "Required by C++"], answer: "Cheap to run and hard to skip", explanation: "Friction makes people skip checks." },
    ],
    flashcards: [
      { front: "Standard gate order?", back: "Compile with -Werror, tests, sanitizers, static analysis, target checks, human review." },
      { front: "Verification vs validation?", back: "Built it right versus built the right thing." },
      { front: "Why log gate failures?", back: "It shows which AI mistakes occur and where to focus review." },
    ],
  },
  {
    skillId: "ai-workflows",
    title: "Reusable AI Workflows and Team Conventions",
    objective: "Package your best prompts, checklists and verification steps into a repeatable workflow that fits team policy.",
    explanation: `Individual tricks do not scale. A **workflow** packages what works: a prompt template, the inputs it needs, the checks the output must pass, and the place the result is recorded.

A workflow card has:

- **Name and purpose** (for example "Pre-review concurrency pass").
- **Inputs**: what to provide and what must never be included (secrets, customer data, anything outside policy).
- **Prompt template** with {{placeholders}}.
- **Output format** expected.
- **Verification steps**: commands to run and what counts as passing.
- **Known failure modes** you have observed.
- **Owner and date**, so it gets maintained.

${F}
Workflow: ticket to plan
Inputs: ticket summary (no internal names outside approved tool), file list
Prompt: {{template}}
Verify: every named file exists, plan steps each build and test
Failure modes: invents helper functions, skips error paths
${F}

Keep the library small: five workflows you use weekly beat fifty you forget. Review them when tools or models change.

For a team, align with your employer's AI policy: which assistant is approved, which data classes are allowed, and what must be disclosed in pull requests. Share workflows through the normal team docs, and encourage others to add failure modes they discover.

Improve a workflow only from evidence: did the checks catch problems, and did time drop?`,
    whyItMatters: "Shared workflows spread gains beyond one person and reduce variance. Measure adoption and time per task across the team.",
    estimatedMinutes: 45,
    exercise: `Write three workflow cards for tasks you do often (for example debugging hypothesis, pre-review pass, test drafting). Use each on a real or practice task (public code if outside the approved environment) and update the card with the failure modes you saw.

Record a productivity experiment per workflow: estimated, actual and verification time.

Done when: all three cards have inputs, template, verification steps and at least one observed failure mode.`,
    advancedChallenge: "Propose a one-page team convention (approved data classes, verification gate, PR disclosure) and ask a colleague to critique it against your company's policy.",
    resourceIds: ["poolside-docs", "google-eng-practices"],
    questions: [
      { type: "mcq", prompt: "What belongs in a workflow card?", options: ["Inputs, template, verification, failure modes", "Only a prompt", "Only a name", "A joke"], answer: "Inputs, template, verification, failure modes", explanation: "Checks and known failures make it reliable." },
      { type: "truefalse", prompt: "Workflows should list data that must never be included.", answer: "true", explanation: "Explicit privacy limits prevent policy violations." },
      { type: "fill", prompt: "Improve workflows from ___, not hunches.", answer: "evidence|data|measurements", explanation: "Use measured outcomes to decide changes." },
      { type: "mcq", prompt: "Better library size?", options: ["Five used weekly", "Fifty unused", "None", "One per file"], answer: "Five used weekly", explanation: "A small, used library beats a large, forgotten one." },
    ],
    flashcards: [
      { front: "What is a workflow card?", back: "A prompt, its inputs, checks and failure modes packaged for reuse." },
      { front: "Who must the workflow align with?", back: "Your employer's AI policy and approved tools." },
      { front: "When to update a workflow?", back: "When evidence shows a failure mode or a time change." },
    ],
  },
  {
    skillId: "ai-measuring-gains",
    title: "Measuring Productivity Gains Honestly",
    objective: "Run simple experiments that compare baseline, AI-assisted and verification time so claims about gains are honest.",
    explanation: `"AI makes me faster" is a feeling. To know, measure. Keep it light but honest.

For each task record:

- **Estimate** (before starting, how long without AI).
- **Actual time** with AI.
- **Verification time** (reviewing, testing, fixing AI mistakes), counted inside the actual, and reported separately.
- **Quality**: defects found later, review rounds.
- **Task type** (boilerplate, debugging, docs, design).

**Net gain** = baseline estimate minus (actual time including verification). If you skip verification time, the number is fiction.

${F}
Task: {{name}} | Type: {{type}}
Estimate without AI: {{min}}
Actual with AI: {{min}} (verification: {{min}})
Defects later: {{n}} | Review rounds: {{n}}
Notes: {{what helped, what failed}}
${F}

Watch for biases: estimates are noisy, so compare similar tasks and use ranges. Keep a few tasks done **without** AI as a control. Beware of survivorship (only recording wins) and of shifting quality (faster but with more bugs is not a gain).

After 20 tasks, look at gains by type. You will likely find large savings on boilerplate and docs, smaller or negative on subtle concurrency work. Move effort accordingly.

Report results to your team as ranges with caveats.`,
    whyItMatters: "Honest numbers show where AI really helps and justify tooling decisions. They also protect you from overclaiming.",
    estimatedMinutes: 30,
    exercise: `Create a simple log (spreadsheet or the app's experiment feature). Over the next ten tasks, record estimate, actual, verification time, defects later and task type, doing at least two similar tasks without AI as a control. Use public or practice code for anything outside the approved environment.

Done when: you have ten entries and a short summary of net gain by task type, with verification time reported separately.`,
    advancedChallenge: "After twenty tasks, compute a median net gain per task type with a range, and write a half-page honest report including the biases that might affect it.",
    resourceIds: ["poolside-docs", "google-eng-practices"],
    questions: [
      { type: "mcq", prompt: "Net gain should include which time?", options: ["Only generation time", "Verification time as part of actual", "Only meeting time", "None"], answer: "Verification time as part of actual", explanation: "Ignoring verification overstates gains." },
      { type: "truefalse", prompt: "Faster delivery with more later defects is a clear gain.", answer: "false", explanation: "Quality changes can erase the gain." },
      { type: "fill", prompt: "Tasks done without AI serve as a ___.", answer: "control|baseline", explanation: "A control lets you compare fairly." },
      { type: "mcq", prompt: "Which bias hides failures?", options: ["Survivorship (only recording wins)", "Clarity", "Randomization", "Blinding"], answer: "Survivorship (only recording wins)", explanation: "Record every task, not only successes." },
    ],
    flashcards: [
      { front: "Net gain formula?", back: "Baseline estimate minus actual time including verification." },
      { front: "Why keep a control?", back: "To compare AI-assisted work with a non-AI baseline." },
      { front: "How to report results?", back: "As ranges by task type, with caveats and quality data." },
    ],
  },
];
