import type { PromptTemplateSeed } from "./types";

// All templates are meant to run inside the employer-approved assistant only.
// They never ask for credentials or secrets and never ask to move code to another tool.

export const promptTemplates: PromptTemplateSeed[] = [
  {
    slug: "codebase-investigation",
    category: "investigation",
    title: "Codebase investigation",
    template: `I need to understand how {{feature_or_behavior}} works in this codebase.

Starting point: {{file_or_module}}
Target platform and RTOS: {{platform_and_rtos}}

Please:
1. Trace the call path from the entry point (task, ISR, or API) to where the behavior happens. List each hop as file:line.
2. Identify the data structures involved and who owns them (which task or ISR creates, reads, and writes each one).
3. Note any threads, tasks, ISRs, or timers that touch this path and the synchronization used.
4. List what you could not find or verify in the code you can see.

State your assumptions explicitly, and mark anything you are unsure about as UNCERTAIN instead of guessing. Cite file and line for every claim. End with 3 grep or search commands I can run to confirm your trace.`,
    instructions:
      "Run this in the approved assistant with the relevant workspace open, so it reads the real files instead of guessing. Start with a narrow module, not the whole repo. Open the cited lines yourself before relying on the trace.",
    expectedOutput:
      "An ordered call path with file:line references, a table of shared data and its owners, a list of concurrency contexts, an explicit UNCERTAIN list, and a few search commands you can run to verify.",
    pitfalls: [
      "Invented function names or call edges that do not exist; check every file:line reference",
      "Missing indirect calls through function pointers, callbacks, or message queues",
      "Ignoring ISR context, so the trace looks single-threaded when it is not",
      "Tracing the wrong build variant when conditional compilation is involved",
    ],
  },
  {
    slug: "architecture-analysis",
    category: "architecture",
    title: "Architecture analysis",
    template: `Analyze the architecture of {{subsystem}} (entry points in {{file_or_module}}).

Context: {{hardware_and_rtos_context}}
Constraints I care about: {{constraints}}

Produce:
1. A component list with each component's responsibility and its public interface.
2. Dependencies between components, noting any cycles or layering violations.
3. Task and ISR model: which execution contexts exist, their priorities if visible, and how they communicate.
4. Resource ownership: memory (static versus heap), peripherals, and locks.
5. Risks against my constraints (timing, memory, safety, testability), ranked by severity.

State assumptions and flag uncertainty. For each claim give file and line. Do not propose a redesign yet; first describe what exists.`,
    instructions:
      "Use this before changing a subsystem you do not own. Run it in the approved assistant against the actual workspace. Compare the output with any existing design docs and correct the assistant where they disagree.",
    expectedOutput:
      "A structured description with components, interfaces, a dependency list, an execution context map, resource ownership, and ranked risks, each backed by file and line references.",
    pitfalls: [
      "Presenting an idealized layering that the code does not actually follow",
      "Missing priorities or timing facts defined in configuration files or linker scripts",
      "Treating generated or vendor code as part of your design",
      "Confident risk rankings without any measurement behind them",
    ],
  },
  {
    slug: "ticket-planning",
    category: "planning",
    title: "Ticket analysis and implementation plan",
    template: `Here is the ticket text (no customer data, no secrets):
{{ticket_summary}}

Relevant code area: {{file_or_module}}
Constraints: {{constraints}}
Definition of done: {{definition_of_done}}

Please:
1. Restate the requirement in your own words and list ambiguities I should clarify with the ticket author.
2. Identify the files and functions likely to change, with file:line references.
3. Propose a step-by-step implementation plan in small commits, each independently buildable.
4. Describe the tests for each step and the commands to run them.
5. List risks: timing, memory, ABI or protocol compatibility, and backward compatibility.
6. Give a rough effort range and what would make it larger.

State assumptions and mark uncertainty. If something cannot be confirmed from the code, say so rather than inventing it.`,
    instructions:
      "Paste only the ticket text you are allowed to share inside the approved assistant. Review the plan against your own understanding and send the ambiguity list to the ticket author before you start.",
    expectedOutput:
      "A restated requirement, a list of questions, a file-level change list, an ordered plan of small commits with tests and commands, a risk list, and an effort range with the factors that could change it.",
    pitfalls: [
      "Filling in unclear requirements with assumptions instead of listing them as questions",
      "Plans that skip build configuration, linker, or CI changes",
      "Giant steps that cannot be built or tested independently",
      "Underestimating hardware or integration test time",
    ],
  },
  {
    slug: "root-cause-analysis",
    category: "debugging",
    title: "Root-cause analysis",
    template: `I am investigating a defect in {{file_or_module}}.

Symptom: {{symptom}}
How often and under what conditions: {{reproduction_conditions}}
What changed recently: {{recent_changes}}
Evidence I have (log excerpts, register values, or trace, with no secrets): {{evidence}}

Please:
1. List at least 4 candidate root causes, ranked by likelihood, each with the specific evidence for and against it.
2. For each candidate, give the cheapest experiment that would confirm or eliminate it (a log line, an assert, a breakpoint, a test).
3. Point to the code (file:line) where each candidate would manifest.
4. Say which candidates are consistent with the timing and frequency I described.

Do not declare a root cause as fact. State assumptions, and flag what additional data would change your ranking.`,
    instructions:
      "Give the assistant real evidence from your debugging session, not just the symptom. Run the cheapest experiments first and report results back in the same conversation so it can update the ranking.",
    expectedOutput:
      "A ranked hypothesis list with evidence for and against, a concrete experiment per hypothesis, code locations, and a note on what data would change the ranking.",
    pitfalls: [
      "Anchoring on the first plausible cause and ignoring contradicting evidence",
      "Missing causes outside the code you showed: hardware, clocks, power, compiler options",
      "Proposing a fix before the cause is confirmed",
      "Ignoring that intermittent failures often point to races or interrupt timing",
    ],
  },
  {
    slug: "cpp-code-review",
    category: "review",
    title: "C++ code review",
    template: `Review this change as a senior C++ reviewer. Scope: {{file_or_module}}
Language standard and compiler: {{cpp_standard_and_compiler}}
Project rules (for example MISRA subset, no exceptions, no RTTI, no heap after init): {{constraints}}

Check for, in order of importance:
1. Correctness bugs and undefined behavior (lifetime, dangling references, integer overflow, uninitialized data, strict aliasing).
2. Violations of the project rules above.
3. Resource management: RAII, rule of five, ownership clarity.
4. Const-correctness, move semantics, and unnecessary copies.
5. API clarity and testability.
6. Style issues last, and only if they hurt readability.

For each finding give file:line, severity (blocker, should fix, nit), a short reason, and a suggested fix. If you are not sure something is a bug, label it UNSURE and say what I should check. List what you did not review.`,
    instructions:
      "Use it on your own change before requesting human review, inside the approved assistant. Treat output as a checklist to verify, not a verdict. Run the compiler with warnings and static analysis in addition.",
    expectedOutput:
      "A prioritized findings list with file:line, severity, reasoning, and a fix per item, an UNSURE list, and an explicit statement of what was not reviewed.",
    pitfalls: [
      "Flagging style issues as blockers and burying real bugs",
      "Suggesting modern C++ features your toolchain or coding standard does not allow",
      "False positives about undefined behavior that the assistant cannot confirm without the full context",
      "Missing issues that depend on code outside the diff",
    ],
  },
  {
    slug: "rtos-concurrency-review",
    category: "review",
    title: "RTOS concurrency review",
    template: `Review {{file_or_module}} for concurrency problems on {{rtos_name_and_version}} running on {{target_mcu}}.

Execution contexts I know about: {{tasks_isrs_and_priorities}}
Shared resources: {{shared_resources}}

For every piece of shared state, determine:
1. Which tasks and ISRs read or write it, with file:line.
2. What protects it (mutex, critical section, atomic, queue, none).
3. Whether the protection is valid in each context (for example, no blocking mutex calls from an ISR, only the FromISR-style APIs in ISRs).
4. Possible problems: race conditions, priority inversion, deadlock from lock ordering, unbounded blocking, missed notifications, and stack usage in deep call chains.

Rank issues by severity and give a minimal fix for each. State assumptions about priorities and timing, and flag anything that depends on configuration you cannot see (for example tick rate, scheduler settings, or interrupt priorities).`,
    instructions:
      "Provide the real task and ISR list and priorities. Verify the assistant's claims about API behavior against your RTOS documentation, since the details differ between kernels and versions.",
    expectedOutput:
      "A table of shared state versus contexts and protection, then a ranked list of concurrency problems with file:line, an explanation of the interleaving that triggers each, and a minimal fix.",
    pitfalls: [
      "Missing ISR context, so blocking calls inside interrupts go unnoticed",
      "Wrong or invented RTOS API names and semantics for your kernel version",
      "Ignoring interrupt priority masking limits on Cortex-M",
      "Declaring code safe because a mutex exists, without checking every access path",
    ],
  },
  {
    slug: "memory-safety-review",
    category: "review",
    title: "Memory safety review",
    template: `Audit {{file_or_module}} for memory safety issues.

Environment: {{target_and_toolchain}}
Constraints (for example no dynamic allocation after init, fixed stack sizes): {{constraints}}

Look for:
1. Buffer overruns and off-by-one errors, including in parsing of external input.
2. Use after free, double free, dangling pointers or references, and returning addresses of locals.
3. Uninitialized reads and padding or alignment problems in structs sent over a wire or written to flash.
4. Integer overflow or signedness errors that feed into sizes or indexes.
5. Stack usage: large locals, recursion, and deep call chains in tasks with small stacks.
6. Heap use that violates the constraints above.

For each finding give file:line, the exact condition that triggers it, the consequence, and a fix. Then suggest how to catch each class with tooling (AddressSanitizer, UBSan, static analysis, stack watermarks) and give the commands for the host build. Mark uncertain findings clearly.`,
    instructions:
      "Run it on parsers, protocol handlers, and anything that handles external input first. Confirm findings with sanitizers on a host build rather than trusting the assistant alone.",
    expectedOutput:
      "A list of concrete defects with trigger conditions and fixes, a separate list of uncertain findings, and tool commands to confirm each class on a host build.",
    pitfalls: [
      "Reporting theoretical issues that are prevented by checks elsewhere",
      "Suggesting fixes that introduce heap allocation on a no-heap target",
      "Overlooking endianness and packing when structs cross a wire",
      "Treating sanitizer-clean host runs as proof that target behavior is safe",
    ],
  },
  {
    slug: "unit-test-generation",
    category: "testing",
    title: "Unit test generation",
    template: `Write unit tests for {{function_or_class}} in {{file_or_module}}.

Test framework: {{test_framework}}
Build and run command I will use: {{test_command}}
Hardware dependencies to mock or fake: {{hardware_dependencies}}

Please:
1. Read the implementation and list its observable behaviors and edge cases (boundaries, empty or full states, error returns, timeouts, wrap-around).
2. Write tests that follow the existing test style in the repo. Name each test after the behavior it checks.
3. Use fakes or mocks for hardware and RTOS calls; do not require a board.
4. Mark any behavior you could not test without more information, and explain why.
5. Tell me which tests you expect to fail if the code has a bug, so I can check them by mutating the code.

Do not change the production code. State assumptions about expected behavior where the code or comments do not define it.`,
    instructions:
      "Check that tests assert behavior, not just that the code runs. After generating, break the implementation on purpose (mutation) and confirm the right tests fail. Run them with sanitizers.",
    expectedOutput:
      "Compilable tests in the repo's style with clear names, mocks for hardware, a list of untestable items with reasons, and the command to run them.",
    pitfalls: [
      "Tests that merely mirror the implementation and pass even when it is wrong",
      "Assumed expected values for behavior the code does not specify",
      "Calling framework or mock APIs that do not exist in your version",
      "Tests that depend on timing or real hardware and become flaky",
    ],
  },
  {
    slug: "debugging-session",
    category: "debugging",
    title: "Debugging session partner",
    template: `Help me debug a failure in {{file_or_module}} on {{target_and_toolchain}}.

Observed behavior: {{symptom}}
Expected behavior: {{expected_behavior}}
What I already tried and the result: {{attempts}}
Data I can collect (debugger, logic analyzer, trace, logs): {{available_tools}}

Work with me step by step:
1. Restate the problem and list your assumptions.
2. Ask for at most 3 specific observations that would most narrow the problem (for example a register value, a variable at a breakpoint, a timing measurement).
3. For each observation, say what each possible result would imply.
4. Suggest breakpoints, watchpoints, or assertions with exact file:line locations.

Do not guess a fix until we have narrowed the cause. Flag anything you are unsure about.`,
    instructions:
      "Use it as an interactive loop: collect the observations it asks for, paste the results back in, and let it update the plan. Keep the session within the approved assistant and exclude secrets from logs.",
    expectedOutput:
      "A restated problem, a short list of high-value observations with the meaning of each outcome, and specific breakpoint or assertion locations. No premature fix.",
    pitfalls: [
      "Jumping to a fix before the observations narrow the cause",
      "Debugger suggestions that change timing and hide the bug (heisenbugs)",
      "Assuming a variable value without it being measured",
      "Ignoring compiler optimization effects on what you see in the debugger",
    ],
  },
  {
    slug: "safe-refactoring",
    category: "refactoring",
    title: "Safe refactoring plan",
    template: `I want to refactor {{file_or_module}} to achieve: {{refactor_goal}}

Constraints: {{constraints}}
Existing tests and how to run them: {{test_command}}
Public interfaces that must not change: {{stable_interfaces}}

Please:
1. Identify the current structure problems with file:line evidence.
2. Propose a sequence of small refactoring steps. Each step must keep the build green and behavior unchanged.
3. For each step, state how to verify behavior is preserved (which tests, and any characterization tests I should write first).
4. Flag risks to timing, memory use, stack depth, code size, and binary compatibility.
5. Identify what could change behavior subtly (initialization order, inlining, floating-point, volatile or atomic semantics).

Do not rewrite everything at once. State assumptions and mark uncertainty.`,
    instructions:
      "Ask for the plan first and apply one step at a time, running the tests after each. Measure code size and worst-case timing before and after on embedded targets.",
    expectedOutput:
      "A list of problems with evidence, ordered small steps each with a verification method, suggested characterization tests, and a list of subtle behavior risks.",
    pitfalls: [
      "Large rewrites mixed with behavior changes",
      "Refactors that quietly increase stack use, code size, or worst-case latency",
      "Changing volatile, atomic, or initialization semantics unintentionally",
      "No characterization tests before touching untested legacy code",
    ],
  },
  {
    slug: "documentation-writer",
    category: "documentation",
    title: "Documentation from code",
    template: `Write documentation for {{file_or_module}} aimed at {{audience}}.

Document type: {{doc_type}} (for example module README, API reference, or design note)
Existing documentation to stay consistent with: {{existing_docs}}

Include:
1. Purpose and responsibilities in 2 to 3 sentences.
2. Public API with parameters, return values, error handling, and thread or ISR safety for each function.
3. Timing and memory characteristics only where they can be read from the code; otherwise write TODO: measure.
4. A minimal usage example that compiles against the real API.
5. Known limitations and open questions.

Do not describe behavior you cannot confirm from the code. Mark any inference as an assumption and list the questions a maintainer should answer.`,
    instructions:
      "Review the output against the code, and have the module owner confirm the open questions. Keep the docs next to the code and update them in the same pull request as the change.",
    expectedOutput:
      "A document with purpose, API details including concurrency safety, a compiling example, limitations, and a short list of unanswered questions for maintainers.",
    pitfalls: [
      "Claiming thread or ISR safety that the code does not guarantee",
      "Examples that call functions with the wrong signatures",
      "Making up performance numbers instead of marking them as unmeasured",
      "Docs that restate code line by line instead of explaining intent and constraints",
    ],
  },
  {
    slug: "automation-script",
    category: "automation",
    title: "Automation script builder",
    template: `Write a script to automate: {{task_description}}

Language and environment: {{script_language_and_os}}
Inputs: {{inputs}}
Outputs: {{outputs}}
Constraints: no network access, no credentials in the script, no destructive actions without a dry-run flag. {{constraints}}

Please:
1. Describe your approach and assumptions before the code.
2. Provide the script with argument parsing, clear error messages, and a --dry-run option for anything that modifies files.
3. Handle missing files, empty input, and unexpected formats.
4. Show 2 example invocations and the expected output.
5. List how I should test it on sample data before using it on real data.

Do not hardcode paths, tokens, or hostnames. Read configuration from arguments or environment variables.`,
    instructions:
      "Use it for build, log, flash, or test-run chores. Read the script fully before running it. Try the dry run first on a copy of the data, and keep the script in version control with a short README.",
    expectedOutput:
      "A short approach description, a script with argument handling, dry-run support, and error handling, usage examples, and a test plan on sample data.",
    pitfalls: [
      "Scripts that delete or overwrite files without a dry run",
      "Hardcoded paths or embedded credentials",
      "Platform-specific commands that differ between your host and CI",
      "Silent failure on parse errors that produces plausible but wrong output",
    ],
  },
  {
    slug: "learn-unfamiliar-code",
    category: "learning",
    title: "Learning unfamiliar code",
    template: `I am new to {{file_or_module}} and need to become productive in it.

My background: C++ and RTOS work; I do not know {{unfamiliar_topic}}.
My goal: {{learning_goal}}

Please:
1. Explain what this code does at a high level, then walk through the main function or class in order, with file:line references.
2. Define every concept or pattern I need to understand it (for example a specific peripheral, protocol, or design pattern), with a short explanation each.
3. Show how a typical execution flows through it, including any interrupts or callbacks.
4. Give me 5 questions to test my own understanding, with answers hidden until I ask.
5. Suggest one small, safe experiment (a log line or a unit test) that would confirm I understood it.

Separate what is visible in the code from what you are inferring, and flag uncertainty.`,
    instructions:
      "Use it in the approved assistant at work to onboard onto code you are allowed to read. Try to answer the questions yourself before asking for answers, and check key facts against official docs.",
    expectedOutput:
      "A guided walkthrough with file:line references, short definitions of required concepts, an execution flow, self-check questions, and one safe experiment.",
    pitfalls: [
      "Explaining concepts generically instead of how this code actually uses them",
      "Incorrect details about peripherals or protocols; verify against the datasheet or spec",
      "Passive reading without trying the experiment or answering the questions",
      "Presenting inferred intent as established fact",
    ],
  },
  {
    slug: "pull-request-preparation",
    category: "pr",
    title: "Pull request preparation",
    template: `Help me prepare a pull request for my change in {{file_or_module}}.

Purpose of the change: {{change_purpose}}
Ticket or issue reference: {{ticket_id}}
Tests I ran and the commands: {{tests_run}}
Hardware tested on (if any): {{hardware_tested}}

Please:
1. Review the diff for leftover debug code, commented-out code, TODOs without owners, and accidental unrelated changes.
2. Check for missing tests, missing documentation updates, and missing changes to build or configuration files.
3. Write a PR description with: summary, motivation, what changed, how it was tested (with commands), risks, and rollback plan.
4. Suggest how to split the change if it is too large to review well.
5. List questions a reviewer is likely to ask and my best answers.

State assumptions. Do not claim tests passed unless I told you they did.`,
    instructions:
      "Run it on your final diff inside the approved assistant. Edit the description to be accurate and in your own words. Never let the assistant state test results you have not actually run.",
    expectedOutput:
      "A cleanup checklist for the diff, a complete PR description with testing and risk sections, a split suggestion when needed, and anticipated reviewer questions.",
    pitfalls: [
      "Descriptions that claim verification that was never performed",
      "Missing the risk section for timing, memory, or compatibility changes",
      "Overlooking unrelated formatting churn in the diff",
      "Over-long descriptions that hide the key point",
    ],
  },
  {
    slug: "log-triage",
    category: "investigation",
    title: "Log triage",
    template: `Triage the following log excerpt from {{device_or_service}} (firmware version {{firmware_version}}). It has been checked and contains no secrets or customer data:
{{log_excerpt}}

Context: {{context}}

Please:
1. Summarize the timeline of events in order, noting timestamps and gaps.
2. Group repeated messages and identify the first anomaly (not just the loudest one).
3. List hypotheses for the failure, ranked, and which log lines support each.
4. Say what is missing from the log that would help (log level, subsystem, counters).
5. Suggest the next 3 diagnostic steps and any log statements to add.

Quote exact log lines as evidence. Separate observations from inferences and flag uncertainty. If the excerpt is too small to conclude anything, say so.`,
    instructions:
      "Redact anything sensitive before pasting, and only paste into the approved assistant. Start with the earliest anomalous line, not the final crash. Pair it with a script when the logs are too large to paste.",
    expectedOutput:
      "A timeline, grouped messages, a ranked hypothesis list with quoted evidence, gaps in the data, and next diagnostic steps.",
    pitfalls: [
      "Blaming the last error message when the first anomaly came earlier",
      "Inventing meaning for message codes or module names it has no definition for",
      "Ignoring timestamp discontinuities caused by resets or clock changes",
      "Reasoning from an excerpt that was cut at the wrong place",
    ],
  },
  {
    slug: "change-estimate",
    category: "planning",
    title: "Estimating a change",
    template: `Help me estimate this change: {{change_description}}

Area of code: {{file_or_module}}
Constraints: {{constraints}}
My weekly focus time on this: {{hours_per_week}}

Please:
1. Break the work into tasks small enough to estimate (under one day each), including investigation, implementation, tests, review, documentation, and hardware or integration testing.
2. Give an optimistic, likely, and pessimistic estimate per task with the reason for the spread.
3. Identify the top 3 unknowns that could blow up the estimate and a cheap spike to reduce each.
4. Call out dependencies on other teams, hardware availability, or release schedule.
5. Summarize the total as a range, and write one sentence I can use to communicate it with the risks.

State assumptions and flag uncertainty. Base estimates on the code you can read, not on generic averages.`,
    instructions:
      "Treat the result as a draft to adjust with your own experience of the codebase. Share the range and the unknowns with your lead, not a single number.",
    expectedOutput:
      "A task breakdown with three-point estimates, the main unknowns with spikes, dependencies, a total range, and a communication sentence.",
    pitfalls: [
      "Single-point estimates that hide uncertainty",
      "Forgetting test, review, and hardware bring-up time",
      "Generic numbers not grounded in the actual code complexity",
      "Ignoring waiting time for boards, reviews, or other teams",
    ],
  },
  {
    slug: "interrupt-and-timing-analysis",
    category: "review",
    title: "ISR and timing analysis",
    template: `Analyze the interrupt handlers and timing-critical paths in {{file_or_module}} on {{target_mcu}}.

Interrupt sources and priorities: {{interrupt_list}}
Deadlines I must meet: {{deadlines}}
Clock and tick configuration: {{clock_and_tick_config}}

Please:
1. For each ISR, list what it does, which functions it calls, and whether any call can block, allocate, take a lock, or call a non-ISR-safe RTOS API.
2. Estimate worst-case execution paths qualitatively and identify loops or calls with unbounded duration.
3. Identify shared data between ISRs and tasks and whether access is atomic or protected correctly (including volatile versus atomic, and multi-word updates).
4. Check deferred processing: is the ISR short and does it hand work to a task correctly?
5. List what I should measure on hardware (GPIO toggle, cycle counter, trace) to confirm each deadline.

State assumptions and flag uncertainty. Do not give numeric cycle counts unless derived from the code, and say how they were derived.`,
    instructions:
      "Provide the real interrupt priority table. Use the output to decide what to measure, then measure on hardware; do not accept estimated timing as proof.",
    expectedOutput:
      "A per-ISR analysis of calls and hazards, a list of unbounded or risky paths, shared data issues, and a concrete measurement plan for each deadline.",
    pitfalls: [
      "Missing ISR-unsafe calls hidden several layers down",
      "Treating volatile as sufficient for multi-word or read-modify-write data",
      "Invented cycle counts with no basis in the code or the core's documentation",
      "Ignoring nested interrupt behavior and priority masking",
    ],
  },
];
