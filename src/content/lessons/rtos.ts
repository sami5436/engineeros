import type { LessonSeed } from "../types";

const md = (...lines: string[]) => lines.join("\n");

export const rtosLessons: LessonSeed[] = [
  {
    skillId: "rtos-architecture",
    title: "What an RTOS Kernel Actually Is",
    objective: "Describe the parts of an RTOS kernel and explain what 'real-time' means beyond 'fast'.",
    explanation: md(
      "An RTOS kernel is a small library linked into your firmware. It gives you tasks (threads), a scheduler, a tick source, and synchronization services. There is no process isolation by default: everything shares one address space.",
      "",
      "Core pieces:",
      "- **Task control block (TCB)**: per-task state (priority, stack pointer, list links).",
      "- **Per-task stack**: each task needs its own, sized by you.",
      "- **Scheduler**: picks the highest-priority ready task.",
      "- **Tick**: a periodic timer interrupt (SysTick on Cortex-M) that drives delays and timeouts.",
      "- **Idle task**: created automatically by FreeRTOS when the scheduler starts, so the CPU always has something to run. It also frees deleted tasks' memory.",
      "",
      "```c",
      "void vBlink(void *pv) {",
      "  for (;;) {",
      "    toggle_led();",
      "    vTaskDelay(pdMS_TO_TICKS(500));",
      "  }",
      "}",
      "int main(void) {",
      "  xTaskCreate(vBlink, \"blink\", 256, NULL, 1, NULL);",
      "  vTaskStartScheduler(); /* never returns if it started */",
      "}",
      "```",
      "",
      "**Real-time does not mean fast.** It means the response time has a provable upper bound. A system that answers in 1 ms on average but sometimes takes 80 ms is not real-time. A system that always answers within 20 ms is, if 20 ms meets the deadline. Hard real-time means a missed deadline is a failure. Soft means it degrades quality.",
      "",
      "Tasks are normally infinite loops that block on something (delay, queue, semaphore) so lower-priority tasks and idle can run."
    ),
    whyItMatters: "Every firmware bug report about 'the device froze' starts with understanding what the kernel was doing: which task ran, who was blocked, and whether idle ever got CPU. This mental model is the base for every other RTOS skill.",
    estimatedMinutes: 30,
    exercise: md(
      "Build the FreeRTOS POSIX/Linux simulator port demo (or Zephyr `native_sim` hello world) on your laptop.",
      "",
      "1. Create two tasks at different priorities that each print a line and then block with `vTaskDelay`.",
      "2. Add a `vApplicationIdleHook` (set `configUSE_IDLE_HOOK` to 1) that increments a counter.",
      "3. Print the idle counter once per second from a third task.",
      "",
      "Optional hardware variant: do the same on any Cortex-M dev board and toggle an LED instead of printing.",
      "",
      "Done when: both tasks print on schedule, and the idle counter grows between prints (proving idle runs when everyone is blocked)."
    ),
    advancedChallenge: md(
      "Remove the `vTaskDelay` from the higher-priority task and observe what happens to the lower task and to idle. Then fix it with `vTaskDelayUntil` and write 5 lines explaining why the system recovered. Bonus: log which task ran at every tick using `traceTASK_SWITCHED_IN` and compute CPU share per task."
    ),
    resourceIds: ["freertos-docs", "zephyr-docs", "embedded-artistry"],
    questions: [
      {
        type: "mcq",
        prompt: "What best defines a real-time operating system?",
        options: ["It has the highest throughput", "It guarantees a bounded worst-case response time", "It always uses preemptive scheduling", "It never uses dynamic memory"],
        answer: "It guarantees a bounded worst-case response time",
        explanation: "Real-time is about predictability: the worst case is bounded and known, not that the average is fast."
      },
      {
        type: "truefalse",
        prompt: "In FreeRTOS the idle task is created automatically when the scheduler starts.",
        answer: "true",
        explanation: "vTaskStartScheduler creates the idle task so there is always a ready task to run."
      },
      {
        type: "fill",
        prompt: "Which FreeRTOS function starts the scheduler?",
        answer: "vTaskStartScheduler",
        explanation: "vTaskStartScheduler creates the idle task, starts the tick and begins running tasks. It only returns if there was not enough heap."
      },
      {
        type: "mcq",
        prompt: "Which resource does every task own privately in an RTOS?",
        options: ["Its own heap", "Its own stack", "Its own address space", "Its own tick timer"],
        answer: "Its own stack",
        explanation: "Each task has its own stack and TCB. Heap, peripherals and address space are shared."
      }
    ],
    flashcards: [
      { front: "Hard vs soft real-time?", back: "Hard: a missed deadline is a system failure. Soft: a missed deadline degrades quality but is tolerable." },
      { front: "What is the RTOS tick?", back: "A periodic timer interrupt (SysTick on Cortex-M) that advances kernel time, unblocks delayed tasks and triggers time slicing." },
      { front: "Why must tasks usually block somewhere in their loop?", back: "So lower-priority tasks and the idle task get CPU time. A task that never blocks starves everything below it." }
    ]
  },
  {
    skillId: "rtos-scheduling",
    title: "Fixed-Priority Scheduling and Context Switches",
    objective: "Predict which task runs next given priorities, blocked states and time slicing.",
    explanation: md(
      "Most RTOSes use **fixed-priority preemptive scheduling**: the kernel always runs the highest-priority task that is *Ready*. A task is in one of a few states: Running, Ready, Blocked (waiting for a delay, queue, semaphore), or Suspended.",
      "",
      "Kernels keep a **ready list per priority**. FreeRTOS uses a higher number for higher priority (idle is 0). Zephyr is the opposite: a lower number is higher priority, and negative values are cooperative threads.",
      "",
      "When several tasks share the top ready priority, FreeRTOS round-robins them on each tick if `configUSE_TIME_SLICING` is 1 (the default). Tasks at lower priorities get nothing while a higher one is ready.",
      "",
      "A **context switch** saves the running task's registers on its stack, stores the stack pointer in the TCB, picks the next task and restores its registers. On Cortex-M this is done in the PendSV handler, which runs at the lowest interrupt priority so it never delays real ISRs.",
      "",
      "```c",
      "xTaskCreate(vHigh, \"hi\", 256, NULL, 3, NULL);",
      "xTaskCreate(vLow,  \"lo\", 256, NULL, 1, NULL);",
      "/* vLow only runs while vHigh is Blocked */",
      "```",
      "",
      "Key insight: priority decides *who runs*, not *how long*. A high-priority task that never blocks starves the rest. Design tasks as event-driven loops that block."
    ),
    whyItMatters: "Starvation and 'low-priority task never runs' bugs are common on-call pages. You can only diagnose them if you can simulate the ready lists in your head.",
    estimatedMinutes: 30,
    exercise: md(
      "In the FreeRTOS POSIX simulator (or Zephyr `native_sim`):",
      "",
      "1. Create three tasks at priorities 1, 2, 2. Each one increments its own counter in a busy loop (no blocking) for the first run.",
      "2. After 5 seconds print the counters from a monitor task at priority 3 that sleeps with `vTaskDelay`.",
      "3. Run again with `configUSE_TIME_SLICING` set to 0.",
      "",
      "Done when: you can show that the priority-1 counter stays near zero, the two priority-2 counters are roughly equal with slicing on, and only one of them advances with slicing off."
    ),
    advancedChallenge: md(
      "Write a small C++ model of a fixed-priority scheduler (array of ready queues, tick function, `block`/`unblock`) and replay a trace of events to produce a Gantt-style text output. Compare it against real FreeRTOS trace output for the same scenario."
    ),
    resourceIds: ["freertos-docs", "zephyr-docs", "arm-developer"],
    questions: [
      {
        type: "mcq",
        prompt: "In FreeRTOS, tasks at priority 1 and priority 3 are both Ready. Which runs?",
        options: ["Priority 1", "Priority 3", "They alternate each tick", "Whichever was created first"],
        answer: "Priority 3",
        explanation: "In FreeRTOS a higher number means higher priority, and the scheduler always runs the highest ready priority."
      },
      {
        type: "truefalse",
        prompt: "In Zephyr, a numerically lower priority value means a higher priority.",
        answer: "true",
        explanation: "Zephyr is the reverse of FreeRTOS: priority 0 beats priority 5, and negative values denote cooperative threads."
      },
      {
        type: "fill",
        prompt: "Which FreeRTOSConfig.h macro enables round-robin among equal-priority tasks?",
        answer: "configUSE_TIME_SLICING",
        explanation: "With configUSE_TIME_SLICING set to 1, equal-priority ready tasks share the CPU on each tick."
      },
      {
        type: "mcq",
        prompt: "On Cortex-M, which exception typically performs the context switch?",
        options: ["HardFault", "SysTick", "PendSV", "NMI"],
        answer: "PendSV",
        explanation: "SysTick drives the tick, but the actual switch is deferred to PendSV, which runs at the lowest priority."
      }
    ],
    flashcards: [
      { front: "What are the four FreeRTOS task states?", back: "Running, Ready, Blocked, Suspended." },
      { front: "Why does a context switch happen in PendSV and not directly in SysTick?", back: "PendSV is lowest priority, so the switch never preempts or delays other ISRs. SysTick just pends it." },
      { front: "What is starvation?", back: "A lower-priority task never runs because higher-priority tasks are always Ready." }
    ]
  },
  {
    skillId: "rtos-preemptive-coop",
    title: "Preemptive vs Cooperative Scheduling",
    objective: "Compare preemptive and cooperative scheduling and choose between them for a latency requirement.",
    explanation: md(
      "In **preemptive** scheduling, the kernel can take the CPU from a running task the moment a higher-priority task becomes Ready (for example after an ISR gives a semaphore). Response time to the top-priority event is short and does not depend on what the current task is doing.",
      "",
      "In **cooperative** scheduling, a switch happens only when the running task blocks, delays or yields. In FreeRTOS set `configUSE_PREEMPTION` to 0 and call `taskYIELD()` at safe points. Zephyr lets you mix both: threads with negative priority (`K_PRIO_COOP(n)`) are cooperative and are never preempted by other threads, while `K_PRIO_PREEMPT(n)` threads are preemptible.",
      "",
      "Trade-offs:",
      "- Preemptive: low latency for urgent work, but any shared data needs locking because a switch can occur between any two instructions.",
      "- Cooperative: fewer races (you only switch at known points) and cheaper, but worst-case latency equals the longest stretch any task runs without yielding.",
      "",
      "```c",
      "/* Cooperative friendly: yield in long loops */",
      "for (size_t i = 0; i < n; i++) {",
      "  process(buf[i]);",
      "  if ((i & 0xFF) == 0) taskYIELD();",
      "}",
      "```",
      "",
      "Even in a preemptive system, ISRs still preempt everything. And a lower-priority task holding a lock can still delay a high-priority one, which leads to priority inversion."
    ),
    whyItMatters: "Choosing preemption affects your latency budget and your locking strategy. Many legacy bootloader and safety-island codebases are cooperative on purpose, and you need to know why before you 'fix' them.",
    estimatedMinutes: 30,
    exercise: md(
      "Using the FreeRTOS POSIX simulator:",
      "",
      "1. Create a low-priority task that does a 200 ms busy loop, and a high-priority task that waits on a semaphore given by a timer callback every 50 ms. Timestamp when the high task actually runs.",
      "2. Run with `configUSE_PREEMPTION` 1, then 0 (add `taskYIELD()` only at the end of the busy loop).",
      "3. Record the maximum delay between the semaphore give and the high task running in each mode.",
      "",
      "Done when: you have a table showing roughly under 1 ms latency with preemption versus up to about 200 ms cooperative, and one sentence on why."
    ),
    advancedChallenge: md(
      "Add yield points to the busy loop so the cooperative worst-case latency drops to under 10 ms, then compare the throughput cost against the preemptive build. Write a short recommendation: when would you ship each configuration?"
    ),
    resourceIds: ["freertos-docs", "zephyr-docs", "embedded-artistry"],
    questions: [
      {
        type: "mcq",
        prompt: "With configUSE_PREEMPTION set to 0, when can a context switch occur?",
        options: ["On every tick", "Whenever a higher-priority task becomes Ready", "When the running task blocks or yields", "Only at ISR exit"],
        answer: "When the running task blocks or yields",
        explanation: "Cooperative mode switches only at blocking calls or explicit yields, not on tick or readiness changes."
      },
      {
        type: "truefalse",
        prompt: "In a purely cooperative system, one task that never blocks or yields can starve all other tasks.",
        answer: "true",
        explanation: "No one can take the CPU away, so the other tasks only run if the running task gives it up."
      },
      {
        type: "fill",
        prompt: "In Zephyr, do cooperative threads use negative or positive priority values?",
        answer: "negative",
        explanation: "Negative priorities are cooperative, non-negative ones are preemptible."
      },
      {
        type: "mcq",
        prompt: "What determines worst-case latency to a high-priority event in a cooperative system?",
        options: ["The tick rate", "The longest time a task runs without yielding", "The number of tasks", "The stack size"],
        answer: "The longest time a task runs without yielding",
        explanation: "A ready task has to wait for the current task to reach a yield point, so that stretch is the latency bound."
      }
    ],
    flashcards: [
      { front: "FreeRTOS setting for cooperative scheduling?", back: "configUSE_PREEMPTION set to 0; tasks switch only on block or taskYIELD()." },
      { front: "Main benefit of cooperative scheduling?", back: "Switches occur only at known points, so fewer races and less locking. Cost: latency depends on the longest non-yielding stretch." },
      { front: "Do ISRs preempt tasks in a cooperative kernel?", back: "Yes. Cooperative applies to task-to-task switching only; hardware interrupts still preempt." }
    ]
  },
  {
    skillId: "rtos-interrupts",
    title: "ISRs and Deferred Processing",
    objective: "Write an ISR that does the minimum work and defers the rest to a task using a FromISR API.",
    explanation: md(
      "An **ISR** runs in handler mode, above all tasks. Rules of thumb: keep it short, never block, no `vTaskDelay`, no mutex, no `malloc`, and call only APIs that end in `FromISR`.",
      "",
      "The pattern is **deferred processing**: the ISR clears the hardware flag, captures minimal data, and signals a task that does the heavy work.",
      "",
      "```c",
      "void UART_IRQHandler(void) {",
      "  BaseType_t woken = pdFALSE;",
      "  uint8_t b = UART->DR;           /* read clears flag */",
      "  xQueueSendFromISR(rxQ, &b, &woken);",
      "  portYIELD_FROM_ISR(woken);      /* switch at ISR exit if needed */",
      "}",
      "```",
      "",
      "The `woken` flag (called `pxHigherPriorityTaskWoken`) tells the kernel that the call unblocked a task with higher priority than the one interrupted, so a switch should happen as soon as the ISR returns, not at the next tick.",
      "",
      "On Cortex-M with FreeRTOS, interrupts with a numeric priority *below* `configMAX_SYSCALL_INTERRUPT_PRIORITY` (that is, more urgent) must not call any kernel API. They stay fast but are isolated from the OS. Cortex-M also uses NVIC priorities where a smaller number means higher urgency, and only the top bits are implemented, which is a classic misconfiguration source.",
      "",
      "Zephyr equivalents: `k_sem_give`, `k_msgq_put` with `K_NO_WAIT`, and `k_work_submit` are ISR-safe."
    ),
    whyItMatters: "Calling a blocking API from an ISR or misconfiguring NVIC priority is a top cause of random HardFaults and assert failures in the field. Deferring work keeps interrupt latency low for every other peripheral.",
    estimatedMinutes: 45,
    exercise: md(
      "No hardware needed: use the FreeRTOS POSIX simulator, where a POSIX signal handler or timer thread plays the ISR role, or a Zephyr `native_sim` timer callback.",
      "",
      "1. Simulate a 1 kHz 'interrupt' that pushes a sample into a queue with `xQueueSendFromISR`.",
      "2. A processing task blocks on the queue and computes a moving average.",
      "3. Count samples dropped when the queue is full and log them.",
      "",
      "Done when: with a 1 ms producer and a processing task that sleeps 5 ms per batch, you see dropped-sample counts, and after enlarging the queue or batching they go to zero.",
      "",
      "Hardware variant: use a GPIO or UART interrupt on any Cortex-M board."
    ),
    advancedChallenge: md(
      "Replace the queue with a task notification (`vTaskNotifyGiveFromISR`) plus a lock-free ring buffer that the ISR fills. Measure the ISR duration with a cycle counter (DWT CYCCNT on real hardware, or `clock_gettime` in the simulator) and compare the two designs."
    ),
    resourceIds: ["freertos-docs", "arm-developer", "memfault-interrupt"],
    questions: [
      {
        type: "mcq",
        prompt: "Which call is legal inside an ISR?",
        options: ["vTaskDelay", "xSemaphoreTake with portMAX_DELAY", "xQueueSendFromISR", "malloc"],
        answer: "xQueueSendFromISR",
        explanation: "ISRs must not block, so only FromISR variants are allowed. Delay, blocking take and malloc are not safe there."
      },
      {
        type: "truefalse",
        prompt: "A FreeRTOS mutex can be taken from an ISR using xSemaphoreTakeFromISR.",
        answer: "false",
        explanation: "Mutexes have task ownership and priority inheritance, so they cannot be used from ISRs. Use a binary semaphore or task notification to signal instead."
      },
      {
        type: "fill",
        prompt: "Which macro requests a context switch at the end of an ISR if a higher-priority task was woken?",
        answer: "portYIELD_FROM_ISR",
        explanation: "portYIELD_FROM_ISR(woken) pends the switch so the newly ready task runs as soon as the ISR exits."
      },
      {
        type: "mcq",
        prompt: "What is 'deferred interrupt processing'?",
        options: ["Delaying the interrupt enable", "ISR does minimal work and signals a task to do the rest", "Disabling interrupts during critical code", "Running the ISR at the next tick"],
        answer: "ISR does minimal work and signals a task to do the rest",
        explanation: "The ISR clears the source and signals a task via a queue, semaphore or notification, keeping interrupt latency low."
      }
    ],
    flashcards: [
      { front: "What does pxHigherPriorityTaskWoken tell the kernel?", back: "That a FromISR call unblocked a task with higher priority than the interrupted one, so a switch should happen at ISR exit." },
      { front: "Which interrupts may call FreeRTOS APIs on Cortex-M?", back: "Only those with priority at or below (numerically at or above) configMAX_SYSCALL_INTERRUPT_PRIORITY." },
      { front: "Why keep ISRs short?", back: "Long ISRs add latency to every lower-priority interrupt and to task scheduling, and break deadline guarantees." }
    ]
  },
  {
    skillId: "rtos-mutex-semaphore",
    title: "Mutexes and Semaphores",
    objective: "Pick the right primitive (mutex, binary or counting semaphore) for mutual exclusion versus signaling.",
    explanation: md(
      "Three primitives look similar but have different jobs.",
      "",
      "- **Binary semaphore**: a signal. One side gives, another takes. No owner. Ideal for ISR-to-task notification.",
      "- **Counting semaphore**: a counter of events or free resources (for example 4 free DMA buffers). Created with `xSemaphoreCreateCounting(max, initial)`.",
      "- **Mutex**: mutual exclusion with **ownership**. The task that takes it must be the one that gives it. FreeRTOS mutexes implement priority inheritance (need `configUSE_MUTEXES` set to 1).",
      "",
      "```c",
      "SemaphoreHandle_t m = xSemaphoreCreateMutex();",
      "if (xSemaphoreTake(m, pdMS_TO_TICKS(10)) == pdTRUE) {",
      "  shared_state.update();",
      "  xSemaphoreGive(m);",
      "}",
      "```",
      "",
      "Always use a **timeout** you can handle; `portMAX_DELAY` hides deadlocks. Never take a mutex in an ISR. For a task that must re-lock the same mutex, use `xSemaphoreCreateRecursiveMutex` with `xSemaphoreTakeRecursive`.",
      "",
      "Zephyr equivalents: `k_mutex_lock(&m, K_MSEC(10))` and `k_mutex_unlock`, `k_sem_take`, `k_sem_give`, and `k_sem_init(&s, initial, limit)`.",
      "",
      "Rule of thumb: if you are protecting data, use a mutex. If you are telling someone something happened, use a semaphore or a task notification (which is lighter and faster in FreeRTOS)."
    ),
    whyItMatters: "Using a binary semaphore as a lock loses priority inheritance and caused famous inversion bugs. Knowing which primitive fits is a daily code review topic in firmware teams.",
    estimatedMinutes: 30,
    exercise: md(
      "With the FreeRTOS POSIX simulator or Zephyr `native_sim`:",
      "",
      "1. Create two tasks that increment a shared 32-bit counter 100000 times each, first without protection and then wrapped in a mutex. Print the final value each time.",
      "2. Add a counting semaphore initialized to 3 that models a pool of 3 buffers, with 5 tasks competing for them. Log who holds a buffer at each moment.",
      "",
      "Done when: the unprotected run shows a wrong total at least once (it may take a few runs, or add a yield inside the read-modify-write), the mutex version always prints 200000, and the pool never has more than 3 holders."
    ),
    advancedChallenge: md(
      "Implement a C++ RAII `LockGuard` over the FreeRTOS mutex that takes with a timeout and exposes `bool owns()`. Write host tests with a fake mutex that verifies unlock on every exit path, including early return."
    ),
    resourceIds: ["freertos-docs", "zephyr-docs", "embedded-artistry"],
    questions: [
      {
        type: "mcq",
        prompt: "Which primitive is best for an ISR to wake a handler task?",
        options: ["Mutex", "Recursive mutex", "Binary semaphore", "Critical section"],
        answer: "Binary semaphore",
        explanation: "A binary semaphore is a signal with no owner, and it has a FromISR give. Mutexes cannot be used from ISRs."
      },
      {
        type: "truefalse",
        prompt: "A FreeRTOS mutex implements priority inheritance.",
        answer: "true",
        explanation: "Mutexes temporarily raise the holder's priority to that of the highest-priority waiter. Binary semaphores do not."
      },
      {
        type: "fill",
        prompt: "Which FreeRTOSConfig.h option must be 1 to use mutexes?",
        answer: "configUSE_MUTEXES",
        explanation: "Without configUSE_MUTEXES the mutex creation functions are not available."
      },
      {
        type: "mcq",
        prompt: "A counting semaphore starts at 3. How many non-blocking takes succeed before one fails (no gives)?",
        options: ["2", "3", "4", "Unlimited"],
        answer: "3",
        explanation: "Each successful take decrements the count. After three, the count is 0 and the fourth take with zero timeout fails."
      }
    ],
    flashcards: [
      { front: "Mutex vs binary semaphore, key difference?", back: "A mutex has an owner (same task takes and gives) and priority inheritance. A binary semaphore is an ownerless signal." },
      { front: "Zephyr call to lock a mutex with a 10 ms timeout?", back: "k_mutex_lock(&m, K_MSEC(10)), paired with k_mutex_unlock(&m)." },
      { front: "Why avoid portMAX_DELAY on a lock?", back: "A deadlock or missed give hangs the task forever silently. A bounded timeout lets you detect and log the failure." }
    ]
  },
  {
    skillId: "rtos-queues",
    title: "Message Queues",
    objective: "Use queues to pass data between tasks and from ISRs, including blocking and full-queue behavior.",
    explanation: md(
      "A **queue** is a FIFO that copies items by value. `xQueueCreate(length, itemSize)` allocates storage for `length` items; `xQueueSend` copies your item in, `xQueueReceive` copies it out. Copy semantics mean the sender can reuse its buffer immediately, and queues decouple producer and consumer timing.",
      "",
      "Both sides take a **timeout in ticks**. Sending to a full queue or receiving from an empty one blocks the task for up to that long. A timeout of 0 means do not block. `portMAX_DELAY` means wait forever.",
      "",
      "```c",
      "typedef struct { uint16_t id; int32_t value; } msg_t;",
      "QueueHandle_t q = xQueueCreate(8, sizeof(msg_t));",
      "",
      "/* producer */",
      "msg_t m = { .id = 1, .value = 42 };",
      "xQueueSend(q, &m, pdMS_TO_TICKS(5));",
      "",
      "/* consumer */",
      "if (xQueueReceive(q, &m, pdMS_TO_TICKS(100)) == pdPASS) { handle(m); }",
      "```",
      "",
      "From an ISR use `xQueueSendFromISR` and `xQueueReceiveFromISR`, which never block. For large payloads, queue a **pointer or index** to a buffer from a pool instead of copying kilobytes.",
      "",
      "Zephyr has `k_msgq_put(&q, &item, K_NO_WAIT)` and `k_msgq_get(&q, &item, K_FOREVER)`, backed by `K_MSGQ_DEFINE`.",
      "",
      "Always decide the **overflow policy**: block, drop newest, or overwrite oldest (`xQueueOverwrite` for length-1 queues). Unhandled return codes hide data loss."
    ),
    whyItMatters: "Sensor and comms firmware is mostly producers and consumers. Silent queue overflows show up as 'missing packets' or stale telemetry that is hard to reproduce without counters and good policies.",
    estimatedMinutes: 30,
    exercise: md(
      "In the FreeRTOS POSIX simulator or Zephyr `native_sim`:",
      "",
      "1. Build a producer task (every 10 ms) and a slower consumer (every 25 ms) connected by a queue of 4 items.",
      "2. Count `errQUEUE_FULL` results and log the queue depth with `uxQueueMessagesWaiting`.",
      "3. Try three overflow policies: block with timeout, drop-newest with counter, and `xQueueOverwrite` on a length-1 queue holding the latest value.",
      "",
      "Done when: a table shows drops per policy for 10 seconds, and you can explain which policy suits (a) a log stream and (b) a latest-sensor-reading."
    ),
    advancedChallenge: md(
      "Build a zero-copy design: a pool of 8 fixed buffers, a free queue and a ready queue that carry only buffer indices. Prove with a test that no buffer is ever in both queues, and that buffers are never lost after 1 million iterations."
    ),
    resourceIds: ["freertos-docs", "zephyr-docs", "embedded-artistry"],
    questions: [
      {
        type: "mcq",
        prompt: "How does a FreeRTOS queue transfer an item?",
        options: ["By reference only", "By copying the item bytes", "By moving ownership of the pointer", "By DMA"],
        answer: "By copying the item bytes",
        explanation: "Queues copy items by value. To pass big data you copy a pointer or index instead."
      },
      {
        type: "truefalse",
        prompt: "xQueueSend may be called from an ISR.",
        answer: "false",
        explanation: "ISRs must use xQueueSendFromISR, which never blocks."
      },
      {
        type: "fill",
        prompt: "Which Zephyr function receives an item from a message queue?",
        answer: "k_msgq_get",
        explanation: "k_msgq_get copies the oldest item out, blocking according to its timeout argument."
      },
      {
        type: "output",
        prompt: "What does this code print? (pdPASS is 1, errQUEUE_FULL is 0)",
        code: "QueueHandle_t q = xQueueCreate(2, sizeof(int));\nint v = 7;\nBaseType_t a = xQueueSend(q, &v, 0);\nBaseType_t b = xQueueSend(q, &v, 0);\nBaseType_t c = xQueueSend(q, &v, 0);\nprintf(\"%d %d %d\", a, b, c);",
        options: ["1 1 1", "1 1 0", "1 0 0", "0 0 0"],
        answer: "1 1 0",
        explanation: "The queue holds 2 items. The first two sends succeed, and the third with a zero timeout fails with errQUEUE_FULL (0)."
      }
    ],
    flashcards: [
      { front: "What does queue timeout 0 mean?", back: "Do not block: return immediately if the queue is full (send) or empty (receive)." },
      { front: "How should you pass a 4 KB buffer through a queue?", back: "Queue a pointer or index to a buffer from a pool, so you copy a few bytes and manage ownership explicitly." },
      { front: "Zephyr non-blocking put to a message queue?", back: "k_msgq_put(&q, &item, K_NO_WAIT); it returns an error such as -ENOMSG if full." }
    ]
  },
  {
    skillId: "rtos-event-flags",
    title: "Event Groups and Task Notifications",
    objective: "Wait on one or many conditions using event groups, and know when a task notification is the lighter choice.",
    explanation: md(
      "An **event group** is a set of bits. Tasks or ISRs set bits; waiting tasks block until a chosen combination appears. Unlike a queue, it carries no data, only 'this happened'.",
      "",
      "```c",
      "#define EV_WIFI_UP   (1u << 0)",
      "#define EV_TIME_SYNC (1u << 1)",
      "EventGroupHandle_t eg = xEventGroupCreate();",
      "",
      "/* producer side */",
      "xEventGroupSetBits(eg, EV_WIFI_UP);",
      "",
      "/* waiter: needs BOTH, clears them on exit, waits up to 5 s */",
      "EventBits_t got = xEventGroupWaitBits(eg, EV_WIFI_UP | EV_TIME_SYNC,",
      "                  pdTRUE /*clearOnExit*/, pdTRUE /*waitForAll*/,",
      "                  pdMS_TO_TICKS(5000));",
      "if ((got & (EV_WIFI_UP | EV_TIME_SYNC)) == (EV_WIFI_UP | EV_TIME_SYNC)) { start(); }",
      "```",
      "",
      "Key parameters: `waitForAllBits` pdTRUE means AND, pdFALSE means OR. `clearOnExit` clears the waited bits when the call returns. Setting bits can wake **multiple** tasks (a broadcast), and `xEventGroupSync` builds a rendezvous barrier. Only 24 bits are usable with 32-bit ticks. From an ISR, `xEventGroupSetBitsFromISR` defers the work to the timer daemon task, so it needs timers enabled and has extra latency.",
      "",
      "**Task notifications** are a cheaper per-task mailbox: `xTaskNotifyGive` or `xTaskNotify(..., eSetBits)` from one side and `ulTaskNotifyTake` or `xTaskNotifyWait` on the other. They avoid creating a separate object, but only one task can wait on a notification and only the target task receives it.",
      "",
      "Zephyr: `k_event_init`, `k_event_post`, `k_event_wait`."
    ),
    whyItMatters: "Boot sequencing, connectivity state machines and 'wait for all subsystems ready' logic map directly to event groups. Choosing notifications over semaphores for simple signaling saves RAM and cycles in tight products.",
    estimatedMinutes: 30,
    exercise: md(
      "In the FreeRTOS POSIX simulator or Zephyr `native_sim`:",
      "",
      "1. Start three 'subsystem' tasks that each set their own bit after a random 100-1000 ms init delay.",
      "2. A supervisor waits for all three bits with a 2 s timeout and prints which bit(s) are missing on timeout.",
      "3. Add a second waiter using OR semantics that logs the first subsystem to come up.",
      "",
      "Done when: the supervisor prints 'all up' or the exact missing bit names, and both waiters wake correctly from the same set of events."
    ),
    advancedChallenge: md(
      "Re-implement the supervisor with `xEventGroupSync` as a 3-way barrier so all subsystems start their main loops together. Then replace the ISR-to-task signal with a task notification and compare RAM per object and measured latency."
    ),
    resourceIds: ["freertos-docs", "zephyr-docs", "embedded-artistry"],
    questions: [
      {
        type: "mcq",
        prompt: "In xEventGroupWaitBits, what does waitForAllBits = pdTRUE mean?",
        options: ["Return when any one bit is set", "Return only when all requested bits are set", "Clear the whole group first", "Wait for 24 bits"],
        answer: "Return only when all requested bits are set",
        explanation: "pdTRUE means AND across the requested bits. pdFALSE means OR."
      },
      {
        type: "truefalse",
        prompt: "Setting bits in an event group can unblock several waiting tasks at once.",
        answer: "true",
        explanation: "Event groups broadcast, so every waiter whose condition is satisfied is unblocked (unless clearOnExit removes bits for later waiters)."
      },
      {
        type: "fill",
        prompt: "Which FreeRTOS function sets bits in an event group from a task?",
        answer: "xEventGroupSetBits",
        explanation: "xEventGroupSetBits is the task-context call. From an ISR use xEventGroupSetBitsFromISR."
      },
      {
        type: "mcq",
        prompt: "Which is typically the lightest-weight way to signal exactly one known task?",
        options: ["Event group", "Queue of length 10", "Task notification", "Recursive mutex"],
        answer: "Task notification",
        explanation: "Notifications live in the TCB, so they need no separate kernel object and are faster than semaphores or queues."
      }
    ],
    flashcards: [
      { front: "Event group vs queue?", back: "Event group: bits for 'what happened', supports AND/OR waits and broadcast. Queue: carries data items in order." },
      { front: "Limit of one task notification?", back: "Only the target task can wait on it, and it holds a single value (not a queue of events)." },
      { front: "Zephyr equivalents of set and wait on event bits?", back: "k_event_post to set and k_event_wait to wait, on a struct k_event initialized by k_event_init." }
    ]
  },
  {
    skillId: "rtos-priority-inversion",
    title: "Priority Inversion",
    objective: "Explain how unbounded priority inversion happens and fix it with priority inheritance or a ceiling protocol.",
    explanation: md(
      "**Priority inversion** occurs when a high-priority task H waits for a resource held by a low-priority task L. That alone is bounded: L finishes its critical section and H runs. It becomes **unbounded** when a medium-priority task M preempts L, because M is not blocked on anything, so L cannot release the lock and H is effectively delayed by M.",
      "",
      "Timeline:",
      "1. L takes mutex.",
      "2. H becomes ready, runs, tries to take mutex, blocks.",
      "3. M becomes ready, preempts L (M outranks L).",
      "4. H waits as long as M wants to run.",
      "",
      "This is the bug that famously reset the Mars Pathfinder lander in 1997. The fix was enabling priority inheritance on the shared mutex.",
      "",
      "**Priority inheritance**: while L holds a mutex that H wants, L temporarily runs at H's priority. M can no longer preempt it, L finishes fast, releases, and drops back. FreeRTOS mutexes do this (`xSemaphoreCreateMutex`), but binary semaphores do not. Zephyr's `k_mutex` also applies priority inheritance.",
      "",
      "**Priority ceiling**: each lock has a ceiling equal to the highest priority of any task that uses it, and a holder runs at the ceiling. This also prevents deadlock among ceiling locks but needs static knowledge of users. It is available through POSIX `PTHREAD_PRIO_PROTECT`; stock FreeRTOS does not provide it.",
      "",
      "Mitigations beyond protocol: keep critical sections tiny, avoid sharing locks across wide priority ranges, and prefer message passing."
    ),
    whyItMatters: "Inversion shows up as 'the control loop missed its deadline once a day, only under load' and is nearly impossible to catch without understanding the pattern. Every safety review of an RTOS design asks how it is bounded.",
    estimatedMinutes: 45,
    exercise: md(
      "Reproduce the Pathfinder scenario with plain C++ threads or the FreeRTOS POSIX simulator:",
      "",
      "1. Three tasks at priorities L=1, M=2, H=3. L takes a lock and busy-works 200 ms. H starts 50 ms later and wants the lock. M starts 60 ms later and busy-works 500 ms.",
      "2. First use a **binary semaphore** as the lock and record how long H waits.",
      "3. Switch to a **mutex** (priority inheritance) and record again.",
      "",
      "Done when: you have both wait times, the semaphore case shows H waiting for roughly L plus M's busy time, and the mutex case shows H waiting about only L's remaining time.",
      "",
      "Plain C++ variant: use Linux with `SCHED_FIFO` and a `pthread_mutex` with `PTHREAD_PRIO_INHERIT` (needs sudo)."
    ),
    advancedChallenge: md(
      "Write a deterministic discrete-event simulator of three fixed-priority tasks and one lock in C++, with three lock modes (none, inheritance, ceiling). Output H's worst-case blocking time for each mode and show the ceiling mode matches the analytical bound of one critical section."
    ),
    resourceIds: ["freertos-docs", "zephyr-docs", "embedded-artistry"],
    questions: [
      {
        type: "mcq",
        prompt: "What turns simple priority inversion into unbounded inversion?",
        options: ["A medium-priority task preempting the low-priority lock holder", "A long tick period", "Using a queue", "Too many idle tasks"],
        answer: "A medium-priority task preempting the low-priority lock holder",
        explanation: "The medium task keeps the low holder from running, so the high task is delayed by the medium task's runtime, which has no bound."
      },
      {
        type: "truefalse",
        prompt: "A FreeRTOS binary semaphore provides priority inheritance.",
        answer: "false",
        explanation: "Only mutexes implement priority inheritance. Using a binary semaphore as a lock leaves you exposed to inversion."
      },
      {
        type: "fill",
        prompt: "Which Mars lander famously suffered a priority inversion reset in 1997?",
        answer: "Pathfinder|Mars Pathfinder",
        explanation: "Mars Pathfinder rebooted repeatedly until engineers enabled priority inheritance on the offending mutex."
      },
      {
        type: "mcq",
        prompt: "Under the priority ceiling protocol, what priority does a lock holder run at?",
        options: ["Its own base priority", "The highest priority among tasks that may take the lock", "The idle priority", "The priority of the first waiter"],
        answer: "The highest priority among tasks that may take the lock",
        explanation: "The ceiling is set statically from all potential users, so the holder cannot be preempted by any of them while it holds the lock."
      }
    ],
    flashcards: [
      { front: "How does priority inheritance fix inversion?", back: "The low-priority holder temporarily runs at the priority of the highest-priority waiter, so medium tasks cannot preempt it." },
      { front: "Inheritance vs ceiling: key difference?", back: "Inheritance reacts when a higher task blocks. Ceiling raises the holder immediately to a precomputed level, needing static knowledge of lock users." },
      { front: "Name a design that avoids shared locks across priorities.", back: "Message passing: send requests to a single owner task that serializes access to the resource." }
    ]
  },
  {
    skillId: "rtos-deadlock-race",
    title: "Deadlocks and Race Conditions",
    objective: "Recognize race conditions and lock-order deadlocks and apply fixes that remove them structurally.",
    explanation: md(
      "A **race condition** is a bug where the result depends on interleaving. The classic case is `counter++` from two tasks: it compiles to load, add, store, and a switch between those steps loses an update. `volatile` does not fix this. It stops the compiler from caching a value, but does not make the operation atomic.",
      "",
      "Fixes: protect with a mutex, use `std::atomic` or C11 atomics, use a short critical section (`taskENTER_CRITICAL()` / `taskEXIT_CRITICAL()` in FreeRTOS, which disables interrupts up to the syscall priority), or avoid sharing by passing messages to one owner task.",
      "",
      "A **deadlock** needs four conditions together: mutual exclusion, hold-and-wait, no preemption of locks, and circular wait.",
      "",
      "```c",
      "/* Task 1 */  take(A); take(B); ...",
      "/* Task 2 */  take(B); take(A); ...   /* deadlock risk */",
      "```",
      "",
      "Break any condition to fix it. The most practical rules:",
      "- **Global lock ordering**: always take A before B everywhere.",
      "- **Timeouts**: use `xSemaphoreTake(m, ticks)` and handle failure by releasing and retrying.",
      "- **One lock at a time**: restructure so tasks never hold two.",
      "- **Never call out while holding a lock** (callbacks, logging that takes its own lock).",
      "",
      "Detection: log lock waits over a threshold, add a watchdog that is only fed when tasks make progress, and use tools such as ThreadSanitizer when running code on a host. Races are the harder bug because they depend on timing and vanish under a debugger."
    ),
    whyItMatters: "'Works on my bench, hangs once a week at a customer' is usually a race or deadlock. Structural fixes (ordering, ownership) beat sprinkling delays.",
    estimatedMinutes: 45,
    exercise: md(
      "Using plain C++ threads (`std::thread`) on your laptop:",
      "",
      "1. Write a program where two threads each increment a plain `int` 1,000,000 times. Run it 10 times and note the totals. Fix it with `std::atomic<int>` and with `std::mutex`.",
      "2. Write a deadlock with two `std::mutex` locks taken in opposite order, with a small `sleep_for` between them to make it reliable.",
      "3. Fix it with `std::scoped_lock(a, b)` and then with a fixed lock order.",
      "",
      "Done when: the broken counter prints wrong totals in at least one run, the fixed versions print 2000000 every time, and the deadlock program hangs before the fix and exits after.",
      "",
      "Bonus: build with `-fsanitize=thread` and read the report."
    ),
    advancedChallenge: md(
      "Write a lock-order checker: a wrapper around mutexes that records the order each thread acquires them and aborts with a message when it sees a cycle (A then B in one place, B then A in another). Test it against your deadlock example."
    ),
    resourceIds: ["cppreference", "freertos-docs", "embedded-artistry"],
    questions: [
      {
        type: "mcq",
        prompt: "Which change reliably prevents an AB/BA lock deadlock?",
        options: ["Mark the shared data volatile", "Always acquire locks in one global order", "Increase task priorities", "Increase the stack size"],
        answer: "Always acquire locks in one global order",
        explanation: "A consistent order removes the circular wait condition, so a cycle cannot form."
      },
      {
        type: "truefalse",
        prompt: "Declaring a shared counter volatile makes counter++ atomic.",
        answer: "false",
        explanation: "volatile only prevents compiler caching. The read-modify-write can still be interleaved, so use atomics or a lock."
      },
      {
        type: "fill",
        prompt: "Which FreeRTOS macro starts a short critical section by disabling interrupts?",
        answer: "taskENTER_CRITICAL",
        explanation: "taskENTER_CRITICAL (paired with taskEXIT_CRITICAL) masks interrupts up to the max syscall priority. Keep it very short."
      },
      {
        type: "mcq",
        prompt: "Which is NOT one of the four conditions required for deadlock?",
        options: ["Mutual exclusion", "Circular wait", "Hold and wait", "Priority inheritance"],
        answer: "Priority inheritance",
        explanation: "The four conditions are mutual exclusion, hold and wait, no preemption, and circular wait. Priority inheritance is unrelated."
      }
    ],
    flashcards: [
      { front: "Four conditions for deadlock?", back: "Mutual exclusion, hold-and-wait, no preemption, circular wait. Break any one to prevent it." },
      { front: "Why is counter++ not safe across tasks?", back: "It is load, modify, store. A task switch or interrupt between steps overwrites another update." },
      { front: "Best way to make deadlocks visible instead of silent?", back: "Use bounded timeouts on lock takes, log failures, and feed a watchdog only when tasks make progress." }
    ]
  },
  {
    skillId: "rtos-deadlines",
    title: "Real-Time Deadlines and Rate-Monotonic Analysis",
    objective: "Compute CPU utilization for periodic tasks and apply the rate-monotonic bound to judge schedulability.",
    explanation: md(
      "A periodic task has a period **T** (how often it is released), a worst-case execution time **C** (WCET), and a deadline **D**, often equal to T. **WCET** is the longest it can run on any path, including cache misses and interrupt interference. You get it from measurement under stress plus static analysis, never from one average run.",
      "",
      "Hard deadlines: miss one and the system fails (airbag, motor control). Soft deadlines: a miss degrades quality (UI frame, audio glitch). Firm deadlines: late results are worthless but not catastrophic.",
      "",
      "**Rate-monotonic scheduling (RMS)** assigns fixed priorities by period: shorter period gets higher priority. It is optimal among fixed-priority schemes for independent periodic tasks with D = T.",
      "",
      "Total utilization is U = sum of C_i / T_i. The Liu and Layland bound says that if",
      "",
      "`U <= n * (2^(1/n) - 1)`",
      "",
      "then all deadlines are met. The bound is about 0.828 for n = 2, 0.780 for n = 3, and approaches ln 2, about 0.693, as n grows. It is **sufficient, not necessary**: sets above the bound may still be schedulable, which you check with **response-time analysis**:",
      "",
      "`R = C + sum over higher-priority j of ceil(R / T_j) * C_j`",
      "",
      "Iterate until R converges and check R <= D. Remember to add blocking time from shared locks and interrupt load as extra terms."
    ),
    whyItMatters: "Before you add 'one more task' to a control loop, a quick utilization and response-time check tells you whether you are about to break timing. It is also how you justify a design in safety reviews.",
    estimatedMinutes: 45,
    exercise: md(
      "Write a small C++ (or Python) program that, given tasks (C, T), prints: utilization, the Liu-Layland bound for n tasks, and the worst-case response time of each task using response-time analysis with RMS priorities.",
      "",
      "Test it with (C,T) = (1,4), (2,6), (1,8) and with a set that fails the bound but passes RTA, such as (1,2), (2,4).",
      "",
      "Done when: your tool reports U=0.708 for the first set (below the bound of 0.780) and reports a clear pass with response times for the second set (U=1.0, yet RTA shows the 4 ms task finishing at exactly 4 ms), and you can explain why the bound is conservative.",
      "",
      "Optional: run the same tasks in the FreeRTOS POSIX simulator with busy loops and confirm the measured response times are near your analysis."
    ),
    advancedChallenge: md(
      "Extend the tool with blocking time B_i from a shared mutex (the longest lower-priority critical section) and interrupt overhead. Then compare RMS against earliest-deadline-first (EDF) for a set with U = 0.95, and explain why EDF can schedule it while RMS cannot."
    ),
    resourceIds: ["embedded-artistry", "mit-ocw", "freertos-docs"],
    questions: [
      {
        type: "mcq",
        prompt: "In rate-monotonic scheduling, which task gets the highest priority?",
        options: ["The one with the longest WCET", "The one with the shortest period", "The one created first", "The one with the largest stack"],
        answer: "The one with the shortest period",
        explanation: "RMS assigns higher fixed priority to tasks that run more frequently, which is optimal for fixed-priority scheduling."
      },
      {
        type: "truefalse",
        prompt: "Exceeding the Liu-Layland utilization bound proves that a task set is unschedulable.",
        answer: "false",
        explanation: "The bound is sufficient, not necessary. Sets above it may still pass exact response-time analysis."
      },
      {
        type: "fill",
        prompt: "Task A has C=1 ms, T=4 ms. Task B has C=2 ms, T=8 ms. What is the total CPU utilization (decimal)?",
        answer: "0.5|50%|.5",
        explanation: "U = 1/4 + 2/8 = 0.25 + 0.25 = 0.5."
      },
      {
        type: "mcq",
        prompt: "What does WCET stand for?",
        options: ["Weighted CPU Execution Time", "Worst-Case Execution Time", "Windowed Cycle Elapsed Time", "Wait-Cycle Event Trigger"],
        answer: "Worst-Case Execution Time",
        explanation: "WCET is the longest time a task can take on any path, and it is the input to schedulability analysis."
      }
    ],
    flashcards: [
      { front: "Liu and Layland bound formula?", back: "U <= n * (2^(1/n) - 1). About 0.828 for 2 tasks, 0.780 for 3, tending to ln 2 (about 0.693)." },
      { front: "Hard vs firm vs soft deadline?", back: "Hard: miss means failure. Firm: late result is useless but system survives. Soft: late result still has some value." },
      { front: "Response-time analysis recurrence?", back: "R = C + sum over higher-priority j of ceil(R/Tj)*Cj. Iterate to a fixed point and compare with the deadline." }
    ]
  },
  {
    skillId: "rtos-determinism",
    title: "Deterministic Behavior and Jitter",
    objective: "Identify sources of timing nondeterminism in firmware and apply patterns that keep latency bounded.",
    explanation: md(
      "A deterministic system gives the same bounded timing every time. The enemy is **jitter**: variation in when a periodic action actually happens. Control loops, motor drivers and audio paths care about worst-case jitter more than average speed.",
      "",
      "Common sources of nondeterminism:",
      "- **Dynamic allocation** (`malloc`, `new`) with variable search time and fragmentation.",
      "- **Unbounded loops**, retries without limits, or data-dependent algorithms.",
      "- **Blocking I/O** and `printf` over UART from time-critical tasks.",
      "- **Interrupt storms** and long critical sections that disable interrupts.",
      "- **Priority inversion** (see that lesson).",
      "- **Hardware effects**: cache misses, flash wait states, bus contention with DMA.",
      "- **Using `vTaskDelay` for periodic work**, which adds execution time each loop and drifts.",
      "",
      "```c",
      "TickType_t last = xTaskGetTickCount();",
      "for (;;) {",
      "  vTaskDelayUntil(&last, pdMS_TO_TICKS(10)); /* fixed 10 ms cadence */",
      "  control_step();",
      "}",
      "```",
      "",
      "`vTaskDelayUntil` measures from the previous wake time, so the period does not drift by the work done each cycle.",
      "",
      "Patterns: allocate everything at startup, use fixed-size pools, bound every loop, do logging through a low-priority task with a ring buffer, and measure. On Cortex-M3 and up the DWT cycle counter (`DWT->CYCCNT`) gives cycle-accurate timestamps, and toggling a GPIO and watching it on a logic analyzer shows real jitter."
    ),
    whyItMatters: "Jitter bugs look like 'the motor sometimes stutters' or 'sensor data occasionally late'. Proving a bound is what separates a demo from a product.",
    estimatedMinutes: 45,
    exercise: md(
      "Measure jitter without hardware using the FreeRTOS POSIX simulator or a plain C++ program:",
      "",
      "1. Run a 10 ms periodic loop, first with `vTaskDelay` and then with `vTaskDelayUntil` (or `sleep_for` versus `sleep_until` in C++), where each iteration does about 2 ms of work.",
      "2. Record the timestamp of each wake with a monotonic clock for 1000 iterations.",
      "3. Compute min, max and standard deviation of the period and print a histogram.",
      "",
      "Done when: the `vTaskDelay` variant shows an average period near 12 ms (drift) and the `vTaskDelayUntil` variant holds near 10 ms, and you report max jitter for each.",
      "",
      "Hardware variant: toggle a pin and measure it with a logic analyzer."
    ),
    advancedChallenge: md(
      "Add a background task that calls `malloc` and `free` with random sizes, plus a log task that prints, and re-measure jitter of the control loop. Then remove each source one by one and produce a ranked list of what contributed most to worst-case jitter."
    ),
    resourceIds: ["freertos-docs", "memfault-interrupt", "embedded-artistry"],
    questions: [
      {
        type: "mcq",
        prompt: "Why prefer vTaskDelayUntil to vTaskDelay for a fixed-rate control loop?",
        options: ["It uses less RAM", "It keeps a fixed period without drifting by the work time", "It disables interrupts", "It raises priority"],
        answer: "It keeps a fixed period without drifting by the work time",
        explanation: "vTaskDelay waits a relative time after the work, so the period becomes work plus delay. vTaskDelayUntil anchors to the previous wake time."
      },
      {
        type: "truefalse",
        prompt: "A general-purpose malloc has a guaranteed bounded execution time.",
        answer: "false",
        explanation: "Search time depends on heap state and fragmentation, so it is a classic nondeterminism source. Use pools or static allocation."
      },
      {
        type: "fill",
        prompt: "Which Cortex-M DWT register provides a free-running CPU cycle count?",
        answer: "CYCCNT|DWT_CYCCNT|DWT->CYCCNT",
        explanation: "DWT->CYCCNT counts core clock cycles once enabled, which is ideal for measuring latency and ISR duration."
      },
      {
        type: "mcq",
        prompt: "What is jitter?",
        options: ["Average latency", "Variation in the timing of a periodic event", "CPU utilization", "Interrupt priority"],
        answer: "Variation in the timing of a periodic event",
        explanation: "Jitter is how much the actual timing deviates from the ideal. Worst-case jitter is what real-time systems must bound."
      }
    ],
    flashcards: [
      { front: "Top sources of timing nondeterminism in firmware?", back: "Dynamic allocation, unbounded loops, blocking I/O and logging, long interrupt-off sections, priority inversion, cache and flash wait states." },
      { front: "How to log from a time-critical task?", back: "Push a compact record into a ring buffer or queue and let a low-priority task format and print it." },
      { front: "How to measure ISR or task latency precisely on Cortex-M?", back: "Enable DWT CYCCNT and subtract timestamps, or toggle a GPIO and capture it with a logic analyzer." }
    ]
  },
  {
    skillId: "rtos-memory-mgmt",
    title: "RTOS Memory Management and Stack Sizing",
    objective: "Choose an allocation strategy and size task stacks using measured high-water marks.",
    explanation: md(
      "Embedded RAM is small and fragmentation kills long-running devices. The safest strategy is **static allocation**: create tasks, queues and mutexes at startup from memory you reserved at compile time. FreeRTOS supports this with `configSUPPORT_STATIC_ALLOCATION` and functions like `xTaskCreateStatic`, `xQueueCreateStatic` and `xSemaphoreCreateMutexStatic`. Zephyr uses `K_THREAD_STACK_DEFINE`, `K_MSGQ_DEFINE`, `K_SEM_DEFINE`.",
      "",
      "If you use the FreeRTOS heap, pick a scheme:",
      "- `heap_1`: allocate only, never free. Simplest and deterministic.",
      "- `heap_2`: frees but does not coalesce (legacy).",
      "- `heap_3`: wraps the C library `malloc`.",
      "- `heap_4`: first-fit with coalescing; the usual choice.",
      "- `heap_5`: like heap_4 across multiple memory regions.",
      "",
      "Inspect it with `xPortGetFreeHeapSize()` and `xPortGetMinimumEverFreeHeapSize()`, and set `vApplicationMallocFailedHook`.",
      "",
      "**Stack sizing**: FreeRTOS `xTaskCreate` takes the stack depth in *words* (`StackType_t`), not bytes. Too small means silent corruption. Enable `configCHECK_FOR_STACK_OVERFLOW` (method 2 checks a canary pattern) and measure with `uxTaskGetStackHighWaterMark(NULL)`, which returns the minimum free words ever seen. Size stacks as observed peak plus margin, and stress the worst path (deep calls, `printf`, ISR nesting).",
      "",
      "For many same-size objects use a **memory pool** (Zephyr `k_mem_slab`) for O(1) allocation with no fragmentation."
    ),
    whyItMatters: "Out-of-memory and stack overflow are among the most common causes of field resets in long-running devices. Static allocation and measured stack margins turn them into build-time and test-time problems.",
    estimatedMinutes: 45,
    exercise: md(
      "In the FreeRTOS POSIX simulator (`heap_3` or `heap_4` is configured by the demo) or Zephyr `native_sim`:",
      "",
      "1. Create a task that recurses to a configurable depth and has a small stack. Enable `configCHECK_FOR_STACK_OVERFLOW` and implement `vApplicationStackOverflowHook` to print the task name.",
      "2. Print `uxTaskGetStackHighWaterMark` for each task every 2 seconds.",
      "3. Convert one task to `xTaskCreateStatic` with a static `StackType_t` array and `StaticTask_t`.",
      "",
      "Done when: the overflow hook fires for the undersized task, high-water marks print for all tasks, and the static version runs with no calls to the heap (verify with `xPortGetFreeHeapSize` unchanged).",
      "",
      "Note: on the simulator port, stack checks can behave differently from real MCUs, so treat the numbers as approximate."
    ),
    advancedChallenge: md(
      "Write a C++ fixed-block pool allocator (no heap) with O(1) alloc and free, a free-list inside the blocks, and double-free detection in debug builds. Add host unit tests including exhaustion and alignment checks."
    ),
    resourceIds: ["freertos-docs", "zephyr-docs", "embedded-artistry"],
    questions: [
      {
        type: "mcq",
        prompt: "Which FreeRTOS heap scheme coalesces adjacent free blocks and is the usual default pick?",
        options: ["heap_1", "heap_2", "heap_4", "heap_3"],
        answer: "heap_4",
        explanation: "heap_4 uses first-fit with coalescing, reducing fragmentation. heap_1 never frees and heap_3 wraps malloc."
      },
      {
        type: "truefalse",
        prompt: "In FreeRTOS xTaskCreate, the stack depth parameter is specified in bytes.",
        answer: "false",
        explanation: "It is in words (StackType_t units), so 256 on a 32-bit port means 1024 bytes."
      },
      {
        type: "fill",
        prompt: "Which function reports the minimum free stack a task has ever had?",
        answer: "uxTaskGetStackHighWaterMark",
        explanation: "uxTaskGetStackHighWaterMark returns the smallest amount of free stack (in words) since the task started."
      },
      {
        type: "mcq",
        prompt: "What is the main benefit of static allocation of RTOS objects?",
        options: ["Faster context switch", "No runtime allocation failures or fragmentation", "More priority levels", "Smaller kernel"],
        answer: "No runtime allocation failures or fragmentation",
        explanation: "All memory is reserved at link time, so the heap cannot run out or fragment, and memory use is visible in the map file."
      }
    ],
    flashcards: [
      { front: "FreeRTOS config to enable static allocation?", back: "configSUPPORT_STATIC_ALLOCATION set to 1, then provide the memory with the *Static creation functions." },
      { front: "How to find out whether a stack is big enough?", back: "Run the worst-case paths and read uxTaskGetStackHighWaterMark. Keep a margin above the observed peak." },
      { front: "When use a memory pool?", back: "Many same-size objects (packets, messages): O(1) alloc and free with no fragmentation, for example Zephyr k_mem_slab." }
    ]
  },
  {
    skillId: "rtos-watchdogs",
    title: "Watchdogs and Task Health Monitoring",
    objective: "Design a watchdog scheme that only resets the device when real work has stopped.",
    explanation: md(
      "A **watchdog** is a hardware timer that resets the MCU unless software 'feeds' it in time. It is your last line of defense against hangs, deadlocks and runaway code.",
      "",
      "Two common kinds:",
      "- **Independent watchdog** (for example STM32 IWDG): runs from its own low-speed clock and keeps counting even if the main clock fails. On many parts it cannot be stopped once started.",
      "- **Window watchdog** (WWDG): must be refreshed inside a time window. Feeding **too early** also triggers reset, which catches runaway loops that feed constantly.",
      "",
      "The worst pattern is feeding the watchdog from a timer interrupt or the idle task: the timer keeps firing even when your real tasks are deadlocked, so the watchdog never fires. Instead, use **task health monitoring**: each critical task proves progress, and one supervisor feeds the hardware only if all did.",
      "",
      "```c",
      "/* each worker, once per loop */",
      "xEventGroupSetBits(health, MY_BIT);",
      "",
      "/* supervisor, period shorter than the WDT timeout */",
      "EventBits_t b = xEventGroupWaitBits(health, ALL_BITS, pdTRUE, pdTRUE,",
      "                                    pdMS_TO_TICKS(500));",
      "if ((b & ALL_BITS) == ALL_BITS) { wdt_feed(); }",
      "else { log_missing(ALL_BITS & ~b); /* then let it reset */ }",
      "```",
      "",
      "Also: read the reset-cause register at boot and store it, save a crash breadcrumb (task name, PC) in no-init RAM before the reset when you can, and choose a timeout that exceeds your worst-case loop time with margin. Zephyr's API is `wdt_install_timeout`, `wdt_setup` and `wdt_feed`."
    ),
    whyItMatters: "Devices in the field reboot for reasons you cannot reproduce. A good watchdog scheme plus saved reset reasons turns a mystery reboot into a diagnosable ticket.",
    estimatedMinutes: 30,
    exercise: md(
      "Model a watchdog in plain C++ (threads) or the FreeRTOS POSIX simulator:",
      "",
      "1. Write a software 'watchdog' that calls `std::abort()` (or prints RESET and exits) if `feed()` is not called within 1 s.",
      "2. Start 3 worker tasks, each setting a health bit every 200 ms, and a supervisor that feeds only when all bits arrived.",
      "3. Add a debug command that makes one worker hang forever.",
      "",
      "Done when: normal operation runs for 30 s with no reset, and hanging one worker causes a reset message within about 1.5 s that names the missing task.",
      "",
      "Hardware variant: use the real IWDG or Zephyr `wdt` driver."
    ),
    advancedChallenge: md(
      "Add a window: reject feeds earlier than 100 ms after the previous one. Then add a crash-breadcrumb struct in a no-init section (simulated with a static buffer that survives a re-exec) that records the last known task states, and print it at the next start."
    ),
    resourceIds: ["freertos-docs", "zephyr-docs", "memfault-interrupt"],
    questions: [
      {
        type: "mcq",
        prompt: "Why is feeding the watchdog from a periodic timer interrupt a bad design?",
        options: ["It uses too much RAM", "It keeps feeding even if all tasks are hung", "Timers cannot call hardware", "It makes the window too wide"],
        answer: "It keeps feeding even if all tasks are hung",
        explanation: "The timer ISR runs regardless of task health, so a deadlock goes undetected. Feed only after tasks prove progress."
      },
      {
        type: "truefalse",
        prompt: "A window watchdog can reset the system if it is refreshed too early.",
        answer: "true",
        explanation: "A refresh outside the allowed window, early or late, triggers reset. That catches runaway loops that feed constantly."
      },
      {
        type: "fill",
        prompt: "What is the abbreviation of the STM32 independent watchdog?",
        answer: "IWDG",
        explanation: "IWDG runs from its own low-speed oscillator, so it keeps working if the main clock fails."
      },
      {
        type: "mcq",
        prompt: "Best place to call the watchdog feed function in a multi-task system?",
        options: ["In the idle hook", "In every task", "In one supervisor after checking all tasks reported progress", "In the tick interrupt"],
        answer: "In one supervisor after checking all tasks reported progress",
        explanation: "A single supervisor feeding only when all health checks pass means any hung task leads to a reset."
      }
    ],
    flashcards: [
      { front: "Independent vs window watchdog?", back: "Independent: own clock, resets on timeout. Window: must be refreshed inside a time window, so too-early feeds also reset." },
      { front: "What should you capture on a watchdog reset?", back: "The reset cause register at boot, plus a breadcrumb (which task missed, last PC or state) saved in no-init RAM or flash." },
      { front: "How should the watchdog timeout be chosen?", back: "Longer than the worst-case task period with margin, but short enough that recovery meets the product's safety or availability need." }
    ]
  },
  {
    skillId: "rtos-dma",
    title: "DMA Fundamentals and Cache Coherency",
    objective: "Set up a DMA transfer with double buffering and avoid cache-coherency bugs on cores with a data cache.",
    explanation: md(
      "**DMA** (direct memory access) lets a controller move data between peripheral and memory, or memory to memory, without the CPU executing copy instructions. The CPU configures source, destination, length and trigger, then gets an interrupt on **half-transfer** and **transfer-complete**.",
      "",
      "Typical uses: ADC sampling, SPI/UART/I2S streams, display framebuffers. It frees CPU time and makes timing more regular.",
      "",
      "**Double buffering (ping-pong)**: DMA fills buffer A while the CPU processes buffer B, then they swap. With circular mode, the half-transfer interrupt means the first half is ready and the complete interrupt means the second half is ready.",
      "",
      "```c",
      "static uint16_t adc_buf[2 * N];            /* DMA circular buffer */",
      "void DMA_HalfCplt(void)  { post(&adc_buf[0]); }",
      "void DMA_Cplt(void)      { post(&adc_buf[N]); }",
      "```",
      "",
      "**Cache coherency**: on cores with a data cache (Cortex-M7 for example), the CPU and DMA can see different data.",
      "- Before a DMA **read from memory** (TX): *clean* the cache lines so memory has the latest CPU writes (`SCB_CleanDCache_by_Addr`).",
      "- After a DMA **write to memory** (RX): *invalidate* the lines before the CPU reads (`SCB_InvalidateDCache_by_Addr`).",
      "",
      "Align buffers and sizes to the 32-byte cache line, or place DMA buffers in a non-cacheable MPU region. Also: never DMA from a stack buffer that goes out of scope, and mind that DMA and CPU compete for the bus, which adds jitter."
    ),
    whyItMatters: "Audio glitches, corrupt sensor frames and 'works with cache off' bugs are textbook DMA coherency problems. Doing this right is a common senior-level firmware interview topic.",
    estimatedMinutes: 45,
    exercise: md(
      "Simulate ping-pong DMA with C++ threads:",
      "",
      "1. A 'DMA' thread fills a circular buffer of 2N samples with a counter pattern at 1 kHz and calls a half-complete or complete callback.",
      "2. A processing task is woken by each callback (queue or semaphore) and verifies the half it received is contiguous and complete.",
      "3. Slow the processor deliberately to cause an overrun, and detect it by having the callback notice the previous half is still unprocessed.",
      "",
      "Done when: normal operation verifies 100000 samples with zero gaps, the slow case reports an overrun count, and you can state the deadline the processing task must meet (time to fill half the buffer).",
      "",
      "Hardware variant: ADC with circular DMA on an STM32 or similar."
    ),
    advancedChallenge: md(
      "Write a coherency wrapper in C++ with `dma_tx_prepare(buf, len)` and `dma_rx_complete(buf, len)` that performs clean or invalidate on 32-byte-aligned ranges, and add a static_assert on alignment. Explain what breaks if the invalidate range is not aligned and shares a line with an unrelated variable."
    ),
    resourceIds: ["arm-developer", "memfault-interrupt", "embedded-artistry"],
    questions: [
      {
        type: "mcq",
        prompt: "On a Cortex-M7 with data cache, what must you do after DMA writes to a RAM buffer and before the CPU reads it?",
        options: ["Clean the cache for that range", "Invalidate the cache for that range", "Disable interrupts", "Nothing, hardware handles it"],
        answer: "Invalidate the cache for that range",
        explanation: "Without invalidation the CPU may read stale cached lines instead of the new DMA data."
      },
      {
        type: "truefalse",
        prompt: "It is safe to DMA from a local array on a function's stack if the function returns quickly.",
        answer: "false",
        explanation: "DMA runs asynchronously. Once the function returns, the stack memory is reused, so the transfer reads or writes corrupted data."
      },
      {
        type: "fill",
        prompt: "What is double buffering with two alternating halves also called?",
        answer: "ping-pong|ping pong|pingpong",
        explanation: "Ping-pong buffering lets DMA fill one half while the CPU processes the other."
      },
      {
        type: "mcq",
        prompt: "What does the half-transfer interrupt of a circular DMA indicate?",
        options: ["The DMA failed", "The first half of the buffer is ready", "The buffer is empty", "The bus is busy"],
        answer: "The first half of the buffer is ready",
        explanation: "The half-transfer event means the first half has been filled while DMA continues into the second half."
      }
    ],
    flashcards: [
      { front: "Clean vs invalidate cache?", back: "Clean writes dirty cache lines to memory (use before DMA reads memory). Invalidate discards cache lines (use after DMA writes memory)." },
      { front: "Why align DMA buffers to the cache line?", back: "So invalidate or clean operations do not affect neighboring variables sharing the same line, which would corrupt them." },
      { front: "Benefit of ping-pong buffering?", back: "Continuous capture: the CPU has a full half-buffer time to process one half while DMA fills the other." }
    ]
  },
  {
    skillId: "rtos-hal",
    title: "Hardware Abstraction Layers",
    objective: "Design a small HAL interface that separates application logic from hardware so it can be tested on a host.",
    explanation: md(
      "A **HAL** hides hardware details behind a stable interface so application code does not care whether the GPIO is an STM32, a Nordic part or a test fake. It is the main tool for portability and host-side testing.",
      "",
      "Layers from top down: application logic, services (state machines, protocols), HAL interfaces, drivers/BSP (registers, vendor SDK), hardware. Rules: dependencies point *down*, and only the bottom layer knows register addresses or vendor headers.",
      "",
      "```cpp",
      "struct IGpio {",
      "  virtual void write(bool level) = 0;",
      "  virtual bool read() const = 0;",
      "  virtual ~IGpio() = default;",
      "};",
      "",
      "class Heater {",
      "  IGpio& pin_;                       // injected, not created here",
      " public:",
      "  explicit Heater(IGpio& p) : pin_(p) {}",
      "  void set(bool on) { pin_.write(on); }",
      "};",
      "```",
      "",
      "This is **dependency injection**. In production you pass `Stm32Gpio`, in unit tests a `FakeGpio` that records writes. Virtual dispatch is not the only seam: templates (compile-time polymorphism), link-time substitution of a driver source file, or function-pointer tables all work, and templates avoid vtable cost on tiny targets.",
      "",
      "Zephyr's own device model is a HAL: you call `gpio_pin_set_dt(&led, 1)` and the devicetree picks the driver.",
      "",
      "Avoid leaky abstractions (exposing vendor handle types), over-wide interfaces, and abstracting too early. Design the interface around what the application needs ('turn heater on'), not around register layout."
    ),
    whyItMatters: "Products live for a decade and chips get replaced or go out of stock. A clean HAL turns a silicon change from a rewrite into a driver swap, and makes most logic testable without a board.",
    estimatedMinutes: 30,
    exercise: md(
      "Write this in plain C++ (no hardware):",
      "",
      "1. Define `IGpio` and `IClock` interfaces. Implement a `Debouncer` class that takes both by reference and reports a stable button state after 20 ms.",
      "2. Write `FakeGpio` and `FakeClock` (manually advanced) and 4 unit tests with doctest or Catch2 or plain asserts: noise ignored, stable press detected, release detected, bounce right at the threshold.",
      "",
      "Done when: all tests pass on the host with no `#include` of any vendor header, and the Debouncer source has no reference to a concrete driver."
    ),
    advancedChallenge: md(
      "Re-implement the same HAL using a template parameter instead of virtual functions, compile both versions for a Cortex-M target with `arm-none-eabi-g++ -Os` if available (or inspect with Compiler Explorer), and compare code size and call overhead."
    ),
    resourceIds: ["embedded-artistry", "cpp-core-guidelines", "zephyr-docs"],
    questions: [
      {
        type: "mcq",
        prompt: "What is the main benefit of a HAL?",
        options: ["Smaller binaries always", "Application logic is independent of the hardware implementation", "Faster interrupts", "Removes the need for drivers"],
        answer: "Application logic is independent of the hardware implementation",
        explanation: "A HAL lets you swap or fake the hardware without changing the logic above it, enabling portability and host testing."
      },
      {
        type: "truefalse",
        prompt: "A HAL must use virtual functions in C++.",
        answer: "false",
        explanation: "Templates, link-time substitution and function-pointer tables are all valid seams, often cheaper on small MCUs."
      },
      {
        type: "fill",
        prompt: "Passing a dependency into a class instead of creating it inside is called dependency what?",
        answer: "injection",
        explanation: "Dependency injection is what lets you pass a real driver in production and a fake in tests."
      },
      {
        type: "mcq",
        prompt: "Which layer should know hardware register addresses?",
        options: ["Application logic", "Service layer", "Driver or BSP layer", "Unit tests"],
        answer: "Driver or BSP layer",
        explanation: "Register details stay at the bottom so higher layers remain portable and testable."
      }
    ],
    flashcards: [
      { front: "What makes a HAL leaky?", back: "Exposing vendor types, handles or register semantics in the interface, so callers depend on one chip again." },
      { front: "Ways to create a testing seam in embedded C++?", back: "Abstract interface with virtual functions, templates, link-time substitution of a source file, or function pointer tables." },
      { front: "Which direction do dependencies point in a layered design?", back: "Downward: app depends on HAL interfaces, drivers implement them. Lower layers never include upper layers." }
    ]
  },
  {
    skillId: "rtos-drivers",
    title: "Device Drivers: Registers, volatile and Interrupts",
    objective: "Write a small interrupt-driven driver that accesses memory-mapped registers correctly.",
    explanation: md(
      "Peripherals are controlled through **memory-mapped registers**: reading or writing specific addresses affects hardware. Because reads and writes have side effects, the compiler must not remove, merge or reorder them. That is what `volatile` does.",
      "",
      "```c",
      "typedef struct {",
      "  volatile uint32_t SR;   /* status */",
      "  volatile uint32_t DR;   /* data */",
      "  volatile uint32_t CR;   /* control */",
      "} uart_regs_t;",
      "#define UART1 ((uart_regs_t *)0x40011000u)",
      "",
      "while ((UART1->SR & TXE) == 0) { }   /* poll until ready */",
      "UART1->DR = byte;",
      "```",
      "",
      "Key points:",
      "- `volatile` is **not** atomicity. A read-modify-write on `CR` can race with an ISR.",
      "- Many status flags are **write-1-to-clear (W1C)**. Writing back what you read can clear unrelated flags.",
      "- Reading `DR` often clears the receive flag as a side effect.",
      "- Use barriers (`__DSB()`) when you need a write to reach the peripheral before continuing, for example after clearing an interrupt source.",
      "- Avoid C bitfields for registers: layout is implementation-defined.",
      "",
      "Three access styles: **polling** (simple, wastes CPU), **interrupt-driven** (ISR moves bytes into a ring buffer, a task consumes), and **DMA** (bulk transfers). An interrupt RX driver typically has a single-producer (ISR), single-consumer (task) ring buffer, which can be lock-free with correct indices and memory ordering."
    ),
    whyItMatters: "Driver bugs (missed volatile, wrong flag clearing, lost bytes on overrun) are the hardest to see because the code 'looks right'. Reading a driver critically is a core firmware review skill.",
    estimatedMinutes: 45,
    exercise: md(
      "No hardware needed: simulate a UART.",
      "",
      "1. Create a fake register block in RAM (`uart_regs_t` as above) and a thread that acts as hardware: it sets an RXNE bit in `SR` and writes a byte to `DR` every few ms, and clears RXNE when `DR` is read.",
      "2. Write a driver with `uart_isr()` (called from a second thread that polls the flag, standing in for the interrupt) that pushes into an SPSC ring buffer, and `uart_read(buf, n, timeout)` that waits on a semaphore.",
      "3. Count overruns when the ring buffer is full.",
      "",
      "Done when: 10000 bytes arrive in order with zero loss at the normal rate, and an artificially slow reader produces a nonzero overrun counter rather than silent corruption.",
      "",
      "Hardware variant: do it for a real UART on any dev board."
    ),
    advancedChallenge: md(
      "Remove `volatile` from the fake register struct and compile with -O2: show in the assembly (Compiler Explorer) how the polling loop becomes infinite or collapses. Then write a header-only C++ `Register<Addr, T>` wrapper with typed `read()`, `write()` and `set_bits()` and compare generated code."
    ),
    resourceIds: ["arm-developer", "memfault-interrupt", "compiler-explorer"],
    questions: [
      {
        type: "mcq",
        prompt: "Why are hardware registers declared volatile?",
        options: ["To make access atomic", "So the compiler does not elide or reorder accesses", "To place them in flash", "To speed up access"],
        answer: "So the compiler does not elide or reorder accesses",
        explanation: "Register accesses have side effects, so every read and write in the source must actually happen."
      },
      {
        type: "truefalse",
        prompt: "volatile makes a read-modify-write of a register safe against interrupts.",
        answer: "false",
        explanation: "volatile controls compiler optimization only. An ISR can still run between the read and the write, so protect shared registers."
      },
      {
        type: "fill",
        prompt: "What do you call a status bit that you clear by writing 1 to it? (abbreviation)",
        answer: "W1C|write-1-to-clear|write 1 to clear",
        explanation: "Write-1-to-clear bits mean you write only the bit you handled, not a value read back from the register."
      },
      {
        type: "mcq",
        prompt: "In an interrupt-driven UART RX driver, what is the usual structure?",
        options: ["ISR parses the full protocol", "ISR pushes bytes into a ring buffer and a task consumes them", "A task polls the status register in a tight loop", "The ISR calls malloc for each byte"],
        answer: "ISR pushes bytes into a ring buffer and a task consumes them",
        explanation: "This keeps the ISR short and bounded while decoupling arrival timing from processing."
      }
    ],
    flashcards: [
      { front: "Why avoid C bitfields for hardware registers?", back: "Bit order, padding and access width are implementation-defined, so layout and access size may not match the hardware." },
      { front: "When use __DSB() in a driver?", back: "To make sure a write (for example clearing an interrupt source) completes before the next instructions, such as returning from an ISR." },
      { front: "Polling vs interrupt vs DMA?", back: "Polling is simple but burns CPU. Interrupts react to events. DMA moves bulk data with minimal CPU involvement." }
    ]
  },
  {
    skillId: "rtos-cortex-m",
    title: "ARM Cortex-M Architecture for RTOS Work",
    objective: "Explain the Cortex-M register set, exception entry and how PendSV and SysTick implement an RTOS.",
    explanation: md(
      "Cortex-M cores are 32-bit with 16 core registers: R0-R12, SP (R13), LR (R14), PC (R15), plus xPSR. SP is banked: **MSP** (main stack) is used by exceptions and startup, **PSP** (process stack) is typically used by RTOS tasks. The core runs in **Thread mode** (tasks) or **Handler mode** (exceptions).",
      "",
      "On exception entry hardware automatically pushes eight words onto the active stack: **R0-R3, R12, LR, PC, xPSR**. LR is loaded with a special EXC_RETURN value, and returning from the handler with that value restores context. Because hardware does half the save, handlers can be plain C functions.",
      "",
      "**NVIC** manages interrupt priorities. A numerically lower value means higher urgency. Chips implement only the top bits of the 8-bit priority field (for example 4 bits), so values are shifted when written. `BASEPRI` masks interrupts at or below a level, which FreeRTOS uses for critical sections.",
      "",
      "RTOS usage:",
      "- **SysTick** is a 24-bit down-counter that fires the kernel tick.",
      "- **SVC** is used to start the first task.",
      "- **PendSV** is set to the lowest priority and performs the context switch: it saves R4-R11 plus the PSP for the outgoing task and restores them for the incoming one. SysTick and ISRs just pend it, so it runs only when no other exception is active.",
      "",
      "The optional **MPU** defines up to 8 or 16 regions with access rights, letting you trap stack overflows and null dereferences instead of corrupting memory."
    ),
    whyItMatters: "When you read a HardFault stack dump or a crash from a field device you need to know exactly what was pushed where. This is the vocabulary for every low-level debugging session.",
    estimatedMinutes: 45,
    exercise: md(
      "Use QEMU (`qemu-system-arm -M lm3s6965evb` or `-M mps2-an385`) with a FreeRTOS Cortex-M3 demo or Zephyr `qemu_cortex_m3`:",
      "",
      "1. Build a hello app and run it under QEMU with GDB (`-s -S`).",
      "2. Set breakpoints on `xPortPendSVHandler` (FreeRTOS) or `z_arm_pendsv` (Zephyr), and on `SysTick_Handler`.",
      "3. At each stop print `$sp`, `$lr` and `info registers`, and note whether the active stack is MSP or PSP.",
      "",
      "Done when: you can show a PendSV stop where LR holds an EXC_RETURN value (starts with 0xFFFFFF), and write 3 lines explaining which registers hardware stacked versus software saved.",
      "",
      "Hardware variant: same experiment on any Cortex-M board with SWD."
    ),
    advancedChallenge: md(
      "Read the FreeRTOS Cortex-M port assembly for `xPortPendSVHandler` and annotate each instruction in your own words. Then write the NVIC priority value you would program for PendSV, SysTick and a UART ISR that must call FromISR APIs on a part with 4 priority bits, and justify each."
    ),
    resourceIds: ["arm-developer", "freertos-docs", "memfault-interrupt"],
    questions: [
      {
        type: "mcq",
        prompt: "Which registers does Cortex-M hardware automatically push on exception entry?",
        options: ["R4-R11 and LR", "R0-R3, R12, LR, PC, xPSR", "All R0-R12", "Only PC and xPSR"],
        answer: "R0-R3, R12, LR, PC, xPSR",
        explanation: "Eight words are stacked by hardware. The remaining callee-saved registers R4-R11 are saved by software in PendSV."
      },
      {
        type: "truefalse",
        prompt: "On Cortex-M, a numerically lower NVIC priority value means a higher urgency.",
        answer: "true",
        explanation: "Priority 0 is the most urgent. FreeRTOS config values follow the same convention at the hardware level."
      },
      {
        type: "fill",
        prompt: "Which stack pointer do RTOS tasks usually use on Cortex-M (abbreviation)?",
        answer: "PSP",
        explanation: "Tasks run on the process stack pointer, while exceptions and startup use MSP."
      },
      {
        type: "mcq",
        prompt: "Why is PendSV set to the lowest interrupt priority?",
        options: ["So it runs first", "So context switches never preempt other ISRs", "Because it is slow", "To save stack"],
        answer: "So context switches never preempt other ISRs",
        explanation: "At lowest priority PendSV runs only after all other exceptions finish, which keeps interrupt latency unaffected."
      }
    ],
    flashcards: [
      { front: "MSP vs PSP?", back: "MSP: main stack for startup and exceptions. PSP: process stack, normally used by RTOS tasks in Thread mode." },
      { front: "What does SysTick do in an RTOS?", back: "Fires the periodic tick interrupt that advances kernel time and pends PendSV when a switch is needed." },
      { front: "What is BASEPRI used for?", back: "Masking interrupts at or below a priority level while leaving more urgent ones enabled. FreeRTOS uses it for critical sections." }
    ]
  },
  {
    skillId: "rtos-freertos-zephyr",
    title: "FreeRTOS and Zephyr: APIs, Configuration and Choosing",
    objective: "Map core FreeRTOS APIs to their Zephyr equivalents and explain how each is configured.",
    explanation: md(
      "**FreeRTOS** is a minimal kernel (tasks, queues, semaphores, timers, event groups) configured with a single header, `FreeRTOSConfig.h`. You add drivers, networking and filesystems separately, often from a vendor SDK. It is MIT licensed and runs on a huge number of MCUs.",
      "",
      "**Zephyr** is a full RTOS platform: kernel plus drivers, networking, Bluetooth, USB, filesystems and a build system (`west`, CMake). Configuration comes from **Kconfig** (`prj.conf`) and hardware is described by **devicetree** (board `.dts` files and your `.overlay`). It is Apache 2.0 and supports `native_sim` and QEMU for testing.",
      "",
      "Rough API mapping:",
      "- `xTaskCreate` is `k_thread_create` or `K_THREAD_DEFINE`",
      "- `vTaskDelay` is `k_msleep`",
      "- `xQueueSend` and `xQueueReceive` are `k_msgq_put` and `k_msgq_get`",
      "- `xSemaphoreTake` and `xSemaphoreGive` are `k_sem_take` and `k_sem_give`",
      "- mutex: `xSemaphoreCreateMutex` is `k_mutex` with `k_mutex_lock`",
      "- software timer: `xTimerCreate` is `k_timer`",
      "",
      "```c",
      "/* Zephyr */",
      "K_MSGQ_DEFINE(q, sizeof(int), 8, 4);",
      "void worker(void *a, void *b, void *c) {",
      "  int v;",
      "  while (1) { k_msgq_get(&q, &v, K_FOREVER); handle(v); }",
      "}",
      "K_THREAD_DEFINE(w, 1024, worker, NULL, NULL, NULL, 5, 0, 0);",
      "```",
      "",
      "Remember the priority convention flips: higher number wins in FreeRTOS, lower number wins in Zephyr. Choose FreeRTOS for small footprint or an existing vendor SDK, Zephyr for rich connectivity, a uniform driver model and portability across boards."
    ),
    whyItMatters: "You will meet both in real products and vendor SDKs. Translating between them quickly (and spotting the priority and timeout conventions) speeds up reading unfamiliar code and migrating between platforms.",
    estimatedMinutes: 60,
    exercise: md(
      "Implement the same small app twice: a producer thread sends an incrementing int every 100 ms into a queue, a consumer prints it, and a mutex-protected counter tracks totals.",
      "",
      "1. FreeRTOS: build with the POSIX simulator port.",
      "2. Zephyr: build for `native_sim` with `west build -b native_sim` and run the produced executable.",
      "3. Write a 2-column table mapping every API you used, plus the config knobs (`FreeRTOSConfig.h` entries versus `prj.conf` options such as `CONFIG_HEAP_MEM_POOL_SIZE`).",
      "",
      "Done when: both programs print the same output sequence, and your table lists at least 8 API pairs and 3 config differences.",
      "",
      "Hardware variant: run each on a supported dev board."
    ),
    advancedChallenge: md(
      "Write a thin C++ `os::` abstraction (Queue, Mutex, Thread, Sleep) with two backends (FreeRTOS and Zephyr), choose the backend at compile time, and run the same application unit tests against both on host or simulator. Document what you could not abstract cleanly (priority numbering, timeouts, static allocation)."
    ),
    resourceIds: ["freertos-docs", "zephyr-docs", "devicetree-spec"],
    questions: [
      {
        type: "mcq",
        prompt: "How is hardware described in Zephyr?",
        options: ["FreeRTOSConfig.h", "Devicetree", "A linker script only", "JSON files"],
        answer: "Devicetree",
        explanation: "Zephyr uses devicetree source files and overlays to describe boards, and Kconfig for software options."
      },
      {
        type: "truefalse",
        prompt: "FreeRTOS is configured primarily through FreeRTOSConfig.h.",
        answer: "true",
        explanation: "Kernel features, tick rate, heap size and priorities are set with macros in FreeRTOSConfig.h."
      },
      {
        type: "fill",
        prompt: "Which Zephyr file holds your application's Kconfig options?",
        answer: "prj.conf",
        explanation: "prj.conf sets CONFIG_ symbols for the application, for example enabling a subsystem or setting sizes."
      },
      {
        type: "mcq",
        prompt: "Which Zephyr call is the closest equivalent of xQueueSend?",
        options: ["k_msgq_put", "k_sem_give", "k_msleep", "k_timer_start"],
        answer: "k_msgq_put",
        explanation: "k_msgq_put copies an item into a message queue, like xQueueSend. k_sem_give signals a semaphore."
      }
    ],
    flashcards: [
      { front: "Biggest conceptual difference between FreeRTOS and Zephyr?", back: "FreeRTOS is a minimal kernel you configure with a header. Zephyr is a full platform with drivers, networking, devicetree, Kconfig and west." },
      { front: "Priority convention in each?", back: "FreeRTOS: higher number is higher priority. Zephyr: lower number is higher priority, negative means cooperative." },
      { front: "How to run Zephyr without hardware?", back: "Build for native_sim (runs as a Linux process) or a QEMU board such as qemu_cortex_m3." }
    ]
  },
  {
    skillId: "rtos-embedded-testing",
    title: "Embedded Testing on the Host with Test Doubles",
    objective: "Unit test firmware logic on a host machine using fakes, stubs and mocks for hardware dependencies.",
    explanation: md(
      "Most firmware logic (state machines, parsers, control math, protocols) does not need hardware to be tested. Compile it for your laptop, run it under a test framework, and put hardware behind interfaces (see the HAL lesson). This gives fast feedback, sanitizers (ASan, UBSan), and CI that needs no board.",
      "",
      "Frameworks: **Unity** with **Ceedling** and **CMock** for C, **CppUTest**, **GoogleTest/GoogleMock** and **Catch2** or **doctest** for C++. **FFF** (Fake Function Framework) fakes C functions with a macro.",
      "",
      "Test double vocabulary:",
      "- **Dummy**: passed but never used.",
      "- **Stub**: returns canned values.",
      "- **Fake**: a working lightweight implementation (in-memory flash, a manually advanced clock).",
      "- **Spy**: records calls for later assertions.",
      "- **Mock**: has built-in expectations and fails if they are not met.",
      "",
      "```cpp",
      "struct FakeClock : IClock {",
      "  uint32_t t = 0;",
      "  uint32_t now_ms() const override { return t; }",
      "};",
      "TEST(Debounce, StableAfter20ms) {",
      "  FakeClock clk; FakeGpio pin; Debouncer d(pin, clk);",
      "  pin.level = true; d.poll(); clk.t = 25; d.poll();",
      "  CHECK(d.pressed());",
      "}",
      "```",
      "",
      "Think in layers: **host unit tests** for logic (most tests), **simulator** tests (QEMU, Renode, Zephyr `native_sim`) for kernel and driver integration, **on-target** tests for timing and real peripherals, and HIL for system behavior. Time is a dependency: inject a clock rather than reading a global tick so tests are deterministic and fast."
    ),
    whyItMatters: "Bugs found on a bench cost hours; bugs found on a host cost seconds. Teams that can run 90% of logic tests in CI ship firmware updates with confidence instead of fear.",
    estimatedMinutes: 45,
    exercise: md(
      "Pick a small piece of logic you write (a ring buffer, a CRC-framed packet parser, or a PID step).",
      "",
      "1. Put it in a library target with no hardware includes, and add a CMake test target (CTest) using Catch2, doctest or GoogleTest fetched via CMake FetchContent, or plain asserts.",
      "2. Write at least 8 tests including boundary cases (empty, full, wraparound, corrupt CRC, truncated frame).",
      "3. Build with `-fsanitize=address,undefined` and run.",
      "",
      "Done when: `ctest` is green, a deliberately introduced off-by-one is caught by at least one test, and sanitizers report nothing."
    ),
    advancedChallenge: md(
      "Add a fake flash driver (erase-before-write semantics, bit-clear only writes, injected power loss after N bytes) and test a log-structured storage module against it for crash consistency across a sweep of power-loss points."
    ),
    resourceIds: ["embedded-artistry", "memfault-interrupt", "cmake-docs"],
    questions: [
      {
        type: "mcq",
        prompt: "Which test double has built-in expectations and fails the test if they are not met?",
        options: ["Stub", "Fake", "Mock", "Dummy"],
        answer: "Mock",
        explanation: "A mock verifies interactions (calls and arguments). A stub only returns canned data and a fake is a simple working implementation."
      },
      {
        type: "truefalse",
        prompt: "Firmware logic that has no direct hardware dependency can be compiled and unit tested on a host PC.",
        answer: "true",
        explanation: "Separating logic from hardware via interfaces is exactly what makes fast host tests possible."
      },
      {
        type: "fill",
        prompt: "Which small C unit test framework is commonly paired with Ceedling?",
        answer: "Unity",
        explanation: "Ceedling is a build and test runner that uses Unity for assertions and CMock for generated mocks."
      },
      {
        type: "mcq",
        prompt: "How should time-dependent code be made testable?",
        options: ["Use sleep() in tests", "Inject a clock interface the test can advance", "Read the hardware timer directly", "Skip testing it"],
        answer: "Inject a clock interface the test can advance",
        explanation: "A fake clock makes tests instant and deterministic instead of slow and flaky."
      }
    ],
    flashcards: [
      { front: "Stub vs fake vs mock vs spy?", back: "Stub: canned returns. Fake: working lightweight version. Spy: records calls. Mock: asserts expected calls itself." },
      { front: "Why build host tests with sanitizers?", back: "ASan and UBSan catch buffer overflows, use-after-free and undefined behavior that often corrupt memory silently on a target." },
      { front: "What belongs in on-target tests rather than host tests?", back: "Timing, real peripheral behavior, interrupt interplay, DMA and cache effects, and anything depending on silicon quirks." }
    ]
  },
  {
    skillId: "rtos-hil",
    title: "Hardware-in-the-Loop Testing and CI",
    objective: "Design a hardware-in-the-loop test setup and automate it in CI with reliable reset, flash and assertion steps.",
    explanation: md(
      "**HIL testing** runs your real firmware on real silicon (the device under test, DUT) while a harness provides inputs and checks outputs. It catches what host tests cannot: timing, peripherals, power behavior, and integration with real sensors or buses.",
      "",
      "A basic rig:",
      "- **DUT** board, flashed through a debug probe (J-Link, ST-Link, CMSIS-DAP via OpenOCD or pyOCD).",
      "- **Control**: a controllable power supply or relay to power-cycle, a reset line.",
      "- **Stimulus and observation**: GPIO, UART, CAN or SPI adapters, a logic analyzer or DAQ, simulated sensor signals (a DAC or a second MCU).",
      "- **Runner**: a PC (often a self-hosted CI agent) running tests written in Python with pytest, or Robot Framework.",
      "",
      "```python",
      "def test_boot_banner(dut):",
      "    dut.flash('build/app.elf')",
      "    dut.reset()",
      "    line = dut.serial.expect('READY', timeout=3)",
      "    assert 'fw=1.4.2' in line",
      "```",
      "",
      "Reliability practices: always reset to a known state between tests, set a timeout on every wait, capture serial logs and probe output as CI artifacts, quarantine flaky tests rather than retrying blindly, and make the rig itself observable (a health check test that runs first). Keep rigs a shared resource with a lock or queue so two jobs never flash the same board.",
      "",
      "The testing ladder: host unit tests (seconds), software-in-the-loop with simulator (minutes), HIL (slower, scarcer) for what matters most. Push as many checks as possible down the ladder."
    ),
    whyItMatters: "Regressions that appear only on hardware, such as a driver race or brownout reset, are caught before release instead of by customers. HIL rigs are also how teams do overnight soak tests.",
    estimatedMinutes: 60,
    exercise: md(
      "Build a no-hardware HIL harness:",
      "",
      "1. Write a small C++ program that acts as the 'DUT': it reads lines on stdin, answers `PING` with `PONG`, and prints `READY` on start. Optionally run it as a child process through a pseudo-terminal.",
      "2. In Python with pytest, write a fixture that launches the DUT, waits for `READY` with a timeout, and tears it down after each test.",
      "3. Write 4 tests including a timeout failure case (DUT deliberately silent) that fails in under 5 seconds with a useful message and saved log.",
      "",
      "Done when: `pytest` passes 3 tests and reports the silent-DUT case as a clear timeout failure with the captured output attached.",
      "",
      "Hardware variant: replace the process with a real board on a serial port."
    ),
    advancedChallenge: md(
      "Add a GitHub Actions or similar workflow file (do not run it with company secrets) that runs the simulated rig on every push, uploads logs as artifacts, and uses a concurrency group so only one job uses the 'board' at a time. Add a nightly soak test that loops 1000 resets and reports the failure rate."
    ),
    resourceIds: ["memfault-interrupt", "embedded-artistry", "zephyr-docs"],
    questions: [
      {
        type: "mcq",
        prompt: "What does a HIL test provide that a host unit test cannot?",
        options: ["Faster execution", "Real hardware timing and peripheral behavior", "No need for test code", "Code coverage numbers"],
        answer: "Real hardware timing and peripheral behavior",
        explanation: "Host tests cannot model real silicon timing, buses, power or analog behavior. HIL runs firmware on the real device."
      },
      {
        type: "truefalse",
        prompt: "Every wait in an automated HIL test should have a timeout.",
        answer: "true",
        explanation: "Without timeouts a hung DUT blocks the whole CI queue. Timeouts turn hangs into clear failures."
      },
      {
        type: "fill",
        prompt: "Which Python test framework is commonly used to drive HIL rigs?",
        answer: "pytest",
        explanation: "pytest fixtures map well to flash, reset and teardown steps on a DUT."
      },
      {
        type: "mcq",
        prompt: "Two CI jobs want the same HIL board at the same time. What is the right approach?",
        options: ["Run both and hope", "Serialize access with a lock or job queue", "Disable the second job", "Flash both images"],
        answer: "Serialize access with a lock or job queue",
        explanation: "A board is a shared physical resource, so access must be exclusive or results are corrupted."
      }
    ],
    flashcards: [
      { front: "Parts of a basic HIL rig?", back: "DUT, debug probe for flashing, controllable power and reset, stimulus and measurement interfaces, and a runner PC with a test framework." },
      { front: "How to reduce flaky HIL tests?", back: "Reset to a known state each test, add timeouts, capture logs, health-check the rig first, and quarantine unstable tests." },
      { front: "SIL vs HIL?", back: "SIL runs firmware against simulated hardware (QEMU, native_sim). HIL runs it on real hardware with a stimulus and measurement rig." }
    ]
  },
  {
    skillId: "rtos-fault-handling",
    title: "HardFault Analysis and Fault Registers",
    objective: "Diagnose a Cortex-M HardFault by reading CFSR, HFSR, the stacked PC and the fault address registers.",
    explanation: md(
      "When something illegal happens (bad memory access, undefined instruction, unaligned access with trapping enabled, divide by zero when trapping enabled), the core raises a fault. If the specific handler (MemManage, BusFault, UsageFault) is not enabled via SHCSR, the fault escalates to **HardFault**.",
      "",
      "Fault registers (System Control Block):",
      "- **CFSR** (0xE000ED28): combined status of MMFSR, BFSR and UFSR.",
      "- **HFSR** (0xE000ED2C): HardFault status. `FORCED` means it escalated from another fault, so go read the CFSR.",
      "- **MMFAR** (0xE000ED34) and **BFAR** (0xE000ED38): the faulting address, valid only if MMARVALID or BFARVALID is set in CFSR.",
      "",
      "Useful CFSR bits: `IACCVIOL`/`DACCVIOL` (MPU), `PRECISERR`/`IMPRECISERR` (bus errors; imprecise ones report a later PC), `UNDEFINSTR`, `INVSTATE` (often a function pointer without the Thumb bit), `UNALIGNED`, `DIVBYZERO`.",
      "",
      "The key move is to recover the **stacked exception frame**. Bit 2 of the EXC_RETURN value in LR tells you whether it is on MSP (0) or PSP (1). The frame holds R0-R3, R12, LR, PC, xPSR, and the stacked **PC** points near the faulting instruction.",
      "",
      "```c",
      "__attribute__((naked)) void HardFault_Handler(void) {",
      "  __asm volatile(",
      "    \"tst lr, #4 \\n\"",
      "    \"ite eq \\n\"",
      "    \"mrseq r0, msp \\n\"",
      "    \"mrsne r0, psp \\n\"",
      "    \"b hardfault_c \\n\");",
      "}",
      "/* hardfault_c(uint32_t *frame): frame[6] is the stacked PC */",
      "```",
      "",
      "Then map the PC to source using the ELF (`addr2line -e app.elf -f 0x...`). For stack overflow, use a canary (`configCHECK_FOR_STACK_OVERFLOW`), an MPU guard region, or hardware stack limits on Armv8-M (PSPLIM)."
    ),
    whyItMatters: "A field crash with no fault data is a dead end. Capturing CFSR, stacked PC and LR into a persistent crash record turns 'the device rebooted' into a line of source code.",
    estimatedMinutes: 45,
    exercise: md(
      "Use QEMU Cortex-M3 (`-M lm3s6965evb` or `mps2-an385`) with a bare-metal or FreeRTOS demo:",
      "",
      "1. Add a HardFault handler that extracts the stacked frame and prints PC, LR, CFSR, HFSR and BFAR.",
      "2. Trigger three faults on purpose: a null/invalid pointer read at an unmapped address, a call through a function pointer with the low bit cleared, and a divide by zero (set `SCB->CCR |= SCB_CCR_DIV_0_TRP_Msk`).",
      "3. Resolve each printed PC with `arm-none-eabi-addr2line`.",
      "",
      "Done when: for each fault your output shows distinct CFSR bits (BFSR or DACCVIOL-like for the bad read, INVSTATE for the pointer, DIVBYZERO for the divide), and addr2line points to the line you wrote.",
      "",
      "Hardware variant: same on any Cortex-M board."
    ),
    advancedChallenge: md(
      "Store the fault record (registers plus a copy of 64 bytes of stack) in a no-init RAM section, reset, and on next boot print and clear it. Add the FreeRTOS current task name via `pcTaskGetName(NULL)` and verify the record survives the reset on your target or simulator."
    ),
    resourceIds: ["memfault-interrupt", "arm-developer", "freertos-docs"],
    questions: [
      {
        type: "mcq",
        prompt: "Which register combines the MemManage, BusFault and UsageFault status bits?",
        options: ["HFSR", "CFSR", "SHCSR", "ICSR"],
        answer: "CFSR",
        explanation: "The Configurable Fault Status Register holds MMFSR, BFSR and UFSR. HFSR holds HardFault status such as FORCED."
      },
      {
        type: "truefalse",
        prompt: "The BFAR register holds a valid fault address only when BFARVALID is set in the CFSR.",
        answer: "true",
        explanation: "On imprecise bus errors or other cases the address is not captured, so check the valid bit first."
      },
      {
        type: "fill",
        prompt: "Which stacked register in the exception frame points to the faulting instruction (abbreviation)?",
        answer: "PC",
        explanation: "The stacked PC is the best clue to where the fault occurred, which you can map to source with addr2line."
      },
      {
        type: "mcq",
        prompt: "Which bit of EXC_RETURN (in LR) tells you whether the frame was stacked on MSP or PSP?",
        options: ["Bit 0", "Bit 2", "Bit 4", "Bit 31"],
        answer: "Bit 2",
        explanation: "Bit 2 clear means MSP was in use, bit 2 set means PSP, which is why handlers use tst lr, #4."
      }
    ],
    flashcards: [
      { front: "What does HFSR.FORCED mean?", back: "The HardFault is an escalation of a configurable fault (MemManage, BusFault, UsageFault), so check CFSR for the real cause." },
      { front: "Why is an imprecise bus fault tricky?", back: "The write was buffered, so the stacked PC points to a later instruction and BFAR may be invalid. Disable write buffering when debugging to make it precise." },
      { front: "Three ways to detect stack overflow?", back: "Canary or watermark check (configCHECK_FOR_STACK_OVERFLOW), an MPU guard region, or hardware stack limit registers on Armv8-M." }
    ]
  },
  {
    skillId: "rtos-safety-critical",
    title: "Safety-Critical Fundamentals",
    objective: "Describe how MISRA, IEC 61508 and ISO 26262 shape defensive firmware design and process.",
    explanation: md(
      "Safety-critical firmware is software whose failure can hurt people: automotive, medical, industrial, aerospace. The goal is not zero bugs but **known, bounded risk with evidence**.",
      "",
      "Key standards:",
      "- **MISRA C / MISRA C++**: coding guidelines that restrict risky language features (for example unbounded recursion, undefined behavior, implicit conversions). They improve consistency but **do not by themselves make a system safe**. Deviations are documented and justified.",
      "- **IEC 61508**: generic functional safety standard with **SIL** 1 to 4 (4 is most stringent).",
      "- **ISO 26262**: automotive derivative with **ASIL** A to D (D most stringent) plus QM for non-safety items. The level determines required rigor: reviews, test coverage (up to MC/DC at the top), independence of verification.",
      "",
      "Process pillars: hazard analysis and risk assessment, safety requirements, **traceability** from requirement to design to code to test, static analysis, qualified tools, and configuration control.",
      "",
      "Defensive design patterns:",
      "- Static allocation, bounded loops, no recursion, fixed task sets.",
      "- Validate inputs and outputs; use assertions that lead to a defined **safe state**.",
      "- Watchdogs, memory protection (MPU), CRC on configuration and flash, stack canaries.",
      "- Redundancy and plausibility checks (two sensors, range and rate-of-change checks).",
      "- Fault containment: isolate non-critical code from critical tasks.",
      "",
      "Certified RTOS options exist (for example SafeRTOS, a certified derivative related to FreeRTOS) because certifying a kernel yourself is expensive.",
      "",
      "Remember: this lesson is concepts. Real projects follow the actual standard text and their safety manager."
    ),
    whyItMatters: "Even outside certified products, these habits (bounded loops, safe states, traceability) make firmware more reliable and make audits and incident reviews far easier.",
    estimatedMinutes: 45,
    exercise: md(
      "Mini safety analysis on a toy product, a 'battery heater controller' with one temperature sensor and one heater relay (no real hardware needed):",
      "",
      "1. List 5 hazards (for example sensor stuck low, relay welded on, task hang, memory corruption of the setpoint, overtemperature).",
      "2. For each, write one mitigation and where it lives in the design (hardware cutoff, plausibility check, watchdog, CRC on setpoint, safe state = relay off).",
      "3. Implement the plausibility check and safe-state logic in C++ with host unit tests: reject readings out of range or changing faster than 5 degrees per second, and force heater off after 3 consecutive bad readings.",
      "",
      "Done when: your hazard table has 5 rows with a mitigation each, and tests prove the heater goes to the safe state on out-of-range, rate-of-change and stuck-sensor input."
    ),
    advancedChallenge: md(
      "Write a requirement-to-test traceability table (3 requirements, each with an ID, the code symbol that implements it and the test that verifies it) and a small script that fails CI if a requirement has no test tag. Then run a static analyzer (cppcheck with its MISRA addon if available, or clang-tidy) over your code and document two findings and your decision on each."
    ),
    resourceIds: ["misra", "embedded-artistry", "memfault-interrupt"],
    questions: [
      {
        type: "mcq",
        prompt: "Which level is the most stringent in ISO 26262?",
        options: ["ASIL A", "ASIL B", "ASIL D", "QM"],
        answer: "ASIL D",
        explanation: "ASIL runs from A to D, with D requiring the highest rigor. QM means quality management only, no safety rigor."
      },
      {
        type: "truefalse",
        prompt: "Following MISRA guidelines alone guarantees that a system is safe.",
        answer: "false",
        explanation: "MISRA reduces coding risk, but safety also needs hazard analysis, requirements, verification evidence and process."
      },
      {
        type: "fill",
        prompt: "What is the abbreviation for the safety integrity levels (1 to 4) in IEC 61508?",
        answer: "SIL",
        explanation: "SIL 1 to 4, with SIL 4 the most stringent."
      },
      {
        type: "mcq",
        prompt: "A plausibility check finds an impossible sensor value. What should a defensive design do?",
        options: ["Ignore it and continue", "Move to a defined safe state and report the fault", "Average it with the last value silently", "Reboot repeatedly"],
        answer: "Move to a defined safe state and report the fault",
        explanation: "Detected faults must lead to a predefined safe behavior and be logged, not be hidden or retried forever."
      }
    ],
    flashcards: [
      { front: "SIL vs ASIL?", back: "SIL (IEC 61508, levels 1 to 4) is generic functional safety. ASIL (ISO 26262, A to D) is the automotive adaptation." },
      { front: "What is traceability in safety work?", back: "Links from hazard to requirement to design to code to test, so every requirement has evidence and every test has a reason." },
      { front: "Typical coding restrictions for safety-critical firmware?", back: "No dynamic allocation after init, no recursion, bounded loops, no undefined behavior, and checked return values." }
    ]
  },
];
