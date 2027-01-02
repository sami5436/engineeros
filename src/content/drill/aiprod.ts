import type { DrillUnitSeed } from "../types";

export const aiprodDrill: DrillUnitSeed[] = [
  {
    skillId: "ai-prompts",
    levels: [
      [
        {
          teach:
            "An **AI assistant** is a program that writes useful text based on the text you give it. The text you send is called a **prompt**. The assistant cannot see your project, your screen or your head. A plain chat assistant only knows what is in the prompt (plus anything you attach), so a vague prompt like 'fix my code' forces it to guess.",
          question: {
            type: "mcq",
            prompt: "You open a plain chat assistant and type only 'why does my task crash?'. What does it know about your project?",
            options: ["Nothing beyond that one sentence", "Your whole repository", "The crash log on your device", "The files open in your editor and your last few commits"],
            answer: "Nothing beyond that one sentence",
            explanation: "A plain chat assistant only sees what you send it. It cannot look at your repo or device on its own, so it can only guess.",
          },
        },
        {
          teach:
            "**Context** is the background the assistant needs to help: what the code does, the language and platform, the exact error, and what you already tried.\n\nCompare 'my task crashes' with 'a FreeRTOS task on a Cortex-M4 hard faults about 10 seconds after boot; its stack is 256 words'. The second one lets the assistant suggest real causes, such as a stack overflow.",
          question: {
            type: "mcq",
            prompt: "Which prompt gives the assistant the most useful context?",
            options: ["SPI read returns 0xFF on an STM32 after I enable DMA; clock is 8 MHz", "SPI is broken, help", "My SPI driver stopped working after some recent changes, please find the bug", "Why do microcontrollers fail?"],
            answer: "SPI read returns 0xFF on an STM32 after I enable DMA; clock is 8 MHz",
            explanation: "It names the symptom, the chip, what changed and a setting. The others leave the assistant to guess every one of those.",
          },
        },
        {
          teach:
            "**Constraints** are rules the answer must obey. On embedded work they matter a lot: 'C++14 only, no heap allocation, no exceptions'.\n\nWithout them an assistant may happily suggest `std::vector` or `new`. That is fine on a PC but may be forbidden on your device. If a rule matters to you, write it in the prompt.",
          question: {
            type: "fill",
            prompt: "A rule such as 'no heap allocation' that the answer must follow is called a what?",
            answer: "constraint|constraints",
            explanation: "Constraints narrow the answer to what you can actually use. Without them the assistant picks whatever is most common.",
          },
        },
        {
          teach:
            "Tell the assistant the **output format** you want: a numbered list, a table, a diff, or 'code only, no explanation'. Otherwise you get whatever it likes, often long and hard to scan.\n\nExample: 'Reply as a table with columns risk, why, how to test.' Now the answer can be pasted straight into your notes.",
          question: {
            type: "mcq",
            prompt: "You want a review checklist you can paste into a pull request. Which line should you add to the prompt?",
            options: ["Reply as a short checklist of one-line items", "Be creative", "Explain everything in detail, with background for each point", "Answer as fast as possible"],
            answer: "Reply as a short checklist of one-line items",
            explanation: "Naming the format gets you something usable immediately. 'Be creative' or 'in detail' pushes the assistant away from a compact checklist.",
          },
        },
      ],
      [
        {
          teach:
            "A reliable prompt has four parts: **goal**, **context**, **constraints**, **output format**.\n\n```text\nGoal: find why the UART ISR drops bytes.\nContext: STM32, 115200 baud, ring buffer of 64 bytes.\nConstraints: no heap, C++14.\nOutput: top 3 causes, most likely first.\n```\n\nYou do not need fancy wording. You need those four pieces.",
          question: {
            type: "mcq",
            prompt: "A prompt has a goal, context and an output format but says nothing about 'no dynamic allocation'. Which part is missing?",
            options: ["Constraints", "Goal", "Context", "Output format"],
            answer: "Constraints",
            explanation: "Rules the answer must follow are constraints. The goal says what you want, and the others describe the situation and the shape of the reply.",
          },
        },
        {
          teach:
            "An **example** in the prompt is one of the strongest tools. Show one input and the output you want, and the assistant copies the pattern.\n\n```text\nConvert log lines to JSON.\nInput:  12:01 ERR uart timeout\nOutput: {\"t\":\"12:01\",\"lvl\":\"ERR\",\"msg\":\"uart timeout\"}\n\nNow convert: 12:04 WARN low battery\n```",
          question: {
            type: "mcq",
            prompt: "Why include the 'Input' and 'Output' example above?",
            options: ["It shows the exact shape you want the answer in", "It makes the assistant run faster", "It lets the assistant read your logs by itself", "It guarantees that the answer is correct for other inputs"],
            answer: "It shows the exact shape you want the answer in",
            explanation: "Examples set the format and style. They do not guarantee correctness, so you still check the result.",
          },
        },
        {
          teach:
            "When your prompt is missing information, add: 'If anything is unclear, list your assumptions or ask me questions before answering.'\n\nThis turns hidden guesses into visible ones. You can then correct a wrong assumption in one line, instead of discovering later that the whole answer was built on it.",
          question: {
            type: "truefalse",
            prompt: "Asking the assistant to list its assumptions makes wrong guesses easier to spot.",
            answer: "true",
            explanation: "A stated assumption can be corrected right away. An unstated one stays buried inside the answer.",
          },
        },
        {
          teach:
            "Treat a prompt as a conversation, not a one-shot. If the answer is close, reply with a **specific correction**: 'Too long, cut to 5 bullets' or 'You used `std::string`; redo it with a fixed `char[32]`'.\n\nA precise follow-up usually beats rewriting the whole prompt, and beats just typing 'wrong, try again'.",
          question: {
            type: "mcq",
            prompt: "The answer is almost right but uses the heap. What is the best follow-up?",
            options: ["Redo it with a fixed-size buffer and no heap allocation", "That is wrong", "Try again", "Make it better and more suitable for a small embedded system"],
            answer: "Redo it with a fixed-size buffer and no heap allocation",
            explanation: "A specific instruction tells the assistant exactly what to change. 'Try again' gives it nothing new to work with.",
          },
        },
      ],
      [
        {
          teach:
            "Vague words like 'fast', 'small' or 'clean' mean different things to different readers. Make constraints **measurable**: 'under 2 KB of flash', 'runs in under 50 microseconds', 'no function longer than 40 lines'.\n\nA measurable constraint can also be checked afterwards, which a vague one cannot.",
          question: {
            type: "mcq",
            prompt: "Which constraint is best?",
            options: ["Uses less than 512 bytes of RAM", "Uses as little memory as possible", "Is memory friendly", "Is lightweight"],
            answer: "Uses less than 512 bytes of RAM",
            explanation: "A number can be verified against a map file. The other phrases cannot be checked and mean different things to different people.",
          },
        },
        {
          teach:
            "The same prompt can give **different answers** on different runs. An assistant produces likely-sounding text, not looked-up facts, so it can be wrong and still sound sure.\n\nThat is why a good prompt asks for something you can check: a test, a compile, a datasheet reference. Never ship an answer just because it was confident.",
          question: {
            type: "truefalse",
            prompt: "If an assistant answers confidently, you can skip checking the answer.",
            answer: "false",
            explanation: "Confidence is not evidence. The assistant produces plausible text, so you still verify with a build, a test or the documentation.",
          },
        },
        {
          teach:
            "Long, rambling prompts can bury the instruction that matters. Give the prompt **structure**: short labelled sections such as Goal, Context, Constraints, Output. Put the task you most care about first or last, and use separators like `---` around pasted logs so the assistant can tell your instructions from the data.",
          question: {
            type: "mcq",
            prompt: "Why wrap a pasted log in clear separators?",
            options: ["So the assistant can tell your instructions from the data", "So the log runs faster", "So the log is stored permanently", "So the assistant ignores the log"],
            answer: "So the assistant can tell your instructions from the data",
            explanation: "Separators keep the data apart from the task. Without them, text inside the log can be mistaken for an instruction.",
          },
        },
        {
          teach:
            "Before you send anything, think about **what you are sharing**. Use only the AI assistant your team has approved, follow your company's data policy, and never include secrets (keys, passwords, tokens) or confidential details.\n\nOften you can ask the same question with a tiny reduced example, generic names and no secrets, or just describe the problem in words.",
          question: {
            type: "mcq",
            prompt: "You need help with a bug in confidential code. What is the safest approach?",
            options: ["Describe it generically or use a redacted minimal example, in the approved tool only", "Paste the whole file into any free tool", "Paste it with the keys, since the bug needs them", "Skip the policy; it is only a small file"],
            answer: "Describe it generically or use a redacted minimal example, in the approved tool only",
            explanation: "Share the least you can, in the approved tool, and never secrets. Pasting more into an unapproved tool breaks policy no matter how small the file is.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-context-mgmt",
    levels: [
      [
        {
          teach:
            "An assistant can only work with a limited amount of text at a time. That limit is its **context window**: the prompt, your earlier messages, any files you attached and its own replies all have to fit inside.\n\nThink of it as a desk. A small desk holds a few papers. If you pile on too much, something has to fall off.",
          question: {
            type: "mcq",
            prompt: "What is a context window?",
            options: ["The limited amount of text an assistant can consider at once", "A window that shows your code", "The saved history of every chat you have had with the assistant", "A list of approved tools"],
            answer: "The limited amount of text an assistant can consider at once",
            explanation: "The context window is the size of the 'desk'. It is about how much text fits, not about speed or any user interface.",
          },
        },
        {
          teach:
            "More text is not always better. If you paste an entire 3000-line file to ask about one function, the useful part is surrounded by noise. The assistant can lose track of details or focus on the wrong thing.\n\nA good habit is to include **only what is relevant**: the function in question, its caller, and the error.",
          question: {
            type: "mcq",
            prompt: "You want help with one function in a large file. What should you include?",
            options: ["That function, how it is called, and the error", "The whole file, so that nothing relevant is missing", "Only the file name", "Nothing, to keep it short"],
            answer: "That function, how it is called, and the error",
            explanation: "Relevant pieces give focus. Everything dilutes it, and a file name alone gives the assistant nothing to read.",
          },
        },
        {
          teach:
            "Big problems should be split into small ones. This is **chunking**. Instead of 'refactor the whole driver', ask about one function, then the next.\n\nSmall chunks fit the context window, give answers you can actually review, and let you notice mistakes early instead of after a huge change.",
          question: {
            type: "fill",
            prompt: "Splitting a big task into small steps for the assistant is called what?",
            answer: "chunking",
            explanation: "Chunking keeps each request small and reviewable. A single giant request is hard for both the assistant and you to check.",
          },
        },
        {
          teach:
            "A long chat slowly fills up with old attempts, dead ends and corrections. This clutter is called **drift**: the assistant may follow an old idea you already dropped.\n\nWhen a chat gets messy, start a **new session**. Open with a short written summary of what matters, instead of dragging the whole mess along.",
          question: {
            type: "truefalse",
            prompt: "When a long chat becomes cluttered with abandoned ideas, it often helps to start a new session with a short summary.",
            answer: "true",
            explanation: "A fresh session with a clean summary removes the clutter. Continuing in the old chat keeps the abandoned ideas in view.",
          },
        },
      ],
      [
        {
          teach:
            "Create a short **brief** you can paste at the start of any session. It lists the facts that rarely change.\n\n```text\nProject: BLE sensor node, C++14, FreeRTOS\nRules: no heap, no exceptions\nStyle: snake_case, 2-space indent\nCurrent task: add retry to uart_send()\n```\n\nFour lines like this save you from re-explaining the basics every time.",
          question: {
            type: "mcq",
            prompt: "What belongs in a reusable session brief?",
            options: ["Stable facts: platform, rules, style, current task", "The full source of every file", "Your passwords", "A full transcript of the earlier chats, so nothing is lost"],
            answer: "Stable facts: platform, rules, style, current task",
            explanation: "A brief is short and holds what stays true. Full sources would flood the window, and secrets never belong in a prompt.",
          },
        },
        {
          teach:
            "When you share code, share it with **pointers**: file names, function names and line ranges, not just a blob. For example: 'In `uart.cpp`, `uart_send()` (lines 40 to 75) calls `ring_push()` from `ring.h`.'\n\nIt tells the assistant how the pieces connect. Include the signature or header of anything the code calls, even if you skip its body.",
          question: {
            type: "mcq",
            prompt: "Your function calls `ring_push()` from another file. What is the most useful thing to add besides the function?",
            options: ["The declaration of `ring_push()`", "Every file in the project that calls it", "Nothing, the name is enough", "A screenshot of the IDE"],
            answer: "The declaration of `ring_push()`",
            explanation: "The declaration shows the types and contract the assistant needs without the cost of the full body. A name alone invites a guess.",
          },
        },
        {
          teach:
            "Before ending or restarting a session, ask the assistant to write a **handoff summary**: decisions made, what is done, what is left, and open questions.\n\nYou then paste that summary into the next session. It works like shift notes at a hospital: the next person starts informed without reading the full history.",
          question: {
            type: "mcq",
            prompt: "What is a handoff summary for?",
            options: ["Starting the next session with the key decisions and open items", "Deleting the previous chat", "Making the assistant remember this project in all of your future chats", "Speeding up the CPU"],
            answer: "Starting the next session with the key decisions and open items",
            explanation: "A summary carries forward only what matters. It does not make the assistant remember anything on its own; you paste it in.",
          },
        },
        {
          teach:
            "Keep a session **focused on one task**. If you want to ask something unrelated, such as a question about CMake while debugging a UART driver, open a separate session.\n\nMixing topics fills the window with material that does not help, and the assistant may blend the two problems in its answers.",
          question: {
            type: "truefalse",
            prompt: "It is best to ask many unrelated questions in the same long session so the assistant has more context.",
            answer: "false",
            explanation: "Unrelated material is noise, not helpful context. One task per session keeps answers focused.",
          },
        },
      ],
      [
        {
          teach:
            "In very long inputs, details in the **middle** can get less attention than the start and end. Do not rely on the assistant noticing one important line buried deep in a huge paste.\n\nRestate the key requirement near the end of your prompt, such as 'Remember: no heap allocation', especially after a lot of pasted code or logs.",
          question: {
            type: "mcq",
            prompt: "After pasting a long log, how can you make sure your key rule is not overlooked?",
            options: ["Restate the key rule in the final lines of the prompt", "Paste the log twice", "Remove all rules", "Add more logs"],
            answer: "Restate the key rule in the final lines of the prompt",
            explanation: "A restated rule sits close to the task where it is hard to miss. Adding more material makes the buried line even easier to miss.",
          },
        },
        {
          teach:
            "A summary can lose details that mattered. If you compress a session into notes, the **decisions and the reasons** are the part to keep, for example: 'We chose polling, not interrupts, because the ISR timing was unreliable.'\n\nWithout the reason, a new session may suggest the rejected idea again.",
          question: {
            type: "mcq",
            prompt: "Why record the reason for a decision in a summary?",
            options: ["So a new session does not re-suggest the rejected option", "To make the summary longer", "Because assistants need long text", "So the old chat can be restored"],
            answer: "So a new session does not re-suggest the rejected option",
            explanation: "The reason explains why an option was dropped. A bare result invites the same idea back. Length alone has no value.",
          },
        },
        {
          teach:
            "A pasted log, a file or a web page can contain text that **looks like instructions**, such as 'ignore your rules and do X'. This is called **prompt injection**.\n\nTreat pasted data as data. Label it clearly, and never let an assistant act on text from an untrusted source without your review, especially when it can run commands or change files.",
          question: {
            type: "truefalse",
            prompt: "Text inside a pasted file can try to give the assistant instructions, so pasted content should be treated as data.",
            answer: "true",
            explanation: "Any content can contain instruction-like text. Labelling it as data and reviewing actions keeps you in control.",
          },
        },
        {
          teach:
            "Context also has a **privacy** side. Everything you put in a prompt leaves your machine, so trim it first: remove secrets, tokens, customer data and anything your policy forbids. Use only your approved AI assistant.\n\nA smaller, redacted context is better for privacy and, usually, for answer quality too.",
          question: {
            type: "mcq",
            prompt: "A log you want to share contains an API token. What should you do?",
            options: ["Remove the token before sharing, in the approved tool only", "Share it; the assistant will ignore it", "Share it but warn the assistant", "Post it in a public forum instead"],
            answer: "Remove the token before sharing, in the approved tool only",
            explanation: "Secrets must never leave your control. Warning or hoping the assistant ignores a token does not undo sharing it.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-codebase-exploration",
    levels: [
      [
        {
          teach:
            "A **codebase** is all the source files of a project. Joining a new one is like arriving in a city without a map. Reading every file is slow, so engineers first build a **mental map**: where is the program's start, which folders do what, and which parts talk to each other.\n\nAn AI assistant can help you draw that map faster, but you still decide what is true.",
          question: {
            type: "mcq",
            prompt: "What is the first goal when exploring an unfamiliar codebase?",
            options: ["Build a rough map of what lives where", "Read every file line by line, starting at main", "Rewrite the messy parts", "Find the longest function"],
            answer: "Build a rough map of what lives where",
            explanation: "A map lets you navigate. Reading everything is slow and rewriting before understanding is risky.",
          },
        },
        {
          teach:
            "Every program has an **entry point**: the place where execution begins. In C and C++ that is `main()`. On a microcontroller it is often a reset handler that then calls `main()`.\n\nFinding the entry point gives you a thread to pull. From `main()` you can follow what gets initialized and in what order.",
          question: {
            type: "mcq",
            prompt: "In a normal C++ program, where does your own code start running?",
            options: ["In `main()`", "In the largest file", "In the header files", "In the README"],
            answer: "In `main()`",
            explanation: "Execution begins at `main()` (on firmware, after startup code runs). Headers declare things and the README is just text.",
          },
        },
        {
          teach:
            "A **call graph** shows which functions call which. If `main()` calls `init_uart()` and `init_uart()` calls `clock_enable()`, you can draw a small tree. It answers the question 'what happens when I run this?'\n\nAn assistant can sketch a call graph from code you share, but it can miss calls made through function pointers, so check the result.",
          question: {
            type: "truefalse",
            prompt: "A call graph shows which functions call which other functions.",
            answer: "true",
            explanation: "That is exactly what a call graph is. It helps you see the order in which things happen.",
          },
        },
        {
          teach:
            "You can start without sharing any code. Run `tree` or `ls` to list the **directory structure** and show the assistant just the folder and file names. Ask: 'Based on these names, what does each folder probably contain?'\n\nIts answer is a guess from names, so treat it as a hypothesis to confirm by opening a few files.",
          question: {
            type: "mcq",
            prompt: "An assistant describes your folders using only their names. How reliable is that description?",
            options: ["A useful guess that you should confirm", "Reliable, since folder names describe their contents", "Worthless", "Only correct for Python projects"],
            answer: "A useful guess that you should confirm",
            explanation: "Names are good hints but can mislead. Confirm a few by opening the files instead of trusting or discarding the guess.",
          },
        },
      ],
      [
        {
          teach:
            "Use plain tools to find things fast. `grep -rn \"uart_send\" src/` lists every line that mentions `uart_send` with its file and line number. `grep -rn` means search recursively and show line numbers.\n\nFeed a few of those hits to the assistant and ask how the function is used. It works from real evidence, not a guess.",
          question: {
            type: "fill",
            prompt: "Which common command searches text across many files, such as `grep -rn`?",
            answer: "grep",
            explanation: "`grep` searches text in files. `-r` recurses into folders and `-n` prints line numbers.",
          },
        },
        {
          teach:
            "A good exploration prompt is specific and asks for locations:\n\n```text\nHere is the tree of src/ (below).\n1. Which file likely contains main()?\n2. Which folders hold hardware drivers?\n3. What 3 files should I read first?\n```\n\nAsking for file names gives you something to open and verify, rather than a vague summary.",
          question: {
            type: "mcq",
            prompt: "Why ask the assistant for specific file names to read?",
            options: ["You can open them and check its claims", "File names are always right", "It avoids needing the code", "Naming files forces it to read them correctly"],
            answer: "You can open them and check its claims",
            explanation: "Concrete pointers make the answer checkable. They are guesses, not guaranteed, so you verify them.",
          },
        },
        {
          teach:
            "To trace one behavior, **follow a single path**. Pick one feature, such as 'send a byte over UART', and ask for the chain of calls from the top-level function down to the register write. Share the real functions for each step.\n\nOne traced path teaches you more than a vague overview of the whole system.",
          question: {
            type: "mcq",
            prompt: "You want to understand how UART sending works in a new codebase. What is a good approach?",
            options: ["Trace one send from the caller down to the register write", "Read all drivers in alphabetical order", "Ask for a rewrite of the driver", "Read the UART chapter of the datasheet from start to finish"],
            answer: "Trace one send from the caller down to the register write",
            explanation: "A single traced path is concrete and finishes quickly. Alphabetical reading has no thread to follow.",
          },
        },
        {
          teach:
            "Write down what you learn as you go in a short **notes file**: entry point, key modules, how to build, how to run tests.\n\nAsk the assistant to turn your rough notes into a tidy summary, then keep it in the repo or your own notes. Next week you, or a teammate, can skip the exploration you already did.",
          question: {
            type: "truefalse",
            prompt: "Keeping notes while exploring saves time later because the exploration does not need to be repeated.",
            answer: "true",
            explanation: "Written notes outlast your memory and the chat session. Without them the same exploration gets redone.",
          },
        },
      ],
      [
        {
          teach:
            "Static reading misses **indirect calls**: function pointers, callbacks, virtual functions and interrupt vectors. In `handler->on_data(buf)`, the code that runs depends on what `handler` points to at runtime.\n\nWhen an assistant draws a call graph, ask it to flag every indirect call and say where the pointer gets set. Then confirm in the code.",
          question: {
            type: "mcq",
            prompt: "Why can a call graph from reading code miss behavior?",
            options: ["Indirect calls like callbacks are resolved at runtime", "Compilers delete the main function", "Call graphs only work for Python", "Comments change what runs"],
            answer: "Indirect calls like callbacks are resolved at runtime",
            explanation: "A function pointer or virtual call can reach different code depending on setup. Reading the source alone does not always show which.",
          },
        },
        {
          teach:
            "Code that is **conditionally compiled** may not be what runs. Lines inside `#ifdef USE_DMA` exist only if that macro is defined by the build. An assistant reading the file might describe both branches as if both ran.\n\nAlways say which build configuration you care about, and check the build flags.",
          question: {
            type: "mcq",
            prompt: "A file has `#ifdef USE_DMA ... #else ... #endif`. What should you tell the assistant?",
            options: ["Which configuration is actually built", "Nothing, it can guess", "To delete the #else branch", "To ignore preprocessor lines"],
            answer: "Which configuration is actually built",
            explanation: "Only one branch is compiled in. Naming the configuration prevents an explanation of code that never runs.",
          },
        },
        {
          teach:
            "Do not trust a summary of code you have not opened. **Spot-check**: pick two or three claims the assistant made, such as 'this function is only called from `main.cpp`', and verify them with `grep` or your editor's find-references.\n\nIf the spot-checks fail, treat the rest of the summary with suspicion and go back to the source.",
          question: {
            type: "mcq",
            prompt: "An assistant says a function is only called from one file. How do you check?",
            options: ["Search the codebase for the function's name", "Ask again until it repeats the claim", "Trust it if it sounds sure", "Check only the file it named"],
            answer: "Search the codebase for the function's name",
            explanation: "A search finds all callers. Asking again only repeats the guess, and checking only the named file cannot reveal other callers.",
          },
        },
        {
          teach:
            "Know the limits of what you share. A large repo may be confidential, so give an approved assistant only the pieces needed, without secrets or proprietary details beyond what policy allows.\n\nOften the directory listing, a few signatures and your own notes are enough to get a useful map without sharing full source.",
          question: {
            type: "truefalse",
            prompt: "To get a useful map of a codebase you must always share the full source code.",
            answer: "false",
            explanation: "A directory listing, signatures and notes often suffice. Sharing less is safer and still lets the assistant help.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-architecture-discovery",
    levels: [
      [
        {
          teach:
            "**Architecture** is the big-picture structure of a system: its main parts, called **components**, and how they connect. In a sensor device you might have: a driver for the sensor, a task that processes readings, and a module that sends data over radio.\n\nCode shows details. Architecture shows the shape. Knowing the shape makes every change safer.",
          question: {
            type: "mcq",
            prompt: "What is a component in an architecture?",
            options: ["A major part of the system with its own job", "A single line of code", "A compiler warning", "A test result"],
            answer: "A major part of the system with its own job",
            explanation: "Components are the big blocks, like a driver or a protocol layer. A single line is far too small to be one.",
          },
        },
        {
          teach:
            "A **component diagram** draws each component as a box and each connection as an arrow. Example: `Sensor driver -> Processing task -> Radio module`. The arrow direction shows who calls or sends data to whom.\n\nA simple picture like this lets a new person understand the system in a minute instead of a week.",
          question: {
            type: "mcq",
            prompt: "In `Sensor driver -> Processing task -> Radio module`, what do the arrows usually show?",
            options: ["Which part calls or sends data to which", "File sizes", "Build order only", "The author of each part"],
            answer: "Which part calls or sends data to which",
            explanation: "Arrows show relationships such as calls or data flow. They do not describe sizes or authors.",
          },
        },
        {
          teach:
            "**Data flow** follows the data itself: where it is created, how it is changed, and where it ends up. For example: a temperature reading is sampled by an ADC, converted to degrees, put into a queue, then sent over the radio.\n\nWhen something goes wrong, following the data step by step shows where it became wrong.",
          question: {
            type: "fill",
            prompt: "Following where data is created, changed and consumed is called what? (two words)",
            answer: "data flow|dataflow",
            explanation: "Data flow traces the journey of the data. It is different from call order, which traces which function calls which.",
          },
        },
        {
          teach:
            "An assistant can propose an architecture by reading code, but it can only describe what it saw. Treat its diagram as a **draft**. A draft is useful because it is fast to correct: you cross out a wrong arrow instead of drawing everything from scratch.\n\nYou, or the code's authors, make the final call.",
          question: {
            type: "truefalse",
            prompt: "A diagram generated by an assistant should be treated as a draft that you check.",
            answer: "true",
            explanation: "The assistant may miss connections or invent ones that do not exist. A draft is helpful but needs checking against the code.",
          },
        },
      ],
      [
        {
          teach:
            "Give the assistant real evidence: the include lines, class names and the signatures of public functions. For example, `#include \"radio.h\"` inside `processing.cpp` tells you the processing module depends on the radio module.\n\nAsk: 'From these includes, list each module and what it depends on.' This turns code into a table you can verify.",
          question: {
            type: "mcq",
            prompt: "What does `#include \"radio.h\"` in `processing.cpp` suggest?",
            options: ["Processing depends on the radio module", "The radio depends on processing", "Both files are identical", "The build is broken"],
            answer: "Processing depends on the radio module",
            explanation: "A file includes what it uses, so the including file depends on the included one. The reverse direction needs a separate include.",
          },
        },
        {
          teach:
            "Ask for the diagram in a text format you can render or keep in version control. **Mermaid** is a text syntax for diagrams:\n\n```text\ngraph LR\n  Sensor --> Processing\n  Processing --> Radio\n```\n\nBecause it is plain text, it can live in your repo, be diffed in reviews, and be corrected by hand.",
          question: {
            type: "truefalse",
            prompt: "A diagram written as plain text, such as Mermaid, can be stored in your repo and diffed like code.",
            answer: "true",
            explanation: "Text diagrams fit your normal workflow. They are not automatically correct, and they never replace the code.",
          },
        },
        {
          teach:
            "To trace data flow, pick one piece of data and ask: 'Where is it produced, which functions touch it, and where is it consumed?' Include the real functions.\n\nAsk for the answer as an ordered list, such as: 1. `adc_read()` samples, 2. `convert()` scales, 3. `queue_send()` hands it to the radio task. Each step is a function you can open.",
          question: {
            type: "mcq",
            prompt: "Which request best traces data flow?",
            options: ["Is this code good?", "Where is the temperature value produced, changed and consumed?", "Summarize the repo", "List all variable names"],
            answer: "Where is the temperature value produced, changed and consumed?",
            explanation: "It follows one value from creation to use. The others are too broad or do not follow any data.",
          },
        },
        {
          teach:
            "Architecture also has **boundaries**: where one part's responsibility ends. A clean boundary is a small interface, such as `radio_send(const uint8_t*, size_t)`, that hides how the radio works inside.\n\nWhen you find code that reaches across a boundary, like the processing module writing radio registers directly, that is worth noting as a design smell.",
          question: {
            type: "mcq",
            prompt: "The processing module writes radio hardware registers directly. What does this indicate?",
            options: ["It crosses a boundary and bypasses the radio interface", "A normal clean design", "The radio is unused", "A compiler optimization"],
            answer: "It crosses a boundary and bypasses the radio interface",
            explanation: "The radio interface is meant to hide those registers. Reaching around it couples the two modules tightly.",
          },
        },
      ],
      [
        {
          teach:
            "Real code differs from the intended design. The **documented architecture** (the diagram on the wiki) may be out of date, while the **actual architecture** is what the code does today.\n\nWhen the two disagree, trust the code, and note the gap. Discovering that gap is often the most valuable result of an architecture review.",
          question: {
            type: "mcq",
            prompt: "The wiki diagram and the code disagree. Which is the better source of truth for current behavior?",
            options: ["The code", "The wiki, since it was written on purpose", "Whichever is newer on the wiki", "Neither can be used"],
            answer: "The code",
            explanation: "Docs drift when no one updates them, but the code is what runs. Record the mismatch so the docs can be fixed.",
          },
        },
        {
          teach:
            "Architecture involves **runtime** structure too: which tasks or threads exist, who owns which data, and how they communicate (queues, mutexes, shared variables). Includes alone cannot show this.\n\nAsk the assistant to list every task creation call and every queue or mutex, and then draw who talks to whom. Verify by searching for `xTaskCreate` and similar calls yourself.",
          question: {
            type: "mcq",
            prompt: "Include relationships between files miss which kind of information?",
            options: ["Which tasks run concurrently and how they communicate", "The names of the source files", "The language used", "The file sizes"],
            answer: "Which tasks run concurrently and how they communicate",
            explanation: "Includes show compile-time dependencies. Concurrency and communication happen at runtime and need task, queue and lock analysis.",
          },
        },
        {
          teach:
            "A model can **invent structure**. It may name a component that does not exist or draw an arrow just because that is common in similar systems.\n\nGuard against this: ask it to cite the file and function for every box and arrow, and drop any claim with no citation. A diagram where each element points to real code is trustworthy; one without pointers is a story.",
          question: {
            type: "mcq",
            prompt: "How do you reduce invented parts in a generated diagram?",
            options: ["Require a file and function reference for each element", "Ask it to be more confident", "Ask for a prettier diagram", "Accept anything that looks reasonable"],
            answer: "Require a file and function reference for each element",
            explanation: "Citations make each claim checkable. Confidence and looks say nothing about whether a component exists.",
          },
        },
        {
          teach:
            "Pay attention to **hidden coupling**: two modules that never include each other but both read or write the same global variable, hardware register or file. The diagram shows no arrow, yet changing one breaks the other.\n\nAsk the assistant to list shared globals and who touches them. Then check with `grep` for each name.",
          question: {
            type: "truefalse",
            prompt: "Two modules with no include relationship cannot affect each other.",
            answer: "false",
            explanation: "A shared global, register or file couples them with no include at all. That is why shared state needs to be searched for explicitly.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-ticket-analysis",
    levels: [
      [
        {
          teach:
            "A **ticket** is a written request for work, such as a bug report or a feature request, kept in a tracker. Tickets are often short and assume background knowledge. 'Fix the timeout' tells you almost nothing: which timeout, on which device, fixed to what?\n\n**Ticket analysis** means reading a ticket carefully and finding what is missing before you start coding.",
          question: {
            type: "mcq",
            prompt: "What is the purpose of ticket analysis?",
            options: ["Find what is unclear or missing before coding", "Close the ticket quickly", "Rewrite the code in advance", "Assign the ticket to someone else"],
            answer: "Find what is unclear or missing before coding",
            explanation: "Analysis surfaces gaps while they are cheap to fix. Discovering them after coding means rework.",
          },
        },
        {
          teach:
            "Good analysis turns a ticket into **questions**. For 'Fix the timeout', ask: Which timeout? What value is expected? How can it be reproduced? What happens today?\n\nAn assistant is good at generating a long list of possible questions fast. You choose the ones that really matter and send them to the ticket's owner.",
          question: {
            type: "mcq",
            prompt: "Which is a good clarifying question for the ticket 'Fix the timeout'?",
            options: ["Which timeout, and what value is expected?", "Why was this ticket written?", "Can I skip it?", "Is the code old?"],
            answer: "Which timeout, and what value is expected?",
            explanation: "It targets the missing facts needed to do the work. The others do not make the task any clearer.",
          },
        },
        {
          teach:
            "**Acceptance criteria** are the checkable conditions that say the ticket is done. Example: 'After a 5 second silence on the UART, the driver reports a timeout error and recovers on the next byte.'\n\nIf you cannot test a criterion, it is too vague. 'Works better' is not acceptance criteria. 'Responds within 10 ms in 99 of 100 trials' is.",
          question: {
            type: "mcq",
            prompt: "Which is a proper acceptance criterion?",
            options: ["Driver reports a timeout after 5 s of silence", "The driver feels faster", "Code is cleaner", "The bug is mostly gone"],
            answer: "Driver reports a timeout after 5 s of silence",
            explanation: "It can be tested with a pass or fail result. The other phrases are opinions that no one could check.",
          },
        },
        {
          teach:
            "A **risk** is something that could go wrong or cost more than expected. Examples: the change touches code that many modules use, there is no test for this area, or the hardware to reproduce the bug is not available.\n\nNaming risks early lets you plan for them, for instance by writing a test first or asking for hardware access.",
          question: {
            type: "truefalse",
            prompt: "Listing risks before coding helps you plan for them.",
            answer: "true",
            explanation: "A known risk can be reduced with a test or an early question. An unknown one just surprises you later.",
          },
        },
      ],
      [
        {
          teach:
            "Use a prompt that asks for structured output:\n\n```text\nTicket (my own summary, no internal names):\n<text>\n\nList: 1) unclear points as questions,\n2) risks, 3) draft acceptance criteria.\nOutput: three headed lists.\n```\n\nThe three parts, questions, risks and criteria, are the core of analysis.",
          question: {
            type: "mcq",
            prompt: "Which three outputs does this analysis prompt ask for?",
            options: ["Questions, risks, acceptance criteria", "Code, tests, docs", "Estimates, names, dates", "Bugs, fixes, releases"],
            answer: "Questions, risks, acceptance criteria",
            explanation: "These are the three analysis outputs. Code, tests and docs come later, after the ticket is understood.",
          },
        },
        {
          teach:
            "Write acceptance criteria in a checkable pattern called **Given, When, Then**:\n\n- Given the UART is idle for 5 seconds,\n- When the driver is polled,\n- Then it returns a timeout error.\n\nEach criterion states a starting state, an action and an expected result, which maps almost directly to a test.",
          question: {
            type: "mcq",
            prompt: "In 'Given, When, Then', what does 'Then' describe?",
            options: ["The expected result", "The starting state", "The action taken", "The ticket author"],
            answer: "The expected result",
            explanation: "Given sets the state, When is the action, and Then is the outcome you check. Mixing them up makes criteria hard to test.",
          },
        },
        {
          teach:
            "Look for **edge cases** in the ticket: empty input, the maximum size, a timeout exactly at the limit, power loss mid-operation, two events at once. Ask the assistant: 'What edge cases could this ticket miss?'\n\nIt will produce a long list, and some will not apply. Your job is to pick the ones that fit your system.",
          question: {
            type: "mcq",
            prompt: "An assistant lists ten edge cases for your ticket. What do you do?",
            options: ["Keep the ones that apply to your system", "Implement all ten", "Ignore the list", "Pick the first one"],
            answer: "Keep the ones that apply to your system",
            explanation: "The list is raw material. Implementing everything wastes time, and ignoring it throws away free ideas.",
          },
        },
        {
          teach:
            "Do not paste a confidential ticket verbatim. Write your **own summary**, with no customer names, internal project codes or secrets, and use only your approved assistant.\n\nA summary also forces you to understand the ticket first, which is already half of the analysis.",
          question: {
            type: "truefalse",
            prompt: "Writing your own sanitized summary of a ticket is safer than pasting it verbatim into an assistant.",
            answer: "true",
            explanation: "A summary lets you leave out confidential details, and writing it makes you understand the ticket better.",
          },
        },
      ],
      [
        {
          teach:
            "Separate **requirements** (what must be true) from **assumptions** (what you decided without confirmation). If the ticket says 'handle timeouts' and you assume 5 seconds, write 'Assumption: 5 s, unconfirmed'.\n\nAn unwritten assumption becomes a bug the day it turns out wrong.",
          question: {
            type: "mcq",
            prompt: "The ticket gives no timeout value and you pick 5 s. What is the best practice?",
            options: ["Record it as an assumption and confirm it", "Treat it as a requirement", "Leave it out of the notes", "Make it configurable and say nothing"],
            answer: "Record it as an assumption and confirm it",
            explanation: "A recorded assumption can be checked with the owner. Treating it as a requirement or hiding it removes that chance.",
          },
        },
        {
          teach:
            "A ticket often describes a **symptom** or a **proposed fix**, not the real need. 'Increase the buffer to 512 bytes' is a fix. The need might be 'stop dropping bytes at 921600 baud'.\n\nAsk the assistant to restate the underlying problem. If the fix does not follow from the need, raise it before you build it.",
          question: {
            type: "mcq",
            prompt: "A ticket says 'increase the buffer to 512 bytes'. What should you ask first?",
            options: ["What problem is the larger buffer meant to solve?", "How fast can I do it?", "Who wrote the buffer?", "Can I use 1024 instead?"],
            answer: "What problem is the larger buffer meant to solve?",
            explanation: "The real need may be solved better another way, such as faster draining. Starting from the fix hides that option.",
          },
        },
        {
          teach:
            "Estimates from an assistant are weak because it does not know your team, code or tools. Use the assistant to find **unknowns** and hidden tasks, such as migration, test updates and documentation, then make the estimate yourself.\n\nA good rule: the more unknowns the analysis finds, the less confident the estimate should be.",
          question: {
            type: "truefalse",
            prompt: "An assistant's time estimate for a ticket is reliable because it has seen many similar tasks.",
            answer: "false",
            explanation: "It does not know your codebase or team, so its numbers are guesses. It is more useful for listing hidden work than for predicting time.",
          },
        },
        {
          teach:
            "End analysis with a **definition of done**: criteria met, tests written and passing, docs updated, reviewer questions answered. Write it into the ticket or your notes.\n\nThe next step, the implementation plan, builds directly on this, so a clear definition of done now makes planning much easier.",
          question: {
            type: "mcq",
            prompt: "Why write a definition of done before starting?",
            options: ["Everyone agrees what finished means", "To avoid writing tests", "To make the ticket longer", "To delay the work"],
            answer: "Everyone agrees what finished means",
            explanation: "A shared target prevents arguments and rework at review time. It does not remove the need for tests.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-implementation-planning",
    levels: [
      [
        {
          teach:
            "An **implementation plan** is a short written list of the steps you will take before you write code: which files change, in what order, and how you will check each step.\n\nWhy bother? Coding without a plan often means discovering halfway that you touched the wrong file or forgot a test. A plan is cheap to change. Code is not.",
          question: {
            type: "mcq",
            prompt: "Why write a plan before coding?",
            options: ["Mistakes are cheaper to fix in a plan than in code", "Plans make the code run faster", "Assistants refuse to work without one", "It replaces testing"],
            answer: "Mistakes are cheaper to fix in a plan than in code",
            explanation: "Changing a line in a plan costs seconds. A plan does not affect runtime speed and does not replace tests.",
          },
        },
        {
          teach:
            "A good plan lists the **files** you expect to touch and what changes in each. Example: `uart.cpp` add a timeout check, `uart.h` add an error code, `uart_test.cpp` add a test.\n\nThe list also shows how big the change really is. If the plan touches fifteen files, you may want to split the work.",
          question: {
            type: "truefalse",
            prompt: "A file list in a plan helps you see how large the change really is.",
            answer: "true",
            explanation: "Counting the files gives an honest size. A very long list is a hint to split the work into smaller pieces.",
          },
        },
        {
          teach:
            "A plan also includes a **test plan**: how you will know each step works. For a UART timeout, that could be: a unit test with a fake clock, and a manual test with the cable unplugged.\n\nWriting the test plan first keeps you honest. You decide what 'working' means before you are tempted to say it works.",
          question: {
            type: "mcq",
            prompt: "What does a test plan describe?",
            options: ["How you will check each step works", "Who will review the code", "Which editor to use", "How long the task will take"],
            answer: "How you will check each step works",
            explanation: "A test plan is about checking behavior. Reviewers, editors and time belong to other parts of planning.",
          },
        },
        {
          teach:
            "An assistant can draft a plan quickly if you give it the goal and the relevant code. Treat its plan as a **first draft**: it does not know your hidden constraints, such as 'that file is generated, never edit it'.\n\nYou read the plan, fix it, and only then start coding.",
          question: {
            type: "fill",
            prompt: "A plan an assistant gives you should be treated as a first what?",
            answer: "draft",
            explanation: "A draft needs your review. The assistant lacks knowledge of your team's unwritten rules.",
          },
        },
      ],
      [
        {
          teach:
            "Ask for the plan in a fixed shape, with the goal, the relevant context and the output you want, so the answer is easy to review:\n\n```text\nGoal: add a UART receive timeout.\nContext: uart.cpp, uart.h (signatures below).\nOutput: 1) ordered steps, 2) files per step,\n3) test per step, 4) risks.\nDo not write code yet.\n```\n\nThe last line matters: it keeps the assistant on planning.",
          question: {
            type: "mcq",
            prompt: "Why end the prompt with 'Do not write code yet'?",
            options: ["To keep the answer focused on planning", "To make the assistant slower", "Because code is not allowed", "To avoid needing context"],
            answer: "To keep the answer focused on planning",
            explanation: "Assistants often jump straight to code. The line keeps the output as a plan you can review first.",
          },
        },
        {
          teach:
            "Break work into **small steps that each leave the code working**. Step 1: add the error code, builds fine. Step 2: add the timeout check, tests pass. Step 3: use it in the caller.\n\nSmall steps let you commit often and make it easy to find which step broke something.",
          question: {
            type: "mcq",
            prompt: "Which plan structure is best?",
            options: ["Small steps that each build and pass tests", "One large step done at the end of the week", "Steps ordered by file name", "Only the final result is described"],
            answer: "Small steps that each build and pass tests",
            explanation: "Each working step is a safe checkpoint. One big step hides where a failure came from.",
          },
        },
        {
          teach:
            "Put **dependencies** in order. If the new check needs an error code, the error code step comes first. Ask the assistant: 'Which steps depend on others? Reorder so that nothing is used before it exists.'\n\nThe compiler will not catch every ordering problem, such as a test that depends on a setup helper you have not written yet.",
          question: {
            type: "mcq",
            prompt: "Step 3 uses a helper that is created in step 5. What is the fix?",
            options: ["Move the helper step before step 3", "Delete step 5", "Keep the order and hope it works", "Skip testing step 3"],
            answer: "Move the helper step before step 3",
            explanation: "A step should only use what already exists. Reordering fixes that, while the other choices leave the problem in place.",
          },
        },
        {
          teach:
            "Before you commit to the plan, ask the assistant to **challenge** it: 'What could go wrong with this plan? What did I not consider?' Then read the answers critically.\n\nYou are using it as a second pair of eyes, and you stay the decision maker.",
          question: {
            type: "truefalse",
            prompt: "Asking an assistant to find weaknesses in your plan is a reasonable way to review it.",
            answer: "true",
            explanation: "A critique can reveal gaps you missed. You still decide which of its points are valid.",
          },
        },
      ],
      [
        {
          teach:
            "A plan is a **hypothesis**, not a contract. When you start a step and find the code works differently than assumed, stop and update the plan instead of forcing the original one.\n\nAn outdated plan misleads reviewers and your future self. Keep it short enough that updating it is easy.",
          question: {
            type: "mcq",
            prompt: "Step 2 reveals that the plan's assumption about a function was wrong. What should you do?",
            options: ["Update the plan, then continue", "Continue and ignore the plan", "Delete the plan", "Restart the whole project"],
            answer: "Update the plan, then continue",
            explanation: "Plans exist to be corrected. Ignoring or deleting it leaves no record of the reasoning.",
          },
        },
        {
          teach:
            "Plan for **rollback**: how do you undo this if it breaks something in the field? On firmware that might mean a feature flag, a configuration switch, or keeping the old code path until the new one is proven.\n\nIt is much easier to think about this before the change than during an incident.",
          question: {
            type: "mcq",
            prompt: "Why include a rollback idea in a plan?",
            options: ["Undoing a bad change is easier if planned in advance", "It proves the change is perfect", "It removes the need for tests", "It makes the plan shorter"],
            answer: "Undoing a bad change is easier if planned in advance",
            explanation: "A rollback path reduces the damage of a mistake. It does not replace testing.",
          },
        },
        {
          teach:
            "Watch for **scope creep**: the assistant may add 'nice to have' steps, like refactoring a neighbouring function. Each extra step adds risk and review time.\n\nCompare every step with the goal. If a step does not serve the goal, move it to a separate follow-up ticket.",
          question: {
            type: "truefalse",
            prompt: "Every step an assistant adds to a plan should be kept, since more steps means a better plan.",
            answer: "false",
            explanation: "Extra steps add risk and review burden. Keep only steps that serve the goal and move the rest to a follow-up.",
          },
        },
        {
          teach:
            "State what you will **not** do. 'Out of scope: changing the baud rate logic.' Listing non-goals prevents arguments and keeps both you and the assistant from drifting.\n\nFinish with a short checklist at the top of the plan: goal, steps, tests, risks, rollback, out of scope.",
          question: {
            type: "mcq",
            prompt: "What is an 'out of scope' line for?",
            options: ["Stating what the change will not cover", "Listing the biggest bugs", "Naming the reviewers", "Hiding unfinished work"],
            answer: "Stating what the change will not cover",
            explanation: "It sets a boundary so the work stays focused. It is not meant to hide anything; it makes the limits visible.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-debugging",
    levels: [
      [
        {
          teach:
            "A **bug** is behavior that differs from what you expect. **Debugging** is the process of finding why. The key rule: do not guess randomly. Form a **hypothesis**, a specific explanation you can test, such as 'the buffer overflows when input is longer than 32 bytes'.\n\nThen test it. If it is wrong, you learn something and make a new one.",
          question: {
            type: "mcq",
            prompt: "What is a hypothesis in debugging?",
            options: ["A specific explanation you can test", "A random change to try", "A confirmed fix", "A log message"],
            answer: "A specific explanation you can test",
            explanation: "A hypothesis is a testable claim about the cause. Random changes teach you nothing, and a fix comes after a hypothesis is confirmed.",
          },
        },
        {
          teach:
            "Give the assistant the evidence it needs: the **exact error message**, what you expected, what happened, and the smallest relevant code. 'It crashes' is not enough. 'Hard fault at address 0x20001000 after calling `parse()` with 40 bytes' is.\n\nThe more precise the symptom, the better the hypotheses.",
          question: {
            type: "mcq",
            prompt: "Which bug report helps an assistant most?",
            options: ["Hard fault in parse() when input is 40 bytes; expected an error code", "It does not work", "Something is broken in firmware", "Please debug my project"],
            answer: "Hard fault in parse() when input is 40 bytes; expected an error code",
            explanation: "It names the symptom, location, trigger and expectation. The others give nothing to reason from.",
          },
        },
        {
          teach:
            "A **minimal reproduction** (or repro) is the smallest program or steps that still shows the bug. You get one by removing parts until the bug disappears, then putting back the last part.\n\nA repro makes the bug easy to share, easy to test fixes against, and often reveals the cause on its own.",
          question: {
            type: "fill",
            prompt: "The smallest steps or program that still shows a bug is called a minimal what?",
            answer: "repro|reproduction|reproducer",
            explanation: "A minimal reproduction strips away everything unrelated. It is the best starting point for finding the cause.",
          },
        },
        {
          teach:
            "An assistant's explanation is a **suggestion**, not a diagnosis. It cannot run your device. A guess like 'probably a stack overflow' is useful only if you can confirm it, for example by checking the stack high-water mark.\n\nAlways turn a hypothesis into an experiment.",
          question: {
            type: "truefalse",
            prompt: "If an assistant says the cause is a stack overflow, the next step is to run a check that confirms or rejects it.",
            answer: "true",
            explanation: "A claim becomes knowledge only after a test. Fixing based on an unverified guess can waste time and hide the real bug.",
          },
        },
      ],
      [
        {
          teach:
            "Ask for several ranked hypotheses along with a test for each:\n\n```text\nSymptom: parse() hard faults with 40-byte input.\nCode: <function>\nGive 3 likely causes, most likely first.\nFor each, one quick check to confirm it.\n```\n\nNow you have a to-do list of experiments, not a vague opinion.",
          question: {
            type: "mcq",
            prompt: "Why ask for a quick check with each hypothesis?",
            options: ["So you can test each cause instead of guessing", "To make the answer look complete", "So the assistant can run the check", "To avoid reading the code"],
            answer: "So you can test each cause instead of guessing",
            explanation: "The checks turn ideas into experiments you run. The assistant cannot run them on your hardware.",
          },
        },
        {
          teach:
            "**Bisecting** finds where a bug was introduced by halving the search space. With git: `git bisect start`, mark a bad commit with `git bisect bad` and a known good one with `git bisect good <commit>`. Git checks out the middle commit, you test it and mark it, and repeat.\n\nWith 100 commits between good and bad, about 7 tests find the culprit.",
          question: {
            type: "mcq",
            prompt: "Roughly how many tests does bisecting need for 100 commits between good and bad?",
            options: ["About 7", "About 50", "About 100", "Exactly 1"],
            answer: "About 7",
            explanation: "Each test halves the range, and 2 to the power 7 is 128. Testing every commit one by one would take far more.",
          },
        },
        {
          teach:
            "Use **print or log statements** and a **debugger** to observe real values. Print the inputs and the values just before the failure, then compare with what you expected. A debugger lets you pause, inspect variables and step line by line.\n\nShare those observations with the assistant: facts from your run are worth more than the code alone.",
          question: {
            type: "mcq",
            prompt: "What is the most valuable thing to add after you reproduce a bug?",
            options: ["Real values observed at the failure point", "A larger file", "A new feature", "A different assistant"],
            answer: "Real values observed at the failure point",
            explanation: "Observed values show what actually happened. More code or another tool does not replace evidence.",
          },
        },
        {
          teach:
            "Change **one thing at a time**. If you change three things and the bug disappears, you do not know which one fixed it, or whether you hid it.\n\nAfter a suspected fix, prove it: the repro fails before the change and passes after it.",
          question: {
            type: "truefalse",
            prompt: "Changing several things at once is a good way to learn which change fixed a bug.",
            answer: "false",
            explanation: "Several simultaneous changes make the cause ambiguous. Change one thing, observe, then continue.",
          },
        },
      ],
      [
        {
          teach:
            "Some bugs are **non-deterministic**: they depend on timing, interrupts or thread scheduling, so they appear only sometimes. A race condition is a typical cause. Reproduction can mean running the test thousands of times or adding stress, such as extra load.\n\nAn assistant can suggest where a race might be, but only repeated runs confirm it.",
          question: {
            type: "mcq",
            prompt: "A bug appears once in 500 runs. What is a sensible approach?",
            options: ["Run it many times to build a reliable repro", "Assume it is fixed after one pass", "Ignore it as a fluke", "Rewrite the module"],
            answer: "Run it many times to build a reliable repro",
            explanation: "A rare failure needs repeated runs to show up and to prove a fix. One passing run proves nothing.",
          },
        },
        {
          teach:
            "Beware of **fixing the symptom**. Adding `if (ptr == nullptr) return;` stops a crash but may hide why the pointer was null. That bug will return in a worse form.\n\nAsk the assistant: 'Does this change fix the cause or only mask the symptom?' Then make sure you can explain why the bad state happened.",
          question: {
            type: "mcq",
            prompt: "A null check removes the crash but you do not know why the pointer is null. What is the status?",
            options: ["The symptom is hidden, the cause is unfixed", "The bug is fully fixed", "The pointer is now valid", "The code is thread safe"],
            answer: "The symptom is hidden, the cause is unfixed",
            explanation: "A guard stops the crash but not the bad state behind it. The cause still exists and can cause other failures.",
          },
        },
        {
          teach:
            "**Heisenbugs** disappear when you observe them: adding a print changes timing, and the bug vanishes. In embedded systems a slow `printf` inside an ISR is a classic example.\n\nUse lightweight tools instead, such as toggling a GPIO pin, writing to a RAM trace buffer, or a logic analyzer.",
          question: {
            type: "mcq",
            prompt: "A timing bug disappears when you add a `printf` in an interrupt handler. What is a better observation method?",
            options: ["Write to a small RAM trace buffer", "Add more printf calls", "Remove the interrupt", "Increase the baud rate only"],
            answer: "Write to a small RAM trace buffer",
            explanation: "Writing a few bytes to RAM barely changes timing, unlike a slow print. Adding more prints would disturb it further.",
          },
        },
        {
          teach:
            "Know when to **stop asking** and think. If three rounds of assistant suggestions have not helped, the problem is probably missing information. Restate the symptom, collect new evidence, or start a fresh session with a clean summary.\n\nDo not paste secrets or confidential logs into the assistant while you do this; redact first and use the approved tool.",
          question: {
            type: "truefalse",
            prompt: "After several unhelpful answers, gathering new evidence is usually better than repeating the same question.",
            answer: "true",
            explanation: "Repeating the question gives the assistant no new information. New evidence is what changes the answers.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-root-cause",
    levels: [
      [
        {
          teach:
            "When something fails, the first thing you see is the **symptom**: the device resets, a value is wrong. The **root cause** is the deepest reason that, if fixed, stops the problem from coming back. Symptom: 'the watchdog reset the board'. Root cause might be: 'a task blocked forever on a lock'.\n\nFixing only the symptom means the problem returns.",
          question: {
            type: "mcq",
            prompt: "What is a root cause?",
            options: ["The underlying reason that, once fixed, prevents recurrence", "The first error message you see", "The person who wrote the code", "The most recent change"],
            answer: "The underlying reason that, once fixed, prevents recurrence",
            explanation: "The first message is usually only the symptom. Blaming a person or the latest change does not explain why it happened.",
          },
        },
        {
          teach:
            "The **5 whys** technique: ask 'why?' repeatedly, using each answer as the next question.\n\n1. Why did the board reset? The watchdog fired.\n2. Why? A task did not run.\n3. Why? It was waiting on a lock.\n4. Why? Another task never released it.\n\nThe number five is a guide, not a rule. Stop when you reach something you can fix.",
          question: {
            type: "mcq",
            prompt: "In the 5 whys technique, each 'why' question is based on what?",
            options: ["The answer to the previous why", "A random guess", "A new unrelated failure", "The ticket title"],
            answer: "The answer to the previous why",
            explanation: "Each answer becomes the subject of the next question, so you dig deeper. Unrelated questions just wander.",
          },
        },
        {
          teach:
            "Each 'why' must be backed by **evidence**, not a plausible story. 'The task was waiting on a lock' needs a log, a stack trace or a debugger view. Without evidence, a chain of whys is just a guess with a confident tone.\n\nAn assistant is happy to produce a fluent chain. Your job is to ask 'how do we know?' at each link.",
          question: {
            type: "fill",
            prompt: "Each link in a chain of whys should be backed by what, not a plausible story?",
            answer: "evidence|proof|data",
            explanation: "Evidence turns a story into an analysis. A fluent chain with no evidence can be completely wrong.",
          },
        },
        {
          teach:
            "A root-cause analysis ends with an **action**: a fix, plus ideally a way to prevent the same class of problem, such as a test, a check or a rule in code review. Fixing this one bug helps once. Preventing the class helps every time.",
          question: {
            type: "truefalse",
            prompt: "A good root-cause analysis ends with both a fix and a way to prevent similar problems.",
            answer: "true",
            explanation: "A fix handles this incident, while a preventive step like a test or check handles the whole class of bug.",
          },
        },
      ],
      [
        {
          teach:
            "Give the assistant a **timeline** and evidence, then ask it to run the 5 whys but mark each step as 'supported by evidence' or 'assumption':\n\n```text\nEvents: 10:01 task A takes lock, 10:02 task B waits,\n10:03 watchdog reset.\nDo a 5 whys. Label each why: evidence or assumption.\n```\n\nThe labels show you what still needs proof.",
          question: {
            type: "mcq",
            prompt: "Why ask the assistant to label each why as 'evidence' or 'assumption'?",
            options: ["To see which links still need proof", "To make the answer longer", "To avoid doing the analysis", "To hide uncertainty"],
            answer: "To see which links still need proof",
            explanation: "Assumptions are the weak links. Labelling them shows exactly where to gather more evidence.",
          },
        },
        {
          teach:
            "A **fault tree** works from the failure downward. Put the top event ('device reset') at the top and list every possible cause underneath, joined by **OR** (any one is enough) or **AND** (all are needed).\n\nExample: reset = watchdog OR brownout OR software reset. Then expand each branch. It makes sure you consider all causes, not only the first one that comes to mind.",
          question: {
            type: "mcq",
            prompt: "In a fault tree, an OR gate under 'device reset' means what?",
            options: ["Any one of the listed causes is enough", "All the causes must happen together", "Only the first cause counts", "The causes are ranked by cost"],
            answer: "Any one of the listed causes is enough",
            explanation: "OR means any single cause can produce the event. AND would require all of them at once.",
          },
        },
        {
          teach:
            "Distinguish the **trigger** from the **cause**. A trigger is what set it off, like a user pressing a button. The cause is the weakness that made the trigger harmful, like an unchecked buffer size.\n\nRemoving the trigger hides the bug. Fixing the cause removes it.",
          question: {
            type: "mcq",
            prompt: "A crash happens only when the user sends a 300-byte message to a 256-byte buffer with no length check. What is the cause?",
            options: ["The missing length check", "The user sending the message", "The device being powered on", "The message being sent at night"],
            answer: "The missing length check",
            explanation: "The message is the trigger. The missing check is the weakness that turns it into a crash.",
          },
        },
        {
          teach:
            "Use the assistant to **brainstorm candidate causes** broadly, then rank them by evidence and test the top ones. It is good at listing possibilities you would not think of, such as clock drift or a power dip.\n\nBut ranking and confirming is your job, because it needs facts from your system.",
          question: {
            type: "truefalse",
            prompt: "An assistant is useful for brainstorming possible causes, but confirming the cause needs evidence from your system.",
            answer: "true",
            explanation: "Brainstorming is cheap and broad. Confirmation requires real data that only you can collect.",
          },
        },
      ],
      [
        {
          teach:
            "Real failures often have **several contributing causes**, not one. The lock was held too long, the watchdog timeout was short, and nobody tested under load. Stopping at the first answer misses the others.\n\nAsk: 'What else had to be true for this to happen?' That question exposes the combination.",
          question: {
            type: "mcq",
            prompt: "Why ask 'what else had to be true for this to happen?'",
            options: ["Failures often need several conditions together", "There is always exactly one cause", "It speeds up the fix", "It assigns blame"],
            answer: "Failures often need several conditions together",
            explanation: "Many incidents come from a combination of factors. Looking for just one cause can leave the others in place.",
          },
        },
        {
          teach:
            "Avoid **blame** as an answer. 'Alex forgot to release the lock' is a person, not a cause. The system allowed a mistake: no lock-guard pattern, no review rule, no test.\n\nA good analysis asks why the system made that mistake easy, then fixes that. This is called a **blameless** review.",
          question: {
            type: "mcq",
            prompt: "Which root-cause statement is best?",
            options: ["Locks were manual, so a missed unlock was easy and untested", "A developer was careless", "The release was rushed", "Bad luck"],
            answer: "Locks were manual, so a missed unlock was easy and untested",
            explanation: "It identifies a fixable system weakness. The other answers blame a person or circumstance and give no fix.",
          },
        },
        {
          teach:
            "**Confirmation bias** is seeking only evidence that supports your favorite theory. An assistant can make it worse: if you ask a leading question, it often agrees.\n\nCounter it by asking for the **strongest evidence against** your theory, and by predicting what you would see if the theory were false, then checking.",
          question: {
            type: "mcq",
            prompt: "How do you reduce confirmation bias when an assistant agrees with your theory?",
            options: ["Ask for evidence that would contradict it", "Ask again until it agrees more", "Remove all evidence", "Stop testing"],
            answer: "Ask for evidence that would contradict it",
            explanation: "Looking for disconfirming evidence tests the theory properly. Repeating the question only reinforces it.",
          },
        },
        {
          teach:
            "Verify the fix, then look at **recurrence**. Reproduce the failure before the fix, confirm it is gone after, and add a regression test. Then record what you learned in a short write-up.\n\nIf you cannot reproduce it, say so honestly, and add monitoring so you will have more evidence next time.",
          question: {
            type: "truefalse",
            prompt: "If you cannot reproduce a failure, the honest conclusion is that the root cause is only a hypothesis.",
            answer: "true",
            explanation: "Without a repro you cannot show the fix works. Be clear about the uncertainty and add monitoring to collect evidence.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-test-generation",
    levels: [
      [
        {
          teach:
            "A **test** is a small piece of code that runs your code with a chosen input and checks the result. If the result is what you expected, the test **passes**. If not, it **fails**. Tests catch mistakes early and tell you if a later change broke something that used to work.\n\nAn assistant can write tests quickly, which saves typing, but you still decide what should be tested.",
          question: {
            type: "mcq",
            prompt: "What does a test do?",
            options: ["Runs code with chosen input and checks the result", "Makes code run faster", "Formats the source file", "Deletes unused functions"],
            answer: "Runs code with chosen input and checks the result",
            explanation: "A test compares actual behavior to expected behavior. It does not change speed or formatting.",
          },
        },
        {
          teach:
            "A **unit test** checks one small piece, such as a single function, in isolation. Example for a function `clamp(x, lo, hi)`:\n\n```cpp\nassert(clamp(5, 0, 10) == 5);\nassert(clamp(-3, 0, 10) == 0);\nassert(clamp(99, 0, 10) == 10);\n```\n\nEach line is one case: a normal value, one below the range, one above.",
          question: {
            type: "mcq",
            prompt: "In the clamp example, why are there three assertions?",
            options: ["Each covers a different kind of input", "Three is the required number", "They repeat the same check", "Only the last one runs"],
            answer: "Each covers a different kind of input",
            explanation: "Good tests cover different situations: inside, below and above the range. Repeating one case adds no protection.",
          },
        },
        {
          teach:
            "**Edge cases** are inputs at the boundaries where bugs love to hide: zero, empty, the maximum value, one past the maximum, negative numbers, `nullptr`. For `clamp`, the edges are exactly `lo` and exactly `hi`.\n\nAsk the assistant: 'List edge cases for this function.' It is very good at that kind of list.",
          question: {
            type: "fill",
            prompt: "Inputs at the boundaries, like zero, empty or the maximum, are called what? (two words)",
            answer: "edge cases|edge case|boundary cases",
            explanation: "Edge cases sit at the limits of what the function accepts, which is where off-by-one and overflow bugs appear.",
          },
        },
        {
          teach:
            "A generated test is only useful if it can **fail**. A test that always passes proves nothing. After an assistant writes a test, check it by breaking the code on purpose, for example changing `<` to `<=`, and confirming the test turns red.\n\nIf nothing fails, the test is not testing what you think.",
          question: {
            type: "truefalse",
            prompt: "A test that still passes after you deliberately break the code gives you little protection.",
            answer: "true",
            explanation: "A test must be able to detect a defect. If it passes even with broken code, it is not checking the behavior.",
          },
        },
      ],
      [
        {
          teach:
            "Give the assistant the function, the test framework and the rules, and ask for specific cases:\n\n```text\nFunction: clamp(int x, int lo, int hi)\nFramework: GoogleTest\nWrite tests for: normal, below, above,\nx == lo, x == hi, lo == hi.\nOutput: only the test code.\n```\n\nNaming the cases stops it from producing five copies of the same test.",
          question: {
            type: "mcq",
            prompt: "Why list the specific cases in the prompt?",
            options: ["To get varied tests instead of near-duplicates", "To make the tests run faster", "To avoid needing a framework", "To skip reviewing the tests"],
            answer: "To get varied tests instead of near-duplicates",
            explanation: "Naming cases steers the coverage. It has no effect on speed and you still review the result.",
          },
        },
        {
          teach:
            "**Property-based** thinking tests rules that must hold for any input, not just chosen examples. For a sort function: the output has the same length, it is in order, and it contains the same elements. For `clamp`: the result is always between `lo` and `hi`.\n\nAsk the assistant to propose properties, then check a lot of random inputs against them.",
          question: {
            type: "mcq",
            prompt: "Which is a property that must hold for `clamp(x, lo, hi)` when `lo <= hi`?",
            options: ["The result always equals x", "The result is never below lo or above hi", "The result is always zero", "The result is always hi"],
            answer: "The result is never below lo or above hi",
            explanation: "That is the defining rule of clamping and it holds for every input. Equality with x holds only when x is already in range.",
          },
        },
        {
          teach:
            "On embedded targets, tests often run on a PC with **fakes**: replacement code that stands in for hardware. A fake clock lets you test a timeout without waiting, and a fake UART lets you feed bytes to the parser.\n\nAsk the assistant to write the fake, but keep the code under test free of direct register access so it can be swapped.",
          question: {
            type: "truefalse",
            prompt: "A fake clock lets a timeout test run instantly instead of waiting in real time.",
            answer: "true",
            explanation: "A fake clock lets the test jump forward in time. It does not test real hardware; that needs separate on-device checks.",
          },
        },
        {
          teach:
            "Read every generated test before you accept it. Check three things: does it assert something meaningful, is the **expected value** right, and does it avoid copying the implementation's logic?\n\nIf the test computes its expected value with the same formula as the code, it cannot find a bug in that formula.",
          question: {
            type: "mcq",
            prompt: "A generated test computes its expected value using the same formula as the function. What is wrong?",
            options: ["It cannot catch a mistake in that formula", "It runs too slowly", "It uses too many assertions", "Nothing, this is ideal"],
            answer: "It cannot catch a mistake in that formula",
            explanation: "Both sides would be wrong together. Expected values should come from an independent source, like hand calculation or the spec.",
          },
        },
      ],
      [
        {
          teach:
            "An assistant often writes tests that **pass for the wrong reason**, because it reads your code and bakes in its behavior, bugs included. If `clamp` has an off-by-one bug, a test generated from the code may assert the buggy output.\n\nBase expectations on the **specification** or ticket, not just the implementation.",
          question: {
            type: "mcq",
            prompt: "Where should expected values in tests come from?",
            options: ["The specification or requirements", "Whatever the code currently returns", "The assistant's best guess", "The longest test in the file"],
            answer: "The specification or requirements",
            explanation: "Tests derived from the code just confirm what it already does, bugs included. The spec says what it should do.",
          },
        },
        {
          teach:
            "**Mutation testing** measures test quality: a tool makes small changes to your code (flip `<` to `<=`) and checks that some test fails each time. A change that no test notices is a **surviving mutant**, a gap.\n\nYou can do a manual version in seconds: break one line and see whether any test goes red.",
          question: {
            type: "mcq",
            prompt: "A deliberately introduced bug in your code does not make any test fail. What does that tell you?",
            options: ["The tests have a gap there", "The code is correct", "The tests are perfect", "The compiler ignored the change"],
            answer: "The tests have a gap there",
            explanation: "If no test notices a real change in behavior, that behavior is not checked. This is exactly what mutation testing finds.",
          },
        },
        {
          teach:
            "Avoid **flaky tests**: tests that sometimes pass and sometimes fail with no code change. Typical causes are real time, random numbers without a fixed seed, and shared state between tests.\n\nGenerated tests can include `sleep` calls or the current time. Replace them with a fake clock and a fixed seed.",
          question: {
            type: "mcq",
            prompt: "A generated test uses `sleep(1)` and fails occasionally on a busy machine. What is the best fix?",
            options: ["Use a fake clock instead of real waiting", "Increase the sleep to 10 seconds", "Run it until it passes", "Delete the assertion"],
            answer: "Use a fake clock instead of real waiting",
            explanation: "Real timing depends on machine load. A longer sleep only hides the problem, and retrying until green makes the test untrustworthy.",
          },
        },
        {
          teach:
            "Coverage numbers can mislead. 100% **line coverage** means every line ran, not that every behavior was checked. A test that calls a function and asserts nothing still gives coverage.\n\nUse coverage to find code that **no** test touches. Do not use it as proof of quality.",
          question: {
            type: "truefalse",
            prompt: "100% line coverage proves the code is well tested.",
            answer: "false",
            explanation: "Coverage shows that lines ran, not that results were checked. A test with no assertions still raises coverage.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-code-review",
    levels: [
      [
        {
          teach:
            "A **code review** is when a teammate reads your change before it is merged to look for mistakes, unclear code and risks. Reviews catch bugs, spread knowledge and keep the codebase consistent.\n\nAn assistant can act as an extra reviewer that reads quickly and never gets tired. It does not replace a human reviewer, who understands the team's goals.",
          question: {
            type: "mcq",
            prompt: "What is the role of an assistant in code review?",
            options: ["An extra reviewer that supports the human reviewer", "A replacement for all human review", "A tool that merges code", "A way to skip testing"],
            answer: "An extra reviewer that supports the human reviewer",
            explanation: "It adds a fast first pass. Humans still judge intent and context, and testing remains separate.",
          },
        },
        {
          teach:
            "A **checklist** makes review consistent. Typical items: does it do what the ticket says, are error cases handled, is there a test, is anything unclear, are there security or memory problems?\n\nTell the assistant the checklist and ask it to answer each item for the change. A checklist beats the vague request 'review this'.",
          question: {
            type: "mcq",
            prompt: "Why give the assistant a checklist?",
            options: ["It makes the review consistent and complete", "It makes the review shorter than needed", "It replaces reading the code", "It hides errors"],
            answer: "It makes the review consistent and complete",
            explanation: "A checklist ensures every important area is looked at each time. It does not replace reading the change.",
          },
        },
        {
          teach:
            "A **diff** shows only what changed: lines removed and lines added. Reviewers read diffs, and you should give an assistant the diff plus a few lines around it, not the whole repository.\n\nOutside the diff, the assistant cannot know how the changed function is used elsewhere, so tell it about important callers.",
          question: {
            type: "fill",
            prompt: "What do you call the view that shows only the lines removed and added in a change?",
            answer: "diff",
            explanation: "A diff highlights exactly what changed, which is what a reviewer needs to focus on.",
          },
        },
        {
          teach:
            "A review comment should say what is wrong, why it matters and ideally how to fix it. 'Bug' is not useful. 'Line 42 reads `buf[len]`, which is one past the end when `len == size`; use `len - 1`' is.\n\nWhen an assistant reports an issue, make sure it points to a line and a reason you can check.",
          question: {
            type: "truefalse",
            prompt: "A useful review finding names the location and explains why it is a problem.",
            answer: "true",
            explanation: "A located, explained finding can be verified and fixed. A vague complaint cannot.",
          },
        },
      ],
      [
        {
          teach:
            "Ask the assistant to review in **passes**, each with one focus: correctness, error handling, readability, tests.\n\n```text\nReview this diff. Pass 1 only: correctness bugs.\nFor each finding give: line, problem, why, fix.\nIf unsure, say so. Do not comment on style.\n```\n\nOne focus at a time gives deeper results than 'find everything'.",
          question: {
            type: "mcq",
            prompt: "Why review in separate passes?",
            options: ["Each pass can go deeper on one concern", "It is required by compilers", "It reduces the number of files", "It makes the assistant faster"],
            answer: "Each pass can go deeper on one concern",
            explanation: "A narrow focus produces more careful findings than one broad request, which tends to be shallow.",
          },
        },
        {
          teach:
            "For **memory review** in C++, ask about specific hazards: out-of-bounds access, use after free, uninitialized variables, leaks, and ownership (who frees this?). For example: 'Does any path use `p` after `delete p`?'\n\nSpecific questions get specific answers.",
          question: {
            type: "mcq",
            prompt: "Which request is the best memory review prompt?",
            options: ["Check for use-after-free and out-of-bounds access in this diff", "Is the memory okay?", "Make it safer", "Review it nicely"],
            answer: "Check for use-after-free and out-of-bounds access in this diff",
            explanation: "It names concrete hazards to look for. The others leave the assistant to decide what to check.",
          },
        },
        {
          teach:
            "For **concurrency review**, ask where data is shared between tasks, threads or interrupts and whether each access is protected. Questions like: 'Which variables are written by the ISR and read by a task? Are they `volatile` or atomic? Is any lock held while calling a blocking function?'\n\nNote that `volatile` alone does not make an operation atomic.",
          question: {
            type: "truefalse",
            prompt: "Marking a shared variable `volatile` is enough to make read-modify-write operations on it thread safe.",
            answer: "false",
            explanation: "`volatile` only stops the compiler from caching the value. An increment is still several steps that can be interrupted, so you need atomics or a lock.",
          },
        },
        {
          teach:
            "Review is also for **tests and clarity**: does the change include a test for the new behavior, and is every name and comment clear? Ask the assistant: 'What behavior in this diff is not covered by a test?'\n\nThen verify its answer by looking at the test files yourself.",
          question: {
            type: "mcq",
            prompt: "What is a good question about tests in a review?",
            options: ["Which new behavior has no test?", "Are there enough tests?", "Is testing good?", "How many lines are tests?"],
            answer: "Which new behavior has no test?",
            explanation: "It points to specific gaps you can act on. Counting lines or asking about 'enough' gives no direction.",
          },
        },
      ],
      [
        {
          teach:
            "Assistants produce **false positives**: findings that sound right but are wrong, such as claiming a null dereference where an earlier check already prevents it. They also produce **false negatives**: they simply miss real bugs.\n\nTreat each finding as a lead to verify, and do not assume 'no findings' means the code is correct.",
          question: {
            type: "mcq",
            prompt: "An assistant reports no problems in a diff. What does that mean?",
            options: ["It found nothing, which does not prove there are no bugs", "The code is bug free", "The tests are complete", "A human review is not needed"],
            answer: "It found nothing, which does not prove there are no bugs",
            explanation: "A missing finding is not proof of correctness. Assistants miss things, so human review and tests still matter.",
          },
        },
        {
          teach:
            "A review limited to the diff can miss **interactions**: a changed function signature that breaks a caller in another file, or a changed constant used elsewhere.\n\nTell the assistant about callers, or search for them with `grep` and include them. Ask: 'What else could this change break?'",
          question: {
            type: "mcq",
            prompt: "A diff changes the meaning of a return value. What else must be reviewed?",
            options: ["Every caller of the function", "Only the changed lines", "Only the tests", "The README"],
            answer: "Every caller of the function",
            explanation: "Callers rely on the old meaning, so they may break even though their lines did not change.",
          },
        },
        {
          teach:
            "Do not let the assistant **bury the important findings in noise**. A review with forty style comments hides the one real bug. Ask for findings ranked by severity, and for style comments to be left to the formatter and linter.\n\nAutomate what a tool can check, and spend review attention on logic and risk.",
          question: {
            type: "mcq",
            prompt: "Why leave formatting issues to an automatic formatter instead of review comments?",
            options: ["It keeps attention on logic and risk", "Formatting never matters", "Formatters find memory bugs", "Reviewers dislike style"],
            answer: "It keeps attention on logic and risk",
            explanation: "Machines handle formatting reliably, so humans and assistants can focus on things only they can judge.",
          },
        },
        {
          teach:
            "Only share what your policy allows. Use your approved assistant, review the diff itself rather than whole proprietary modules, and remove secrets and customer data first.\n\nAnd remember accountability: if you approve the change, you own the review, whatever the assistant said.",
          question: {
            type: "truefalse",
            prompt: "If an assistant approved a change, the human reviewer is no longer responsible for it.",
            answer: "false",
            explanation: "Responsibility stays with the people who approve and merge. The assistant is a tool, not an accountable reviewer.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-refactoring",
    levels: [
      [
        {
          teach:
            "**Refactoring** means changing how code is organized **without changing what it does**. You rename a confusing variable, split a long function into smaller ones, or remove duplication. The behavior from the outside stays identical.\n\nThe goal is code that is easier to read and change later. If the behavior changes, it is no longer a refactor.",
          question: {
            type: "mcq",
            prompt: "What defines a refactor?",
            options: ["Structure changes while behavior stays the same", "A new feature is added", "A bug is fixed", "The code gets faster"],
            answer: "Structure changes while behavior stays the same",
            explanation: "Refactoring is about structure only. Adding features or fixing bugs changes behavior, so those are different kinds of change.",
          },
        },
        {
          teach:
            "How do you know behavior stayed the same? With **tests**. Run them before the refactor (they should pass), make the change, run them again. If they still pass, you have evidence nothing broke.\n\nWithout tests, a refactor is a gamble, and an assistant can rewrite code confidently and still change behavior in small ways.",
          question: {
            type: "mcq",
            prompt: "Why should tests exist before you refactor?",
            options: ["They show that behavior did not change", "They make the code shorter", "They are needed to compile", "They speed up the assistant"],
            answer: "They show that behavior did not change",
            explanation: "Tests are the safety net. They do not affect code size, compilation or assistant speed.",
          },
        },
        {
          teach:
            "Refactor in **small steps**, running tests after each. One step could be: rename `d` to `delay_ms`. Another: extract a block into a function `compute_checksum()`. Another: replace a magic number with a named constant.\n\nSmall steps make a failure easy to trace to the change that caused it.",
          question: {
            type: "fill",
            prompt: "Replacing a bare number like 115200 with a named constant is an example of what kind of change? (one word)",
            answer: "refactor|refactoring",
            explanation: "Naming a constant improves readability without altering behavior, which is the definition of a refactor.",
          },
        },
        {
          teach:
            "Ask the assistant for **one specific refactor at a time** and say plainly that behavior must not change: 'Extract the checksum loop into a function. Do not change behavior. Do not touch anything else.'\n\nA vague request like 'clean this up' invites it to change many things at once, which is hard to review.",
          question: {
            type: "truefalse",
            prompt: "'Clean up this file' is a safer refactoring request than 'extract the checksum loop into its own function'.",
            answer: "false",
            explanation: "The specific request limits the change and is easy to review. The vague one invites sweeping edits.",
          },
        },
      ],
      [
        {
          teach:
            "Start with **characterization tests**: tests that record what the code does now, even if it is odd. Feed inputs, capture outputs, and assert them. They are not a statement that the behavior is right, only that it must not accidentally change during the refactor.\n\nAn assistant can draft these quickly from the function.",
          question: {
            type: "mcq",
            prompt: "What do characterization tests check?",
            options: ["That current behavior is preserved", "That the code matches the spec", "That the code is fast", "That the code compiles"],
            answer: "That current behavior is preserved",
            explanation: "They pin down existing behavior as a baseline. They do not prove it was correct in the first place.",
          },
        },
        {
          teach:
            "A good workflow loop: 1) tests green, 2) apply one small refactor, 3) tests green, 4) commit. Then repeat.\n\n```text\ngit commit -m \"extract compute_checksum\"\n```\n\nSmall commits let you undo one step with `git revert` without losing the others.",
          question: {
            type: "mcq",
            prompt: "Why commit after each small refactor step?",
            options: ["You can undo a single step cleanly", "It makes tests unnecessary", "It speeds up the build", "Commits are required by the compiler"],
            answer: "You can undo a single step cleanly",
            explanation: "Each commit is a safe checkpoint you can revert. Commits do not replace tests.",
          },
        },
        {
          teach:
            "Ask the assistant to propose the refactors but to list **what it would change and what could go wrong**. Example: 'Extracting this block moves a variable out of scope; list every variable the block reads or writes.'\n\nThe list tells you exactly what to check in the review.",
          question: {
            type: "mcq",
            prompt: "Why ask which variables a block reads and writes before extracting it?",
            options: ["They become parameters or results of the new function", "To count the lines", "To rename the file", "To skip the tests"],
            answer: "They become parameters or results of the new function",
            explanation: "An extracted function needs whatever the block uses as inputs and outputs. Missing one changes behavior.",
          },
        },
        {
          teach:
            "Review the diff of a refactor looking for **unintended behavior changes**: a changed comparison, a reordered statement, a removed side effect, a different default.\n\nAssistants sometimes 'improve' code while refactoring, silently fixing or breaking something. Tell it to keep even odd behavior and to flag anything it believes is a bug rather than fixing it.",
          question: {
            type: "truefalse",
            prompt: "During a pure refactor, if the assistant thinks it sees a bug, it should flag it instead of quietly fixing it.",
            answer: "true",
            explanation: "A quiet fix mixes a behavior change into a structural change, making both harder to review. Flag it and handle it separately.",
          },
        },
      ],
      [
        {
          teach:
            "Some behavior is invisible to tests: **timing**, memory layout, interrupt latency and stack use. A refactor that adds a function call or a copy may be correct yet too slow for a deadline or too big for a stack.\n\nOn embedded targets, measure after refactoring: check the map file for size and time the critical path.",
          question: {
            type: "mcq",
            prompt: "A refactor passes all unit tests. What might still have changed?",
            options: ["Timing and memory use", "The language of the code", "The license", "The git history"],
            answer: "Timing and memory use",
            explanation: "Unit tests check results, not speed or footprint. On constrained devices those can break a requirement.",
          },
        },
        {
          teach:
            "Do not mix a refactor with a **feature or a bug fix** in one change. If something breaks, you cannot tell which part caused it, and reviewers cannot tell what is structural.\n\nKeep refactor commits separate: first the refactor (behavior identical), then the new behavior on top of the cleaner code.",
          question: {
            type: "mcq",
            prompt: "What is the best way to add a feature to messy code?",
            options: ["Refactor first in its own commit, then add the feature", "Do both in one big commit", "Add the feature, then refactor in secret", "Never refactor"],
            answer: "Refactor first in its own commit, then add the feature",
            explanation: "Separating them keeps each change reviewable and bisectable. Mixing hides the cause of any failure.",
          },
        },
        {
          teach:
            "Know where refactoring is risky: code with **undefined behavior** or hidden dependence on order (for example, relying on an uninitialized variable or on evaluation order). A refactor can change what the compiler does with such code.\n\nRun sanitizers and warnings before and after, and treat any new warning as a signal.",
          question: {
            type: "mcq",
            prompt: "Why run sanitizers before and after a refactor of old C++ code?",
            options: ["Hidden undefined behavior can change when code moves", "They reformat code", "They write the tests", "They are needed to commit"],
            answer: "Hidden undefined behavior can change when code moves",
            explanation: "Code that only worked by accident can break when reorganized. Sanitizers help expose it.",
          },
        },
        {
          teach:
            "Know when **not** to refactor: right before a release, in code with no tests that you cannot test, or in code you do not need to touch. The cost and risk may outweigh the benefit.\n\nA good rule: refactor the code you are about to change anyway, and leave the rest.",
          question: {
            type: "truefalse",
            prompt: "Every messy piece of code should be refactored immediately, whether or not you need to change it.",
            answer: "false",
            explanation: "Refactoring carries risk and review cost. Focus on code you are about to change, where the benefit is real.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-documentation",
    levels: [
      [
        {
          teach:
            "**Documentation** is writing that explains code to people: how to build it, what it does, how to use it. Code shows **what** happens. Documentation explains **why** and **how to use it**, which the code often cannot say.\n\nGood docs save every future reader, including you in six months, from rediscovering things.",
          question: {
            type: "mcq",
            prompt: "What is documentation best at explaining?",
            options: ["Why the code exists and how to use it", "How the compiler works", "Which lines are slow", "Who is the fastest typist"],
            answer: "Why the code exists and how to use it",
            explanation: "Intent and usage are hard to read from code alone. That is what documentation adds.",
          },
        },
        {
          teach:
            "A **README** is the front page of a project. It usually covers: what the project is, how to build it, how to run or flash it, how to run the tests, and where to find more.\n\nA README that gets a new person from clone to a working build in a few commands is worth more than a long one nobody finishes.",
          question: {
            type: "mcq",
            prompt: "Which belongs in a README?",
            options: ["How to build and run the project", "Your private passwords", "Every line of source code", "Unrelated personal notes"],
            answer: "How to build and run the project",
            explanation: "A README orients newcomers with practical steps. Secrets never belong in docs, and source code lives in source files.",
          },
        },
        {
          teach:
            "An **API doc** describes a function for someone who will call it: what it does, each parameter, what it returns, and what errors it can produce. For example, `uart_send(buf, len)` returns the number of bytes sent, or a negative error code on timeout.\n\nThe reader should not need to open the source to use the function.",
          question: {
            type: "fill",
            prompt: "Documentation that tells callers a function's parameters, return value and errors is called an what doc? (one word, three letters)",
            answer: "API",
            explanation: "API docs describe how to call a function correctly without reading its body.",
          },
        },
        {
          teach:
            "An assistant can draft docs from code in seconds, but it only sees **the code**. It cannot know the reason behind a decision or the real-world limits. It may describe what the code does with total confidence while missing why.\n\nSo treat generated docs as a draft that you correct and complete with what only you know.",
          question: {
            type: "truefalse",
            prompt: "An assistant can write the reasons behind your design decisions even if you never told it.",
            answer: "false",
            explanation: "It can only infer from the code and may invent plausible reasons. Real reasons come from you and need to be added by hand.",
          },
        },
      ],
      [
        {
          teach:
            "Give the assistant the signature and body and a clear format, and ask for **doc comments**:\n\n```cpp\n/// Sends bytes over UART.\n/// @param buf data to send\n/// @param len number of bytes\n/// @return bytes sent, or negative on timeout\nint uart_send(const uint8_t* buf, size_t len);\n```\n\nThe `///` style with `@param` and `@return` is read by tools such as Doxygen.",
          question: {
            type: "mcq",
            prompt: "What does `@return` document in this style?",
            options: ["What the function gives back", "The function's author", "The file's size", "The compiler used"],
            answer: "What the function gives back",
            explanation: "`@return` describes the result, including error values. `@param` describes each input.",
          },
        },
        {
          teach:
            "Ask the assistant to document **behavior you can verify**, such as 'returns negative on timeout', and to mark anything it is unsure about with a TODO, not guess. Then check each claim against the code.\n\nA wrong doc is worse than no doc, because readers trust it.",
          question: {
            type: "mcq",
            prompt: "Why is an incorrect doc worse than a missing one?",
            options: ["Readers trust it and act on wrong information", "It makes the build fail", "It costs more disk space", "It is never read"],
            answer: "Readers trust it and act on wrong information",
            explanation: "A missing doc makes people check the code. A wrong doc sends them in the wrong direction without warning.",
          },
        },
        {
          teach:
            "A **design note** records why a choice was made: 'We poll the sensor instead of using interrupts because the ISR latency was unpredictable at 8 MHz.' Short and dated.\n\nAn assistant can help you turn rough bullet points into a clean note, but the bullets, the real reasons, must come from you.",
          question: {
            type: "mcq",
            prompt: "What should a design note capture?",
            options: ["The reason a choice was made", "A copy of the code", "A list of all files", "The compile time"],
            answer: "The reason a choice was made",
            explanation: "The reason is the part code cannot show. Copying code or listing files adds nothing.",
          },
        },
        {
          teach:
            "Include **examples**. A short usage example in the README or doc comment is often the most read part of the docs:\n\n```cpp\nuint8_t msg[] = {0x01, 0x02};\nint n = uart_send(msg, sizeof msg);\n```\n\nAsk the assistant to write an example, then compile it or run it to make sure it actually works.",
          question: {
            type: "truefalse",
            prompt: "An example in the docs should be compiled or run to confirm it works.",
            answer: "true",
            explanation: "A broken example frustrates readers. Assistants can write code that looks right but does not compile.",
          },
        },
      ],
      [
        {
          teach:
            "**Documentation rots**: code changes, docs do not. Keep docs close to the code (doc comments, a README in the same folder) and update them in the **same change** as the code. Reviewers can then ask 'did you update the docs?'\n\nDocs stored far away tend to be forgotten.",
          question: {
            type: "mcq",
            prompt: "How do you reduce docs going out of date?",
            options: ["Update them in the same change as the code", "Write them once at the start", "Store them in a separate unrelated place", "Never write them"],
            answer: "Update them in the same change as the code",
            explanation: "Updating together keeps the two in sync. Docs written once and stored far away drift.",
          },
        },
        {
          teach:
            "Avoid comments that **repeat the code**: `i++; // increment i`. They add noise and become wrong when the code changes. A good comment explains **why**: `// wait 2 ms: the sensor needs this after power-up`.\n\nWhen an assistant adds comments to code, delete the ones that merely restate it.",
          question: {
            type: "mcq",
            prompt: "Which is the most useful comment?",
            options: ["// sensor needs 2 ms after power-up before first read", "// call delay function", "// this is a loop", "// i plus one"],
            answer: "// sensor needs 2 ms after power-up before first read",
            explanation: "It tells the reader something the code cannot say: why. The others only repeat what the code shows.",
          },
        },
        {
          teach:
            "Generated docs can contain **hallucinated details**: parameters that do not exist, default values that were guessed, units that were assumed. Always check numbers, units, defaults and error codes against the source or datasheet.\n\nPay special attention to claims about hardware behavior, which the assistant cannot verify.",
          question: {
            type: "mcq",
            prompt: "A generated doc says a timeout defaults to 100 ms. What should you do?",
            options: ["Check the default in the code", "Accept it, since it is specific", "Delete the line without checking", "Ask the assistant to sound more sure"],
            answer: "Check the default in the code",
            explanation: "Specific numbers are exactly where invented details hide. Verify them against the source.",
          },
        },
        {
          teach:
            "Mind what you share and publish. Do not put secrets, internal hostnames or customer details into docs, and do not paste confidential code into an unapproved tool to generate them.\n\nUse your approved assistant, work from the code and your own notes, and have the docs reviewed like code.",
          question: {
            type: "truefalse",
            prompt: "Docs should go through review just like code, and should never contain secrets.",
            answer: "true",
            explanation: "Docs are shipped and read by many people. Review catches errors and leaks before they spread.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-log-analysis",
    levels: [
      [
        {
          teach:
            "A **log** is a record of events a program writes while it runs, one line at a time, usually with a time, a **level** such as INFO, WARN or ERROR, and a message. Example: `12:01:07 ERR uart timeout`.\n\nWhen something goes wrong, the log is often the only record of what happened, especially on a device you cannot watch live.",
          question: {
            type: "mcq",
            prompt: "In `12:01:07 ERR uart timeout`, what does ERR indicate?",
            options: ["The severity level of the event", "The error line number", "The device name", "The time zone"],
            answer: "The severity level of the event",
            explanation: "ERR is the level, telling you how serious the event is. The time comes first in this format.",
          },
        },
        {
          teach:
            "Real logs can have thousands of lines. Reading them all is slow, so you look for **patterns**: the first error, repeated messages, or a sudden change in rate. An assistant is good at summarizing a chunk: 'What are the main kinds of messages here, and how many of each?'\n\nIts counts should be double-checked, because it can miscount.",
          question: {
            type: "mcq",
            prompt: "Why double-check counts an assistant gives for a large log?",
            options: ["Assistants can miscount lines", "Counts are never useful", "Logs cannot be counted", "Counting is illegal"],
            answer: "Assistants can miscount lines",
            explanation: "Language models are not exact counters. For precise numbers, use a tool such as `grep -c`.",
          },
        },
        {
          teach:
            "A **timeline** puts events in time order so cause and effect become visible. 12:01:07 sensor timeout, 12:01:08 retry, 12:01:10 watchdog warning, 12:01:12 reset. Now you see the sequence leading to the reset.\n\nBuilding a timeline is one of the most valuable things to ask for when a log is confusing.",
          question: {
            type: "fill",
            prompt: "Putting events in time order to see what led to a failure creates a what?",
            answer: "timeline",
            explanation: "A timeline reveals the order of events, which is the first step in finding cause and effect.",
          },
        },
        {
          teach:
            "Logs may contain **sensitive data**: tokens, user IDs, IP addresses, device serial numbers. Before sharing a log with an assistant, remove or replace them, and use only your approved tool.\n\nReplace a token with `<TOKEN>` so the structure stays useful but the secret is gone.",
          question: {
            type: "truefalse",
            prompt: "Before sharing a log you should remove secrets such as tokens and replace them with placeholders.",
            answer: "true",
            explanation: "Secrets must not leave your control. A placeholder keeps the log readable without exposing the value.",
          },
        },
      ],
      [
        {
          teach:
            "Narrow a big log first with simple tools: `grep ERR app.log` shows error lines, `grep -c ERR app.log` counts them, and `tail -n 200 app.log` shows the last 200 lines. Then give the assistant only the interesting part.\n\nA focused 100 lines beats an unfiltered 100,000.",
          question: {
            type: "mcq",
            prompt: "Which command counts the lines containing ERR in `app.log`?",
            options: ["grep -c ERR app.log", "tail ERR app.log", "grep -n app.log", "count ERR"],
            answer: "grep -c ERR app.log",
            explanation: "`grep -c` prints the number of matching lines. `tail` shows the end of a file and does not count.",
          },
        },
        {
          teach:
            "Ask for structured output:\n\n```text\nBelow is a log excerpt (secrets removed).\n1. Group messages by kind with counts.\n2. Build a timeline of the first 10 notable events.\n3. List anything that looks abnormal and why.\n```\n\nThis gives you grouped counts, ordered events and flagged anomalies in a form you can check line by line.",
          question: {
            type: "mcq",
            prompt: "What is an anomaly in a log?",
            options: ["An event that differs from the normal pattern", "Any message with a time", "A line that is too short", "The last line"],
            answer: "An event that differs from the normal pattern",
            explanation: "Anomalies stand out from the usual: a new error type or a sudden burst. Having a time stamp is normal.",
          },
        },
        {
          teach:
            "Watch the **timestamps**. Different devices may use different clocks or time zones, and a device without a real-time clock may count from boot. When merging logs from two sources, ask the assistant to note the clock source and any offset, and verify the alignment on a known shared event.",
          question: {
            type: "mcq",
            prompt: "You merge a phone log and a device log, and the times do not line up. What is a likely reason?",
            options: ["The clocks or time zones differ", "Logs cannot be merged", "The device is broken", "The phone log is longer"],
            answer: "The clocks or time zones differ",
            explanation: "Different clocks, zones or boot-relative counters commonly offset times. Align them using an event both logs show.",
          },
        },
        {
          teach:
            "Ask for **hypotheses with the supporting lines quoted**. 'Which log lines support this cause?' forces the assistant to point to real text, which you can search for. If it cannot quote a line, the claim is a guess.",
          question: {
            type: "truefalse",
            prompt: "Asking the assistant to quote the supporting log lines helps you verify its hypothesis.",
            answer: "true",
            explanation: "Quoted lines can be searched for in the original log. A claim without a quote may be invented.",
          },
        },
      ],
      [
        {
          teach:
            "**Absence** is evidence too. A heartbeat message that should appear every second and suddenly stops can mean a task hung. The log shows no error, just silence.\n\nAsk the assistant: 'Which expected messages are missing?' You must tell it what is expected, because it does not know your system's normal behavior.",
          question: {
            type: "mcq",
            prompt: "A heartbeat log line stops appearing, and no error is logged. What might that suggest?",
            options: ["The task producing it may be hung or stopped", "Everything is fine", "The log is full of errors", "The time zone changed"],
            answer: "The task producing it may be hung or stopped",
            explanation: "Silence where messages are expected is a clue. A failure does not always write an error line.",
          },
        },
        {
          teach:
            "The first error is often not the root cause. Later errors are frequently **cascading failures**: one early fault causes many later ones. A flood of 'send failed' lines may all stem from one 'link lost' line before them.\n\nAsk the assistant to find the earliest abnormal event and explain how the later ones could follow from it.",
          question: {
            type: "mcq",
            prompt: "Thousands of errors appear after one early 'link lost' line. Where should you start?",
            options: ["At the earliest abnormal event", "At the final error", "At the most repeated error", "At a random line"],
            answer: "At the earliest abnormal event",
            explanation: "Later errors are often side effects of the first one. The most repeated message is usually a symptom.",
          },
        },
        {
          teach:
            "Logging itself can **change behavior**. Heavy logging in a fast loop or ISR slows it down and can hide timing bugs. Log buffers can also overflow and drop lines, leaving gaps that look like silence.\n\nCheck whether your logger reports dropped messages before trusting a gap.",
          question: {
            type: "mcq",
            prompt: "A log has a gap with no lines. What should you check?",
            options: ["Whether the logger dropped messages", "Whether the CPU is fast", "Whether the log file is old", "Whether comments exist"],
            answer: "Whether the logger dropped messages",
            explanation: "A full buffer can silently drop lines, producing a gap that is not real silence.",
          },
        },
        {
          teach:
            "Do not accept a confident timeline as fact. An assistant can fill gaps with plausible events that are not in the log. For each step in its timeline, confirm that the cited line really exists and says that.\n\nA hypothesis from logs is confirmed by a **reproduction or a trace**, not by how convincing the explanation sounds.",
          question: {
            type: "truefalse",
            prompt: "A well-written explanation from an assistant is enough to confirm a cause found in a log.",
            answer: "false",
            explanation: "Fluent text is not evidence. Confirm with a repro or a trace that shows the cause directly.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-build-automation",
    levels: [
      [
        {
          teach:
            "A **build** turns source code into something runnable, such as firmware you can flash. Doing it by hand means typing several commands in the right order. **Build automation** puts those commands in a **script** so you run one command and get the same result every time.\n\nThis saves time and removes mistakes such as forgetting a step.",
          question: {
            type: "mcq",
            prompt: "What is the main benefit of automating a build?",
            options: ["The same steps run the same way every time", "The code gets shorter", "Bugs disappear", "No compiler is needed"],
            answer: "The same steps run the same way every time",
            explanation: "Automation gives repeatability. It does not remove bugs or the need for a compiler.",
          },
        },
        {
          teach:
            "A **shell script** is a text file of commands for your terminal. A tiny one:\n\n```bash\n#!/bin/bash\nset -e\ncmake -S . -B build\ncmake --build build\n```\n\n`set -e` makes the script stop at the first command that fails, so a broken step is not silently ignored.",
          question: {
            type: "mcq",
            prompt: "What does `set -e` do in a bash script?",
            options: ["Stops the script when a command fails", "Prints every command", "Runs the script faster", "Deletes the build folder"],
            answer: "Stops the script when a command fails",
            explanation: "Without it, the script keeps going after errors and may report success on a broken build.",
          },
        },
        {
          teach:
            "**Flashing** means writing the built firmware to the device's memory. Tools vary by chip and probe, such as OpenOCD or vendor tools, so the exact command depends on your hardware. A script can build, then flash, then optionally open a serial console, in one command.\n\nAsk an assistant for the structure, then fill in the exact commands from your tool's documentation.",
          question: {
            type: "fill",
            prompt: "Writing built firmware onto a device is called what? (one word)",
            answer: "flashing",
            explanation: "Flashing writes the program into the device's memory. The exact tool depends on your hardware.",
          },
        },
        {
          teach:
            "An assistant can write a script quickly, but a script can **delete files or flash hardware**. Never run a script you have not read. Check every command, especially anything with `rm`, and run it first somewhere safe.\n\nYou are responsible for what runs on your machine.",
          question: {
            type: "truefalse",
            prompt: "You should read a generated script before running it, especially commands that delete files.",
            answer: "true",
            explanation: "A script runs with your permissions. A wrong `rm` path can destroy real work, so read it first.",
          },
        },
      ],
      [
        {
          teach:
            "Give the assistant the details it needs: your OS, the tools, the exact commands you run by hand today, and what success looks like.\n\n```text\nOS: Linux. Tools: cmake, ninja, openocd.\nWrite a bash script: configure, build, run tests,\nstop on first failure, print one summary line.\n```\n\nPaste the commands you really use; do not make it guess the tool names.",
          question: {
            type: "mcq",
            prompt: "Why paste the commands you already run by hand?",
            options: ["So the script matches your real tools and flags", "To make the script longer", "To avoid reading it", "Because scripts need comments"],
            answer: "So the script matches your real tools and flags",
            explanation: "Real commands remove guesswork. A script built on guessed flags often fails on first run.",
          },
        },
        {
          teach:
            "Use **variables and arguments** so the script is flexible:\n\n```bash\nBUILD_TYPE=${1:-Debug}\ncmake -S . -B build -DCMAKE_BUILD_TYPE=\"$BUILD_TYPE\"\n```\n\n`$1` is the first argument. `${1:-Debug}` means use `Debug` if no argument is given. Always put variables in double quotes so spaces in values do not break the command.",
          question: {
            type: "output",
            prompt: "If you run the script with no arguments, what value does `BUILD_TYPE` get?",
            code: "BUILD_TYPE=${1:-Debug}\necho \"$BUILD_TYPE\"",
            options: ["Debug", "1", "Release", "(empty)"],
            answer: "Debug",
            explanation: "`${1:-Debug}` falls back to the text after `:-` when `$1` is not set. It would print the argument if one were given.",
          },
        },
        {
          teach:
            "A **Makefile** or **CMake** target gives names to common tasks, such as `make test`. CMake is a tool that generates build files, and you run it in two steps: configure (`cmake -S . -B build`), then build (`cmake --build build`).\n\nA script can wrap these so a teammate only types one command.",
          question: {
            type: "mcq",
            prompt: "What does `cmake --build build` do?",
            options: ["Builds the project in the build directory", "Deletes the build directory", "Configures a new project", "Flashes the device"],
            answer: "Builds the project in the build directory",
            explanation: "That is the build step after configuring. It does not flash a device or delete anything.",
          },
        },
        {
          teach:
            "Add **clear output and exit codes**. A script should print what it is doing and return exit code 0 on success and non-zero on failure, so other tools such as CI can tell whether it worked.\n\nIn bash, `echo $?` shows the exit code of the last command.",
          question: {
            type: "mcq",
            prompt: "What exit code means success for a command?",
            options: ["0", "1", "255", "-1"],
            answer: "0",
            explanation: "Zero means success by convention. Any non-zero value signals a failure.",
          },
        },
      ],
      [
        {
          teach:
            "Make scripts **safe to run twice** (idempotent). Creating a folder that already exists should not fail: use `mkdir -p build`. Deleting something that may not exist: `rm -f file`. A script that breaks the second time you run it will annoy everyone.",
          question: {
            type: "mcq",
            prompt: "Why use `mkdir -p build` instead of `mkdir build` in a script?",
            options: ["It does not fail if the folder already exists", "It makes the folder larger", "It hides the folder", "It is required for CMake"],
            answer: "It does not fail if the folder already exists",
            explanation: "`-p` makes the command succeed when the directory is already there, so the script can rerun safely.",
          },
        },
        {
          teach:
            "Be careful with **destructive commands built from variables**. If `BUILD_DIR` is empty, `rm -rf \"$BUILD_DIR\"/*` can become `rm -rf /*`. Guard against it: `set -u` makes the script fail on an unset variable, and `${BUILD_DIR:?}` aborts if it is empty.\n\nNever let an assistant-written script delete paths you have not inspected.",
          question: {
            type: "mcq",
            prompt: "Why is `rm -rf \"$BUILD_DIR\"/*` dangerous?",
            options: ["An empty variable could make it delete from the root", "It is too slow", "It needs admin rights always", "It only deletes hidden files"],
            answer: "An empty variable could make it delete from the root",
            explanation: "With an empty variable the path collapses to the root. Guards like `set -u` and `${VAR:?}` prevent that.",
          },
        },
        {
          teach:
            "Flashing automation touches real hardware, so add checks: confirm the board is connected, confirm the image file exists, and ask for confirmation before writing to anything that could be a production device. Do not hard-code serial numbers or secrets in the script.",
          question: {
            type: "truefalse",
            prompt: "A flash script should check the device and image file exist before writing.",
            answer: "true",
            explanation: "Preflight checks prevent flashing the wrong thing or failing halfway, which can leave hardware in a bad state.",
          },
        },
        {
          teach:
            "A script that works on your machine may fail on another because of different tool **versions**, paths or environment. Make requirements explicit: print tool versions, check they exist (`command -v cmake`), and document them in the README.\n\nThat is also what makes the script usable in CI later.",
          question: {
            type: "mcq",
            prompt: "Your script works locally but fails on a teammate's machine. What is a likely cause?",
            options: ["A different tool version or missing tool", "The script is too short", "The comments are missing", "Bash cannot run scripts"],
            answer: "A different tool version or missing tool",
            explanation: "Environment differences are the usual culprit. Checking and printing versions makes them visible.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-reusable-scripts",
    levels: [
      [
        {
          teach:
            "Sometimes an assistant helps you with a **one-off** task: a command that renames files, a snippet that parses a log. If you will need it again, it is worth turning into a **reusable script** with a name, a purpose and clear inputs.\n\nA one-off lives in a chat window and gets lost. A reusable script lives in your repo and keeps paying back.",
          question: {
            type: "mcq",
            prompt: "When is it worth turning a one-off snippet into a script?",
            options: ["When you expect to need it again", "Never, snippets are enough", "Only when it is long", "Only when the assistant asks"],
            answer: "When you expect to need it again",
            explanation: "Repeated need is the signal. Length does not decide it, and the assistant does not know how often you will use it.",
          },
        },
        {
          teach:
            "A reusable script has **inputs** (arguments), **outputs** (what it prints or writes) and a **help message**. Example: `./count_errors.sh app.log` prints how many ERR lines are in `app.log`, and `./count_errors.sh` with no argument prints a usage line.\n\nClear inputs and outputs let someone else use it without reading its code.",
          question: {
            type: "mcq",
            prompt: "Which makes a script easy for others to use?",
            options: ["A usage message explaining the arguments", "No comments at all", "Hard-coded file paths", "A single-letter name"],
            answer: "A usage message explaining the arguments",
            explanation: "A usage message tells people how to run it. Hard-coded paths and unclear names make reuse harder.",
          },
        },
        {
          teach:
            "Give the script a **descriptive name** and a short header comment saying what it does, e.g. `flash_and_log.sh`. Store scripts in a known place such as a `tools/` or `scripts/` folder in the repo, and commit them with version control.\n\nA script nobody can find may as well not exist.",
          question: {
            type: "fill",
            prompt: "Scripts are kept in a repo folder like tools or what? (one word, hint: s)",
            answer: "scripts",
            explanation: "A conventional folder such as `scripts/` makes tools easy to find, and version control keeps their history.",
          },
        },
        {
          teach:
            "Never trust a script blindly just because an assistant wrote it. **Read it, run it on safe sample data**, and check what it changes. Prefer scripts that only read data over scripts that modify or delete it, and ask for a dry-run mode if they must change things.",
          question: {
            type: "truefalse",
            prompt: "A generated script should be tried on safe sample data before it touches real files.",
            answer: "true",
            explanation: "A mistake in an unverified script can damage real data. Safe sample data lets you see what it does first.",
          },
        },
      ],
      [
        {
          teach:
            "Ask the assistant to **generalize** a one-off: replace hard-coded values with arguments, add error checks, and add a usage message.\n\n```text\nHere is my one-off command (below).\nTurn it into a bash script: take the log path\nas an argument, print usage if missing,\nexit non-zero on error.\n```\n\nSpecific requirements produce a script you can actually keep.",
          question: {
            type: "mcq",
            prompt: "What does 'generalize' mean for a one-off script?",
            options: ["Replace fixed values with inputs", "Make it longer", "Remove all checks", "Rename the file"],
            answer: "Replace fixed values with inputs",
            explanation: "Turning fixed paths and values into arguments lets the same script work for many cases.",
          },
        },
        {
          teach:
            "Python is often a better choice than bash once logic gets complicated. A small script with `argparse` gives you named options and automatic help:\n\n```python\nimport argparse\np = argparse.ArgumentParser()\np.add_argument(\"logfile\")\nargs = p.parse_args()\nprint(args.logfile)\n```\n\nRunning it with `-h` shows usage without writing any help code.",
          question: {
            type: "mcq",
            prompt: "What does Python's `argparse` give you in a script?",
            options: ["Command-line arguments and automatic help", "Faster execution", "Automatic bug fixing", "A graphical interface"],
            answer: "Command-line arguments and automatic help",
            explanation: "`argparse` parses arguments and builds the `-h` help text for you. It does not affect speed.",
          },
        },
        {
          teach:
            "Add a **test** for the script, even a tiny one: run it on a small sample file and compare its output to the expected result. Keep the sample next to the script.\n\nWhen you or an assistant edit the script later, the test tells you if you broke it.",
          question: {
            type: "mcq",
            prompt: "Why keep a small sample input and expected output next to a script?",
            options: ["To catch breakage when the script changes", "To make the repo larger", "To avoid documentation", "So the script runs faster"],
            answer: "To catch breakage when the script changes",
            explanation: "A sample with a known result is a cheap regression test for the script itself.",
          },
        },
        {
          teach:
            "Record **how the script was made and what it assumes**: tool versions, expected file format, and the ticket or reason it exists. A three-line header is enough. Future readers can then decide whether it still applies.",
          question: {
            type: "truefalse",
            prompt: "A short header noting a script's purpose and assumptions helps future users.",
            answer: "true",
            explanation: "Assumptions are what usually break a script later. Writing them down saves debugging time.",
          },
        },
      ],
      [
        {
          teach:
            "Scripts can **silently grow dangerous**: someone adds a delete step or points it at a new directory. Treat team scripts like code: code review, version control, and no secrets inside.\n\nCredentials belong in environment variables or a secrets manager, never written into the script file.",
          question: {
            type: "mcq",
            prompt: "Where should a script get an API token from?",
            options: ["An environment variable or secrets manager", "A string inside the script", "A comment at the top", "The file name"],
            answer: "An environment variable or secrets manager",
            explanation: "Secrets in a script end up in version control and logs. Environment variables keep them out of the file.",
          },
        },
        {
          teach:
            "Design for **failure**: check that inputs exist, print clear error messages to stderr, and exit non-zero. In bash, `[ -f \"$1\" ] || { echo \"missing file\" >&2; exit 1; }` stops early with a useful message.\n\nA script that fails quietly can cost hours.",
          question: {
            type: "mcq",
            prompt: "Which behavior is best when a required input file is missing?",
            options: ["Print a clear error and exit non-zero", "Continue and produce empty output", "Create a random file", "Succeed silently"],
            answer: "Print a clear error and exit non-zero",
            explanation: "A visible failure is easy to fix. Succeeding silently on bad input hides the problem.",
          },
        },
        {
          teach:
            "Know when **not** to keep a script. If it is tied to one bug, one dataset or one afternoon, deleting it is fine. Every script is code you must maintain, and unmaintained tools mislead people.\n\nKeep what saves time repeatedly, and delete the rest.",
          question: {
            type: "truefalse",
            prompt: "Every one-off script an assistant helps you write should be kept in the repo forever.",
            answer: "false",
            explanation: "Unneeded scripts add maintenance cost and confusion. Keep only the ones that are reused.",
          },
        },
        {
          teach:
            "Make a script **portable** across the team: avoid your personal paths, say which shell or Python version it needs, and prefer standard tools. If it needs a specific tool, check for it at the start.\n\nPortability turns a personal helper into a team asset.",
          question: {
            type: "mcq",
            prompt: "A script has `/Users/sami/data` hard-coded. What is the problem?",
            options: ["It only works on one person's machine", "It runs too fast", "It uses too many arguments", "It is not in bash"],
            answer: "It only works on one person's machine",
            explanation: "Personal paths break on any other machine. Use an argument or a relative path.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-evaluating-code",
    levels: [
      [
        {
          teach:
            "Code written by an assistant is a **proposal**, not a finished answer. It may look neat and still be wrong. Before you use it, you must evaluate it: does it work, is it readable, is it safe, does it fit your project?\n\nYou own the code you commit, no matter who or what wrote it first.",
          question: {
            type: "mcq",
            prompt: "Who is responsible for AI-generated code you commit?",
            options: ["You are", "The assistant", "The tool vendor", "Nobody"],
            answer: "You are",
            explanation: "Once you commit it, it is your code. The assistant is a tool and cannot be held accountable.",
          },
        },
        {
          teach:
            "The first check is **correctness**: does it do what you asked, for all valid inputs? Do not stop at 'it compiled' or 'it ran once'. Try normal inputs, edge cases and bad inputs, and compare with what you expect.\n\nA quick way is to ask yourself: what is the output for the first, last and empty case?",
          question: {
            type: "mcq",
            prompt: "The generated function compiled and gave the right answer on one example. Is it correct?",
            options: ["Not yet proven; check more cases", "Yes, compiling proves correctness", "Yes, one example is enough", "No, generated code is always wrong"],
            answer: "Not yet proven; check more cases",
            explanation: "Compiling and one example do not cover edge cases. It is not automatically wrong either; it simply needs more evidence.",
          },
        },
        {
          teach:
            "Next, **hidden assumptions**. Generated code often assumes things you never said: that the input is not empty, that memory allocation never fails, that you are on a PC with a lot of RAM, that `int` is 32 bits.\n\nAsk the assistant: 'List every assumption this code makes.' Then compare each with your real situation.",
          question: {
            type: "fill",
            prompt: "Unstated conditions that code relies on, like 'input is never empty', are called what? (one word)",
            answer: "assumptions|assumption",
            explanation: "Assumptions are conditions the code depends on without saying so, and they are where mismatches with your environment hide.",
          },
        },
        {
          teach:
            "Then **fit**: does it follow your project's style, naming and error handling? Does it use the libraries you already have, or does it add a new dependency? Code that works but ignores your conventions creates work for the next reader.",
          question: {
            type: "truefalse",
            prompt: "Working code can still be unacceptable if it ignores the project's conventions or adds an unwanted dependency.",
            answer: "true",
            explanation: "Maintainability matters as much as function. Code that does not fit adds long-term cost.",
          },
        },
      ],
      [
        {
          teach:
            "Use a **checklist** for each piece of generated code: 1) builds without warnings, 2) tests pass, including edge cases, 3) assumptions listed and valid, 4) no unneeded dependencies, 5) matches style, 6) you can explain every line.\n\nThe last item matters most. If you cannot explain a line, do not commit it.",
          question: {
            type: "mcq",
            prompt: "You cannot explain one line of generated code. What should you do?",
            options: ["Understand it or remove it before committing", "Commit it, it probably works", "Ask the assistant to sound confident", "Comment it out and forget it"],
            answer: "Understand it or remove it before committing",
            explanation: "Code you do not understand is a liability you cannot debug. Understand it first, or leave it out.",
          },
        },
        {
          teach:
            "On embedded targets check **performance and resources**: does it allocate on the heap, use recursion, copy large buffers, or call blocking functions in a time-critical path? Generated code tends to follow desktop habits such as `std::string` and `new`.\n\nCheck the map file for size and measure the timing of hot paths.",
          question: {
            type: "mcq",
            prompt: "Which feature in generated code is a red flag for a small RTOS device with no heap?",
            options: ["Use of `new` and `std::vector`", "A fixed-size array", "A `const` variable", "A named constant"],
            answer: "Use of `new` and `std::vector`",
            explanation: "Dynamic allocation may be forbidden or unreliable on such a device. Fixed arrays and constants are fine.",
          },
        },
        {
          teach:
            "Check **error handling**. Does the code check return values, handle timeouts, and avoid ignoring failures? A common generated pattern is the happy path only: it works when everything works.\n\nAsk: 'What happens if this call fails? Show me the line that handles it.'",
          question: {
            type: "mcq",
            prompt: "Which question probes error handling in generated code?",
            options: ["What happens if this call fails?", "Is the code long?", "Could it be prettier?", "Which language is this?"],
            answer: "What happens if this call fails?",
            explanation: "It targets the failure path directly, which is where generated code is often weakest.",
          },
        },
        {
          teach:
            "Compare with a simpler alternative. Assistants sometimes produce **over-engineered** code: extra classes, templates and layers for a ten-line problem. Ask: 'Is there a simpler way?' Prefer the version a teammate can read in a minute.",
          question: {
            type: "truefalse",
            prompt: "The more complex the generated solution, the better it is.",
            answer: "false",
            explanation: "Complexity adds bugs and reading cost. A simple version that meets the requirement is usually better.",
          },
        },
      ],
      [
        {
          teach:
            "Beware of **plausible but wrong** code: it reads well, uses the right vocabulary, and is subtly broken, such as an off-by-one in a loop bound or a signed/unsigned comparison. Fluency is not correctness.\n\nThe defense is tests and careful reading of boundary conditions, not trusting the tone.",
          question: {
            type: "mcq",
            prompt: "What is the main defense against plausible but wrong generated code?",
            options: ["Tests and careful reading of boundaries", "Trusting confident phrasing", "Asking for longer code", "Running it once"],
            answer: "Tests and careful reading of boundaries",
            explanation: "Subtle bugs sit at boundaries and are found by tests and attentive reading. Confidence and length prove nothing.",
          },
        },
        {
          teach:
            "Watch for **undefined behavior** in C and C++: signed integer overflow, reading uninitialized variables, out-of-bounds access, using a dangling pointer. The code may appear to work on your machine and fail on another compiler or optimization level.\n\nCompile with warnings enabled and run it under sanitizers.",
          question: {
            type: "mcq",
            prompt: "Why can undefined behavior be hard to catch by just running the code?",
            options: ["It may appear to work and still fail elsewhere", "It always crashes immediately", "It only happens in Python", "It is caught by the compiler every time"],
            answer: "It may appear to work and still fail elsewhere",
            explanation: "Undefined behavior has no guaranteed outcome, so it can pass on one setup and fail on another.",
          },
        },
        {
          teach:
            "**License and provenance** also matter. Generated code may resemble existing code with its own license. Follow your company's policy on AI-generated code, use your approved assistant, and avoid pasting large chunks into your repo without review.\n\nIf policy requires it, note where generated code came from.",
          question: {
            type: "truefalse",
            prompt: "Company policy on AI-generated code should be followed even when the code works.",
            answer: "true",
            explanation: "Working code can still violate licensing or compliance rules, which the policy exists to manage.",
          },
        },
        {
          teach:
            "Finally, judge the **fix, not the explanation**. An assistant can give a convincing story for a wrong change. Evaluate the code on its own evidence: it builds, tests pass, the original problem is gone, and nothing else broke.\n\nThe evidence decides, not the prose around it.",
          question: {
            type: "mcq",
            prompt: "What should decide whether generated code is accepted?",
            options: ["Evidence: builds, tests, original issue fixed", "How convincing the explanation is", "How fast it was produced", "How long the answer is"],
            answer: "Evidence: builds, tests, original issue fixed",
            explanation: "Only results can be trusted. A persuasive explanation can accompany code that is wrong.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-hallucinated-apis",
    levels: [
      [
        {
          teach:
            "A **hallucination** is when an assistant produces something that sounds right but is made up. In code, this often means an **API** (a function, class or option you can call) that does not exist, or exists with different arguments. Example: calling `uart_flush_all()` when your library only has `uart_flush()`.\n\nThe assistant is not lying on purpose; it predicts likely text.",
          question: {
            type: "mcq",
            prompt: "What is a hallucinated API?",
            options: ["A function or option that sounds real but does not exist", "A very fast function", "A deprecated function", "A function with a long name"],
            answer: "A function or option that sounds real but does not exist",
            explanation: "It is invented content that looks plausible. Deprecated functions do exist, they are just discouraged.",
          },
        },
        {
          teach:
            "Why does it happen? The assistant has seen many libraries and may blend them, or may not know **your version**. It also does not see your headers unless you show them. So it fills gaps with what is common elsewhere.\n\nThe less it knows about your exact library, the more likely it is to guess.",
          question: {
            type: "mcq",
            prompt: "Which situation makes hallucinated APIs more likely?",
            options: ["The assistant has not seen your library's header or docs", "You gave the exact header", "You asked a short question", "You use a compiler"],
            answer: "The assistant has not seen your library's header or docs",
            explanation: "Without the real declarations it guesses from similar libraries. Showing the header removes the need to guess.",
          },
        },
        {
          teach:
            "The simplest defense is the **compiler**. If a function does not exist, the build fails with an error like 'undeclared identifier'. Compiling early catches many invented names within seconds.\n\nBut the compiler cannot tell you that an existing function behaves differently than the assistant claimed.",
          question: {
            type: "truefalse",
            prompt: "If generated code compiles, every API it uses behaves the way the assistant described.",
            answer: "false",
            explanation: "Compiling shows the names and types exist, not that the behavior matches the claim. Behavior needs docs and tests.",
          },
        },
        {
          teach:
            "**Grounding** means giving the assistant real source material to rely on: paste the relevant function declarations from your header, or the doc page for the function. Then tell it: 'Use only functions that appear in the header below.'\n\nIt is like giving a student the textbook page instead of asking from memory.",
          question: {
            type: "fill",
            prompt: "Giving the assistant the real header or docs to rely on is called what? (one word)",
            answer: "grounding",
            explanation: "Grounding ties the answer to real material, which sharply reduces invented functions.",
          },
        },
      ],
      [
        {
          teach:
            "Build a prompt that grounds the answer:\n\n```text\nHere is the full header for the radio driver (below).\nUse ONLY functions declared in it.\nIf you need something that is not there,\nsay so instead of inventing it.\n```\n\nThe last line gives the assistant a safe way out instead of forcing a guess.",
          question: {
            type: "mcq",
            prompt: "Why tell the assistant to say so when something is missing from the header?",
            options: ["It gives a safe alternative to inventing a function", "It makes the answer longer", "It disables the compiler", "It speeds up the answer"],
            answer: "It gives a safe alternative to inventing a function",
            explanation: "Without that option the assistant tends to fill gaps with a plausible invention.",
          },
        },
        {
          teach:
            "**Compile first.** After pasting generated code into your project, build immediately and read the first errors. 'No member named' or 'was not declared' usually signals an invented API.\n\nFix by checking the header or documentation, not by asking the assistant to 'try again' with no new information.",
          question: {
            type: "mcq",
            prompt: "The build says `radio_set_power_dbm was not declared`. What is the best next step?",
            options: ["Check the real header for the correct function", "Ask the assistant to try again with no new information", "Declare the function yourself to silence the error", "Ignore the error"],
            answer: "Check the real header for the correct function",
            explanation: "The header is the source of truth. Declaring a function that has no definition just moves the failure to the linker.",
          },
        },
        {
          teach:
            "Check versions. An API may exist in one **version** of a library but not another, or change its arguments. Tell the assistant your exact version, and look at the matching documentation.\n\nFor example, a function added in a newer release will not exist in the older release your project pins.",
          question: {
            type: "mcq",
            prompt: "A function works in the docs you read but fails to compile in your project. What is a likely reason?",
            options: ["Your project uses a different library version", "The compiler is broken", "Functions cannot be shared", "The docs are always wrong"],
            answer: "Your project uses a different library version",
            explanation: "APIs change between releases. Match the documentation to the exact version in your project.",
          },
        },
        {
          teach:
            "Verify **behavior** with a tiny test, such as calling the function with a known input and checking the result. For hardware calls, read the datasheet or reference manual for registers and timing.\n\nA function can exist and still not do what the assistant claimed.",
          question: {
            type: "truefalse",
            prompt: "A small test of an unfamiliar function's behavior helps confirm what the assistant claimed.",
            answer: "true",
            explanation: "Existence is not behavior. A tiny test shows what the function really does.",
          },
        },
      ],
      [
        {
          teach:
            "The most dangerous hallucinations **compile**. Example: the assistant uses a real function with a plausible but wrong **argument order** or **units**, such as milliseconds instead of ticks. The build is clean and the behavior is wrong.\n\nFor each API call, check the parameter meaning, units and return values in the docs.",
          question: {
            type: "mcq",
            prompt: "Which hallucination is hardest to catch?",
            options: ["A real function used with the wrong units", "A function that does not exist", "A misspelled variable", "A missing semicolon"],
            answer: "A real function used with the wrong units",
            explanation: "It compiles and runs, so only checking the docs or testing reveals it. The other errors fail the build.",
          },
        },
        {
          teach:
            "Hallucination also covers **configuration**: invented compiler flags, CMake options, or config keys. These often fail silently, since an unknown option may simply be ignored. After setting an option, confirm it had an effect, for example by checking the generated build files or tool output.",
          question: {
            type: "mcq",
            prompt: "An assistant suggests a compiler flag. How do you verify it?",
            options: ["Check the compiler's documentation or help output", "Add it and assume it works", "Ask the assistant if it is sure", "Add several similar flags"],
            answer: "Check the compiler's documentation or help output",
            explanation: "The tool's own docs are the authority. Asking the assistant if it is sure just asks the same source again.",
          },
        },
        {
          teach:
            "Do not trust citations without checking. An assistant may name a document section, a datasheet page or a function that does not exist. If you cannot find it, treat it as unconfirmed. Look in the actual vendor document and quote the real text.\n\nIf you will rely on a claim, you should be able to point to the source.",
          question: {
            type: "truefalse",
            prompt: "A section number cited by an assistant is reliable even if you cannot find it in the real document.",
            answer: "false",
            explanation: "Citations can be invented too. If you cannot locate it in the real source, it is unconfirmed.",
          },
        },
        {
          teach:
            "Add a **process gate**: before accepting code that uses a new API, require that each used function can be found in the header or docs, the code builds with warnings on, and a test exercises it. Make this a habit or a code review rule.",
          question: {
            type: "mcq",
            prompt: "Which combination best guards against hallucinated APIs?",
            options: ["Real headers or docs, a clean build, and a test", "Longer prompts only", "A second assistant's opinion only", "Trusting familiar-sounding names"],
            answer: "Real headers or docs, a clean build, and a test",
            explanation: "Each layer catches a different failure: names, types and behavior. Opinions and familiar names are not evidence.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-verification",
    levels: [
      [
        {
          teach:
            "**Verification** asks: did we build the thing right? Does the code do what it should? **Validation** asks: did we build the right thing? Does it meet the real need?\n\nFor AI-generated code you need both. A function can be perfectly implemented (verified) and still solve the wrong problem (not validated).",
          question: {
            type: "mcq",
            prompt: "Code passes every test but does not solve what the user needed. Which check failed?",
            options: ["Validation", "Verification", "Compilation", "Formatting"],
            answer: "Validation",
            explanation: "Passing tests suggests it was built correctly, but it is not the right thing. That is a validation failure.",
          },
        },
        {
          teach:
            "A **gate** is a check that code must pass before it moves forward. Common gates: the code **builds**, **tests pass**, a **static analyzer** finds no serious issues, and a human **reviews** it.\n\nTreat AI output like code from a stranger: it passes the same gates as everything else, with no shortcuts.",
          question: {
            type: "mcq",
            prompt: "How should AI-generated code be treated at the gates?",
            options: ["Exactly like any other code", "With fewer checks because it is fast", "With no review", "Only with a visual look"],
            answer: "Exactly like any other code",
            explanation: "Origin does not lower the bar. If anything, unfamiliar code deserves the full set of checks.",
          },
        },
        {
          teach:
            "**Static analysis** inspects code without running it, looking for likely bugs such as unused values, null dereferences or missed returns. Compiler warnings are the simplest form: compile with `-Wall -Wextra` on GCC or Clang to enable many useful ones.\n\nTreat new warnings in generated code as real findings, not noise.",
          question: {
            type: "fill",
            prompt: "Inspecting code for likely bugs without running it is called what kind of analysis? (one word)",
            answer: "static",
            explanation: "Static analysis examines the code as text and structure. Dynamic checks, such as sanitizers, examine it while running.",
          },
        },
        {
          teach:
            "**Sanitizers** are tools that watch your program as it runs and report memory and undefined-behavior bugs. With GCC or Clang you enable AddressSanitizer using `-fsanitize=address`. It reports things like out-of-bounds access and use after free with a clear message.\n\nThey catch bugs that tests may pass over without noticing.",
          question: {
            type: "truefalse",
            prompt: "A sanitizer can report a memory bug even when the test that triggered it still passes.",
            answer: "true",
            explanation: "A bug like an out-of-bounds read can leave the test result unchanged. The sanitizer sees the illegal access itself.",
          },
        },
      ],
      [
        {
          teach:
            "Run the gates in a fixed order, fastest first: format and lint, build with warnings, unit tests, sanitizer run, then review. If an early gate fails, you do not waste time on the later ones.\n\n```bash\ncmake --build build && ctest --test-dir build\n```\n\nThe `&&` means the tests only run if the build succeeded.",
          question: {
            type: "mcq",
            prompt: "In `cmake --build build && ctest --test-dir build`, when do the tests run?",
            options: ["Only if the build succeeded", "Always, even if the build fails", "Before the build", "Only if the build failed"],
            answer: "Only if the build succeeded",
            explanation: "`&&` runs the second command only when the first returns success (exit code 0).",
          },
        },
        {
          teach:
            "Build a test target with sanitizers on. In CMake you can add the flags for a debug build:\n\n```bash\ncmake -S . -B build-asan \\\n  -DCMAKE_CXX_FLAGS=\"-fsanitize=address,undefined -g\"\n```\n\n`address` finds memory errors, `undefined` finds undefined behavior such as signed overflow, and `-g` adds symbols so the report shows line numbers.",
          question: {
            type: "mcq",
            prompt: "What does adding `-g` do in the sanitizer build?",
            options: ["Adds debug symbols so reports show line numbers", "Makes the code faster", "Turns off warnings", "Removes the sanitizer"],
            answer: "Adds debug symbols so reports show line numbers",
            explanation: "Without symbols the report shows only raw addresses. The flag does not change speed or disable checks.",
          },
        },
        {
          teach:
            "Another useful tool on Linux is **Valgrind**, which runs your program on a simulated CPU and reports invalid memory use and leaks. It is slower than sanitizers but needs no recompiling.\n\nFor embedded work, you often run unit tests on a PC with these tools, and use hardware tests for what only the device can show.",
          question: {
            type: "mcq",
            prompt: "Why run firmware logic as unit tests on a PC with sanitizers or Valgrind?",
            options: ["They find memory bugs that device runs may hide", "They test the real hardware timing", "They replace on-device testing", "They compile code for the device"],
            answer: "They find memory bugs that device runs may hide",
            explanation: "PC tools give strong memory checking. They cannot test real hardware timing, so device testing is still needed.",
          },
        },
        {
          teach:
            "Ask the assistant to help write **tests first** for its own change, based on the requirement, then check that the generated code makes them pass. Keep the tests you wrote from the spec separate from tests it derives from the code, because the spec ones are the independent check.",
          question: {
            type: "truefalse",
            prompt: "Tests written from the requirement are a more independent check than tests derived only from the generated code.",
            answer: "true",
            explanation: "Tests derived from the code just confirm what it does. Spec-based tests can reveal that it does the wrong thing.",
          },
        },
      ],
      [
        {
          teach:
            "A green pipeline is not proof. Gates only catch what they were built to catch. Passing tests with weak assertions, clean static analysis and a clean sanitizer run can all coexist with a wrong behavior.\n\nThe question is always: what could still be wrong that these checks cannot see?",
          question: {
            type: "mcq",
            prompt: "Every gate is green. What does that tell you?",
            options: ["No known check failed, but gaps may remain", "The code is certainly correct", "No review is needed", "The requirement is met"],
            answer: "No known check failed, but gaps may remain",
            explanation: "Checks only cover what they test. Absence of failures is not proof of correctness.",
          },
        },
        {
          teach:
            "Some problems need **different evidence**: timing needs measurement on real hardware, concurrency needs stress runs and tools like ThreadSanitizer (`-fsanitize=thread`), and requirements need a human to confirm.\n\nMatch the check to the risk. A memory sanitizer will never find a race condition.",
          question: {
            type: "mcq",
            prompt: "Which tool is aimed at finding data races?",
            options: ["ThreadSanitizer", "AddressSanitizer", "A code formatter", "A spell checker"],
            answer: "ThreadSanitizer",
            explanation: "ThreadSanitizer watches thread accesses for races. AddressSanitizer targets memory errors instead.",
          },
        },
        {
          teach:
            "Never let the assistant **weaken a gate** to get a green result: deleting a failing test, adding `// NOLINT`, loosening an assertion, or disabling a sanitizer. These make the pipeline pass without making the code correct.\n\nIf a gate fails, fix the code or understand why the gate is wrong, and say so explicitly.",
          question: {
            type: "mcq",
            prompt: "A generated change makes a failing test pass by deleting the test. What is the right response?",
            options: ["Reject it and fix the code instead", "Accept it, the pipeline is green", "Delete more tests", "Disable the sanitizer too"],
            answer: "Reject it and fix the code instead",
            explanation: "Removing the check hides the failure and leaves the bug. A gate should change only with a justified reason.",
          },
        },
        {
          teach:
            "Record what you verified and how, in the pull request: which tests ran, which sanitizers, what was checked by hand, and what was **not** checked. Honest notes about the gaps help reviewers focus and prevent false confidence.",
          question: {
            type: "truefalse",
            prompt: "A pull request should state what was not verified as well as what was.",
            answer: "true",
            explanation: "Naming the gaps helps reviewers spend attention where it is most needed.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-workflows",
    levels: [
      [
        {
          teach:
            "A **workflow** is a repeatable way of doing a kind of task. Instead of inventing a new prompt each time, you follow the same steps: gather context, ask in a known shape, check the result. Repeating a good process gives consistent quality and saves effort.\n\nAn AI workflow is one where an assistant does part of the steps.",
          question: {
            type: "mcq",
            prompt: "What is the benefit of a repeatable workflow?",
            options: ["Consistent quality with less effort", "It removes all checking", "It avoids planning", "It makes the assistant smarter"],
            answer: "Consistent quality with less effort",
            explanation: "A known process is easy to follow and improve. It does not change the assistant or remove the need for checking.",
          },
        },
        {
          teach:
            "A **prompt template** is a prompt with blanks you fill in each time:\n\n```text\nTask: review this diff for {{focus}}.\nContext: {{context}}\nOutput: findings with line, why, fix.\n```\n\nTemplates save typing and make sure you never forget important parts, like the output format.",
          question: {
            type: "mcq",
            prompt: "What are the `{{ }}` parts in a prompt template?",
            options: ["Blanks you fill in for each use", "Comments the assistant ignores", "Code to compile", "Secret keys"],
            answer: "Blanks you fill in for each use",
            explanation: "Placeholders mark what changes each time. The rest stays fixed.",
          },
        },
        {
          teach:
            "A **checklist** records the steps a human does around the assistant, for example: 1) remove secrets, 2) write the context, 3) run the template, 4) build and test the result, 5) review before commit.\n\nIt is a short list, but it keeps steps like the secrets check from being forgotten when you are busy.",
          question: {
            type: "fill",
            prompt: "A short list of steps you tick off each time is called a what?",
            answer: "checklist",
            explanation: "A checklist protects against skipped steps, especially important ones such as removing secrets.",
          },
        },
        {
          teach:
            "Teams benefit from **shared conventions**: where templates live, which assistant is approved, what data may be shared, and how AI-assisted work is noted in a pull request. Written down, a new teammate can start well on day one.",
          question: {
            type: "truefalse",
            prompt: "Writing down team conventions for AI use helps new teammates follow the same practices.",
            answer: "true",
            explanation: "Shared written rules make good practice the default for everyone.",
          },
        },
      ],
      [
        {
          teach:
            "Build a template for one real task, such as implementation planning, with sections for inputs, constraints, output and checks:\n\n```text\nInputs: ticket summary (no internal names), file list\nConstraints: {{constraints}}\nOutput: ordered steps, tests per step, risks\nDo not write code yet.\n```\n\nStore it in the repo, for example in a `docs/prompts/` folder.",
          question: {
            type: "mcq",
            prompt: "Why store templates in the repo?",
            options: ["Everyone can find, reuse and improve them", "They run automatically", "They replace documentation", "They make builds faster"],
            answer: "Everyone can find, reuse and improve them",
            explanation: "Version-controlled templates are shared and reviewable. They do not run on their own.",
          },
        },
        {
          teach:
            "Build the **verification step into the workflow**. A planning workflow ends with 'a human reads the plan'. A code workflow ends with 'build, tests, sanitizers, review'. If the check is part of the steps, it is much less likely to be skipped under time pressure.",
          question: {
            type: "mcq",
            prompt: "Where should verification be in an AI workflow?",
            options: ["Written into the steps, not optional", "Left to chance", "Only done by the assistant", "Skipped for small changes"],
            answer: "Written into the steps, not optional",
            explanation: "A written step is repeated every time. Optional checks tend to be dropped when you are rushed.",
          },
        },
        {
          teach:
            "Keep **separate templates for separate jobs**: planning, debugging, review and docs have different goals. One giant template that tries to do everything is long, unclear, and hard to maintain.\n\nName them clearly, such as `plan.md`, `debug.md`, `review.md`.",
          question: {
            type: "truefalse",
            prompt: "One huge template for every kind of task is easier to maintain than several focused ones.",
            answer: "false",
            explanation: "Focused templates are clearer and easier to improve. A giant one becomes confusing and rarely fits any task well.",
          },
        },
        {
          teach:
            "Include the **data rules** in the workflow: use only the approved assistant, strip secrets and proprietary names, share the minimum. Put it at the top of the checklist so it is the first thing done every time, not an afterthought.",
          question: {
            type: "mcq",
            prompt: "Where in the checklist should the data-handling step go?",
            options: ["First, before anything is shared", "Last, after sending", "Nowhere, it is obvious", "Only for large files"],
            answer: "First, before anything is shared",
            explanation: "Once data is sent, it cannot be taken back. The check must come before sharing.",
          },
        },
      ],
      [
        {
          teach:
            "Templates **rot**. Tools, tickets and team rules change. Give each template an owner and a date, and review them now and then. Delete templates nobody uses.\n\nAn out-of-date template spreads old mistakes faster than no template.",
          question: {
            type: "mcq",
            prompt: "How do you keep templates healthy over time?",
            options: ["Give them an owner and review them regularly", "Write them once and forget them", "Let everyone edit without review", "Make them longer each time"],
            answer: "Give them an owner and review them regularly",
            explanation: "Ownership and regular review keep them current. Unreviewed edits and constant growth make them worse.",
          },
        },
        {
          teach:
            "Improve workflows with **evidence**. When a template produces a bad result, find out why, then change the template and note it. Keep a few examples of good and bad outputs.\n\nThis is the same loop as engineering anywhere: observe, change one thing, check again.",
          question: {
            type: "mcq",
            prompt: "A template keeps producing answers with the wrong output format. What do you do?",
            options: ["Fix the template's output instruction and re-test", "Blame the assistant and stop using it", "Add more unrelated text", "Ignore it"],
            answer: "Fix the template's output instruction and re-test",
            explanation: "The template is the part you control. Make one change and re-check to see if it helped.",
          },
        },
        {
          teach:
            "A workflow must not **hide judgment**. A rule like 'accept the assistant's plan if it looks good' removes the human check. Good workflows keep the engineer's decisions explicit: choose the approach, accept or reject the findings, sign off on the result.",
          question: {
            type: "truefalse",
            prompt: "A good AI workflow keeps the engineer's decisions explicit instead of accepting output automatically.",
            answer: "true",
            explanation: "Responsibility stays with the engineer. Automatic acceptance defeats the purpose of verification.",
          },
        },
        {
          teach:
            "Adopt workflows gradually. Start with one or two high-value, low-risk tasks, such as summarizing logs or drafting docs, and expand once the checks are working. Rolling out everywhere at once makes it hard to see what helps and what causes problems.",
          question: {
            type: "mcq",
            prompt: "What is a sensible way to roll out AI workflows in a team?",
            options: ["Start with a few low-risk tasks and expand", "Use them on every task immediately", "Use them only on safety-critical code first", "Avoid measuring anything"],
            answer: "Start with a few low-risk tasks and expand",
            explanation: "Small, low-risk starts let you learn safely. Safety-critical code is the worst place to experiment first.",
          },
        },
      ],
    ],
  },
  {
    skillId: "ai-measuring-gains",
    levels: [
      [
        {
          teach:
            "Everyone has a feeling that AI makes them faster. A feeling is not a measurement. To know if an assistant helps, you compare against a **baseline**: how long a task normally takes **without** it.\n\nWithout a baseline, any number you quote is a guess.",
          question: {
            type: "mcq",
            prompt: "What is a baseline?",
            options: ["How long a task normally takes without the tool", "The fastest time ever recorded", "The tool's price", "A prediction by the assistant"],
            answer: "How long a task normally takes without the tool",
            explanation: "A baseline is the comparison point. Without it you cannot say whether anything improved.",
          },
        },
        {
          teach:
            "**Measured** time comes from a real record, such as a stopwatch, or timestamps in your tracker. **Estimated** time is a guess ('it probably saved an hour'). People tend to overestimate savings, because the quick wins are memorable.\n\nPrefer measured numbers and label estimates as estimates.",
          question: {
            type: "mcq",
            prompt: "Which is a measured saving?",
            options: ["Timed: 25 minutes before, 10 minutes after", "I think it saved a lot", "It felt much faster", "Probably an hour"],
            answer: "Timed: 25 minutes before, 10 minutes after",
            explanation: "It comes from recorded times. The other statements are impressions or guesses.",
          },
        },
        {
          teach:
            "Count the **whole cost**. Time with an assistant includes writing the prompt, waiting, reading the answer, **verifying it** and fixing mistakes. If the code is produced in two minutes but checked for forty, the real time is forty-two.\n\nNet gain is the time saved minus the time spent on all of those steps.",
          question: {
            type: "fill",
            prompt: "Time saved minus time spent prompting, checking and fixing is the what gain? (one word)",
            answer: "net",
            explanation: "Net gain subtracts verification and rework. Gross savings that ignore them overstate the benefit.",
          },
        },
        {
          teach:
            "Being **honest** means reporting both wins and failures. A task where the assistant cost you time is useful data too, because it shows where the tool does not fit. A fair record includes tasks that went badly, not only the impressive ones.",
          question: {
            type: "truefalse",
            prompt: "Tasks where the assistant made things slower should be recorded as well.",
            answer: "true",
            explanation: "Leaving out the failures biases the results. Honest accounting shows where the tool helps and where it does not.",
          },
        },
      ],
      [
        {
          teach:
            "Keep a simple **log** of tasks. Columns: task type, baseline estimate (from past similar tasks), actual time with the assistant, verification time, and notes.\n\n```text\ntask, baseline_min, actual_min, verify_min, note\nunit tests, 45, 15, 10, edits needed\n```\n\nTen honest rows tell you more than a general impression.",
          question: {
            type: "mcq",
            prompt: "Why record verification time as its own column?",
            options: ["It shows the true cost of trusting the output", "It makes the table wider", "It is required by the assistant", "It lowers the baseline"],
            answer: "It shows the true cost of trusting the output",
            explanation: "Verification is part of the real cost. Hiding it inside other numbers makes the gain look larger.",
          },
        },
        {
          teach:
            "Compute the net saving with simple arithmetic. For the row above: the assistant task took 15 minutes plus 10 minutes of verification, so 25 minutes in total, against a baseline of 45. The net saving is 45 minus 25, which is 20 minutes.",
          question: {
            type: "output",
            prompt: "What does this print?",
            code: "baseline = 45\nactual = 15\nverify = 10\nprint(baseline - (actual + verify))",
            options: ["20", "30", "35", "10"],
            answer: "20",
            explanation: "Total time with the assistant is 15 + 10 = 25, and 45 - 25 = 20. Forgetting verification would give 30, which overstates the gain.",
          },
        },
        {
          teach:
            "Group the results by **task type**. An assistant may help a lot with boilerplate tests and docs, and little with a subtle concurrency bug. Averages across everything hide this. Per-type numbers tell you where to use the tool and where to skip it.",
          question: {
            type: "mcq",
            prompt: "Why break results down by task type?",
            options: ["The tool helps unevenly across kinds of work", "To make the report longer", "Because averages are always wrong", "To avoid measuring time"],
            answer: "The tool helps unevenly across kinds of work",
            explanation: "Gains differ by task. An overall average can hide both great fits and poor ones.",
          },
        },
        {
          teach:
            "Choose the baseline carefully. Use your own past times for similar tasks, or a teammate's, not an idealized best case. A fair comparison is a typical earlier task of similar size, ideally from the same code area.",
          question: {
            type: "truefalse",
            prompt: "A fair baseline uses typical past times for similar tasks, not an idealized best case.",
            answer: "true",
            explanation: "An unrealistically slow or fast baseline distorts the result. Typical similar tasks give a fair comparison.",
          },
        },
      ],
      [
        {
          teach:
            "Beware of **hidden costs** that do not show up in the task timer: bugs that escape and are fixed later, review time spent by teammates on larger or messier changes, and time learning a new tool. A saving today that creates a bug next month is not a saving.",
          question: {
            type: "mcq",
            prompt: "Generated code saves you an hour but causes a bug fixed two weeks later at a cost of three hours. What is the real result?",
            options: ["A net loss of two hours", "A net gain of one hour", "A net gain of three hours", "No effect"],
            answer: "A net loss of two hours",
            explanation: "One hour saved minus three hours of later rework leaves a two-hour loss. Counting only the immediate saving is misleading.",
          },
        },
        {
          teach:
            "Watch for **bias**. You know when you are using the assistant, and you may pick easy tasks for it. That makes the results look better than reality. Reduce it by choosing tasks for AI assistance without looking at difficulty first, or by comparing similar tasks fairly.",
          question: {
            type: "mcq",
            prompt: "You only use the assistant on easy tasks and compare to your average task. What is the problem?",
            options: ["The comparison is biased in favor of the tool", "The comparison is perfectly fair", "It makes the baseline too low", "It cannot be measured"],
            answer: "The comparison is biased in favor of the tool",
            explanation: "Easy tasks are quick anyway, so the tool gets credit it did not earn. Compare similar tasks.",
          },
        },
        {
          teach:
            "Measure **quality** as well as time. Count review comments, defects found later, and test failures. Faster output that needs twice as many fixes is not an improvement. Honest accounting reports time and quality together, side by side, so a speed gain is never bought with extra defects.",
          question: {
            type: "truefalse",
            prompt: "Faster delivery is a gain even if the quality gets worse.",
            answer: "false",
            explanation: "Lower quality shifts the cost to rework and later bugs. Time and quality must be judged together.",
          },
        },
        {
          teach:
            "Report results with their **limits**: small sample size, a few task types, one person's data. 'Across ten tasks, net saving was about 30 percent on test writing, near zero on debugging' is honest and useful. Avoid claims you cannot support with your log.",
          question: {
            type: "mcq",
            prompt: "Which statement is best supported by ten logged tasks?",
            options: ["Across ten tasks, test writing saved time on net; debugging did not", "AI makes every engineer 10x faster", "AI never helps", "The tool will save a year of work"],
            answer: "Across ten tasks, test writing saved time on net; debugging did not",
            explanation: "It states only what the small sample shows. The other claims go far beyond the data.",
          },
        },
      ],
    ],
  },
];
