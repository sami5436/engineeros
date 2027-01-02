import type { DrillUnitSeed } from "../types";

const md = (...lines: string[]) => lines.join("\n");

export const rtosDrill: DrillUnitSeed[] = [
  {
    // Reference unit for card style: one running example, a trace to follow, and a one-line takeaway.
    skillId: "rtos-architecture",
    levels: [
      [
        {
          teach: md(
            "You are writing firmware for a small drone. It has three jobs: read the gyro, check the radio, and save a log. The simplest design runs them in a loop, called a **superloop**:",
            "",
            "```c",
            "while (1) {",
            "  read_gyro();    // needed every 5 ms",
            "  check_radio();",
            "  write_log();    // 1 ms, or 40 ms!",
            "}",
            "```",
            "",
            "If the gyro is read late, the drone wobbles. The log usually takes 1 ms, but sometimes 40. Follow one bad pass:",
            "",
            "```text",
            "0 ms    gyro",
            "1 ms    radio",
            "2 ms    log starts, flash is slow",
            "42 ms   gyro again, 37 ms late",
            "```",
            "",
            "Nothing crashed. The least important job simply made the most important one wait.",
            "",
            "> **Remember:** in a superloop, every job waits for all the others.",
          ),
          question: {
            type: "mcq",
            prompt: "You make `read_gyro()` twice as fast. The log still sometimes takes 40 ms. Does the drone stop wobbling?",
            options: ["No, the gyro still waits for the slow log", "Yes, the gyro now finishes in time", "Yes, because the whole loop now runs twice as often", "No, because the radio is now too slow"],
            answer: "No, the gyro still waits for the slow log",
            explanation: "The gyro code was never the slow part. It is late because it has to wait its turn behind a 40 ms write, and speeding it up does not change the queue.",
          },
        },
        {
          teach: md(
            "What if the log could be **paused** halfway, so the gyro runs on time? That is what an **RTOS** (real-time operating system) gives you. You split the work into **tasks**, each with its own endless loop. If you know `std::thread`, it is the same idea.",
            "",
            "```text",
            "0 ms    gyro",
            "1 ms    log starts",
            "5 ms    log paused, gyro runs",
            "6 ms    log continues where it stopped",
            "```",
            "",
            "To continue where it stopped, the log task needs its local variables and return addresses untouched. Those live on the stack, so **each task gets its own stack**.",
            "",
            "> **Remember:** a task is a function that can be paused and resumed, because it has its own stack.",
          ),
          question: {
            type: "mcq",
            prompt: "Suppose the gyro and log tasks shared one stack. The log is paused halfway through a function and the gyro runs. What goes wrong?",
            options: ["The gyro can overwrite the log's local variables", "The gyro runs too slowly to matter", "The log loses its place and restarts from the top of its loop", "Nothing, the variables are kept in flash"],
            answer: "The gyro can overwrite the log's local variables",
            explanation: "A paused function still needs its locals and return address. With a shared stack, the next task would write over them, and the log would resume with garbage.",
          },
        },
        {
          teach: md(
            "Now three tasks want one CPU. The part of the RTOS that picks is the **scheduler**. You give each task a **priority**, and a bigger number means more important in FreeRTOS.",
            "",
            "A task is **ready** if it could run now, or **blocked** if it is waiting for something, such as a timer or a radio packet. The rule is one line: **run the highest-priority ready task.**",
            "",
            "```text",
            "task    priority  state",
            "gyro    3         blocked, 2 ms left",
            "radio   2         blocked, no packet",
            "log     1         ready   <- runs",
            "```",
            "",
            "In 2 ms the gyro becomes ready and takes the CPU straight away.",
            "",
            "> **Remember:** important tasks spend most of their time blocked, which is what lets the others run.",
          ),
          question: {
            type: "mcq",
            prompt: "The log (priority 1) is running. A packet arrives, so the radio (priority 2) becomes ready. The gyro (priority 3) is still blocked. Who runs now?",
            options: ["The radio", "The gyro", "The log, until it finishes writing", "The radio and log take turns"],
            answer: "The radio",
            explanation: "The gyro has the highest priority but is blocked, so it is not a candidate. Between the two ready tasks the radio wins, and the log is paused without needing to finish.",
          },
        },
        {
          teach: md(
            "The \"real-time\" in RTOS does not mean fast. It means **on time, every time**. The latest acceptable moment is the **deadline**. Our gyro's deadline is 5 ms.",
            "",
            "```text",
            "     average  worst  5 ms deadline",
            "A    1 ms     9 ms   sometimes missed",
            "B    4 ms     4 ms   always met",
            "```",
            "",
            "Design A is faster on average, but B is the one that flies.",
            "",
            "If a miss is a failure, as it is here, the deadline is **hard**. If a miss only makes things a bit worse, like a dropped video frame, it is **soft**.",
            "",
            "> **Remember:** judge a real-time system by its worst case, not its average.",
          ),
          question: {
            type: "truefalse",
            prompt: "An airbag controller that usually fires in 2 ms but once took 30 ms is fine for a 10 ms hard deadline, because its average is well under 10 ms.",
            answer: "false",
            explanation: "A hard deadline has to hold every time. The one 30 ms case is the crash where the airbag was late, and the average hides it.",
          },
        },
      ],
      [
        {
          teach: md(
            "Time to write the gyro task. It is a normal C function that never returns, plus one call to register it:",
            "",
            "```c",
            "void vGyro(void *arg) {",
            "  for (;;) { read_gyro(); vTaskDelay(pdMS_TO_TICKS(5)); }",
            "}",
            "",
            "xTaskCreate(vGyro,   // the function",
            "            \"gyro\",  // name, for debugging",
            "            256,     // stack size, in WORDS",
            "            NULL,    // passed in as arg",
            "            3,       // priority",
            "            NULL);   // handle, if you need one later",
            "```",
            "",
            "The trap is the stack size. FreeRTOS counts **words**, and a word on a 32-bit chip is 4 bytes. (ESP32's version of FreeRTOS counts bytes instead.)",
            "",
            "> **Remember:** function, name, stack in words, argument, priority, handle.",
          ),
          question: {
            type: "fill",
            prompt: "You measured that a task needs 2048 bytes of stack. On a 32-bit chip with standard FreeRTOS, what number do you pass as the stack size?",
            answer: "512|512 words",
            explanation: "2048 bytes divided by 4 bytes per word is 512. Passing 2048 would work but reserve 8 KB, which is a lot of RAM on a small chip.",
          },
        },
        {
          teach: md(
            "Creating a task only registers it. Nothing runs until you start the scheduler:",
            "",
            "```c",
            "int main(void) {",
            "  hardware_init();",
            "  xTaskCreate(vGyro, \"gyro\", 256, NULL, 3, NULL);",
            "  xTaskCreate(vLog,  \"log\",  512, NULL, 1, NULL);",
            "  vTaskStartScheduler();  // the tasks take over here",
            "  for (;;) {}             // you should never get here",
            "}",
            "```",
            "",
            "Think of `main` as the launch pad. It sets things up, hands the CPU to the scheduler, and is done. If you do land on that last line, startup failed, usually because there was not enough heap for the kernel's own tasks.",
            "",
            "> **Remember:** `vTaskStartScheduler()` does not return when it works.",
          ),
          question: {
            type: "truefalse",
            prompt: "You put `start_motors();` on the line after `vTaskStartScheduler();`. The motors start once the tasks are running.",
            answer: "false",
            explanation: "When startup works, that line is never reached. Motor startup belongs before the scheduler starts, or inside a task.",
          },
        },
        {
          teach: md(
            "How does the kernel know 5 ms have passed? A hardware timer interrupts it at a steady rate. Each interrupt is one **tick**, and `configTICK_RATE_HZ` sets how many happen per second.",
            "",
            "```text",
            "rate      1 tick   5 ms is",
            "1000 Hz   1 ms     5 ticks",
            "100 Hz    10 ms    0.5, so 0 ticks",
            "```",
            "",
            "`vTaskDelay()` takes ticks, not milliseconds, so convert with `pdMS_TO_TICKS(ms)`. It rounds down. At 100 Hz our 5 ms gyro delay becomes 0 ticks, so the task never really waits.",
            "",
            "> **Remember:** you cannot wait for less than one tick.",
          ),
          question: {
            type: "output",
            prompt: "What value does `t` hold?",
            code: "#define configTICK_RATE_HZ 100\n\nTickType_t t = pdMS_TO_TICKS(50);",
            options: ["5", "50", "500", "0"],
            answer: "5",
            explanation: "At 100 Hz one tick lasts 10 ms, so 50 ms is 5 ticks. The answer 50 would be right only at 1000 Hz, where a tick is 1 ms.",
          },
        },
        {
          teach: md(
            "The gyro is waiting for its next read, the radio for a packet, and the log for something to write. All three are blocked. So what does the CPU run?",
            "",
            "FreeRTOS creates one more task for this, the **idle task**, at priority 0:",
            "",
            "```text",
            "gyro    3   blocked",
            "radio   2   blocked",
            "log     1   blocked",
            "idle    0   ready    <- runs",
            "```",
            "",
            "It also cleans up the memory of tasks that deleted themselves. You can attach your own function to it, the **idle hook**, and a common use is putting the CPU to sleep to save battery.",
            "",
            "> **Remember:** time spent in idle is your spare CPU.",
          ),
          question: {
            type: "mcq",
            prompt: "You measure that the drone's idle task gets 0% of the CPU. What does that suggest?",
            options: ["Some task is always ready and never lets go", "The drone is saving the most battery", "The scheduler has not started", "Every task is blocked, waiting for an event"],
            answer: "Some task is always ready and never lets go",
            explanation: "Idle runs only when every other task is blocked. Getting no time at all means something is always ready, so there is no spare CPU left.",
          },
        },
      ],
      [
        {
          teach: md(
            "The radio stops working. Someone changed the gyro task to this:",
            "",
            "```c",
            "void vGyro(void *arg) {     // priority 3",
            "  for (;;) {",
            "    if (gyro_ready()) read_gyro();",
            "  }",
            "}",
            "```",
            "",
            "It looks harmless, but it never blocks. It is always ready and has the highest priority, so by the scheduler's rule it always wins. The radio, log and idle tasks never run again. That is **starvation**.",
            "",
            "The fix is to wait without using the CPU: let the gyro's interrupt wake the task when data arrives.",
            "",
            "```c",
            "ulTaskNotifyTake(pdTRUE, portMAX_DELAY);  // blocked until woken",
            "read_gyro();",
            "```",
            "",
            "> **Remember:** every task needs a line where it blocks.",
          ),
          question: {
            type: "mcq",
            prompt: "A teammate fixes the dead radio by raising it to priority 4, above the polling gyro task. What is the result?",
            options: ["The radio works, but the log and idle tasks are still starved", "Everything works again", "The gyro is starved instead", "Nothing changes, the radio still never runs"],
            answer: "The radio works, but the log and idle tasks are still starved",
            explanation: "The radio can now interrupt the gyro, but the gyro still never blocks, so everything below it gets nothing. Raising priorities hides the problem, and blocking fixes it.",
          },
        },
        {
          teach: md(
            "The drone resets at random, but only when logging long messages. Suspect the log task's stack.",
            "",
            "A stack has a fixed size. Put a `char line[600]` in a task with a 512 byte stack and it writes past the end, into whatever memory is next door. The crash then shows up somewhere unrelated.",
            "",
            "Two tools catch it:",
            "",
            "- `configCHECK_FOR_STACK_OVERFLOW` makes the kernel call your `vApplicationStackOverflowHook()` when it spots an overflow.",
            "- `uxTaskGetStackHighWaterMark(task)` returns the **least free space** the stack has ever had, in words.",
            "",
            "> **Remember:** for the high water mark, small is bad. Near 0 means almost out.",
          ),
          question: {
            type: "mcq",
            prompt: "After an hour of flying, the high water marks are gyro 180, radio 95, log 3. Which task do you worry about?",
            options: ["The log", "The gyro", "The radio", "None, all of them are above zero"],
            answer: "The log",
            explanation: "The number is free space at the worst moment, so the log once came within 3 words of overflowing. One longer message could push it over.",
          },
        },
        {
          teach: md(
            "You add a camera task at priority 1, the same as the log. Both are ready. Who runs?",
            "",
            "With the usual FreeRTOS settings, preemption on and time slicing on, they swap at every tick:",
            "",
            "```text",
            "tick     1    2    3    4    5    6",
            "runs     log  cam  log  cam  gyro log",
            "```",
            "",
            "This is **round-robin**. Notice tick 5: the gyro became ready, and a higher priority still wins immediately. Sharing only happens between equals.",
            "",
            "The cost is that each of the two takes about twice as long to finish.",
            "",
            "> **Remember:** equal priorities share, higher priority takes over.",
          ),
          question: {
            type: "truefalse",
            prompt: "The camera (priority 1) and radio (priority 2) are both ready and stay ready. With time slicing on, they swap at every tick.",
            answer: "false",
            explanation: "Time slicing only applies between equal priorities. The radio is higher, so it keeps the CPU until it blocks, and the camera waits.",
          },
        },
        {
          teach: md(
            "Is the drone safe to fly? You must show the gyro task always finishes inside 5 ms, so you need its **worst-case execution time (WCET)**.",
            "",
            "A simple way to measure: set a spare pin high when the work starts, low when it ends, and watch the pin on a logic analyzer.",
            "",
            "```text",
            "10,000 runs",
            "shortest   0.6 ms",
            "average    0.8 ms",
            "longest    4.7 ms",
            "```",
            "",
            "The longest is what counts. Then try to make it worse: flood the radio, fill the log, trigger every interrupt. A quiet desk test never shows you the bad day.",
            "",
            "> **Remember:** measuring gives the worst case you **saw**. Leave margin for the one you did not.",
          ),
          question: {
            type: "mcq",
            prompt: "The longest of 10,000 quiet desk runs was 4.7 ms, against a hard 5 ms deadline. What is the best next step?",
            options: ["Stress the system and re-measure, because 0.3 ms is thin margin", "Ship it, since no run missed the deadline", "Ship it, since the average is only 0.8 ms", "Raise the tick rate to make the task faster"],
            answer: "Stress the system and re-measure, because 0.3 ms is thin margin",
            explanation: "No misses on a quiet desk does not prove there are none in flight, where interrupts and radio traffic add time. Ticks set how time is counted, not how fast code runs.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-scheduling",
    levels: [
      [
        {
          teach:
            "At any moment an RTOS task is in one of a few **states**:\n\n- **Running**: it has the CPU (only one task per core).\n- **Ready**: it could run but a more important task has the CPU.\n- **Blocked**: it is waiting for something, such as a delay or data.\n- **Suspended**: it was put aside on purpose and ignores everything until resumed.\n\nThe scheduler only ever chooses from the ready tasks.",
          question: {
            type: "mcq",
            prompt: "A task calls a delay for 100 ms. Which state is it in during the delay?",
            options: ["Blocked", "Ready", "Suspended", "Running"],
            answer: "Blocked",
            explanation: "A delay makes the task wait for time to pass, which is blocked. Ready would mean it wants the CPU right now, and suspended needs an explicit call to resume it.",
          },
        },
        {
          teach:
            "To pick quickly, the scheduler keeps a **ready list** for each priority level. Each list holds the ready tasks of that priority. To choose the next task it finds the highest priority that has anything in its list and takes a task from there.\n\nThat is why priorities are small whole numbers: they are used as positions in a table of lists.",
          question: {
            type: "mcq",
            prompt: "Priority 2 has one ready task and priority 5 has none. Priority 3 has two ready tasks. Which priority does the scheduler pick from?",
            options: ["Priority 3", "Priority 2", "Priority 5", "Priority 3 and 2 equally"],
            answer: "Priority 3",
            explanation: "Empty lists are skipped. Priority 3 is the highest level with a ready task, so the pick comes from there.",
          },
        },
        {
          teach:
            "**Preemption** means the scheduler can take the CPU away from a running task. If a higher-priority task becomes ready (say its delay ended or data arrived), it runs **immediately**, and the lower task goes back to ready. The lower task does not have to finish or agree.\n\nThe lower task resumes later exactly where it stopped.",
          question: {
            type: "truefalse",
            prompt: "In a preemptive RTOS, a low-priority task keeps the CPU until it finishes its current work, even if a higher-priority task becomes ready.",
            answer: "false",
            explanation: "Preemption is the opposite: as soon as a higher-priority task is ready, it takes the CPU and the lower one is paused.",
          },
        },
        {
          teach:
            "Pausing a task and resuming it later requires a **context switch**. The **context** is the CPU's registers (including the program counter, which says where the task was). The kernel saves them into the old task's stack, then loads the saved registers of the next task.\n\nThat is why every task needs its own stack, and why switching costs a little time.",
          question: {
            type: "mcq",
            prompt: "During a context switch, where does the kernel save the outgoing task's registers?",
            options: ["On that task's own stack", "In the new task's stack", "Back in the source code", "In the idle task's variables"],
            answer: "On that task's own stack",
            explanation: "Each task owns a stack, so its saved context lives there until it runs again. Using another task's stack would corrupt that task.",
          },
        },
      ],
      [
        {
          teach:
            "`vTaskDelay(100)` waits 100 ticks **from the moment it is called**. If you use it to run a job every 100 ticks, the job's own run time is added on top, so the period **drifts** longer.\n\n`vTaskDelayUntil` fixes this by waiting until a fixed wake-up time:\n\n```c\nTickType_t last = xTaskGetTickCount();\nfor (;;) {\n  vTaskDelayUntil(&last, pdMS_TO_TICKS(100));\n  do_work();\n}\n```",
          question: {
            type: "mcq",
            prompt: "Which call gives a loop a steady 100 ms period regardless of how long `do_work()` takes (if it fits in 100 ms)?",
            options: ["vTaskDelayUntil", "vTaskDelay, called last in the loop", "taskYIELD", "vTaskSuspend"],
            answer: "vTaskDelayUntil",
            explanation: "vTaskDelayUntil measures from the previous wake time, so the period holds. vTaskDelay measures from now and adds the work time each loop.",
          },
        },
        {
          teach:
            "A task can change priorities while running. `vTaskPrioritySet(handle, newPriority)` changes another task (or itself with a NULL handle), and `uxTaskPriorityGet(handle)` reads it.\n\nIn FreeRTOS valid priorities run from 0 up to `configMAX_PRIORITIES - 1`. Priority 0 belongs to the idle task, so your tasks normally use 1 and above.",
          question: {
            type: "fill",
            prompt: "If `configMAX_PRIORITIES` is 5, what is the highest priority number you can give a task?",
            answer: "4",
            explanation: "Priorities start at 0, so with 5 levels the highest is 4. Using 5 would be one past the end.",
          },
        },
        {
          teach:
            "A task can be taken out of scheduling completely. `vTaskSuspend(handle)` puts it in the suspended state, and `vTaskResume(handle)` makes it ready again. A suspended task never runs, even if its delay would have ended.\n\n```c\nvTaskSuspend(hLogger);\n/* ... later ... */\nvTaskResume(hLogger);\n```\n\nIt is a blunt tool: for waiting on events, blocking on a queue or semaphore is usually clearer.",
          question: {
            type: "truefalse",
            prompt: "A suspended task wakes up by itself when its delay time expires.",
            answer: "false",
            explanation: "Suspension ignores timeouts. Only a resume call returns the task to ready, unlike a blocked task whose delay ends on its own.",
          },
        },
        {
          teach:
            "`taskYIELD()` tells the scheduler to run another ready task of the **same priority**, if there is one. The caller stays ready and goes to the back of its priority's line. It never lets a lower priority run, because the caller is still ready.\n\n```c\nfor (;;) {\n  process_chunk();\n  taskYIELD();\n}\n```",
          question: {
            type: "mcq",
            prompt: "Task A (priority 3) calls `taskYIELD()`. Task B (priority 2) is ready and nothing else is. What happens?",
            options: ["Task A keeps running", "Task B runs", "Both run at once", "Task A becomes blocked"],
            answer: "Task A keeps running",
            explanation: "Yield only hands over to a ready task of equal priority. B is lower, and A is still ready, so A continues.",
          },
        },
      ],
      [
        {
          teach:
            "**Rate-monotonic** priority assignment is a common rule: tasks that repeat more often (shorter period) get higher priority. A 1 ms control loop outranks a 500 ms display refresh.\n\nThe reasoning: a fast task has less time to wait before its next deadline, so it must be able to preempt slower ones. Giving priority by how \"important\" a feature feels often breaks timing.",
          question: {
            type: "mcq",
            prompt: "Following rate-monotonic assignment, which task gets the highest priority?",
            options: ["A task that runs every 2 ms", "A task that runs every 50 ms", "A task that runs every 1 s", "The task the user sees most"],
            answer: "A task that runs every 2 ms",
            explanation: "Shortest period means highest priority. Visibility to the user is not part of the rule.",
          },
        },
        {
          teach:
            "Equal priority tasks share the CPU by time slicing, which has a hidden cost: a task can be preempted halfway through a job by its equal, and the job's end is pushed later by the other's slice.\n\nIf two tasks need strict ordering or tight timing, give them **different** priorities on purpose. Do not rely on equal priorities to mean \"fair and fast\".",
          question: {
            type: "mcq",
            prompt: "Why can equal priorities hurt timing for a job with a tight deadline?",
            options: ["The equal task can take time slices before the job finishes", "The scheduler refuses to run equal tasks", "Equal priorities disable preemption entirely", "Both tasks are forced to block"],
            answer: "The equal task can take time slices before the job finishes",
            explanation: "Slicing interleaves equal tasks, so each finishes later than it would alone. They are not blocked, and preemption by higher priorities still works.",
          },
        },
        {
          teach:
            "A context switch is not free. It costs CPU time (saving and loading registers) and can disturb caches on bigger chips. A system that switches thousands of times per second can lose a real share of the CPU just to switching.\n\nSo avoid designs with many tiny tasks that wake each other constantly. Merge work that always happens together into one task.",
          question: {
            type: "truefalse",
            prompt: "Splitting firmware into many very small tasks always makes it faster, since context switches are free.",
            answer: "false",
            explanation: "Switches cost time, and each task also needs its own stack. Too many tiny tasks add overhead without helping deadlines.",
          },
        },
        {
          teach:
            "The scheduler itself needs a periodic wake-up: the **tick**. Every tick the kernel checks which delays expired and whether a switch is needed. A faster tick gives finer delay resolution but more overhead and more interrupts.\n\nA delay of 1 tick can wake anywhere between almost 0 and a full tick early or late relative to the call, since the call is not aligned to the tick edge.",
          question: {
            type: "mcq",
            prompt: "You raise `configTICK_RATE_HZ` from 100 to 1000. What is the trade-off?",
            options: ["Finer delay resolution, but more tick overhead", "Delays become exact to the microsecond", "Tasks no longer need priorities", "Overhead drops because ticks are shorter"],
            answer: "Finer delay resolution, but more tick overhead",
            explanation: "A 1 ms tick resolves delays better but the tick interrupt fires ten times as often. It does not make timing exact.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-preemptive-coop",
    levels: [
      [
        {
          teach:
            "There are two ways a scheduler can decide when to switch tasks. In **cooperative** scheduling a task keeps the CPU until it **chooses** to give it up, by blocking, delaying or yielding. The kernel never forcibly stops it.\n\nThis is polite but fragile: if one task hogs the CPU, no one else gets a turn.",
          question: {
            type: "mcq",
            prompt: "In cooperative scheduling, a task runs a long loop and never yields or blocks. What happens to the other tasks?",
            options: ["They wait until it gives up the CPU", "The kernel pauses it after a while", "They run at the same time", "The kernel deletes it"],
            answer: "They wait until it gives up the CPU",
            explanation: "Only the task itself can release the CPU in a cooperative system. The kernel does not step in.",
          },
        },
        {
          teach:
            "In **preemptive** scheduling the kernel can stop a running task at almost any moment, typically when a higher-priority task becomes ready or on a timer tick. The task does not get a say.\n\nThis is what lets an urgent task respond quickly even while a slow task is in the middle of its work.",
          question: {
            type: "truefalse",
            prompt: "In a preemptive RTOS, the kernel can pause a running task without the task asking to be paused.",
            answer: "true",
            explanation: "That is the definition of preemption: the kernel decides, not the task.",
          },
        },
        {
          teach:
            "Cooperative scheduling has one real advantage: because switches only happen at known points, two tasks cannot be interrupted in the middle of updating shared data. This makes sharing variables simpler.\n\nPreemptive scheduling gives better responsiveness, but a task can be paused at any instruction, so shared data needs protection (such as a mutex).",
          question: {
            type: "mcq",
            prompt: "Which is a genuine benefit of cooperative scheduling?",
            options: ["Task switches happen only at points the code chooses", "Urgent tasks always respond faster", "It needs no stack per task", "It removes the need for interrupts"],
            answer: "Task switches happen only at points the code chooses",
            explanation: "Predictable switch points make shared data easier to reason about. Response time is actually worse, and tasks still need stacks and interrupts.",
          },
        },
        {
          teach:
            "**Latency** is the delay between an event and the system reacting to it. In a cooperative system, an urgent task that becomes ready must wait until the current task reaches its next yield point. The worst-case wait is the longest stretch any task runs without yielding.\n\nIn a preemptive system, the urgent task starts almost immediately.",
          question: {
            type: "mcq",
            prompt: "Cooperative system: task A runs up to 30 ms between yields. An urgent task becomes ready just after A started a stretch. What is the worst wait?",
            options: ["About 30 ms", "Nearly 0 ms", "Exactly 1 tick", "Unbounded in every case"],
            answer: "About 30 ms",
            explanation: "The urgent task waits for A's next yield, up to its longest stretch. It is not unbounded as long as tasks do yield.",
          },
        },
      ],
      [
        {
          teach:
            "In FreeRTOS the mode is a configuration choice in `FreeRTOSConfig.h`:\n\n```c\n#define configUSE_PREEMPTION 1  // preemptive\n// 0 means cooperative\n```\n\nWith it set to 0 the kernel only switches when a task blocks, calls `taskYIELD()`, or a task gets unblocked by an event during a call that yields. Most real projects use preemptive mode.",
          question: {
            type: "mcq",
            prompt: "Which FreeRTOS setting turns off preemption so tasks only switch voluntarily?",
            options: ["configUSE_PREEMPTION set to 0", "configTICK_RATE_HZ set to 0", "configMAX_PRIORITIES set to 1", "configUSE_IDLE_HOOK set to 0"],
            answer: "configUSE_PREEMPTION set to 0",
            explanation: "configUSE_PREEMPTION selects the mode. The other options change tick rate, number of priorities or the idle hook, not how switching is triggered.",
          },
        },
        {
          teach:
            "In a cooperative design, the places where a task switch can happen are called **yield points**. They are: calling `taskYIELD()`, calling a blocking API like `vTaskDelay`, or waiting on a queue or semaphore.\n\n```c\nfor (;;) {\n  process_one_item();\n  taskYIELD();   // explicit yield point\n}\n```\n\nPlace them inside long loops, or other tasks starve.",
          question: {
            type: "mcq",
            prompt: "In cooperative mode, which line is NOT a yield point?",
            options: ["x = x + 1;", "taskYIELD();", "vTaskDelay(10);", "xQueueReceive(q, &item, portMAX_DELAY);"],
            answer: "x = x + 1;",
            explanation: "A plain assignment never calls the kernel, so no switch can occur there. Yield, delay and a blocking queue receive all enter the scheduler.",
          },
        },
        {
          teach:
            "Even with preemption, you sometimes need a short stretch where nothing can interrupt you, such as updating two related variables. A **critical section** does that. In FreeRTOS:\n\n```c\ntaskENTER_CRITICAL();\ncount++;\ntotal += count;\ntaskEXIT_CRITICAL();\n```\n\nIt disables task switching (and some interrupts), so keep it very short.",
          question: {
            type: "fill",
            prompt: "What FreeRTOS macro starts a critical section?",
            answer: "taskENTER_CRITICAL|taskENTER_CRITICAL()",
            explanation: "taskENTER_CRITICAL begins it and taskEXIT_CRITICAL ends it. Long critical sections hurt responsiveness because they block other work.",
          },
        },
        {
          teach:
            "Interrupts are different from tasks: in **both** modes an interrupt service routine can interrupt a running task. Cooperative only refers to how **tasks** switch among themselves.\n\nSo in a cooperative system an interrupt can still run at any time, then return to the same task. A task switch that the interrupt asks for happens afterward, at the allowed point.",
          question: {
            type: "truefalse",
            prompt: "In a cooperative RTOS, interrupts can never occur while a task is running.",
            answer: "false",
            explanation: "Interrupts are hardware events and always can fire. Cooperative scheduling only limits when the kernel switches between tasks.",
          },
        },
      ],
      [
        {
          teach:
            "Preemption does not make shared data safe, it makes it riskier. Because a task can be stopped between any two instructions, an update like `count++` (read, add, write back) can be cut in the middle by another task touching `count`, and an update is lost.\n\nEvery shared variable needs a rule: a mutex, a critical section, an atomic operation, or only one task touching it.",
          question: {
            type: "mcq",
            prompt: "Two preemptive tasks both run `count++` on a shared plain `int` with no protection. What can go wrong?",
            options: ["An update can be lost", "The compiler rejects it", "The kernel serializes it automatically", "Nothing, one instruction is atomic"],
            answer: "An update can be lost",
            explanation: "count++ compiles to separate read and write steps, so a switch in the middle loses one task's change. The kernel does not protect plain variables.",
          },
        },
        {
          teach:
            "To estimate worst-case response in a preemptive system, add up what can delay your task: its own run time, the time higher-priority tasks may run first, **blocking** time (a lower task holding a lock you need), and interrupt time.\n\nIn a cooperative system the big extra term is the longest non-yielding stretch of any other task.",
          question: {
            type: "mcq",
            prompt: "Which factor is NOT a normal contributor to a preemptive task's worst-case response time?",
            options: ["The idle task's run time", "Higher-priority tasks preempting it", "A lower task holding a mutex it needs", "Interrupt handlers running"],
            answer: "The idle task's run time",
            explanation: "The idle task has the lowest priority and only runs when nothing else is ready, so it never delays a ready task. The other three all can.",
          },
        },
        {
          teach:
            "Cooperative bugs are quiet but nasty. A forgotten yield point, a function that gets slower with more data, or a driver that busy-waits for a flag can freeze every other task. The system looks hung but nothing has crashed.\n\nA watchdog timer that resets the device when nobody checks in is the usual safety net.",
          question: {
            type: "truefalse",
            prompt: "In a cooperative system, one task stuck in a busy-wait loop can make the whole application appear frozen.",
            answer: "true",
            explanation: "No other task can run until the stuck task yields, and it never does. Preemption would let higher-priority tasks keep running.",
          },
        },
        {
          teach:
            "Choosing between modes is a trade-off, not a ranking. Preemptive gives bounded response for urgent tasks and is the default for real-time work, at the price of needing careful synchronization. Cooperative can be enough for small, simple systems with short tasks, and has fewer data races.\n\nIf you have any hard deadline shorter than your longest task, use preemptive.",
          question: {
            type: "mcq",
            prompt: "A device has a 2 ms deadline for a motor task, but a logging task sometimes runs 20 ms without yielding. Which mode fits?",
            options: ["Preemptive, so the motor task can interrupt logging", "Cooperative, since logging is simple", "Either, the result is identical", "Neither can meet 2 ms"],
            answer: "Preemptive, so the motor task can interrupt logging",
            explanation: "In cooperative mode the motor task could wait the full 20 ms. Preemption lets it cut in as soon as it is ready.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-interrupts",
    levels: [
      [
        {
          teach:
            "An **interrupt** is a hardware signal that says \"something just happened\": a button was pressed, a byte arrived, a timer expired. The CPU pauses what it is doing, runs a small function called an **interrupt service routine (ISR)**, then returns to exactly where it stopped.\n\nThis lets firmware react to events immediately instead of constantly checking for them.",
          question: {
            type: "mcq",
            prompt: "What happens to the running code when an interrupt fires?",
            options: ["It pauses, the ISR runs, then it resumes where it stopped", "It is restarted from the beginning", "It is deleted by the CPU", "It finishes its current function first, and then the ISR runs"],
            answer: "It pauses, the ISR runs, then it resumes where it stopped",
            explanation: "The CPU saves its place, runs the ISR and then continues. It does not restart or discard the interrupted code.",
          },
        },
        {
          teach:
            "How does the CPU know which function to run? A table in memory, the **vector table**, holds the address of an ISR for each interrupt source. When interrupt number N fires, the hardware looks up entry N and jumps there.\n\nYou write the ISR, and the startup code puts its address in the table, usually by matching a fixed function name.",
          question: {
            type: "mcq",
            prompt: "What does the vector table contain?",
            options: ["The addresses of the ISRs, one per interrupt source", "The saved registers of each task that was interrupted", "A copy of every ISR's variables", "The tick count"],
            answer: "The addresses of the ISRs, one per interrupt source",
            explanation: "The table maps each interrupt source to the code that handles it. It is not about tasks or time.",
          },
        },
        {
          teach:
            "An ISR must be **short and fast**. While it runs, other work (including every task) is waiting, and lower-priority interrupts may be held off too. An ISR that takes 5 ms means a task with a 1 ms deadline can miss it.\n\nGood ISRs do the minimum: grab the data, clear the interrupt flag, and signal a task to do the rest.",
          question: {
            type: "truefalse",
            prompt: "It is fine for an ISR to run a long calculation, since tasks can wait.",
            answer: "false",
            explanation: "While an ISR runs, tasks cannot, so a long ISR delays everything and breaks deadlines. Long work belongs in a task.",
          },
        },
        {
          teach:
            "The standard pattern is **deferred processing**: the ISR does only the urgent part, then wakes a task to do the heavy part. For a UART byte, the ISR copies the byte into a buffer and signals a task. The task then parses the message at normal task level.\n\nThe ISR is the doorbell, the task is the person who answers.",
          question: {
            type: "mcq",
            prompt: "A received packet needs 3 ms of parsing. What is the best design?",
            options: ["The ISR stores the data and signals a task to parse it", "The ISR parses it at once, so that no later packet can be lost", "A task polls the hardware in a tight loop", "Disable interrupts while parsing"],
            answer: "The ISR stores the data and signals a task to parse it",
            explanation: "Deferred processing keeps the ISR short. Parsing inside the ISR or with interrupts off would block other events for 3 ms.",
          },
        },
      ],
      [
        {
          teach:
            "RTOS calls made from an ISR must use special versions. In FreeRTOS they end in `FromISR`, such as `xQueueSendFromISR` and `xSemaphoreGiveFromISR`. The normal versions may try to block, and an ISR is not a task: it has no state to block.\n\n```c\nBaseType_t woken = pdFALSE;\nxQueueSendFromISR(q, &byte, &woken);\n```",
          question: {
            type: "mcq",
            prompt: "Which call is correct inside an ISR in FreeRTOS?",
            options: ["xQueueSendFromISR", "xQueueSend", "vTaskDelay", "xQueueReceive with a timeout"],
            answer: "xQueueSendFromISR",
            explanation: "Only the FromISR variants are safe in an ISR. The others can block, which an ISR must never do.",
          },
        },
        {
          teach:
            "That `woken` flag in FromISR calls is `xHigherPriorityTaskWoken`. The call sets it to `pdTRUE` if giving data woke a task that is **higher priority** than the one interrupted. If so, you ask for a switch right as the ISR ends:\n\n```c\nportYIELD_FROM_ISR(woken);\n```\n\nWithout this, the urgent task would wait until the next tick.",
          question: {
            type: "mcq",
            prompt: "Why call `portYIELD_FROM_ISR(woken)` at the end of an ISR?",
            options: ["To run a newly woken higher-priority task immediately", "To disable further interrupts", "To clear the interrupt flag so the ISR does not fire again", "To free the ISR's stack"],
            answer: "To run a newly woken higher-priority task immediately",
            explanation: "It triggers a context switch on exit when needed. It does not clear hardware flags or disable interrupts.",
          },
        },
        {
          teach:
            "On ARM Cortex-M the **NVIC** (Nested Vectored Interrupt Controller) manages interrupts. You enable a source and set its priority. With CMSIS you write:\n\n```c\nNVIC_SetPriority(USART2_IRQn, 5);\nNVIC_EnableIRQ(USART2_IRQn);\n```\n\n**Nested** means a higher-priority interrupt can interrupt a lower-priority ISR.",
          question: {
            type: "fill",
            prompt: "What does the N in NVIC stand for?",
            answer: "Nested",
            explanation: "NVIC is the Nested Vectored Interrupt Controller. Nested means a more urgent interrupt can preempt a running ISR.",
          },
        },
        {
          teach:
            "A simple way to talk to an ISR is a flag, but a variable shared with an ISR must be declared `volatile`:\n\n```c\nvolatile bool data_ready = false;\n\nvoid EXTI0_IRQHandler(void) {\n  data_ready = true;\n}\n```\n\n`volatile` tells the compiler the value can change outside the normal code flow, so it must reread it every time.",
          question: {
            type: "truefalse",
            prompt: "A flag set in an ISR and read in a loop should be declared `volatile`.",
            answer: "true",
            explanation: "Without volatile the compiler may read the flag once and reuse it, so the loop never sees the change.",
          },
        },
      ],
      [
        {
          teach:
            "On Cortex-M the interrupt priority number works **backwards** from FreeRTOS task priority: a **lower** number means **more urgent**. Priority 0 beats priority 5.\n\nFreeRTOS also reserves a threshold, `configMAX_SYSCALL_INTERRUPT_PRIORITY`. Interrupts more urgent than it are never masked by the kernel, so they must **not** call any FreeRTOS API.",
          question: {
            type: "mcq",
            prompt: "On Cortex-M, interrupt A has priority 2 and interrupt B has priority 6. Which is more urgent?",
            options: ["A", "B", "Neither, they are equal", "It depends on the task priorities"],
            answer: "A",
            explanation: "Lower numbers are more urgent in the NVIC. Task priorities are a separate system and do not apply.",
          },
        },
        {
          teach:
            "A classic bug: an ISR uses an interrupt priority that is more urgent than the kernel's threshold and then calls `xQueueSendFromISR`. The kernel cannot protect its own data from that ISR, so the corruption appears rarely and is very hard to trace.\n\nCheck every ISR that calls a FreeRTOS API against the configured threshold.",
          question: {
            type: "mcq",
            prompt: "An ISR calls `xSemaphoreGiveFromISR` but its priority is more urgent than the kernel's allowed limit. What is the risk?",
            options: ["Rare random corruption of kernel data", "A compile error", "The semaphore always fails cleanly", "Nothing, FromISR is always safe"],
            answer: "Rare random corruption of kernel data",
            explanation: "FromISR is safe only for ISRs the kernel can mask. Above the limit it can be interrupted mid-update, which corrupts internal lists.",
          },
        },
        {
          teach:
            "Interrupts can fire faster than you handle them. If a pin or byte arrives every 50 microseconds and your ISR takes 60, you fall behind and either lose events or starve all tasks (an **interrupt storm**).\n\nBudget the cost: ISR time times event rate is the CPU share it takes. Reduce the rate with hardware buffers, DMA, or interrupt on every N events.",
          question: {
            type: "output",
            prompt: "An ISR takes 20 microseconds and fires every 100 microseconds. What percentage of the CPU does it use?",
            code: "// ISR cost: 20 us\n// Period:   100 us\n// share = 20 / 100",
            options: ["20%", "5%", "80%", "100%"],
            answer: "20%",
            explanation: "20 divided by 100 is 0.2, so 20%. 5% comes from flipping the ratio.",
          },
        },
        {
          teach:
            "Do not do things in an ISR that can wait or that are slow: `printf`, memory allocation, long loops, or waiting on a mutex. Mutexes belong to tasks since they have an owner and can block.\n\nFor debugging an ISR, toggle a GPIO pin on entry and exit and watch it with a logic analyzer. It shows how long the ISR takes and how often it runs.",
          question: {
            type: "mcq",
            prompt: "Which is a good way to measure how long an ISR runs?",
            options: ["Toggle a GPIO at entry and exit and measure the pulse", "Call printf inside the ISR", "Print the tick count at entry and exit, then subtract the two", "Allocate a buffer to log timestamps"],
            answer: "Toggle a GPIO at entry and exit and measure the pulse",
            explanation: "A pin toggle is nearly free and visible externally. printf, delays and allocation are slow or blocking and would distort the very thing measured.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-mutex-semaphore",
    levels: [
      [
        {
          teach:
            "When two tasks use the same resource, such as a UART or a shared variable, they can get in each other's way. If task A is halfway through sending a message and task B starts sending too, the output is mixed up.\n\nA **mutex** (mutual exclusion) is a lock for this. Only the task that holds it may use the resource, and others must wait until it is released.",
          question: {
            type: "mcq",
            prompt: "What is the main purpose of a mutex?",
            options: ["Allow only one task at a time to use a shared resource", "Make tasks run faster", "Send data between tasks", "Count how many tasks exist"],
            answer: "Allow only one task at a time to use a shared resource",
            explanation: "A mutex guards a resource so access happens one task at a time. It is a lock, not a data channel or a speed feature.",
          },
        },
        {
          teach:
            "A mutex has two operations. **Take** (also called lock or acquire) gets the lock, and if someone else has it, your task **blocks** until it is free. **Give** (unlock or release) frees it.\n\n```c\ntake(mutex);\nuse_uart();   // only one task is here\ngive(mutex);\n```\n\nThe code between take and give is the **critical section**.",
          question: {
            type: "mcq",
            prompt: "Task B tries to take a mutex that task A holds. What does B do?",
            options: ["Blocks until A gives it", "Takes it anyway", "Deletes A", "Crashes the kernel"],
            answer: "Blocks until A gives it",
            explanation: "Take waits while the lock is held, letting other tasks run. It does not steal the lock.",
          },
        },
        {
          teach:
            "A **semaphore** is different: it is a **signal**, not a lock. A **binary semaphore** is either available or not (0 or 1). One task waits (takes) for it, and another task, or an ISR, gives it to say \"the event happened\".\n\nThink of a doorbell: the ISR rings it, the waiting task wakes up.",
          question: {
            type: "truefalse",
            prompt: "A binary semaphore is commonly used to signal a task that an event has occurred.",
            answer: "true",
            explanation: "That is its main job: one side gives to signal, the other takes to wait.",
          },
        },
        {
          teach:
            "A **counting semaphore** holds a number, not just 0 or 1. Each give adds one, and each take subtracts one. A task blocks only when the count is 0.\n\nUse it to count events that may arrive faster than you handle them, or to manage a pool of identical resources, like 3 free buffers. A count of 3 means 3 takes succeed before anyone blocks.",
          question: {
            type: "mcq",
            prompt: "A counting semaphore has a count of 2. Three tasks each try to take it. What happens?",
            options: ["Two succeed and the third blocks", "All three succeed", "None succeed", "Only the first succeeds"],
            answer: "Two succeed and the third blocks",
            explanation: "Each take uses one count, so two takes succeed. At 0 the third must wait for a give.",
          },
        },
      ],
      [
        {
          teach:
            "In FreeRTOS you create and use a mutex like this:\n\n```c\nSemaphoreHandle_t m = xSemaphoreCreateMutex();\n\nif (xSemaphoreTake(m, pdMS_TO_TICKS(50)) == pdTRUE) {\n  use_uart();\n  xSemaphoreGive(m);\n}\n```\n\nThe second argument is how long to wait. If it times out, `xSemaphoreTake` returns `pdFALSE` and you must not touch the resource.",
          question: {
            type: "mcq",
            prompt: "`xSemaphoreTake(m, 50ms)` returns `pdFALSE`. What should the task do?",
            options: ["Not use the shared resource", "Use the resource anyway", "Call xSemaphoreGive", "Delete the mutex"],
            answer: "Not use the shared resource",
            explanation: "False means the lock was not acquired in time, so using the resource would be unprotected. Giving a mutex you do not hold is also wrong.",
          },
        },
        {
          teach:
            "Binary and counting semaphores have their own create calls:\n\n```c\nSemaphoreHandle_t bin = xSemaphoreCreateBinary();\nSemaphoreHandle_t cnt = xSemaphoreCreateCounting(5, 0);\n```\n\nThe two numbers for counting are the **maximum** count (5) and the **initial** count (0). A new binary semaphore starts empty, so a take blocks until someone gives.",
          question: {
            type: "output",
            prompt: "A counting semaphore is created with `xSemaphoreCreateCounting(5, 2)`. How many takes succeed immediately, without any give?",
            code: "SemaphoreHandle_t s = xSemaphoreCreateCounting(5, 2);",
            options: ["2", "5", "0", "7"],
            answer: "2",
            explanation: "The second argument is the initial count, so two takes succeed. The first argument is just the ceiling.",
          },
        },
        {
          teach:
            "The usual signaling pattern pairs an ISR giver with a task taker:\n\n```c\nvoid vTask(void *p) {\n  for (;;) {\n    xSemaphoreTake(bin, portMAX_DELAY);\n    handle_event();\n  }\n}\n// in the ISR:\nxSemaphoreGiveFromISR(bin, &woken);\n```\n\n`portMAX_DELAY` means wait forever. The task sleeps using no CPU until the ISR gives.",
          question: {
            type: "mcq",
            prompt: "While the task waits on `xSemaphoreTake(bin, portMAX_DELAY)`, how much CPU does it use?",
            options: ["None, it is blocked", "A full core", "Half of the CPU", "Only during ticks"],
            answer: "None, it is blocked",
            explanation: "A blocked task is not scheduled, so it costs nothing until the semaphore is given.",
          },
        },
        {
          teach:
            "Ownership is the key difference. A **mutex has an owner**: the task that took it must be the one that gives it. A semaphore has no owner: any task or ISR can give it.\n\nBecause of ownership, mutexes are only for tasks (not ISRs), and they can be made smarter, with priority inheritance. Never use a mutex to signal between tasks.",
          question: {
            type: "truefalse",
            prompt: "Any task may give a mutex, even one that never took it.",
            answer: "false",
            explanation: "Mutexes have an owner, and only the owner should give. Releasing from a different context is a signaling job for a semaphore.",
          },
        },
      ],
      [
        {
          teach:
            "The most common mutex bug is forgetting to give it on some path:\n\n```c\nxSemaphoreTake(m, portMAX_DELAY);\nif (error) return;   // lock never released\nxSemaphoreGive(m);\n```\n\nEvery other task that needs `m` then blocks forever. Release on every exit path, and prefer short critical sections with a single exit.",
          question: {
            type: "mcq",
            prompt: "In the code above, an early return skips the give. What is the result?",
            options: ["Other tasks needing the mutex wait forever", "The mutex frees itself after a tick", "The kernel gives it automatically", "Only the same task is affected"],
            answer: "Other tasks needing the mutex wait forever",
            explanation: "FreeRTOS does not auto-release a mutex. Anyone waiting with portMAX_DELAY is stuck.",
          },
        },
        {
          teach:
            "Hold a mutex for as short a time as possible, and never while doing something slow or blocking, like waiting for a network reply or a long delay. While you hold it, every other task that needs it waits, which can break their deadlines.\n\nCopy the data you need while locked, release, then do the slow work.",
          question: {
            type: "truefalse",
            prompt: "It is good practice to keep a mutex locked while calling `vTaskDelay`, so the data stays protected.",
            answer: "false",
explanation: "Holding a lock across a delay makes every other task that needs it wait for no reason. Copy the data under the lock, release, then do the slow work.",
          },
        },
        {
          teach:
            "If a task needs to take the same mutex again while it already holds it (say, a function calls another function that locks it), a normal mutex **deadlocks** the task on itself. FreeRTOS offers a **recursive mutex** for this: `xSemaphoreCreateRecursiveMutex`, with `xSemaphoreTakeRecursive` and `xSemaphoreGiveRecursive`.\n\nThe owner must give once for every take.",
          question: {
            type: "mcq",
            prompt: "A task takes a recursive mutex 3 times. How many gives are needed to fully release it?",
            options: ["3", "1", "2", "0"],
            answer: "3",
            explanation: "A recursive mutex counts the owner's takes, so each take needs a matching give. One give leaves it locked.",
          },
        },
        {
          teach:
            "In FreeRTOS, a mutex and a binary semaphore look alike but behave differently. Mutexes apply **priority inheritance** (a low task holding the lock temporarily gets the priority of a high task waiting for it). Binary semaphores do not.\n\nSo guard shared resources with a mutex, and use a binary semaphore for signaling events.",
          question: {
            type: "mcq",
            prompt: "You need to protect a shared SPI bus used by tasks of different priorities. What should you use?",
            options: ["A mutex", "A binary semaphore", "A counting semaphore", "A global variable flag"],
            answer: "A mutex",
            explanation: "A mutex has ownership and priority inheritance, which suits resource protection. A plain flag is not safe against preemption.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-queues",
    levels: [
      [
        {
          teach:
            "Tasks often need to pass data to each other, such as a sensor task sending readings to a logging task. Sharing a global variable is risky because of timing. A **message queue** is a safe way: a first-in, first-out (**FIFO**) line of items. One task puts items in, another takes them out in the same order.",
          question: {
            type: "mcq",
            prompt: "Items 10, 20 and 30 are sent into an empty queue in that order. Which does the receiver get first?",
            options: ["10", "30", "20", "The largest"],
            answer: "10",
            explanation: "A queue is first in, first out, so the earliest item comes out first.",
          },
        },
        {
          teach:
            "In an RTOS queue, sending **copies** the item into the queue's own storage, and receiving copies it back out. The sender is free to change or reuse its variable right after sending, since the queue has its own copy.\n\nThe tradeoff is that big items cost time to copy. For large data you can send a small item that points to it.",
          question: {
            type: "truefalse",
            prompt: "After a task sends a variable into an RTOS queue, changing that variable alters the item already in the queue.",
            answer: "false",
            explanation: "The queue holds a copy made at send time, so later changes to the original do not affect it.",
          },
        },
        {
          teach:
            "Queues are also a way to wait. If a task tries to receive from an **empty** queue, it can **block** until an item arrives. This uses no CPU while waiting. A task that tries to send to a **full** queue can block until there is space.\n\nThis is why a consumer task is often just a loop around a blocking receive.",
          question: {
            type: "mcq",
            prompt: "A task calls receive on an empty queue and agrees to wait. What does it do?",
            options: ["Blocks until an item arrives", "Returns garbage immediately", "Spins at 100% CPU", "Deletes the queue"],
            answer: "Blocks until an item arrives",
            explanation: "Blocking receive puts the task to sleep until data comes in. It does not busy-wait.",
          },
        },
        {
          teach:
            "This forms the **producer/consumer** pattern. A **producer** creates data (a sensor task or an ISR) and a **consumer** processes it (a logger or parser). The queue sits between them, so they do not need to run at the same speed.\n\nThe queue absorbs short bursts: the producer can send several items while the consumer is busy.",
          question: {
            type: "mcq",
            prompt: "What is a benefit of putting a queue between a producer and a consumer?",
            options: ["It absorbs bursts so they need not run in lockstep", "It makes the consumer faster", "It removes the need for tasks", "It guarantees no data is ever lost"],
            answer: "It absorbs bursts so they need not run in lockstep",
            explanation: "The queue buffers items, but only up to its length. It does not speed up processing or make loss impossible.",
          },
        },
      ],
      [
        {
          teach:
            "In FreeRTOS you create a queue by giving the **number of items** and the **size of each item**:\n\n```c\ntypedef struct { uint16_t id; int32_t value; } Reading;\n\nQueueHandle_t q = xQueueCreate(8, sizeof(Reading));\n```\n\nThis queue holds up to 8 `Reading` structs. The item size is in bytes, so use `sizeof`.",
          question: {
            type: "mcq",
            prompt: "What does the first argument of `xQueueCreate(8, sizeof(Reading))` mean?",
            options: ["Maximum number of items the queue can hold", "Size of each item in bytes", "Priority of the queue", "Timeout in ticks"],
            answer: "Maximum number of items the queue can hold",
            explanation: "The first number is the length in items, the second is the size of one item. Mixing them gives a wrongly sized queue.",
          },
        },
        {
          teach:
            "Send and receive each take a timeout in ticks:\n\n```c\nReading r = {1, 42};\nxQueueSend(q, &r, pdMS_TO_TICKS(10));\n\nReading in;\nxQueueReceive(q, &in, portMAX_DELAY);\n```\n\nBoth return `pdTRUE` on success. `0` means do not wait at all, and `portMAX_DELAY` means wait forever. You pass the address of the item, and it is copied.",
          question: {
            type: "mcq",
            prompt: "What does a timeout of 0 in `xQueueSend` mean?",
            options: ["Do not wait: fail at once if the queue is full", "Wait forever", "Wait one tick", "Send twice"],
            answer: "Do not wait: fail at once if the queue is full",
            explanation: "Zero is a non-blocking attempt. Waiting forever is portMAX_DELAY.",
          },
        },
        {
          teach:
            "ISRs use `xQueueSendFromISR`, with no timeout since an ISR cannot block, and the same woken flag as other FromISR calls:\n\n```c\nvoid UART_IRQHandler(void) {\n  BaseType_t woken = pdFALSE;\n  uint8_t b = read_byte();\n  xQueueSendFromISR(q, &b, &woken);\n  portYIELD_FROM_ISR(woken);\n}\n```\n\nThe waiting consumer task wakes quickly.",
          question: {
            type: "truefalse",
            prompt: "An ISR can use `xQueueSend` with a timeout of 10 ms to wait for free space.",
            answer: "false",
            explanation: "An ISR cannot block. It must use xQueueSendFromISR, which fails immediately if the queue is full.",
          },
        },
        {
          teach:
            "The return value tells you whether the item got in. A send fails if the queue is still full when the timeout ends, so check it:\n\n```c\nif (xQueueSend(q, &r, 0) != pdTRUE) {\n  dropped++;\n}\n```\n\nDecide what dropping means for your design: count the loss, drop the oldest, or make the producer wait. Ignoring the result hides lost data.",
          question: {
            type: "mcq",
            prompt: "A producer sends with timeout 0 and the queue is full. What happens to the item?",
            options: ["It is not queued and the call returns an error", "It overwrites the oldest item", "It is queued after the receiver", "The queue grows automatically"],
            answer: "It is not queued and the call returns an error",
            explanation: "A normal send never overwrites or grows the queue. The caller must handle the failure.",
          },
        },
      ],
      [
        {
          teach:
            "Because a queue copies items, sending a **pointer** to a big buffer copies only the pointer. This is fast, but it moves a duty to you: the buffer must still exist when the receiver uses it. If the sender's pointer is to a local variable, that stack memory may be gone or reused.\n\nPointers into static buffers or a dedicated pool are safe, with one clear owner at a time.",
          question: {
            type: "mcq",
            prompt: "A task sends a pointer to its local array through a queue, then returns from the function. What is the risk?",
            options: ["The receiver reads memory that is no longer valid", "The queue refuses the pointer", "The pointer is copied deeply anyway", "The array grows"],
            answer: "The receiver reads memory that is no longer valid",
            explanation: "Only the pointer is copied, not the array. A local array dies when the function returns, leaving a dangling pointer.",
          },
        },
        {
          teach:
            "Sizing a queue is a trade-off. Too short, and bursts overflow it and data is lost. Too long, and it wastes RAM (length times item size) and hides a consumer that is too slow, since the backlog just grows until it overflows anyway.\n\nEstimate: burst length at the producer rate minus what the consumer handles during the burst, plus margin.",
          question: {
            type: "mcq",
            prompt: "A queue keeps overflowing because the consumer averages slower than the producer. What does making the queue bigger do?",
            options: ["It only delays the overflow", "It permanently fixes it", "It speeds up the consumer", "It reduces the producer rate"],
            answer: "It only delays the overflow",
            explanation: "If the average rate in exceeds the rate out, any finite queue eventually fills. The consumer or producer rate must change.",
          },
        },
        {
          teach:
            "Several tasks can wait on one queue, and the kernel gives the next item to the **highest-priority** waiting task (for equal priorities, the one waiting longest). Several producers can also send to one queue.\n\nWatch out: a high-priority consumer that wakes for every single item may preempt the producer constantly. Batching items can cut the switching overhead.",
          question: {
            type: "mcq",
            prompt: "Two tasks wait on one empty queue: priority 2 and priority 4. One item arrives. Who receives it?",
            options: ["The priority 4 task", "The priority 2 task", "Both get a copy", "Whichever started first"],
            answer: "The priority 4 task",
            explanation: "The highest-priority waiter is unblocked first. Items are not duplicated, so only one task gets it.",
          },
        },
        {
          teach:
            "For debugging, inspect how full a queue is with `uxQueueMessagesWaiting(q)`, and see free slots with `uxQueueSpacesAvailable(q)`. A queue that is always near full means the consumer cannot keep up. One that is always empty means it is oversized or the producer is slow.\n\nIn a task, call these and log a warning near the limit.",
          question: {
            type: "fill",
            prompt: "Which FreeRTOS function returns how many items are waiting in a queue?",
            answer: "uxQueueMessagesWaiting",
            explanation: "uxQueueMessagesWaiting counts stored items. uxQueueSpacesAvailable reports the free slots instead.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-event-flags",
    levels: [
      [
        {
          teach:
            "Sometimes a task must wait for **more than one** thing: for example, wait until both the sensor is ready AND the network is connected. A semaphore signals only one event. An **event group** is a set of single-bit flags, where each bit means \"this thing has happened\". Tasks can set bits, and other tasks can wait for particular bits.",
          question: {
            type: "mcq",
            prompt: "What is each bit in an event group used for?",
            options: ["One yes/no condition, such as \"sensor ready\"", "One byte of message data", "One task's priority", "One tick of time"],
            answer: "One yes/no condition, such as \"sensor ready\"",
            explanation: "Each bit is a flag for one condition. Event groups carry state, not message data.",
          },
        },
        {
          teach:
            "You give each condition a name by defining a bit mask:\n\n```c\n#define EV_SENSOR (1 << 0)   // 0b001\n#define EV_NET    (1 << 1)   // 0b010\n#define EV_USER   (1 << 2)   // 0b100\n```\n\n`1 << 1` means the number 1 shifted left by one position, which is the second bit. Using named masks avoids magic numbers.",
          question: {
            type: "output",
            prompt: "What number is `EV_SENSOR | EV_USER` (bitwise OR) with the masks above?",
            code: "#define EV_SENSOR (1 << 0)\n#define EV_NET    (1 << 1)\n#define EV_USER   (1 << 2)\n\nint mask = EV_SENSOR | EV_USER;",
            options: ["5", "3", "6", "7"],
            answer: "5",
            explanation: "Bit 0 is 1 and bit 2 is 4, and 1 + 4 is 5. 3 would be bits 0 and 1, and 6 would be bits 1 and 2.",
          },
        },
        {
          teach:
            "A task can wait in two ways. Wait for **any** of the bits it names, which wakes it when the first one arrives, or wait for **all** of them, which wakes it only when every named bit is set.\n\nWaiting for all is a neat way to say \"start only when sensor AND network are ready\".",
          question: {
            type: "mcq",
            prompt: "A task waits for ALL of two bits. Only one bit gets set. What happens?",
            options: ["The task keeps waiting", "The task wakes up", "The kernel sets the other bit", "The task is deleted"],
            answer: "The task keeps waiting",
            explanation: "Wait-for-all needs every bit in the mask. One bit is not enough, although wait-for-any would have woken it.",
          },
        },
        {
          teach:
            "Event groups also work as a broadcast. Unlike a semaphore, where one give wakes one task, setting a bit can wake **every** task waiting on it. They can all start together when something becomes true, such as \"system initialised\".\n\nThat makes event groups good for startup synchronization.",
          question: {
            type: "truefalse",
            prompt: "Setting an event bit can wake several tasks that are all waiting for that bit.",
            answer: "true",
            explanation: "Event groups broadcast: every task whose wait condition is now satisfied wakes up. A semaphore give wakes only one.",
          },
        },
      ],
      [
        {
          teach:
            "FreeRTOS creates and sets event bits like this:\n\n```c\nEventGroupHandle_t ev = xEventGroupCreate();\n\nxEventGroupSetBits(ev, EV_SENSOR);\n```\n\n`xEventGroupSetBits` takes the group and the mask of bits to set. Bits that are already set stay set, and bits you did not name are untouched.",
          question: {
            type: "mcq",
            prompt: "`EV_NET` is already set. A task calls `xEventGroupSetBits(ev, EV_SENSOR)`. Which bits are set afterwards?",
            options: ["Both EV_NET and EV_SENSOR", "Only EV_SENSOR", "Only EV_NET", "Neither"],
            answer: "Both EV_NET and EV_SENSOR",
            explanation: "SetBits only adds the named bits. It does not clear the others.",
          },
        },
        {
          teach:
            "Waiting uses `xEventGroupWaitBits`:\n\n```c\nEventBits_t got = xEventGroupWaitBits(\n    ev,\n    EV_SENSOR | EV_NET,  // bits to wait for\n    pdTRUE,              // clear them on exit\n    pdTRUE,              // wait for ALL bits\n    portMAX_DELAY);\n```\n\nThe third argument clears the bits when the wait ends. The fourth chooses all (`pdTRUE`) or any (`pdFALSE`).",
          question: {
            type: "mcq",
            prompt: "In the call above, what does the fourth argument `pdTRUE` mean?",
            options: ["Wait until all the named bits are set", "Wait until any one bit is set", "Clear the bits on exit", "Wait forever"],
            answer: "Wait until all the named bits are set",
            explanation: "The fourth argument chooses wait-for-all. The third argument is the clear-on-exit one, and the last is the timeout.",
          },
        },
        {
          teach:
            "`xEventGroupWaitBits` returns the bit values **at the moment the wait ended** (before any clear-on-exit). Check them to see why you woke up, especially after a timeout:\n\n```c\nif ((got & (EV_SENSOR | EV_NET)) == (EV_SENSOR | EV_NET)) {\n  start();\n}\n```\n\nOn timeout, the bits you wanted may not be set.",
          question: {
            type: "truefalse",
            prompt: "If a wait with a timeout expires, the returned value is guaranteed to have all the requested bits set.",
            answer: "false",
            explanation: "A timeout means the condition was not met, so you must check the returned bits instead of assuming success.",
          },
        },
        {
          teach:
            "For one task waiting on one signal, a heavier object is overkill. FreeRTOS has **task notifications**: each task has a built-in notification value that other code can send to it directly, with no separate object to create.\n\n```c\nxTaskNotifyGive(hTask);          // from a task\nulTaskNotifyTake(pdTRUE, portMAX_DELAY);  // in hTask\n```\n\nThey are faster and use less RAM than a binary semaphore.",
          question: {
            type: "mcq",
            prompt: "When is a task notification a good choice?",
            options: ["One sender signals one specific receiving task", "Many tasks must wait for the same event", "Large data blocks must be sent", "A resource needs mutual exclusion"],
            answer: "One sender signals one specific receiving task",
            explanation: "Notifications target a single task and carry just a small value. Broadcasts suit event groups, big data suits queues, and exclusion suits mutexes.",
          },
        },
      ],
      [
        {
          teach:
            "An event group has a limited number of usable bits, fewer than the full width of the variable, because the top bits are reserved for the kernel's own use. On a typical 32-bit FreeRTOS setup that is 24 usable bits. Do not define a flag outside the available range, and check your port's settings.\n\nIf you need more than a couple dozen conditions, redesign.",
          question: {
            type: "mcq",
            prompt: "Why can you not use every bit of the event group variable?",
            options: ["The kernel reserves the top bits for its own use", "Bits can only be set once per boot", "Odd bits are for ISRs only", "The compiler removes unused bits"],
            answer: "The kernel reserves the top bits for its own use",
            explanation: "FreeRTOS keeps control bits at the top, leaving fewer usable flag bits.",
          },
        },
        {
          teach:
            "A subtle race: if one task sets a bit and another clears it right after (or the waiter clears on exit), a third task that wanted the bit might never see it. Decide who owns **clearing** each bit. A common rule: the single consumer clears bits with clear-on-exit, and producers only set.\n\nTwo tasks both clearing the same bit makes events vanish.",
          question: {
            type: "mcq",
            prompt: "Two consumer tasks both wait for EV_DATA with clear-on-exit set. A producer sets EV_DATA once. What can happen?",
            options: ["Only one wakes reliably, the other may miss the event", "Both always see it every time", "The producer is blocked", "The bit is set twice"],
            answer: "Only one wakes reliably, the other may miss the event",
            explanation: "Clear-on-exit by one waiter can erase the bit before the other reads it. Use a single owner of the clear, or no clear-on-exit with a manual clear.",
          },
        },
        {
          teach:
            "ISRs cannot call `xEventGroupSetBits` directly. Use `xEventGroupSetBitsFromISR`, which in FreeRTOS hands the work to the timer task (the daemon task) to do later, so it needs the timer service enabled and has a delay before the bits change.\n\nIf you only need to wake one task from an ISR, a task notification is simpler and faster.",
          question: {
            type: "truefalse",
            prompt: "From an ISR you should call the normal `xEventGroupSetBits`.",
            answer: "false",
            explanation: "ISRs must use the FromISR version, since the normal one is built for task context.",
          },
        },
        {
          teach:
            "A good rule for choosing a primitive. **Queue**: you need to carry data. **Mutex**: you need exclusive access. **Binary semaphore or task notification**: one event, one waiter. **Event group**: several conditions, or several waiters.\n\nPicking the lightest tool that fits keeps code simple and RAM small.",
          question: {
            type: "mcq",
            prompt: "Three tasks must all wait until both \"calibration done\" and \"config loaded\" are true. Which fits best?",
            options: ["An event group", "A mutex", "A queue of floats", "Three binary semaphores"],
            answer: "An event group",
            explanation: "Several waiters and a combined condition match event groups. Mutexes are for exclusion and queues are for data.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-priority-inversion",
    levels: [
      [
        {
          teach:
            "Higher priority should mean it runs first. **Priority inversion** is when a high-priority task is stuck waiting because of a lower-priority one. This happens when they share a resource: the low task takes a mutex, and the high task then needs it and must wait until the low task is done.\n\nA little of this is normal, since the high task has to wait for the lock.",
          question: {
            type: "mcq",
            prompt: "Low task L holds a mutex. High task H needs it. What is H forced to do?",
            options: ["Wait for L to release the mutex", "Take the mutex by force", "Delete L", "Lower its own priority"],
            answer: "Wait for L to release the mutex",
            explanation: "A mutex cannot be taken while held, so H blocks until L gives it. That is the basic, bounded inversion.",
          },
        },
        {
          teach:
            "The dangerous case needs a third task. Say L holds the mutex, H is blocked waiting for it, and a **medium**-priority task M becomes ready. M is higher than L, so M preempts L and runs, and L cannot finish and release the lock. H, the most important task, now waits as long as M runs.",
          question: {
            type: "mcq",
            prompt: "L (low) holds a mutex, H (high) waits for it, M (medium) is ready. Who runs?",
            options: ["M", "H", "L", "None of them"],
            answer: "M",
            explanation: "H is blocked, and M outranks L, so M runs. L cannot release the lock, so H stays stuck.",
          },
        },
        {
          teach:
            "This is **unbounded priority inversion**: H's wait has no limit, because M may run for as long as it likes, or other medium tasks may keep arriving. A high-priority task that should respond in 1 ms might wait for hundreds.\n\nIt is a real-time bug because it breaks the guarantee that important tasks respond on time.",
          question: {
            type: "truefalse",
            prompt: "In unbounded priority inversion, the high-priority task's delay depends on how long medium-priority tasks run.",
            answer: "true",
            explanation: "Medium tasks keep the low task off the CPU, so the lock is not released and the high task waits for them.",
          },
        },
        {
          teach:
            "The fix is **priority inheritance**. While a high task is waiting for a mutex held by a low task, the low task temporarily gets the **high task's priority**. Now M cannot preempt it, so it finishes its short critical section, releases the lock, and drops back to its normal priority.\n\nH's wait is now bounded by the length of the critical section.",
          question: {
            type: "mcq",
            prompt: "With priority inheritance, what happens to L while H waits for L's mutex?",
            options: ["L temporarily runs at H's priority", "L is deleted", "L is blocked", "H runs at L's priority"],
            answer: "L temporarily runs at H's priority",
            explanation: "L is boosted so M cannot preempt it. H does not drop; the boost goes to the lock holder.",
          },
        },
      ],
      [
        {
          teach:
            "In FreeRTOS, mutexes created with `xSemaphoreCreateMutex` implement priority inheritance automatically. You do not turn it on. The kernel handles the boost and restoring on release.\n\n```c\nSemaphoreHandle_t m = xSemaphoreCreateMutex();  // has inheritance\n```\n\nBinary semaphores made with `xSemaphoreCreateBinary` do **not** have it.",
          question: {
            type: "mcq",
            prompt: "Which FreeRTOS object protects a shared resource AND avoids unbounded inversion?",
            options: ["A mutex from xSemaphoreCreateMutex", "A binary semaphore", "A counting semaphore", "An event group"],
            answer: "A mutex from xSemaphoreCreateMutex",
            explanation: "Only mutexes have priority inheritance. Semaphores have no owner, so the kernel does not know whom to boost.",
          },
        },
        {
          teach:
            "A well-known real case: the Mars Pathfinder spacecraft in 1997 kept resetting itself. A low-priority task held a shared lock, a high-priority task waited for it, and medium tasks ran in between. A watchdog saw the high task miss its deadline and reset the system.\n\nThe fix was enabling priority inheritance on that lock.",
          question: {
            type: "mcq",
            prompt: "What fixed the Pathfinder resets?",
            options: ["Enabling priority inheritance on the shared lock", "Adding a faster CPU", "Removing the watchdog", "Raising every task to the same priority"],
            answer: "Enabling priority inheritance on the shared lock",
            explanation: "Inheritance bounded the high task's wait. Removing the watchdog would hide the problem without fixing it.",
          },
        },
        {
          teach:
            "Inheritance helps but the best defence is to keep critical sections **tiny**. If L holds the lock for 50 microseconds, the worst delay H sees is about 50 microseconds, boosted or not.\n\nAlso prefer designs where a high-priority task never needs a lock that low tasks use, for example by passing data through a queue instead.",
          question: {
            type: "mcq",
            prompt: "Which design reduces inversion risk the most?",
            options: ["High-priority tasks avoid sharing locks with low-priority tasks", "Using longer critical sections", "Giving all tasks equal priority", "Holding locks across delays"],
            answer: "High-priority tasks avoid sharing locks with low-priority tasks",
            explanation: "No shared lock means no inversion. Longer holds make it worse, and equal priorities cause other timing issues.",
          },
        },
        {
          teach:
            "How would you spot inversion? Symptoms: a high-priority task misses deadlines only sometimes, with no clear reason. Tools: trace the scheduler (a trace tool shows who ran and when), or toggle a GPIO in each task and look on a logic analyzer for medium tasks running while H waits.\n\nLogging on every lock is too slow to show it.",
          question: {
            type: "truefalse",
            prompt: "A scheduler trace can reveal that a medium-priority task ran while a high-priority task waited for a lock.",
            answer: "true",
            explanation: "A trace shows task run order and blocked times, which is exactly the evidence for inversion.",
          },
        },
      ],
      [
        {
          teach:
            "Another remedy is the **priority ceiling protocol**. Each lock is given a **ceiling**: the priority of the highest task that will ever use it. Whenever a task takes the lock, it immediately runs at the ceiling priority until it releases.\n\nUnlike inheritance, the boost happens at take time, even if no one is waiting yet.",
          question: {
            type: "mcq",
            prompt: "A lock is used by tasks with priorities 2, 4 and 7. What is its ceiling?",
            options: ["7", "2", "4", "13"],
            answer: "7",
            explanation: "The ceiling is the highest priority of any user. The other numbers are not the maximum.",
          },
        },
        {
          teach:
            "Compare the two. **Inheritance** only boosts when needed, which is efficient, but a chain of locks can cause several waits in a row. **Ceiling** boosts always, which costs some preemption of other tasks, but it limits a task to being blocked at most once, and prevents some deadlocks.\n\nFreeRTOS mutexes use inheritance. Ceilings are offered by some other RTOSes and by POSIX.",
          question: {
            type: "mcq",
            prompt: "What is the main cost of the ceiling protocol compared with inheritance?",
            options: ["Tasks are boosted even when no higher task is waiting", "It needs three tasks", "It removes priorities", "It allows unbounded inversion"],
            answer: "Tasks are boosted even when no higher task is waiting",
            explanation: "A ceiling boost applies on every take, so it can delay medium tasks needlessly. It still bounds inversion.",
          },
        },
        {
          teach:
            "Inheritance has limits. It does not help if the low task is **blocked** on something else while holding the lock (for example, waiting on a queue or a slow device), because boosting a blocked task does nothing. It also cannot fix a lock held across a long operation.\n\nThe rule stays: do not block while holding a lock.",
          question: {
            type: "mcq",
            prompt: "L holds a mutex and is blocked waiting for a slow sensor. H waits for the mutex. Does inheritance fix H's delay?",
            options: ["No, boosting a blocked task does not let it run", "Yes, L runs immediately", "Yes, H takes the lock", "Only if M exists"],
            answer: "No, boosting a blocked task does not let it run",
            explanation: "L is not ready, so a higher priority does not matter. H waits until the sensor responds.",
          },
        },
        {
          teach:
            "Also remember that an **ISR** is not a task and has no priority in this sense, so it can never wait for a mutex. If an ISR needs data protected by a mutex, hand it over with a queue or a flag, or briefly disable interrupts around a tiny update.\n\nMixing a mutex with an ISR is a design error, not a tuning problem.",
          question: {
            type: "truefalse",
            prompt: "An ISR can safely wait for a mutex held by a task, because inheritance will boost that task.",
            answer: "false",
            explanation: "An ISR cannot block at all, and inheritance only concerns tasks. Use a queue, a flag or a tiny interrupt-masked update.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-deadlock-race",
    levels: [
      [
        {
          teach:
            "A **race condition** is a bug whose result depends on the exact timing of tasks. Take a shared counter and `count++`. It really does three steps: read the value, add one, write it back. If a task is paused after the read and another task increments, the first task then writes back an old value and one increment is lost.",
          question: {
            type: "mcq",
            prompt: "`count` is 5. Task A reads 5, then is paused. Task B runs `count++` fully (now 6). Task A resumes and finishes. What is `count`?",
            options: ["6", "7", "5", "11"],
            answer: "6",
            explanation: "A still holds the old 5, adds 1 and writes 6, overwriting B's work. Two increments produced only one.",
          },
        },
        {
          teach:
            "Races are hard to find because they depend on timing. The program may work a thousand times, then fail once. Printing values can even hide the bug by changing the timing.\n\nThe shared data is the danger: any variable that more than one task (or a task and an ISR) both touch, where at least one writes.",
          question: {
            type: "truefalse",
            prompt: "If a program passed its tests many times, it cannot contain a race condition.",
            answer: "false",
            explanation: "Races depend on rare timing, so tests can pass many times and still miss them.",
          },
        },
        {
          teach:
            "A **deadlock** is when tasks wait for each other forever. Task A holds lock 1 and wants lock 2. Task B holds lock 2 and wants lock 1. Neither can continue, and neither will release what it holds. The tasks are alive but stuck, so the device looks frozen.",
          question: {
            type: "mcq",
            prompt: "A holds lock 1 and waits for lock 2. B holds lock 2 and waits for lock 1. What is this?",
            options: ["A deadlock", "A race condition", "Priority inheritance", "A context switch"],
            answer: "A deadlock",
            explanation: "A circular wait where nobody can proceed is a deadlock. A race is about wrong results, not permanent waiting.",
          },
        },
        {
          teach:
            "The first line of defence against both is simple: **share less**. If only one task ever touches a variable, there is no race. Pass data by queue (copies) rather than sharing a global, and hold as few locks as possible.\n\nThe fewer shared things you have, the fewer places a timing bug can hide.",
          question: {
            type: "mcq",
            prompt: "Which design is the safest against races?",
            options: ["Only one task owns each variable and others ask it via a queue", "Every task writes to the same global", "Disable the scheduler permanently", "Use random delays between accesses"],
            answer: "Only one task owns each variable and others ask it via a queue",
            explanation: "A single owner removes the shared writes. Random delays only change timing, they do not fix it.",
          },
        },
      ],
      [
        {
          teach:
            "To fix the lost-update race, protect the update with a mutex so only one task is inside at a time:\n\n```c\nxSemaphoreTake(m, portMAX_DELAY);\ncount++;\nxSemaphoreGive(m);\n```\n\nNow a task cannot be paused by another one mid-update, because the other would block at the take. For tiny updates, FreeRTOS also offers `taskENTER_CRITICAL()` and `taskEXIT_CRITICAL()`.",
          question: {
            type: "mcq",
            prompt: "Why does the mutex fix the lost update on `count++`?",
            options: ["Only one task can run the update at a time", "It makes count++ a single machine instruction", "It raises the priority of both tasks", "It stops interrupts forever"],
            answer: "Only one task can run the update at a time",
            explanation: "The lock serializes access. It does not change what instructions the compiler makes.",
          },
        },
        {
          teach:
            "Some simple shared values can use **atomic** operations: the hardware does the read-modify-write as one uninterruptible step. In C11 you write:\n\n```c\n#include <stdatomic.h>\natomic_int count;\natomic_fetch_add(&count, 1);\n```\n\nAtomics are great for counters and flags but cannot protect a multi-step change, like updating two related fields together.",
          question: {
            type: "truefalse",
            prompt: "An atomic counter is enough to keep two related variables consistent with each other.",
            answer: "false",
            explanation: "Atomics make one operation indivisible. Updating two variables as a pair needs a lock or critical section around both.",
          },
        },
        {
          teach:
            "The best known cure for deadlock is a fixed **lock ordering**: every task must take locks in the same order, for example always lock 1 before lock 2. A cycle needs one task to go 2 then 1, so it can never form.\n\n```c\n// everyone does:\ntake(lock1);\ntake(lock2);\n```",
          question: {
            type: "mcq",
            prompt: "Why does a fixed lock order prevent deadlock?",
            options: ["No task can hold the later lock while waiting for the earlier one", "It makes locks faster", "It lets two tasks hold one lock", "It removes the need for locks"],
            answer: "No task can hold the later lock while waiting for the earlier one",
            explanation: "A circular wait needs opposite orders, which the rule forbids. The locks are still exclusive and still needed.",
          },
        },
        {
          teach:
            "Another defence is a **timeout** on every lock take, instead of waiting forever:\n\n```c\nif (xSemaphoreTake(m, pdMS_TO_TICKS(100)) != pdTRUE) {\n  log_error();   // do not proceed\n  return;\n}\n```\n\nA timeout turns a silent freeze into a visible error you can log and recover from.",
          question: {
            type: "mcq",
            prompt: "What is the main benefit of a timeout when taking a lock?",
            options: ["A stuck lock becomes a detectable error, not a silent hang", "The lock is taken faster", "It prevents all races", "It raises task priority"],
            answer: "A stuck lock becomes a detectable error, not a silent hang",
            explanation: "A timeout does not stop the cause but lets you notice and handle it. It does not speed up locking.",
          },
        },
      ],
      [
        {
          teach:
            "Deadlock needs four conditions at once (the **Coffman conditions**): mutual exclusion, hold and wait, no preemption of locks, and circular wait. Break any one and deadlock cannot happen.\n\nLock ordering breaks circular wait. Taking all locks at once or none breaks hold and wait. Timeouts with backoff break no-preemption by letting a task give up.",
          question: {
            type: "mcq",
            prompt: "Lock ordering prevents deadlock by removing which condition?",
            options: ["Circular wait", "Mutual exclusion", "Hold and wait", "No preemption"],
            answer: "Circular wait",
            explanation: "With a global order, a cycle of waiting tasks cannot form. Mutual exclusion is the lock's purpose and stays.",
          },
        },
        {
          teach:
            "Races also hide in surprising places: an ISR and a task sharing a variable, a **read-modify-write** on a hardware register, or a struct read in the middle of being written (a **torn read**: you see half old and half new fields).\n\nOn a 32-bit MCU a 64-bit variable is read in two steps, so even a plain read can tear.",
          question: {
            type: "mcq",
            prompt: "On a 32-bit MCU, a task reads a 64-bit timestamp that an ISR updates. What can go wrong?",
            options: ["The read can mix old and new halves", "The read is always atomic", "The ISR is blocked automatically", "The value rounds to 32 bits"],
            answer: "The read can mix old and new halves",
            explanation: "A 64-bit read takes two 32-bit loads, and the ISR can run between them. Protect it or read until two reads agree.",
          },
        },
        {
          teach:
            "Detecting deadlock in the field: use a **watchdog** that each important task must feed. If a task is stuck waiting, it stops feeding, and the watchdog resets the device. Log which task failed to check in so you can find the stuck lock afterwards.\n\nDuring development, a debugger halt shows each task's blocked-on object.",
          question: {
            type: "truefalse",
            prompt: "A watchdog that requires each task to check in can turn a silent deadlock into a logged reset.",
            answer: "true",
            explanation: "A deadlocked task cannot check in, so the watchdog notices and acts. It does not fix the cause but makes it visible.",
          },
        },
        {
          teach:
            "Races are rarely found by reading alone. Useful tools: stress tests that run many iterations with random delays, thread sanitizers on a host build (where the code runs on a PC), and code review that asks of every shared variable \"who writes it, who reads it, what protects it?\".\n\nWrite down the protecting lock next to each shared variable.",
          question: {
            type: "mcq",
            prompt: "Which practice best helps find races before shipping?",
            options: ["Run the logic on a host with a thread sanitizer and stress it", "Add printf to every function", "Run it once on the bench", "Increase the stack sizes"],
            answer: "Run the logic on a host with a thread sanitizer and stress it",
            explanation: "Sanitizers and stress find rare timing problems. A single run or extra printf tends to miss or hide them.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-deadlines",
    levels: [
      [
        {
          teach:
            "A **deadline** is the latest time by which a job must finish. A periodic task has a **period** (how often it runs, say every 10 ms) and a run time (how long each run takes, say 2 ms). Often the deadline equals the period: the job must be finished before the next one starts.",
          question: {
            type: "mcq",
            prompt: "A task runs every 20 ms and each run takes 5 ms. If the deadline equals the period, by when must each run finish?",
            options: ["Within 20 ms of its start time", "Within 5 ms", "Within 1 ms", "There is no limit"],
            answer: "Within 20 ms of its start time",
            explanation: "The deadline matches the period, so the job must complete before the next period begins. 5 ms is its run time, not its limit.",
          },
        },
        {
          teach:
            "**Hard** real-time means missing a deadline is a failure of the system, possibly dangerous: an airbag firing late, or a motor controller losing control. **Soft** real-time means a miss only reduces quality: a skipped video frame or a slightly late button response.\n\nWhich kind you have decides how much margin and proof you need.",
          question: {
            type: "mcq",
            prompt: "Which is a hard real-time requirement?",
            options: ["An airbag must fire within a fixed time after impact", "A music app should rarely skip", "A web page should load fast", "A menu animation should look smooth"],
            answer: "An airbag must fire within a fixed time after impact",
            explanation: "A late airbag is a failure with safety consequences. The others lose quality but not safety.",
          },
        },
        {
          teach:
            "To know if a deadline can be met, you need the **worst-case execution time (WCET)**: the longest a task can possibly take, not the average. A function that is usually 1 ms but 9 ms when its input is large has a WCET of 9 ms.\n\nAverages hide the rare slow runs, and those are the ones that miss deadlines.",
          question: {
            type: "mcq",
            prompt: "A function takes 1 ms on average but sometimes 9 ms. Which number do you use to check a hard deadline?",
            options: ["9 ms", "1 ms", "5 ms", "The average of both"],
            answer: "9 ms",
            explanation: "A hard deadline must hold even for the slowest case, so the WCET is what counts.",
          },
        },
        {
          teach:
            "Real systems have many tasks. A task finishes later than its own run time, because higher-priority tasks can preempt it. If task A needs 2 ms but a higher task uses 3 ms of the same window first, A's result is ready after about 5 ms.\n\nResponse time is its own run time plus the time stolen by higher priorities (and interrupts).",
          question: {
            type: "output",
            prompt: "Task A needs 2 ms. A higher-priority task runs once for 3 ms before A can finish. When is A done, counted from when both are ready?",
            code: "// A: 2 ms of work\n// Higher task: runs 3 ms first\n// finish = 3 + 2",
            options: ["5 ms", "2 ms", "3 ms", "6 ms"],
            answer: "5 ms",
            explanation: "A waits 3 ms for the higher task and then runs 2 ms, so 5 ms. 2 ms ignores the waiting.",
          },
        },
      ],
      [
        {
          teach:
            "**CPU utilization** measures how busy the tasks keep the processor. For each task, divide its run time **C** by its period **T**, then add them up:\n\n```\nU = C1/T1 + C2/T2 + ...\n```\n\nTask 1 runs 1 ms every 4 ms (0.25), task 2 runs 2 ms every 10 ms (0.2). Total U is 0.45, or 45% busy. Over 100% is impossible to schedule.",
          question: {
            type: "fill",
            prompt: "A task runs 2 ms every 8 ms. What fraction of the CPU does it use? (decimal)",
            answer: "0.25|25%|1/4",
            explanation: "2 divided by 8 is 0.25. Using the period over run time would give 4, which is not a fraction of CPU.",
          },
        },
        {
          teach:
            "**Rate-monotonic scheduling (RMS)** gives fixed priorities by period: the shorter the period, the higher the priority. It is simple and widely used, and for tasks whose deadline equals the period it is known to be the best possible fixed-priority rule.\n\nA 5 ms task gets a higher priority than a 20 ms task.",
          question: {
            type: "mcq",
            prompt: "Tasks have periods of 10 ms, 50 ms and 5 ms. In what order are RMS priorities, highest first?",
            options: ["5 ms, 10 ms, 50 ms", "50 ms, 10 ms, 5 ms", "10 ms, 5 ms, 50 ms", "All equal"],
            answer: "5 ms, 10 ms, 50 ms",
            explanation: "Shorter period means higher priority. The reverse order would put the slowest task first.",
          },
        },
        {
          teach:
            "RMS comes with a handy test. For **n** tasks, if total utilization is at or below **n(2^(1/n) - 1)**, all deadlines are guaranteed met. That limit is 100% for 1 task, about 82.8% for 2, about 77.9% for 3, and approaches about 69.3% for many tasks.\n\nSo a system with two tasks totalling 70% is safe by this test.",
          question: {
            type: "mcq",
            prompt: "Two RMS tasks use 70% of the CPU in total. The test limit for 2 tasks is about 82.8%. What is the verdict?",
            options: ["Guaranteed schedulable", "Guaranteed to miss a deadline", "Cannot run at all", "Needs a faster tick"],
            answer: "Guaranteed schedulable",
            explanation: "70% is below the 82.8% bound, so the test passes. Exceeding it would be inconclusive, not an automatic failure.",
          },
        },
        {
          teach:
            "What if utilization is above the bound? The test is **sufficient but not necessary**: passing proves it works, but failing does not prove it fails. Many task sets above the bound are still fine, and you then do an exact **response-time analysis** instead.\n\nPassing the bound is the quick check, and exact analysis is the precise one.",
          question: {
            type: "truefalse",
            prompt: "If utilization exceeds the RMS bound, the task set is guaranteed to miss deadlines.",
            answer: "false",
            explanation: "The bound is only a sufficient condition. Above it, you need exact analysis to know.",
          },
        },
      ],
      [
        {
          teach:
            "Real analysis must add things the simple formula leaves out. **Blocking time**: a lower task holding a lock your task needs. **Interrupt time**: ISRs steal CPU from every task. **Context switch overhead**. A task's worst-case response time is its own WCET plus all of these plus preemption by higher tasks.",
          question: {
            type: "mcq",
            prompt: "Which is NOT part of a task's worst-case response time?",
            options: ["The run time of lower-priority tasks that never touch its locks", "Preemption by higher-priority tasks", "Blocking by a lock holder", "Interrupt handler time"],
            answer: "The run time of lower-priority tasks that never touch its locks",
            explanation: "Lower tasks only matter through shared locks or non-preemptible sections. Otherwise they are preempted and do not delay it.",
          },
        },
        {
          teach:
            "Measuring WCET honestly is difficult. Measuring only finds the slowest run you happened to see. Real WCET depends on cache state, flash wait states, branch paths and interrupts. For hard real-time, combine measurements with margin, static analysis tools, and design choices that cut variation: no unbounded loops, fixed-size data, no dynamic allocation.",
          question: {
            type: "mcq",
            prompt: "Your longest measured run is 3.0 ms and the deadline is 3.2 ms. What is the most sensible conclusion?",
            options: ["The margin is too thin to trust, since a worse case may exist", "It is safe because 3.0 is under 3.2", "Deadlines are met on average, so fine", "Double the tick rate"],
            answer: "The margin is too thin to trust, since a worse case may exist",
            explanation: "Measurement only shows runs you observed. With 6% margin an unseen slower path could miss the deadline.",
          },
        },
        {
          teach:
            "**Jitter** is variation in when a periodic task actually starts or finishes. A control loop due every 1 ms that sometimes starts at 1.0 ms and sometimes at 1.3 ms has 0.3 ms of jitter. For control and sampling, jitter can hurt as much as a missed deadline, because the maths assumes steady timing.",
          question: {
            type: "truefalse",
            prompt: "A task that always meets its deadline can still have timing jitter that hurts a control loop.",
            answer: "true",
            explanation: "Meeting the deadline only bounds the finish. Uneven start times still disturb algorithms that assume a fixed sample period.",
          },
        },
        {
          teach:
            "When a deadline is missed, there should be a defined policy. Options: **drop** the late job, **run it late and flag it**, enter a **safe state**, or **reset**. Which is right depends on the system: a lost video frame is dropped, but a motor loop that overran may need to shut the motor off.\n\nDecide the response in the design, not at 3 a.m. during a failure.",
          question: {
            type: "mcq",
            prompt: "A motor control task overruns its deadline. What is the safest default policy?",
            options: ["Move the motor to a defined safe state and report the fault", "Ignore it and hope the next run is on time", "Skip logging but keep running", "Double the task's stack"],
            answer: "Move the motor to a defined safe state and report the fault",
            explanation: "A hard deadline miss on a physical actuator needs a planned safe reaction. Ignoring it risks damage, and stack size is unrelated.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-determinism",
    levels: [
      [
        {
          teach:
            "A system is **deterministic** when the same input always produces a response in a predictable time. It is not about being quick, it is about being **repeatable**. A motor loop that always reacts in 100 microseconds is more deterministic than one that is usually 20 microseconds but sometimes 3 ms.",
          question: {
            type: "mcq",
            prompt: "Which system is more deterministic?",
            options: ["Always responds in 100 us", "Usually 20 us, sometimes 3 ms", "Averages 30 us with random spikes", "Fast on Mondays, slow on Fridays"],
            answer: "Always responds in 100 us",
            explanation: "Determinism means a predictable, bounded time. A lower average with unpredictable spikes is less deterministic.",
          },
        },
        {
          teach:
            "**Latency** is the time from an event (a pin changes) to the start of the response. **Jitter** is how much that latency varies from one event to the next. If latency is always between 40 and 45 us, jitter is about 5 us.\n\nReal-time design aims for a small, known upper bound on latency and small jitter.",
          question: {
            type: "output",
            prompt: "Measured latencies are 40, 44, 41 and 45 microseconds. What is the jitter (largest minus smallest)?",
            code: "// latencies in us: 40, 44, 41, 45\n// jitter = max - min",
            options: ["5 us", "45 us", "40 us", "174 us"],
            answer: "5 us",
            explanation: "45 minus 40 is 5. The other numbers are the latencies or their sum, not the variation.",
          },
        },
        {
          teach:
            "Some operations have **unpredictable run time**, so avoid them in time-critical code. Examples: `malloc` and `free` (time depends on the heap state), `printf` (slow and variable), loops whose count depends on input, and waiting forever on something external.\n\nTime-critical code should only use operations whose maximum time you can state.",
          question: {
            type: "mcq",
            prompt: "Which call is a poor fit inside a 1 ms control loop?",
            options: ["malloc", "Adding two integers", "Reading a register", "Writing to a fixed array slot"],
            answer: "malloc",
            explanation: "malloc's time varies with the heap's state. The other operations take a fixed, tiny time.",
          },
        },
        {
          teach:
            "Jitter has many sources: interrupts that arrive at random moments, higher-priority tasks, lock waits, caches (a hit is fast, a miss is slow), and slow memory such as flash with wait states. You will not remove them all, but you can **bound** them and measure them.",
          question: {
            type: "truefalse",
            prompt: "Interrupts and cache misses can both add jitter to a task's timing.",
            answer: "true",
            explanation: "Both cause run time to vary from run to run, which is jitter.",
          },
        },
      ],
      [
        {
          teach:
            "To measure latency and jitter, use a **GPIO pin** and a scope or logic analyzer: toggle an output pin at the start of the response and compare it with the input event edge. For long captures, the Cortex-M cycle counter (the DWT unit, on many parts) gives timestamps in CPU cycles without external gear.\n\nMeasure many runs, then look at the maximum, not the average.",
          question: {
            type: "mcq",
            prompt: "After measuring 10,000 response times, which statistic matters most for a hard deadline?",
            options: ["The maximum", "The average", "The median", "The most recent value"],
            answer: "The maximum",
            explanation: "A hard deadline must hold for the slowest case. The average and median hide rare long responses.",
          },
        },
        {
          teach:
            "One way to avoid unpredictable allocation is **static allocation**: create everything at startup and never free it. FreeRTOS supports this with calls such as `xTaskCreateStatic` and `xQueueCreateStatic`, where you provide the memory buffers yourself.\n\nAfter startup there is no allocator running, so no variable allocation time and no fragmentation.",
          question: {
            type: "mcq",
            prompt: "Why does static allocation help determinism?",
            options: ["No allocator runs after startup, so there is no variable timing", "It makes the code smaller always", "It disables interrupts", "It lets tasks share stacks"],
            answer: "No allocator runs after startup, so there is no variable timing",
            explanation: "Without runtime allocation, the time-varying heap search disappears. Size and interrupts are unaffected.",
          },
        },
        {
          teach:
            "Loops need bounds. A loop like `while (!flag) {}` waits for an external event and has no upper limit. Add a timeout or loop count:\n\n```c\nuint32_t n = 10000;\nwhile (!flag && n--) {}\nif (!flag) report_timeout();\n```\n\nNow the worst-case time is known, and a stuck device can't freeze the task.",
          question: {
            type: "truefalse",
            prompt: "Adding a maximum count to a wait loop makes its worst-case time bounded.",
            answer: "true",
            explanation: "With a cap on iterations, the loop cannot run longer than the cap, so the worst case is known.",
          },
        },
        {
          teach:
            "The standard RTOS technique to meet tight timing is to give urgent work a high priority and keep the rest low, then keep the high-priority code **short and simple**. An urgent task should read, compute and output using bounded operations, and push slow things (logging, formatting, networking) to low-priority tasks via queues.",
          question: {
            type: "mcq",
            prompt: "A 1 ms control task also needs to print status lines. What is the best arrangement?",
            options: ["Send the status to a low-priority logging task through a queue", "Call printf inside the control loop", "Raise the logger above the control task", "Print only when the loop is idle"],
            answer: "Send the status to a low-priority logging task through a queue",
            explanation: "A queue keeps slow printing out of the control path. Printing in the loop or ranking the logger higher would hurt timing.",
          },
        },
      ],
      [
        {
          teach:
            "Hidden sources of non-determinism in the platform: **cache** behaviour (the first run is slower than later ones), **flash wait states** (code fetched from flash can be slower than from RAM), **bus contention** when a DMA transfer competes with the CPU, and **power modes** that add wake-up time. For the tightest loops, designers place code and data in fast memory.",
          question: {
            type: "mcq",
            prompt: "A loop is 20% slower the first time it runs than afterwards. What is the likely cause?",
            options: ["Cold caches on the first run", "The scheduler is cooperative", "A priority inversion", "The stack is too big"],
            answer: "Cold caches on the first run",
            explanation: "On the first run code and data are not yet cached. Later runs hit the cache and are faster, so the WCET must account for the cold case.",
          },
        },
        {
          teach:
            "Interrupt masking adds latency. Every time code disables interrupts (a critical section), any interrupt that arrives waits until they are enabled again. The worst-case interrupt latency is the **longest** time interrupts are ever off, plus the ISR entry time.\n\nKeep critical sections to a few instructions and measure the longest one.",
          question: {
            type: "mcq",
            prompt: "Code disables interrupts for 40 us in one place, and the rest are under 5 us. What is the worst-case added interrupt latency?",
            options: ["About 40 us", "About 5 us", "About 45 us", "Zero"],
            answer: "About 40 us",
            explanation: "An interrupt can arrive just as the longest masked region begins. Only the longest one matters, not the sum.",
          },
        },
        {
          teach:
            "**Priority inversion** and unbounded blocking also break determinism, and so does a stack that can overflow, because corruption makes behaviour unpredictable. Using priority-inheriting mutexes, short locks and sized stacks is part of determinism, not just correctness.\n\nA deterministic system is one where you can write down the worst case for each path and have the numbers hold.",
          question: {
            type: "truefalse",
            prompt: "Unbounded priority inversion can make a system non-deterministic even if each task's code is simple.",
            answer: "true",
            explanation: "The wait for a lock then depends on unrelated tasks, which removes a bounded worst case.",
          },
        },
        {
          teach:
            "Determinism needs checks that run continuously. Useful runtime checks: record each periodic task's maximum observed execution time and flag overruns; count missed deadlines; assert queue-full events. Then run long soak tests with worst-case load (all inputs busy, all interrupts firing).\n\nA system tested only when idle tells you nothing about the worst case.",
          question: {
            type: "mcq",
            prompt: "What is the best way to gain confidence in your timing numbers?",
            options: ["Long tests under worst-case load while recording the maximum times", "A short test with the system idle", "Reading the code once", "Averaging a few runs"],
            answer: "Long tests under worst-case load while recording the maximum times",
            explanation: "Worst cases appear under load and over long runs. Short idle tests and averages miss them.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-memory-mgmt",
    levels: [
      [
        {
          teach:
            "A microcontroller has a small amount of RAM, often tens of kilobytes. Memory there comes in three kinds: **static** (global variables, fixed for the whole run), the **stack** (local variables, grows and shrinks with function calls), and the **heap** (memory you request at runtime with `malloc` and return with `free`).",
          question: {
            type: "mcq",
            prompt: "Where does memory requested with `malloc` come from?",
            options: ["The heap", "The stack", "Flash code space", "A CPU register"],
            answer: "The heap",
            explanation: "malloc takes memory from the heap. Locals live on the stack and globals in static memory.",
          },
        },
        {
          teach:
            "On a small device, using the heap has risks. **Fragmentation**: after many allocations and frees of different sizes, free memory is split into small gaps. You may have 2 KB free in total, yet no single 1 KB piece, so a request fails. Also, `malloc` time is not fixed.",
          question: {
            type: "mcq",
            prompt: "There are 2 KB free in total, but split into many 100 byte gaps. A request for 1 KB arrives. What happens?",
            options: ["It can fail because no gap is big enough", "It always succeeds", "The kernel merges gaps with a timer", "The stack grows to cover it"],
            answer: "It can fail because no gap is big enough",
            explanation: "Allocation needs one contiguous block. Total free space does not help when it is fragmented.",
          },
        },
        {
          teach:
            "Because of that, many embedded designs use **static allocation**: all tasks, queues and buffers are created at startup from fixed memory and never freed. The memory use is known at build time, and nothing can fail at runtime from running out of heap.",
          question: {
            type: "truefalse",
            prompt: "With purely static allocation, an out-of-heap failure cannot occur at runtime.",
            answer: "true",
            explanation: "All memory is reserved at build time, so there are no runtime allocations that can fail.",
          },
        },
        {
          teach:
            "The stack needs care too. Each task has its own stack, and you must pick its size. Too small and it overflows, corrupting nearby memory. Too large and RAM is wasted, which is costly when you have 20 tasks. The stack must hold the task's locals, the call chain, and a space for the saved context.",
          question: {
            type: "mcq",
            prompt: "What happens if a task's stack is too small?",
            options: ["It can overflow into neighbouring memory and corrupt it", "The task runs slower only", "The kernel enlarges it automatically", "The compiler fixes it"],
            answer: "It can overflow into neighbouring memory and corrupt it",
            explanation: "Stacks do not grow on a small MCU. An overflow overwrites whatever is next to it, causing odd crashes.",
          },
        },
      ],
      [
        {
          teach:
            "FreeRTOS ships several heap implementations, and you choose one file to compile. Two to know: `heap_1` only allocates and never frees (simple and deterministic), and `heap_4` can free and merges neighbouring free blocks to reduce fragmentation. `heap_3` wraps the standard `malloc`, and `heap_5` can span several separate memory regions.",
          question: {
            type: "mcq",
            prompt: "Which FreeRTOS heap scheme never frees memory?",
            options: ["heap_1", "heap_4", "heap_3", "heap_5"],
            answer: "heap_1",
            explanation: "heap_1 is allocate-only, which is why it is simple and predictable. heap_4 frees and coalesces blocks.",
          },
        },
        {
          teach:
            "To avoid the heap entirely, FreeRTOS lets you create objects statically. You supply the memory. With `configSUPPORT_STATIC_ALLOCATION` set to 1:\n\n```c\nstatic StackType_t stack[256];\nstatic StaticTask_t tcb;\n\nxTaskCreateStatic(vTask, \"t\", 256, NULL, 2, stack, &tcb);\n```\n\nThe stack array and the task control block are both yours.",
          question: {
            type: "mcq",
            prompt: "What does `xTaskCreateStatic` need that `xTaskCreate` does not?",
            options: ["Your own stack array and task control block", "A higher priority", "A bigger heap", "A mutex"],
            answer: "Your own stack array and task control block",
            explanation: "The static version uses buffers you provide, so no heap is needed. Priority and mutex are unrelated.",
          },
        },
        {
          teach:
            "A **memory pool** (also called a block allocator) is a middle way. You reserve an array of N equal-sized blocks. Allocating hands out one free block, freeing returns it. Because every block is the same size, there is no fragmentation and the time is constant.\n\nIt suits things like messages or packets of one fixed size.",
          question: {
            type: "truefalse",
            prompt: "A memory pool of equal-sized blocks can suffer from fragmentation like a general heap.",
            answer: "false",
            explanation: "Equal blocks are interchangeable, so any free block fits any request. The pool just runs out when all blocks are in use.",
          },
        },
        {
          teach:
            "To choose stack sizes, run the system at its busiest and call `uxTaskGetStackHighWaterMark`. It returns the smallest amount of free stack ever seen, in words. Then set the size to the used amount plus a safety margin.\n\n```c\nUBaseType_t freeWords = uxTaskGetStackHighWaterMark(NULL);\n```",
          question: {
            type: "mcq",
            prompt: "A task has 256 words of stack and its high water mark reads 200. How much has it used at most?",
            options: ["56 words", "200 words", "256 words", "144 words"],
            answer: "56 words",
            explanation: "The mark is the minimum free space, so the most used is 256 minus 200, which is 56. 200 is what was never used.",
          },
        },
      ],
      [
        {
          teach:
            "Dynamic allocation can be fine **at startup** and dangerous **at runtime**. A common rule: allocate everything during initialisation, then never free. This keeps the convenience of `xTaskCreate` and `xQueueCreate` without runtime fragmentation or failure. If a startup allocation fails, you find out on the first boot, not in the field.",
          question: {
            type: "mcq",
            prompt: "Why is allocating only during initialisation a good rule?",
            options: ["A failure shows up at boot, and nothing fragments later", "It makes malloc faster", "It saves flash", "It avoids needing a stack"],
            answer: "A failure shows up at boot, and nothing fragments later",
            explanation: "If nothing is freed after startup, the heap cannot fragment, and any shortage is found immediately.",
          },
        },
        {
          teach:
            "Always check the result of allocations. A create call returns NULL if there is not enough memory:\n\n```c\nQueueHandle_t q = xQueueCreate(16, sizeof(Msg));\nif (q == NULL) {\n  fatal_error();\n}\n```\n\nUsing a NULL handle later gives crashes far from the cause. FreeRTOS can also call `vApplicationMallocFailedHook` when an allocation fails.",
          question: {
            type: "truefalse",
            prompt: "It is safe to use the handle returned by `xQueueCreate` without checking for NULL.",
            answer: "false",
            explanation: "On allocation failure the create call returns NULL, and using it causes failures later and elsewhere.",
          },
        },
        {
          teach:
            "Check how much heap you have left with `xPortGetFreeHeapSize()` and, with heap_4, the smallest amount ever left with `xPortGetMinimumEverFreeHeapSize()`. The minimum-ever value is the one to watch: it tells you how close you got to running out at the worst moment, even if it recovered after.",
          question: {
            type: "mcq",
            prompt: "Which value tells you how close the heap came to running out over the whole run?",
            options: ["xPortGetMinimumEverFreeHeapSize", "xPortGetFreeHeapSize at boot", "uxTaskGetStackHighWaterMark", "configTOTAL_HEAP_SIZE"],
            answer: "xPortGetMinimumEverFreeHeapSize",
            explanation: "The minimum-ever free value is the low-water mark of the heap. The current free size only shows right now.",
          },
        },
        {
          teach:
            "In C++ the same care applies. Hidden allocations appear in `std::string`, `std::vector` growth, `std::function` and `new`. In firmware you can use fixed-capacity containers, reserve sizes at startup, or give a type its own pool.\n\nIf a feature is allocating at runtime in a loop, ask where that memory comes from and what happens when it is gone.",
          question: {
            type: "mcq",
            prompt: "Which C++ code can silently allocate from the heap while a task runs?",
            options: ["Appending to a std::vector past its capacity", "Reading an element by index", "Adding two ints", "Calling a constexpr function"],
            answer: "Appending to a std::vector past its capacity",
            explanation: "A vector reallocates when it grows beyond its capacity. The other operations use no heap.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-watchdogs",
    levels: [
      [
        {
          teach:
            "Firmware can hang: a bug, a stuck loop, a failed sensor, or corrupted memory. A **watchdog timer** is a hardware countdown timer that resets the whole chip if it ever reaches zero. Your software must keep restarting the countdown before it expires. If the software hangs, it stops restarting it, and the reset recovers the device.",
          question: {
            type: "mcq",
            prompt: "What does a watchdog do when the software stops restarting its countdown?",
            options: ["It resets the chip", "It slows the CPU", "It saves the data", "It increases priorities"],
            answer: "It resets the chip",
            explanation: "When the countdown runs out the watchdog forces a reset, which gets a hung device running again.",
          },
        },
        {
          teach:
            "Restarting the countdown is called **kicking**, **feeding** or **petting** the watchdog. You do it by writing a special value to a register or calling a function, at regular intervals shorter than the timeout. If the timeout is 1 second, you might kick every 200 ms.",
          question: {
            type: "mcq",
            prompt: "The watchdog timeout is 1 s. Which kick interval is sensible?",
            options: ["About every 200 ms", "Every 5 s", "Only once at boot", "Every 1.5 s"],
            answer: "About every 200 ms",
            explanation: "You must kick well before the timeout. Intervals longer than 1 s would let it expire and reset the device.",
          },
        },
        {
          teach:
            "A watchdog is only useful if the kick means **the system is healthy**. A bad design kicks it from a timer interrupt: the interrupt keeps firing even if all the tasks are stuck, so the watchdog never trips. Kick from the place that proves the real work is running.",
          question: {
            type: "truefalse",
            prompt: "Kicking the watchdog from a timer interrupt is a good way to prove the application tasks are alive.",
            answer: "false",
            explanation: "The interrupt can keep running while every task is stuck, so the kick says nothing about the tasks.",
          },
        },
        {
          teach:
            "A reset is a last resort, not a fix. After the device restarts, you want to know **why**. Many chips have a reset-cause register that tells you if the last reset came from the watchdog, power loss, or a button. Log it at boot so you can see watchdog resets in the field.",
          question: {
            type: "mcq",
            prompt: "Why record the reset cause at boot?",
            options: ["To learn that the last restart was caused by the watchdog", "To speed up the boot", "To disable the watchdog", "To clear RAM"],
            answer: "To learn that the last restart was caused by the watchdog",
            explanation: "Without it, a watchdog recovery looks like a normal start and the bug stays hidden.",
          },
        },
      ],
      [
        {
          teach:
            "An **independent watchdog** runs from its own low-speed clock, separate from the main system clock. So it keeps counting even if the main clock fails, and once started it usually cannot be stopped until reset. On STM32 chips it is called the IWDG.\n\nIts timing is rough, since the low-speed clock is not precise.",
          question: {
            type: "mcq",
            prompt: "Why is an independent watchdog valuable?",
            options: ["It still works if the main clock or software fails", "It is more precise than every timer", "It needs no setup", "It can be turned off any time"],
            answer: "It still works if the main clock or software fails",
            explanation: "Its own clock keeps it alive when the main system is broken. Precision is poor and it usually cannot be stopped.",
          },
        },
        {
          teach:
            "A **window watchdog** adds a second rule: you must kick it inside a time **window**, not too late AND not too early. Kicking before the window opens also causes a reset. This catches a runaway loop that kicks over and over far too fast, which a plain watchdog would accept.\n\nSTM32 chips call theirs the WWDG.",
          question: {
            type: "truefalse",
            prompt: "With a window watchdog, kicking much earlier than expected can also trigger a reset.",
            answer: "true",
            explanation: "The kick must fall inside the window. Too early is treated as a fault just like too late.",
          },
        },
        {
          teach:
            "With an RTOS, one task kicking the watchdog is not enough to prove all tasks are healthy. A common design is **task health monitoring**: each important task sets its own bit (for example in an event group) each time round its loop, and one supervisor checks that **all** bits arrived before it kicks.\n\n```c\nif ((bits & ALL_TASKS) == ALL_TASKS) kick();\n```",
          question: {
            type: "mcq",
            prompt: "In a supervisor design, what must be true before the watchdog is kicked?",
            options: ["Every monitored task has checked in recently", "At least one task has checked in", "The tick has fired", "The queue is empty"],
            answer: "Every monitored task has checked in recently",
            explanation: "Requiring all check-ins means one stuck task stops the kick and triggers the reset. One check-in would hide the stuck ones.",
          },
        },
        {
          teach:
            "The supervisor should itself run at a **regular, modest priority** and check on a fixed schedule. After clearing the bits, it waits one interval and checks again, so a task that stopped is noticed in the next round:\n\n```c\nbits = xEventGroupWaitBits(ev, ALL_TASKS, pdTRUE, pdTRUE, pdMS_TO_TICKS(500));\n```\n\nIf the wait times out, some task is late, so do not kick.",
          question: {
            type: "mcq",
            prompt: "The supervisor's wait for all bits times out. What should it do?",
            options: ["Not kick, and let the watchdog reset the device", "Kick anyway", "Raise its priority", "Delete the late task"],
            answer: "Not kick, and let the watchdog reset the device",
            explanation: "A timeout means some task is not healthy. Kicking would hide the failure the watchdog exists to catch.",
          },
        },
      ],
      [
        {
          teach:
            "Choosing the timeout is a trade-off. Too short, and a legitimate slow operation (a flash write, a long erase) triggers a false reset. Too long, and a real hang leaves the device broken for a long time, which may be unsafe. Base it on the longest normal gap between check-ins plus margin, and on how fast the system must recover.",
          question: {
            type: "mcq",
            prompt: "A flash erase normally blocks a task for up to 400 ms. Which watchdog timeout avoids false resets?",
            options: ["Well above 400 ms, such as 1 s", "100 ms", "400 ms exactly", "10 ms"],
            answer: "Well above 400 ms, such as 1 s",
            explanation: "The timeout needs margin over the longest normal delay. 400 ms exactly is too tight, and shorter values would reset during a normal erase.",
          },
        },
        {
          teach:
            "Debugging has a catch: when you stop at a breakpoint, a running watchdog resets the chip. Many MCUs offer a setting to **freeze the watchdog while halted** in the debugger. Use it, but remember it is for development only: the production build must run with the watchdog active and not freezable.",
          question: {
            type: "truefalse",
            prompt: "Freezing the watchdog when the debugger halts the CPU is a setting meant for development, not production.",
            answer: "true",
            explanation: "It prevents resets at breakpoints while debugging. In production the watchdog has to always run.",
          },
        },
        {
          teach:
            "A watchdog reset loses RAM state unless you saved it. The reset is triggered by hardware with no warning, so keep useful clues **ahead of time**: write the last task checkpoint to a retained RAM area (not cleared at startup) so that after the reboot you can log which task failed to check in.",
          question: {
            type: "mcq",
            prompt: "How can you find out after a watchdog reset which task was stuck?",
            options: ["Keep a checkpoint in retained memory and read it at boot", "Ask the watchdog", "Check the stack of the new boot", "It is impossible"],
            answer: "Keep a checkpoint in retained memory and read it at boot",
            explanation: "The hardware reset gives no warning, so evidence must be stored before. Retained RAM survives the restart.",
          },
        },
        {
          teach:
            "A watchdog does not replace fixing bugs, and it can mask them by restarting repeatedly. Track the **rate** of watchdog resets in the field. Also avoid a **reset loop**: if the fault persists (a broken sensor), the device resets forever. After several resets in a row, enter a safe mode instead.",
          question: {
            type: "mcq",
            prompt: "A device resets from the watchdog every 30 seconds because of a failed sensor. What is a good response in the design?",
            options: ["After repeated resets, boot into a safe mode and report the fault", "Disable the watchdog", "Lengthen the timeout to 10 minutes", "Ignore it"],
            answer: "After repeated resets, boot into a safe mode and report the fault",
            explanation: "A safe mode breaks the loop and surfaces the problem. Disabling or lengthening the watchdog only hides it.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-dma",
    levels: [
      [
        {
          teach:
            "Copying data byte by byte with the CPU is wasteful. If a sensor sends 1000 bytes, the CPU would spend its time moving them. **DMA** (Direct Memory Access) is a hardware block that moves data between memory and a peripheral **without the CPU**. The CPU sets up the transfer, goes on with other work, and gets told when it finishes.",
          question: {
            type: "mcq",
            prompt: "What is the main benefit of DMA?",
            options: ["Data moves while the CPU does other work", "The CPU runs at a higher clock", "Interrupts are no longer needed at all", "Memory becomes larger"],
            answer: "Data moves while the CPU does other work",
            explanation: "DMA offloads the copying. It still usually signals completion with an interrupt.",
          },
        },
        {
          teach:
            "To start a transfer you tell the DMA controller four things: the **source** address, the **destination** address, **how much** to move, and what should **trigger** it. For receiving UART data, the source is the UART's data register, the destination is a buffer in RAM, and the count is the buffer length.",
          question: {
            type: "mcq",
            prompt: "For a DMA transfer that receives bytes from a UART, what is the destination?",
            options: ["A buffer in RAM", "The UART data register", "The CPU's program counter", "The interrupt vector table"],
            answer: "A buffer in RAM",
            explanation: "Received bytes go from the UART's register into memory. The register is the source.",
          },
        },
        {
          teach:
            "When the transfer finishes, the DMA raises an interrupt: the **transfer complete** event. Your ISR then signals a task that the data is ready, and the task processes the whole block. Instead of 1000 interrupts (one per byte) you get one.",
          question: {
            type: "output",
            prompt: "A UART delivers 1000 bytes. Interrupt per byte needs 1000 interrupts. With DMA and one completion interrupt, how many interrupts occur?",
            code: "// bytes: 1000\n// DMA: one interrupt when the whole block is done",
            options: ["1", "1000", "2", "0"],
            answer: "1",
            explanation: "DMA collects the whole block and raises a single completion interrupt, so the CPU is disturbed once.",
          },
        },
        {
          teach:
            "DMA is not free of cost: memory has to be shared. The CPU and DMA both use the memory bus, so a busy DMA can slow the CPU slightly, and the buffer must **stay valid and untouched** while the transfer runs. If you reuse or free the buffer too early, you corrupt the data or the DMA writes into memory you no longer own.",
          question: {
            type: "truefalse",
            prompt: "While a DMA transfer is writing into a buffer, it is safe for the task to free or reuse that buffer.",
            answer: "false",
            explanation: "The DMA keeps writing to that memory until it finishes. Reusing it meanwhile corrupts data.",
          },
        },
      ],
      [
        {
          teach:
            "Modes matter. In **normal** mode, a transfer runs for the set count and stops, and you restart it. In **circular** mode, when the end of the buffer is reached it wraps to the start and keeps going forever. Circular mode suits a continuous stream, such as sampling an ADC or receiving audio.",
          question: {
            type: "mcq",
            prompt: "Which DMA mode fits continuous ADC sampling into a ring buffer?",
            options: ["Circular", "Normal, run once", "Disabled", "Interrupt only"],
            answer: "Circular",
            explanation: "Circular mode wraps automatically so the stream never stops. Normal mode ends after one block.",
          },
        },
        {
          teach:
            "With the STM32 HAL library, a UART receive by DMA looks like this:\n\n```c\nuint8_t rx[64];\nHAL_UART_Receive_DMA(&huart2, rx, sizeof(rx));\n\nvoid HAL_UART_RxCpltCallback(UART_HandleTypeDef *h) {\n  // rx now holds 64 new bytes\n}\n```\n\nThe call returns at once. The callback runs later, in interrupt context, when the 64 bytes have arrived.",
          question: {
            type: "mcq",
            prompt: "Where does `HAL_UART_RxCpltCallback` run in the code above?",
            options: ["In interrupt context, so it must stay short", "In the main task, blocking", "On a separate CPU", "Before the receive starts"],
            answer: "In interrupt context, so it must stay short",
            explanation: "The completion callback is called from the DMA interrupt, so use FromISR calls and defer the real work.",
          },
        },
        {
          teach:
            "Most DMA controllers can interrupt at **half transfer** as well as at full transfer. That gives you **double buffering**: while the DMA fills the second half of the buffer, your code processes the first half, and vice versa. The stream is never paused and the CPU never reads the half being written.",
          question: {
            type: "mcq",
            prompt: "The DMA reports the half transfer event. Which half of the buffer is safe to process?",
            options: ["The first half", "The second half", "Both halves", "Neither"],
            answer: "The first half",
            explanation: "At half transfer the first half is complete and the DMA is now writing the second half. Touching the second half would read data in flux.",
          },
        },
        {
          teach:
            "The buffer a DMA writes into should be declared so the compiler knows it can change behind its back. Use `volatile` for data you poll, or make sure your code only reads after the completion event. Also respect **alignment**: some DMA channels need buffers aligned to 4 bytes, and a misaligned address can fault or give wrong data.",
          question: {
            type: "truefalse",
            prompt: "DMA buffers may have alignment requirements that depend on the chip.",
            answer: "true",
            explanation: "Hardware often needs aligned addresses for efficient or valid transfers. Check the reference manual for the part.",
          },
        },
      ],
      [
        {
          teach:
            "On chips with a **data cache** (for example some Cortex-M7 parts), DMA brings a trap: the CPU may read a **stale copy** from its cache instead of the fresh bytes the DMA wrote into RAM. DMA writes go to RAM, bypassing the cache, so the cache and RAM disagree. This is the **cache coherency** problem.",
          question: {
            type: "mcq",
            prompt: "DMA writes new data to RAM, but the CPU still sees the old values. What is the likely cause?",
            options: ["The CPU read stale data from its data cache", "The DMA is too slow", "The buffer is too large", "Interrupts are disabled"],
            answer: "The CPU read stale data from its data cache",
            explanation: "The cache holds an older copy and DMA does not update it. The CPU needs to invalidate that cache region.",
          },
        },
        {
          teach:
            "The fix depends on the direction. **Receiving** (DMA writes RAM): **invalidate** the cache lines for the buffer before the CPU reads, so it reloads from RAM. **Sending** (DMA reads RAM): **clean** (write back) the cache first, so RAM holds what the CPU wrote. CMSIS names these `SCB_InvalidateDCache_by_Addr` and `SCB_CleanDCache_by_Addr`.",
          question: {
            type: "mcq",
            prompt: "Before the CPU reads a buffer the DMA just filled, which cache operation do you need?",
            options: ["Invalidate", "Clean", "Nothing", "Disable interrupts"],
            answer: "Invalidate",
            explanation: "Invalidate discards stale cached lines so the CPU reads fresh RAM. Clean is for the opposite direction, before DMA reads data the CPU wrote.",
          },
        },
        {
          teach:
            "Another way around coherency is to put DMA buffers in a memory region the cache does not cover, or mark that region as non-cacheable with the **MPU**. Also align buffers and make their size a multiple of the cache line (commonly 32 bytes on Cortex-M7), otherwise cleaning or invalidating one buffer can affect its neighbours.",
          question: {
            type: "truefalse",
            prompt: "Marking a DMA buffer region as non-cacheable can avoid cache coherency problems for that buffer.",
            answer: "true",
            explanation: "If the region is never cached, the CPU always reads RAM directly, so it cannot hold a stale copy.",
          },
        },
        {
          teach:
            "DMA bugs are subtle. Typical causes: buffer on the stack that is gone when the transfer completes, buffer reused before completion, an overrun because the consumer is slower than the producer, and bus contention that makes a deadline slip. Check completion flags, size buffers for the worst gap in processing, and keep a counter of overruns.",
          question: {
            type: "mcq",
            prompt: "A task starts a DMA transfer into a local array and returns before it completes. What goes wrong?",
            options: ["DMA writes into stack memory that has been reused", "Nothing, locals are permanent", "The transfer is cancelled safely", "The cache fixes it"],
            answer: "DMA writes into stack memory that has been reused",
            explanation: "A local array vanishes when the function returns, but DMA keeps writing there, corrupting whatever now lives in that memory.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-hal",
    levels: [
      [
        {
          teach:
            "Firmware talks to hardware: GPIO pins, UARTs, timers. If every part of your code writes to chip-specific registers directly, changing the chip means rewriting everything. A **hardware abstraction layer (HAL)** is a layer of code that hides the hardware details behind a simple, stable set of functions like `uart_send(data, len)`.",
          question: {
            type: "mcq",
            prompt: "What is a HAL for?",
            options: ["Hide hardware details behind a stable interface", "Make the CPU faster", "Replace the compiler", "Store the program in flash"],
            answer: "Hide hardware details behind a stable interface",
            explanation: "A HAL separates what you want to do from how a particular chip does it. It has no effect on speed.",
          },
        },
        {
          teach:
            "A HAL is usually built in **layers**. At the top is your application, which only calls generic functions. Below it is the HAL, which defines those functions. At the bottom are the chip-specific **drivers** that touch the registers. Each layer talks only to the one directly below it.",
          question: {
            type: "mcq",
            prompt: "In a layered design, what should application code talk to?",
            options: ["The HAL interface", "The chip's registers directly", "The linker script", "The interrupt vector table"],
            answer: "The HAL interface",
            explanation: "Applications use the HAL so they do not depend on one chip's registers.",
          },
        },
        {
          teach:
            "The big payoff is **portability**. If the application only uses `gpio_write(LED, 1)`, then moving to a different microcontroller means rewriting only the code under the HAL, not the whole application. The same applications code can also run on a **PC** with a fake implementation, which helps testing.",
          question: {
            type: "truefalse",
            prompt: "With a good HAL, switching to a different chip mainly requires changing the code below the HAL.",
            answer: "true",
            explanation: "The application depends only on the interface, so only the implementation behind it changes.",
          },
        },
        {
          teach:
            "A HAL interface should say **what** to do, not **how**. Good: `bool temp_read(float *celsius)`. Poor: `temp_write_register(0x1A, 0x03)`, since it leaks chip details into the application. Name things by their purpose and return clear success or error values.",
          question: {
            type: "mcq",
            prompt: "Which function is a better HAL interface?",
            options: ["bool temp_read(float *celsius)", "void write_reg(int addr, int val)", "void set_bit_3_of_0x1A(void)", "void do_thing(void)"],
            answer: "bool temp_read(float *celsius)",
            explanation: "It describes the purpose and shows success or failure. The others expose register details or say nothing useful.",
          },
        },
      ],
      [
        {
          teach:
            "In C, a HAL interface is often a header with function declarations, and each platform provides its own `.c` file implementing them:\n\n```c\n// hal_gpio.h\nvoid gpio_write(int pin, int level);\nint  gpio_read(int pin);\n```\n\nThe build picks which implementation to compile (for example `hal_gpio_stm32.c` or `hal_gpio_fake.c`).",
          question: {
            type: "mcq",
            prompt: "How does the build choose the hardware-specific implementation of a HAL header?",
            options: ["By compiling a different .c file that implements it", "By editing the header each time", "By the CPU at runtime", "By the RTOS tick"],
            answer: "By compiling a different .c file that implements it",
            explanation: "The header stays the same, and the build includes the .c file for the target platform.",
          },
        },
        {
          teach:
            "Another style uses a **struct of function pointers** as the interface, so the implementation can be chosen at runtime or passed into a module:\n\n```c\ntypedef struct {\n  int (*read)(uint8_t *buf, size_t n);\n  int (*write)(const uint8_t *buf, size_t n);\n} SerialPort;\n```\n\nA module takes a `SerialPort*` and does not care which real port is behind it.",
          question: {
            type: "mcq",
            prompt: "What is a benefit of passing a `SerialPort*` to a module?",
            options: ["The module works with any implementation, real or fake", "It makes calls faster than a direct call", "It removes the need for a UART", "It prevents all bugs"],
            answer: "The module works with any implementation, real or fake",
            explanation: "The module depends on the interface only. Function pointers add a small cost and do not remove hardware.",
          },
        },
        {
          teach:
            "In C++ the same idea uses an **abstract class** with virtual functions:\n\n```cpp\nclass ISerial {\npublic:\n  virtual ~ISerial() = default;\n  virtual int read(uint8_t *buf, size_t n) = 0;\n  virtual int write(const uint8_t *buf, size_t n) = 0;\n};\n```\n\nReal and fake serial ports derive from `ISerial`. Modules hold an `ISerial&`.",
          question: {
            type: "fill",
            prompt: "In C++, what does `= 0` after a virtual function declaration make it?",
            answer: "pure virtual|pure virtual function|abstract",
            explanation: "= 0 makes the function pure virtual, so derived classes must implement it, and the class cannot be instantiated.",
          },
        },
        {
          teach:
            "Keep ISR-related and RTOS-related details in mind in a HAL. A HAL function that blocks (a `uart_send` that waits for completion) should say so, and take a timeout. Document whether each function may be called from an ISR, and which context its callbacks run in.",
          question: {
            type: "truefalse",
            prompt: "A HAL function that can block should document that it must not be called from an ISR.",
            answer: "true",
            explanation: "Callers need to know the context rules, since blocking in an ISR is illegal in an RTOS.",
          },
        },
      ],
      [
        {
          teach:
            "HAL design has traps. **Leaky abstractions**: an interface that works for one chip but hides a difference that matters on another (say, one chip's SPI sends in the background and another's blocks). Then the application behaves differently per platform. Decide and document the contract (blocking or not, what happens on error) so every implementation matches.",
          question: {
            type: "mcq",
            prompt: "On chip A `spi_write` returns immediately, on chip B it waits until the data is sent. What is the problem?",
            options: ["The abstraction leaks, since callers cannot rely on one behaviour", "Nothing, it is flexible", "The HAL is too fast", "SPI is deprecated"],
            answer: "The abstraction leaks, since callers cannot rely on one behaviour",
            explanation: "A HAL's value is a consistent contract. Different blocking behaviour per chip causes bugs when code moves.",
          },
        },
        {
          teach:
            "Do not over-abstract. A HAL has a cost: extra code, an indirect call, and a layer to maintain. Wrapping a single-line register write behind three layers adds nothing. Abstract where hardware really varies or where you need to **test without hardware**, and keep it thin elsewhere.",
          question: {
            type: "mcq",
            prompt: "When is adding a HAL layer most worthwhile?",
            options: ["Where hardware varies or you need to test without the device", "Around every single line of code", "Only for code that never changes", "Never, abstractions are free"],
            answer: "Where hardware varies or you need to test without the device",
            explanation: "A HAL pays off at real variation or testing seams. Wrapping everything adds cost without benefit.",
          },
        },
        {
          teach:
            "Vendor HALs (such as the STM32 HAL or a vendor SDK) are not the same as your own HAL. Vendor libraries are convenient but tied to one family and sometimes slow or heavy. A common approach is to wrap the vendor library behind **your** thin interface, so application code never includes vendor headers.",
          question: {
            type: "truefalse",
            prompt: "Wrapping a vendor library behind your own interface keeps application code independent of the vendor.",
            answer: "true",
            explanation: "The application depends on your interface, so replacing the vendor library only touches the wrapper.",
          },
        },
        {
          teach:
            "A HAL also makes unit testing possible. A module that takes an `ISerial&` can be tested on a PC with a **fake** serial port that returns scripted bytes and records what was written. That is why the HAL is a **seam**: a point where you can swap the real thing for a test double without changing the module.",
          question: {
            type: "mcq",
            prompt: "Why does a HAL interface make a protocol parser easier to test?",
            options: ["A fake port can feed it scripted bytes on a PC", "It makes the parser faster", "It removes the need for tests", "It runs the real UART on the PC"],
            answer: "A fake port can feed it scripted bytes on a PC",
            explanation: "The interface is a seam where a fake replaces the hardware. No real UART is involved.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-drivers",
    levels: [
      [
        {
          teach:
            "A **device driver** is code that controls one piece of hardware, such as a UART, an SPI sensor or a timer. It hides the details so the rest of the program can say \"send these bytes\" without knowing which bits to set in which register. A **register** is a small memory slot inside the peripheral that controls it or reports its state.",
          question: {
            type: "mcq",
            prompt: "What is a peripheral register?",
            options: ["A small control or status slot inside the hardware", "A copy of the program", "A task's stack", "A kind of queue"],
            answer: "A small control or status slot inside the hardware",
            explanation: "Registers are how software sets up and reads a peripheral. They are not memory for your program's data.",
          },
        },
        {
          teach:
            "On most microcontrollers, peripheral registers are **memory-mapped**: they sit at fixed addresses, and you read and write them like ordinary memory. Writing a value to the right address turns a pin on or starts a timer.\n\n```c\n#define LED_REG (*(volatile uint32_t *)0x40020014)\nLED_REG = 1;\n```",
          question: {
            type: "truefalse",
            prompt: "In a memory-mapped design, you control a peripheral by reading and writing specific memory addresses.",
            answer: "true",
            explanation: "That is what memory-mapped means: the hardware registers appear at fixed addresses in the normal address space.",
          },
        },
        {
          teach:
            "That `volatile` in the example is essential. A normal variable stays the same unless your code changes it, so the compiler may skip repeated reads or drop \"useless\" writes. A hardware register can change by itself, or have effects when written. `volatile` tells the compiler: do every read and write exactly as written.",
          question: {
            type: "mcq",
            prompt: "Why is a hardware register declared `volatile`?",
            options: ["The compiler must not skip or merge its reads and writes", "To make it faster", "To store it in flash", "To make it thread safe"],
            answer: "The compiler must not skip or merge its reads and writes",
            explanation: "volatile forces every access to really happen. It does not make anything faster or thread safe.",
          },
        },
        {
          teach:
            "A driver typically offers a few functions: `init` (set up the clock, pins and registers), then operations like `read` and `write`. Many peripherals also report **status bits**, for example \"transmit buffer empty\". The simplest driver **polls**: it loops until the bit says it is ready.",
          question: {
            type: "mcq",
            prompt: "What does polling mean in a driver?",
            options: ["Repeatedly checking a status bit until it is ready", "Waiting for an interrupt", "Copying data by DMA", "Resetting the chip"],
            answer: "Repeatedly checking a status bit until it is ready",
            explanation: "Polling is a busy loop on a status flag. Interrupts and DMA are the alternatives that avoid burning CPU.",
          },
        },
      ],
      [
        {
          teach:
            "Registers hold several settings packed into bits, so you change **one bit** without disturbing the others, using bitwise operators. Set a bit with OR, clear it with AND and a NOT mask:\n\n```c\nREG |=  (1u << 3);   // set bit 3\nREG &= ~(1u << 3);   // clear bit 3\n```\n\nThis is a **read-modify-write**: read, change a bit, write back.",
          question: {
            type: "output",
            prompt: "What is `reg` afterwards?",
            code: "uint32_t reg = 0x01;   // binary 0001\nreg |= (1u << 2);      // set bit 2",
            options: ["5", "4", "3", "1"],
            answer: "5",
            explanation: "Bit 2 is worth 4, and 1 plus 4 is 5. The original bit 0 stays set because OR only adds bits.",
          },
        },
        {
          teach:
            "A polling transmit looks like this. It waits for the ready flag, then writes the byte:\n\n```c\nvoid uart_putc(char c) {\n  while (!(UART->STATUS & TX_EMPTY)) {}\n  UART->DATA = c;\n}\n```\n\nIt works but the CPU spins while waiting. At a slow baud rate that can waste a lot of time, and inside an RTOS it blocks other tasks of lower priority.",
          question: {
            type: "mcq",
            prompt: "What is the main downside of a polling driver in an RTOS?",
            options: ["The task burns CPU while waiting and starves lower priorities", "It cannot send data", "It needs more flash", "It disables the scheduler"],
            answer: "The task burns CPU while waiting and starves lower priorities",
            explanation: "Spinning keeps the task ready the whole time, so tasks of lower priority cannot run.",
          },
        },
        {
          teach:
            "An **interrupt-driven** driver does better. The write function puts data in a **ring buffer** and enables the transmit interrupt, then returns. The ISR sends the next byte each time the hardware is ready, and disables itself when the buffer is empty.\n\nA **ring buffer** is a fixed array with a head and a tail index that wrap around.",
          question: {
            type: "mcq",
            prompt: "In an interrupt-driven UART transmit, who sends the bytes from the buffer to the hardware?",
            options: ["The ISR, one byte per interrupt", "The main loop only", "The compiler", "The idle task"],
            answer: "The ISR, one byte per interrupt",
            explanation: "The ISR feeds the hardware as it becomes ready, so callers return right away.",
          },
        },
        {
          teach:
            "In an RTOS, a driver call that waits should **block the task**, not spin. A typical pattern: the task starts the transfer and takes a semaphore. The ISR gives the semaphore when the transfer is done.\n\n```c\nstart_transfer();\nxSemaphoreTake(done, pdMS_TO_TICKS(100));\n```\n\nThe task sleeps, and the timeout catches a dead device.",
          question: {
            type: "truefalse",
            prompt: "Blocking on a semaphore that the ISR gives lets other tasks run while a transfer is in progress.",
            answer: "true",
            explanation: "A blocked task uses no CPU, so lower-priority tasks run until the ISR wakes it.",
          },
        },
      ],
      [
        {
          teach:
            "`volatile` is not a lock. It stops the compiler from optimising accesses but does **not** make a read-modify-write atomic. `REG |= bit` is still three steps, and if an ISR changes another bit of the same register in between, one change is lost.\n\nProtect shared registers with a critical section, or use hardware bit-set and bit-clear registers where the chip has them.",
          question: {
            type: "mcq",
            prompt: "A task does `REG |= 0x1` while an ISR does `REG |= 0x2` on the same register. What can happen?",
            options: ["One of the updates can be lost", "volatile prevents any problem", "The hardware merges them", "The compiler serialises them"],
            answer: "One of the updates can be lost",
            explanation: "Read-modify-write can be interrupted between read and write, and volatile does not change that.",
          },
        },
        {
          teach:
            "Some status registers are **write-1-to-clear**: writing a 1 to a bit clears that flag, and writing 0 does nothing. Doing `STATUS |= bit` on such a register is a bug, since it writes back every flag that was set, clearing them all. Read the manual's description for each register, since the rules differ.",
          question: {
            type: "mcq",
            prompt: "A status register is write-1-to-clear. You want to clear only flag bit 3. What should you write?",
            options: ["Only the bit 3 value (1 << 3)", "The value read from the register OR bit 3", "All ones", "Zero"],
            answer: "Only the bit 3 value (1 << 3)",
            explanation: "Writing just that bit clears only it. Writing back the read value would clear every flag that was set, losing events.",
          },
        },
        {
          teach:
            "Reading a register can have side effects too. On some peripherals, reading the data register **removes** the byte from the hardware FIFO, or reading the status register clears flags. So never read a register just to look at it, such as in a debugger watch window or a debug print, without knowing what it does.",
          question: {
            type: "truefalse",
            prompt: "Reading a hardware data register can change the peripheral's state on some chips.",
            answer: "true",
            explanation: "Some reads pop a FIFO entry or clear flags, so a casual read can lose data.",
          },
        },
        {
          teach:
            "Ordering matters too. The CPU or bus can reorder or delay writes. After clearing an interrupt flag at the end of an ISR, the write may still be in flight when the ISR returns, so the interrupt fires again. A **memory barrier** (on Cortex-M, `__DSB()`) waits until the write has completed. Check your chip's errata and manual.",
          question: {
            type: "mcq",
            prompt: "An ISR clears its flag, returns, and immediately runs again for the same event. What is a possible cause?",
            options: ["The flag write had not completed before the return", "The stack is too big", "The priority is too low", "The tick rate is too high"],
            answer: "The flag write had not completed before the return",
            explanation: "A delayed write leaves the interrupt line active at return. A barrier after the clear ensures the write finished.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-cortex-m",
    levels: [
      [
        {
          teach:
            "**ARM Cortex-M** is a family of 32-bit processor cores used in a huge number of microcontrollers. A core has a small set of **registers**, which are the CPU's fastest storage. The general-purpose ones are R0 to R12. Special ones are the **stack pointer** (SP, R13), the **link register** (LR, R14, holds the return address) and the **program counter** (PC, R15, the address of the next instruction).",
          question: {
            type: "mcq",
            prompt: "Which register holds the address of the next instruction to execute?",
            options: ["PC", "SP", "LR", "xPSR"],
            answer: "PC",
            explanation: "The program counter points at the next instruction. SP tracks the stack and LR holds where to return after a call.",
          },
        },
        {
          teach:
            "Cortex-M cores have two stack pointers: **MSP** (main stack pointer) and **PSP** (process stack pointer). Only one is active at a time. A common RTOS setup uses the MSP for the kernel and interrupt handlers, and the PSP for tasks, so each task has its own stack and interrupts do not need extra room on every task stack.",
          question: {
            type: "truefalse",
            prompt: "RTOSes commonly run tasks on the PSP and interrupt handlers on the MSP.",
            answer: "true",
            explanation: "Separating them keeps task stacks private and lets all interrupts share one stack.",
          },
        },
        {
          teach:
            "Cortex-M handles interrupts and faults with one mechanism, **exceptions**. Each exception has a number and a priority. Some are built into the core: **Reset**, **HardFault**, **SVCall** (a software call into the kernel), **PendSV** and **SysTick**. The rest are interrupts from peripherals.",
          question: {
            type: "mcq",
            prompt: "Which of these is an exception built into the Cortex-M core, not from a peripheral?",
            options: ["SysTick", "UART receive", "ADC complete", "GPIO pin change"],
            answer: "SysTick",
            explanation: "SysTick is a core timer. UART, ADC and GPIO interrupts come from peripherals the chip maker added.",
          },
        },
        {
          teach:
            "The two exceptions an RTOS leans on most are **SysTick** and **PendSV**. SysTick is a simple timer inside the core, and the RTOS uses it to make the tick interrupt. PendSV (pendable service call) is used to do the **context switch**, because it can be requested at any time and runs only when no more urgent interrupt is active.",
          question: {
            type: "mcq",
            prompt: "Which core feature gives an RTOS its periodic tick?",
            options: ["SysTick", "PendSV", "The MPU", "HardFault"],
            answer: "SysTick",
            explanation: "SysTick is the core timer used for the tick. PendSV does the context switch, and the MPU guards memory.",
          },
        },
      ],
      [
        {
          teach:
            "When an exception fires, the hardware automatically **pushes** eight registers onto the active stack: R0 to R3, R12, LR, PC and xPSR (the status register). It then runs the handler, and on return it **pops** them back. That is why a plain C function can serve as an interrupt handler on Cortex-M with no special entry code.",
          question: {
            type: "mcq",
            prompt: "How many registers does the Cortex-M hardware push automatically on exception entry?",
            options: ["Eight", "Two", "Sixteen", "None"],
            answer: "Eight",
            explanation: "R0 to R3, R12, LR, PC and xPSR make eight. The handler saves any others it uses, as the C compiler arranges.",
          },
        },
        {
          teach:
            "The RTOS context switch uses **PendSV**. Set at the **lowest** priority, it runs only after all other interrupts finish. The handler saves the remaining registers (R4 to R11) onto the old task's stack, saves its stack pointer, loads the next task's stack pointer and registers, and returns into the new task.",
          question: {
            type: "mcq",
            prompt: "Why is PendSV given the lowest interrupt priority in an RTOS?",
            options: ["So a switch never delays or interrupts other ISRs", "So that a context switch finishes before any ISR can run", "So tasks cannot switch", "So it can access the MPU"],
            answer: "So a switch never delays or interrupts other ISRs",
            explanation: "The switch is deferred until all real interrupt work is done, keeping ISR latency low.",
          },
        },
        {
          teach:
            "**SVC** (supervisor call) is an instruction that deliberately triggers the SVCall exception. FreeRTOS on Cortex-M uses it once to start the first task when the scheduler starts. You can read the interrupt priority setup with CMSIS functions such as `NVIC_SetPriority`, and the tick source SysTick with `SysTick_Config`.",
          question: {
            type: "fill",
            prompt: "What does SVC stand for? (first word)",
            answer: "supervisor|Supervisor call|supervisor call",
            explanation: "SVC is the supervisor call instruction, which triggers the SVCall exception to enter privileged kernel code.",
          },
        },
        {
          teach:
            "Cortex-M has two privilege levels: **privileged** (can do anything) and **unprivileged** (restricted). Handlers always run privileged. Tasks can be unprivileged, and then they cannot change core configuration, but they can call the kernel through SVC. This separation is the base for protecting the system from a misbehaving task.",
          question: {
            type: "truefalse",
            prompt: "An unprivileged task can directly change core system configuration registers.",
            answer: "false",
            explanation: "Unprivileged code is restricted from those accesses, and must ask the privileged kernel through a supervisor call.",
          },
        },
      ],
      [
        {
          teach:
            "The **MPU** (memory protection unit) is an optional block, present on many but not all Cortex-M parts. It lets privileged code define **regions** of memory with access rules (no access, read only, read write, no execute). A task touching a region it should not triggers a **MemManage fault** instead of silently corrupting memory.",
          question: {
            type: "mcq",
            prompt: "What does an MPU do when an unprivileged task writes to a read-only region?",
            options: ["Raises a memory management fault", "Allows it silently", "Resets the SysTick", "Copies the data elsewhere"],
            answer: "Raises a memory management fault",
            explanation: "That is the purpose of the MPU: access violations become faults you can catch, not silent corruption.",
          },
        },
        {
          teach:
            "Cortex-M interrupt priorities have a quirk: the chip implements only some of the priority bits, so the number of distinct levels varies by part (commonly 8 or 16). Priorities are stored in the **upper** bits of the field. Always use the CMSIS functions and the vendor's priority-bits setting, and do not assume a particular number of levels.",
          question: {
            type: "mcq",
            prompt: "Why should you not assume a fixed number of interrupt priority levels across Cortex-M chips?",
            options: ["Chip makers implement different numbers of priority bits", "The core has just one level", "The compiler removes levels", "RTOS ignores priorities"],
            answer: "Chip makers implement different numbers of priority bits",
            explanation: "The architecture allows the vendor to implement fewer bits, so one part may have 16 levels and another 8.",
          },
        },
        {
          teach:
            "FreeRTOS enters its critical sections on Cortex-M by raising the **BASEPRI** register. BASEPRI masks interrupts at or below a chosen urgency but lets more urgent ones through. That keeps the most urgent interrupts live during kernel work, while the kernel's own data is still protected from ISRs that use the API.",
          question: {
            type: "mcq",
            prompt: "Why use BASEPRI instead of disabling all interrupts for a kernel critical section?",
            options: ["Very urgent interrupts can still run with low latency", "It is required by the C language", "It stops the tick", "It makes the stack bigger"],
            answer: "Very urgent interrupts can still run with low latency",
            explanation: "BASEPRI masks only up to a threshold, so interrupts above it are not delayed, though they must then not call the kernel API.",
          },
        },
        {
          teach:
            "When an ISR returns, the processor reads a special value from LR called **EXC_RETURN**. Its bits tell the hardware which stack (MSP or PSP) to return to and whether to restore extra floating-point state. This is how a context switch works: change which stack the return uses, and the hardware resumes a different task.",
          question: {
            type: "truefalse",
            prompt: "On Cortex-M the value in LR at exception return controls which stack the processor returns to.",
            answer: "true",
            explanation: "EXC_RETURN encodes the target stack and mode, so a handler can resume a different task by changing it and the saved stack.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-freertos-zephyr",
    levels: [
      [
        {
          teach:
            "**FreeRTOS** and **Zephyr** are two popular open-source RTOSes. FreeRTOS is a small kernel that gives you tasks, queues, semaphores, timers and little else, so you add your own drivers and libraries. Zephyr is a larger project: a kernel plus drivers, networking, filesystems and a build system, all configured per board.",
          question: {
            type: "mcq",
            prompt: "Which best describes FreeRTOS compared with Zephyr?",
            options: ["A small kernel, with fewer built-in drivers and libraries", "A full ecosystem with a device tree", "Only for desktop computers", "A programming language"],
            answer: "A small kernel, with fewer built-in drivers and libraries",
            explanation: "FreeRTOS focuses on the kernel. Zephyr bundles much more around it.",
          },
        },
        {
          teach:
            "The two use different words for the same ideas. In FreeRTOS you create a **task**. In Zephyr you create a **thread**. FreeRTOS has **queues**, Zephyr has **message queues** and **FIFOs**. Both have **semaphores** and **mutexes**. Learning one makes the other much easier, since the concepts match.",
          question: {
            type: "mcq",
            prompt: "What does FreeRTOS call a unit of execution that Zephyr calls a thread?",
            options: ["Task", "Handle", "Tick", "Hook"],
            answer: "Task",
            explanation: "Both mean an independently scheduled flow of execution with its own stack.",
          },
        },
        {
          teach:
            "Zephyr describes the hardware in a text file called the **devicetree**. It lists the chip's peripherals, which pins they use, and their settings, instead of hard-coding them in C. The build reads it and generates the definitions your code uses, so moving to another board mostly means pointing at another devicetree.",
          question: {
            type: "mcq",
            prompt: "What is the devicetree used for in Zephyr?",
            options: ["Describing the board's hardware in a text file", "Storing task priorities at runtime", "Scheduling threads", "Compressing the firmware"],
            answer: "Describing the board's hardware in a text file",
            explanation: "It describes peripherals, pins and settings so code need not hard-code them.",
          },
        },
        {
          teach:
            "Both are **configured at build time**. FreeRTOS uses a header, `FreeRTOSConfig.h`, full of `#define` settings (tick rate, number of priorities, features on or off). Zephyr uses **Kconfig** options, set in a file named `prj.conf`, such as `CONFIG_HEAP_MEM_POOL_SIZE`. Turning features off keeps the firmware small.",
          question: {
            type: "truefalse",
            prompt: "In FreeRTOS, the kernel's options such as tick rate are set in `FreeRTOSConfig.h`.",
            answer: "true",
            explanation: "That header holds the kernel's build-time configuration.",
          },
        },
      ],
      [
        {
          teach:
            "Creating a thread in Zephyr is usually done at compile time with a macro:\n\n```c\nvoid blink(void *a, void *b, void *c) {\n  for (;;) { k_msleep(500); }\n}\nK_THREAD_DEFINE(blink_id, 512, blink, NULL, NULL, NULL, 5, 0, 0);\n```\n\nThe numbers give the stack size in bytes (512), then the priority (5).",
          question: {
            type: "mcq",
            prompt: "In `K_THREAD_DEFINE` above, what is `512`?",
            options: ["Stack size in bytes", "Priority", "Delay in ms", "Thread ID"],
            answer: "Stack size in bytes",
            explanation: "After the entry function and three arguments come the stack size and then the priority. 512 is the stack.",
          },
        },
        {
          teach:
            "Zephyr's priorities work in a way that surprises FreeRTOS users: a **lower** number is **more urgent**, and **negative** priorities are **cooperative** threads that are never preempted by other threads. Non-negative ones are preemptible. FreeRTOS is the other way, where a higher number is more important.",
          question: {
            type: "mcq",
            prompt: "In Zephyr, thread A has priority 2 and thread B has priority 7, both preemptible. Which is more urgent?",
            options: ["A", "B", "They are equal", "It depends on the stack size"],
            answer: "A",
            explanation: "Lower numbers are more urgent in Zephyr, the reverse of FreeRTOS.",
          },
        },
        {
          teach:
            "Common calls map across the two. Delay: `vTaskDelay(pdMS_TO_TICKS(100))` in FreeRTOS, `k_msleep(100)` in Zephyr. Message passing: `xQueueSend` and `xQueueReceive`, or `k_msgq_put` and `k_msgq_get`. Zephyr's `k_msgq` is defined with an item size and a count, much like a FreeRTOS queue.",
          question: {
            type: "mcq",
            prompt: "Which Zephyr call is the closest to FreeRTOS `vTaskDelay`?",
            options: ["k_msleep", "k_msgq_put", "K_THREAD_DEFINE", "k_sem_give"],
            answer: "k_msleep",
            explanation: "k_msleep puts the calling thread to sleep for a number of milliseconds, just like a task delay.",
          },
        },
        {
          teach:
            "In Zephyr you get a hardware device from the devicetree by a node label, then use the generic driver API:\n\n```c\nconst struct device *uart = DEVICE_DT_GET(DT_NODELABEL(uart1));\nif (!device_is_ready(uart)) { return; }\n```\n\nThe same application code can work on several boards if each defines `uart1` in its devicetree.",
          question: {
            type: "truefalse",
            prompt: "Zephyr code can look up a peripheral by its devicetree node label instead of a hard-coded address.",
            answer: "true",
            explanation: "Labels such as uart1 are resolved at build time from the board's devicetree, keeping code portable.",
          },
        },
      ],
      [
        {
          teach:
            "Choosing between them is about the project, not which is \"better\". FreeRTOS suits small, simple systems, when you want a minimal kernel, full control, and wide vendor support (many chip makers ship it in their SDKs). Zephyr suits connected, multi-board products where its drivers, networking, Bluetooth and power management save you from writing them.",
          question: {
            type: "mcq",
            prompt: "A small sensor node needs only three tasks and a queue, on one chip. Which is a reasonable first pick?",
            options: ["FreeRTOS, for its small footprint and simplicity", "Zephyr, because it is always required", "Neither, an RTOS cannot do this", "Only a desktop OS"],
            answer: "FreeRTOS, for its small footprint and simplicity",
            explanation: "A minimal need fits a minimal kernel. Zephyr could also work, but nothing makes it mandatory.",
          },
        },
        {
          teach:
            "Watch the learning cost. Zephyr's power comes with more concepts to learn: Kconfig, devicetree, overlays, the build tool and its project layout. A mistake in a devicetree or a missing Kconfig option often shows up as a build error or a device that is \"not ready\" at runtime. Check `device_is_ready` and build logs first.",
          question: {
            type: "mcq",
            prompt: "In Zephyr, `device_is_ready()` returns false for a UART. What is a likely first check?",
            options: ["The devicetree node and its status, and the Kconfig for that driver", "The tick rate", "The stack size of main", "The thread priority"],
            answer: "The devicetree node and its status, and the Kconfig for that driver",
            explanation: "A device is ready only if its node is enabled and its driver is built in. Scheduling settings do not affect that.",
          },
        },
        {
          teach:
            "Licenses and ecosystem matter for products. FreeRTOS is released under the MIT license. Zephyr is under the Apache 2.0 license. Both are permissive, but check the terms of any third-party libraries and vendor SDKs you add, since they can differ. Also check which of your target chips each one officially supports.",
          question: {
            type: "truefalse",
            prompt: "Because the kernels are open source, you do not need to check the licenses of the extra libraries you add.",
            answer: "false",
            explanation: "Each library has its own license terms, which can differ from the kernel's.",
          },
        },
        {
          teach:
            "Whichever you pick, keep application logic separate from RTOS calls. Put thin wrappers (or an \"OS abstraction layer\") around task creation, queues and delays, so the business code does not call `xQueueSend` or `k_msgq_put` directly. Then a move between RTOSes, or running the logic on a PC for tests, touches the wrappers, not the logic.",
          question: {
            type: "mcq",
            prompt: "What is the benefit of an OS abstraction layer in firmware?",
            options: ["Logic can move between RTOSes or run on a PC with little change", "It makes context switches faster", "It removes the need for priorities", "It reduces flash use to zero"],
            answer: "Logic can move between RTOSes or run on a PC with little change",
            explanation: "A wrapper isolates RTOS-specific calls. It adds a thin layer and does not speed up the kernel.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-embedded-testing",
    levels: [
      [
        {
          teach:
            "Testing firmware on the real device is slow: you flash it, run it, and watch pins or logs. Many bugs can be found faster by **unit testing on the host**, which means compiling your logic for your PC and running small automated tests there. A **unit test** calls one function with known inputs and checks the output.",
          question: {
            type: "mcq",
            prompt: "What is host testing of firmware?",
            options: ["Running your logic as tests on a PC, without the board", "Testing only on the final device", "Testing the compiler", "Testing the power supply"],
            answer: "Running your logic as tests on a PC, without the board",
            explanation: "The code is built for the PC, so tests run in seconds with no hardware.",
          },
        },
        {
          teach:
            "A good unit test is small and automatic. It sets up an input, calls the code, and **asserts** the expected result. If the assertion is false the test fails and says why.\n\n```c\nvoid test_clamp(void) {\n  assert(clamp(150, 0, 100) == 100);\n  assert(clamp(-5, 0, 100) == 0);\n}\n```",
          question: {
            type: "mcq",
            prompt: "What does an assertion in a test do?",
            options: ["Fails the test if a condition is false", "Speeds up the code", "Prints the source file", "Flashes the board"],
            answer: "Fails the test if a condition is false",
            explanation: "An assertion checks a claim about the result and reports a failure when it does not hold.",
          },
        },
        {
          teach:
            "Not all code can run on a PC as it is. Code that writes to a hardware register at a fixed address would crash. The trick is to keep **logic** (parsing, state machines, maths) separate from **hardware access**, so the logic compiles anywhere and the hardware part sits behind a small interface.",
          question: {
            type: "truefalse",
            prompt: "Code that writes directly to a fixed hardware address can run unchanged in a test on a PC.",
            answer: "false",
            explanation: "That address does not exist on a PC, so the access would fault. Hardware access must be behind an interface you can replace.",
          },
        },
        {
          teach:
            "A **test double** is a stand-in for something real in a test. A **fake** is a simple working version (an in-memory UART that stores written bytes). A **stub** returns canned answers (always says the sensor reads 25.0). A **mock** also checks how it was used (was `write` called exactly once with these bytes?).",
          question: {
            type: "mcq",
            prompt: "Which test double simply returns fixed, preset answers?",
            options: ["Stub", "Mock", "Fake", "Driver"],
            answer: "Stub",
            explanation: "A stub returns canned values. A mock verifies calls, and a fake has simple working behaviour.",
          },
        },
      ],
      [
        {
          teach:
            "Real C and C++ test frameworks for embedded work include **Unity** (a small C framework), **CppUTest** and **GoogleTest** with **GoogleMock**. They give you test cases, assertion macros and a runner that reports failures. For example in Unity: `TEST_ASSERT_EQUAL_INT(5, add(2, 3));`.",
          question: {
            type: "mcq",
            prompt: "Which of these is a C unit test framework used in embedded projects?",
            options: ["Unity", "FreeRTOS", "CMSIS", "NVIC"],
            answer: "Unity",
            explanation: "Unity is a test framework. FreeRTOS is a kernel, CMSIS a hardware API standard, and NVIC an interrupt controller.",
          },
        },
        {
          teach:
            "To test code that uses hardware, create a **seam**: call hardware through an interface, then give the test a fake. With a C++ interface:\n\n```cpp\nclass ITemp { public: virtual float read() = 0; };\nclass FakeTemp : public ITemp {\n public: float v = 25.0f;\n  float read() override { return v; }\n};\n```\n\nThe test sets `v` and checks how the logic reacts.",
          question: {
            type: "mcq",
            prompt: "In a test, how do you check that overheating logic triggers at 90 degrees?",
            options: ["Set the fake sensor's value to 90 and check the result", "Heat the real board", "Edit the logic to ignore the sensor", "Skip the test"],
            answer: "Set the fake sensor's value to 90 and check the result",
            explanation: "The fake lets you produce exact inputs, including dangerous ones that are hard to create physically.",
          },
        },
        {
          teach:
            "Time is hardware too. Code that calls `vTaskDelay` or reads a clock is hard to test, since tests would wait in real time. **Inject the clock**: pass in a function or object that returns the time, and in tests advance it by hand. A 10 second timeout is then tested in microseconds.",
          question: {
            type: "truefalse",
            prompt: "Injecting a fake clock lets a test check a 10 second timeout without waiting 10 seconds.",
            answer: "true",
            explanation: "The test moves the fake time forward instantly, so timing logic runs fast and repeatably.",
          },
        },
        {
          teach:
            "Write tests for the edges and the failure cases, not just the happy path. For a parser: an empty input, a maximum-length input, a bad checksum, a truncated message. Each is a separate small test with a clear name such as `parse_rejects_bad_checksum`, so a failure tells you what broke.",
          question: {
            type: "mcq",
            prompt: "Which is the best name for a test?",
            options: ["parse_rejects_bad_checksum", "test1", "works", "parserTestFinalNew"],
            answer: "parse_rejects_bad_checksum",
            explanation: "A descriptive name states the behaviour, so a failing test explains itself.",
          },
        },
      ],
      [
        {
          teach:
            "Host tests cannot prove everything. They do not catch **timing** problems, interrupt interactions, real peripheral quirks, stack usage, or compiler and CPU differences (a PC has 64-bit pointers and different integer sizes). Host tests find logic bugs early. They do not replace testing on the target, as the next step.",
          question: {
            type: "mcq",
            prompt: "Which problem is a host unit test least able to find?",
            options: ["A peripheral that behaves differently than documented", "A wrong parser result", "A bad state machine transition", "An off-by-one in a buffer index"],
            answer: "A peripheral that behaves differently than documented",
            explanation: "A fake only models what you assumed. Real hardware surprises need real hardware to show up.",
          },
        },
        {
          teach:
            "A fake can be wrong too: it models your belief about the hardware. If the real chip clears a flag on read and your fake does not, the test passes while the device fails. Keep fakes simple, write them from the datasheet, and back them with a few **on-target tests** that check the real behaviour.",
          question: {
            type: "mcq",
            prompt: "Tests pass on the PC but the device fails. What is a likely reason?",
            options: ["The fake does not match the real hardware behaviour", "The PC is too fast", "Tests are not allowed to pass", "The compiler is broken"],
            answer: "The fake does not match the real hardware behaviour",
            explanation: "A fake encodes assumptions, and a wrong assumption makes tests pass on code that fails in reality.",
          },
        },
        {
          teach:
            "Avoid **over-mocking**. If a test checks every internal call in exact order, it breaks whenever you refactor, even when behaviour is unchanged. Prefer to assert **outcomes** (the bytes sent, the state reached) over implementation steps. Use mocks only where the interaction itself is the requirement.",
          question: {
            type: "truefalse",
            prompt: "Tests that verify every internal function call in exact order are robust against refactoring.",
            answer: "false",
            explanation: "They are tied to the implementation, so harmless changes break them. Assert observable outcomes instead.",
          },
        },
        {
          teach:
            "Make tests **deterministic**. Flaky tests, which sometimes pass and sometimes fail, destroy trust. Common causes: real time, random numbers without a fixed seed, uninitialised memory, and shared state left over from a previous test. Reset everything before each test and control every input.",
          question: {
            type: "mcq",
            prompt: "A test fails one time in twenty. Which cause is likely?",
            options: ["It depends on real time or an unseeded random value", "The test name is too long", "The framework is too old", "The code is too short"],
            answer: "It depends on real time or an unseeded random value",
            explanation: "Hidden nondeterminism creates flaky tests. Controlling the clock and the seed removes it.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-hil",
    levels: [
      [
        {
          teach:
            "**Hardware-in-the-loop (HIL)** testing runs your real firmware on the real board, with the board connected to equipment that stimulates its inputs and checks its outputs automatically. The hardware is \"in the loop\" with the test. It finds problems that host tests cannot, such as real timing and real peripheral behaviour.",
          question: {
            type: "mcq",
            prompt: "What runs the firmware in a HIL test?",
            options: ["The real board", "Only a PC simulation", "A paper model", "A web browser"],
            answer: "The real board",
            explanation: "HIL uses the actual hardware. A pure PC simulation would be a host test.",
          },
        },
        {
          teach:
            "The device being tested is called the **DUT** (device under test). Around it, a **test bench** supplies things the real world would: a programmer to load firmware, a controllable power supply, signal sources, and ways to read results such as a serial port or a logic analyzer. A computer runs the test script that drives all of it.",
          question: {
            type: "mcq",
            prompt: "What is the DUT?",
            options: ["The board being tested", "The power supply", "The test script", "The logic analyzer"],
            answer: "The board being tested",
            explanation: "DUT stands for device under test, the thing the bench is checking.",
          },
        },
        {
          teach:
            "A typical automated run goes: **flash** the new firmware, **reset** the board, send inputs (a button press, a sensor signal), **read** the outputs (serial logs, pin states), and compare them to what is expected. The result is pass or fail, with no human watching. That is what makes it repeatable.",
          question: {
            type: "mcq",
            prompt: "Which is the correct order of a basic HIL test run?",
            options: ["Flash, reset, stimulate, check outputs", "Check outputs, flash, stimulate", "Stimulate, flash, reset", "Reset, check outputs, flash"],
            answer: "Flash, reset, stimulate, check outputs",
            explanation: "You load the firmware, start fresh, apply inputs, and then verify the results.",
          },
        },
        {
          teach:
            "Why bother? Some behaviours only exist on hardware: interrupt timing, DMA, real sensors' noise, power-up order, and brownouts. Also some tests are unsafe or costly by hand, such as cutting power 500 times or sending faults to a motor driver. A bench does them tirelessly.",
          question: {
            type: "truefalse",
            prompt: "HIL testing can repeat tests like power cycling many times automatically.",
            answer: "true",
            explanation: "Automation with a controllable power supply makes long repeated tests easy and unattended.",
          },
        },
      ],
      [
        {
          teach:
            "A simple bench can be built from cheap parts. A **debug probe** (such as an SWD probe) flashes and resets the board. A **USB serial adapter** reads logs. A **relay or smart plug** cuts power. **GPIO wires** from a small controller board drive buttons or read LEDs. A PC script ties them together.",
          question: {
            type: "mcq",
            prompt: "What is a USB serial adapter typically used for on a bench?",
            options: ["Reading the board's log output", "Cooling the board", "Compiling the code", "Measuring battery life only"],
            answer: "Reading the board's log output",
            explanation: "The firmware prints logs on a UART, and the adapter makes them available to the PC script.",
          },
        },
        {
          teach:
            "Write the test script in a language with good tooling, commonly Python with a test runner such as pytest and the `pyserial` library for the serial port. A test sends a command, waits for a line, and asserts on it:\n\n```python\nport.write(b\"STATUS\\n\")\nline = port.readline()\nassert line.startswith(b\"OK\")\n```",
          question: {
            type: "mcq",
            prompt: "In the script above, what happens if the board replies with a line that does not start with OK?",
            options: ["The assertion fails and the test fails", "The test passes", "The board reboots", "The script flashes new firmware"],
            answer: "The assertion fails and the test fails",
            explanation: "The assert checks the reply, so a different reply fails the test.",
          },
        },
        {
          teach:
            "Always set **timeouts** on every wait in a bench script. If the board hangs and never replies, a read without a timeout blocks forever, and the whole test run stalls. With a timeout, the test fails clearly, and the script can power cycle the board and move on to the next test.",
          question: {
            type: "truefalse",
            prompt: "A bench script should wait for a serial reply without any timeout, to be sure it never misses the answer.",
            answer: "false",
            explanation: "Without a timeout, a hung board hangs the test run too. A timeout turns it into a clear failure.",
          },
        },
        {
          teach:
            "Run HIL tests in **continuous integration (CI)**: a CI job on a machine physically connected to the bench builds the firmware on every change, flashes it, runs the tests, and reports the result on the pull request. This catches a change that breaks the real device before it is merged.",
          question: {
            type: "mcq",
            prompt: "Why connect a bench to CI?",
            options: ["Every code change gets tested on real hardware automatically", "To make builds shorter", "To avoid writing tests", "To store the source code"],
            answer: "Every code change gets tested on real hardware automatically",
            explanation: "CI automates running the bench on each change, so regressions on the device are caught early.",
          },
        },
      ],
      [
        {
          teach:
            "HIL has costs and traps. A bench is **shared and limited**: one board can run one job at a time, so CI jobs need a queue or a lock. Boards wear out, wires come loose and a flaky USB port looks like a firmware failure. Track each bench's health and make failures distinguish \"bench problem\" from \"firmware failure\".",
          question: {
            type: "mcq",
            prompt: "Two CI jobs both want the single bench at once. What is needed?",
            options: ["A lock or queue so only one job uses it at a time", "Flash both firmwares together", "Nothing, hardware can be shared freely", "Run them on the PC instead"],
            answer: "A lock or queue so only one job uses it at a time",
            explanation: "One board cannot serve two tests simultaneously, so jobs must take turns.",
          },
        },
        {
          teach:
            "Make tests **start from a known state**: power cycle or reset and reload the firmware before each test (or each group) so one test cannot leave the board in a state that breaks the next. Tests that depend on the order they run in are fragile and hard to debug.",
          question: {
            type: "truefalse",
            prompt: "Each HIL test should start from a known, reset state of the board.",
            answer: "true",
            explanation: "A clean start keeps tests independent, so failures point at the test's own cause.",
          },
        },
        {
          teach:
            "Some inputs are hard to create with real sensors, such as a temperature of 150 degrees. A bench can **simulate** the sensor with a signal generator, a programmable resistor or a small controller that pretends to be the sensor over I2C or SPI. This is the \"simulated plant\" idea: the bench acts as the world around the device.",
          question: {
            type: "mcq",
            prompt: "How can a bench test an overtemperature response safely?",
            options: ["Feed the board a simulated sensor signal for 150 degrees", "Actually heat the board to 150 degrees", "Remove the sensor code", "Wait for summer"],
            answer: "Feed the board a simulated sensor signal for 150 degrees",
            explanation: "Simulating the input produces the condition safely, with exact and repeatable values.",
          },
        },
        {
          teach:
            "Decide what to test where. **Host tests** for logic (fast, many). **HIL tests** for hardware interaction, timing and integration (slower, fewer, valuable). A balanced suite has lots of quick host tests and a smaller set of HIL tests on the paths that touch real hardware, run on every merge or nightly depending on cost.",
          question: {
            type: "mcq",
            prompt: "Which test belongs in HIL rather than on the host?",
            options: ["Checking that a DMA transfer completes within its real deadline", "Checking a string parser's output", "Checking a state machine table", "Checking a math helper"],
            answer: "Checking that a DMA transfer completes within its real deadline",
            explanation: "DMA timing depends on real hardware. The other cases are pure logic that a host test covers faster.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-fault-handling",
    levels: [
      [
        {
          teach:
            "A **fault** is the CPU's way of saying it cannot continue with an instruction: for example reading an invalid address, executing garbage, or dividing by zero (when enabled). On Cortex-M a fault triggers an exception. The most general one is the **HardFault**, and if you do not handle it, the chip usually just hangs or resets, which is hard to debug.",
          question: {
            type: "mcq",
            prompt: "What is a HardFault?",
            options: ["An exception raised when the CPU cannot execute an instruction properly", "A broken wire", "A full queue", "A tick overflow"],
            answer: "An exception raised when the CPU cannot execute an instruction properly",
            explanation: "It is a CPU exception for serious errors. It is not a hardware defect.",
          },
        },
        {
          teach:
            "Common causes of a fault in firmware: dereferencing a **null or wild pointer**, a **stack overflow** that corrupts return addresses, jumping to an invalid function pointer, an unaligned access that the chip does not allow, and calling an RTOS function with a bad handle. Most faults are bugs in your code, not the hardware.",
          question: {
            type: "mcq",
            prompt: "Which is a typical cause of a HardFault?",
            options: ["Dereferencing a null pointer", "Calling vTaskDelay", "Declaring a volatile variable", "Using a mutex"],
            answer: "Dereferencing a null pointer",
            explanation: "Reading or writing an invalid address makes the bus or CPU fault. The others are normal operations.",
          },
        },
        {
          teach:
            "When a fault occurs, the CPU pushes the register state onto the stack, including the **program counter (PC)** at the moment of the fault and the **link register (LR)**. That saved PC tells you **which instruction** caused the problem. Finding it is the first step: look up that address in your map file or disassembly.",
          question: {
            type: "mcq",
            prompt: "What does the saved PC from a fault tell you?",
            options: ["Which instruction was executing when the fault happened", "How much RAM is left", "The tick count", "The compiler version"],
            answer: "Which instruction was executing when the fault happened",
            explanation: "It points to the offending instruction, which you can map back to a line of source.",
          },
        },
        {
          teach:
            "The default handler is often an infinite loop, `while (1) {}`. At least that lets a debugger stop there and inspect state. A better handler **records** what it can (the saved registers), then resets or enters a safe state. Never leave a device with an actuator running in a silent hang after a fault.",
          question: {
            type: "truefalse",
            prompt: "After a fault, a device controlling a motor should keep the motor running in an infinite loop.",
            answer: "false",
            explanation: "The software state is untrustworthy, so the safe choice is to reach a safe state or reset, not to carry on blindly.",
          },
        },
      ],
      [
        {
          teach:
            "To see the stacked registers, write the HardFault handler so it works out which stack was in use and passes a pointer to a C function. In short, you read the stacked frame as an array of 8 words, where index 6 is the saved PC and index 5 is LR:\n\n```c\nvoid hardfault_c(uint32_t *f) {\n  uint32_t pc = f[6];\n  uint32_t lr = f[5];\n}\n```",
          question: {
            type: "mcq",
            prompt: "In the stacked frame `f` above, which index holds the PC at the fault?",
            options: ["6", "0", "7", "3"],
            answer: "6",
            explanation: "The order is R0, R1, R2, R3, R12, LR, PC, xPSR, so index 6 is PC. Index 5 is LR and 7 is xPSR.",
          },
        },
        {
          teach:
            "On Cortex-M3 and above, fault status registers explain **why**. The **CFSR** (Configurable Fault Status Register) has three parts: **MMFSR** for memory management faults, **BFSR** for bus faults, **UFSR** for usage faults (such as an undefined instruction or divide by zero). Read CFSR in your handler and log it.",
          question: {
            type: "mcq",
            prompt: "Which register's contents tell you whether a fault was a bus fault, a usage fault or a memory fault?",
            options: ["CFSR", "SysTick", "PendSV", "BASEPRI"],
            answer: "CFSR",
            explanation: "CFSR groups the status bits for memory, bus and usage faults. The others are unrelated registers or exceptions.",
          },
        },
        {
          teach:
            "Two more registers hold the **address** that caused the fault when it is known: **BFAR** (Bus Fault Address Register) and **MMFAR** (MemManage Fault Address Register). They are valid only when a flag in CFSR says so (the BFARVALID or MMARVALID bit). Check that flag, or you may read a meaningless value.",
          question: {
            type: "truefalse",
            prompt: "BFAR always holds a valid faulting address after any fault.",
            answer: "false",
            explanation: "It is valid only when the matching valid bit in CFSR is set. Otherwise the content is meaningless.",
          },
        },
        {
          teach:
            "A real workflow: the device faults, your handler stores the stacked PC, LR and CFSR (to retained RAM, a log or a serial print), then resets. You read the PC, find it in the map file or with `addr2line` on the ELF file, and land on the offending source line. That turns a mysterious crash into a specific bug.",
          question: {
            type: "mcq",
            prompt: "You have the faulting PC. How do you find the source line?",
            options: ["Look the address up in the ELF with a tool like addr2line", "Guess from the tick count", "Reflash and hope", "Read the heap size"],
            answer: "Look the address up in the ELF with a tool like addr2line",
            explanation: "Debug info in the ELF maps addresses back to source lines.",
          },
        },
      ],
      [
        {
          teach:
            "Faults can be **imprecise**. A precise bus fault is reported at the instruction that caused it. An imprecise one comes later, because the CPU buffered the write and moved on, so the saved PC points somewhere after the real culprit. If the PC looks innocent, check the IMPRECISERR flag in CFSR and look at recent writes before that point.",
          question: {
            type: "mcq",
            prompt: "The saved PC of a bus fault points at harmless code, and the IMPRECISERR flag is set. What does it suggest?",
            options: ["The faulting write happened earlier, so look at preceding stores", "The PC is always exact", "The stack is perfect", "The compiler is lying"],
            answer: "The faulting write happened earlier, so look at preceding stores",
            explanation: "Imprecise faults are delayed, so the culprit is before the reported PC.",
          },
        },
        {
          teach:
            "A stack overflow often shows up as a strange HardFault far from its cause, since it overwrites a saved return address. If the fault looks random, check stack use for every task. FreeRTOS can catch overflows with `configCHECK_FOR_STACK_OVERFLOW`, and a MPU region guard at the end of the stack makes an overflow fault right away.",
          question: {
            type: "mcq",
            prompt: "A HardFault appears at random places in different runs. What is a good first check?",
            options: ["Stack usage of every task", "The tick rate", "The idle hook", "The linker script comments"],
            answer: "Stack usage of every task",
            explanation: "A stack overflow corrupts data at unpredictable moments, causing varied crashes. Checking high water marks is quick.",
          },
        },
        {
          teach:
            "Make the handler robust. After a fault, the system may be in a bad state: do not call code that depends on the heap, a mutex or the scheduler, since they might be the corrupted parts. Keep the handler tiny, write to simple memory, then reset. Also record the **reset cause** and count repeated faults to avoid a boot loop.",
          question: {
            type: "truefalse",
            prompt: "A HardFault handler should avoid relying on the heap or kernel services that may be corrupted.",
            answer: "true",
            explanation: "The fault may have come from corruption of those very structures, so the handler should stick to simple, safe operations.",
          },
        },
        {
          teach:
            "Do not catch and ignore faults to \"keep running\". A fault means the program did something its authors did not intend. Continuing hides the bug and can produce wrong outputs. The mature approach: log enough information to fix it, reach a safe state, reset, and use the field logs to prioritise the fix.",
          question: {
            type: "mcq",
            prompt: "What is the right attitude toward faults in shipped firmware?",
            options: ["Capture details, go safe or reset, and fix the cause", "Silence them and continue", "Disable the fault exceptions", "Raise the priority of the handler"],
            answer: "Capture details, go safe or reset, and fix the cause",
            explanation: "A fault is evidence of a bug. Ignoring it hides the cause and risks wrong behaviour.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rtos-safety-critical",
    levels: [
      [
        {
          teach:
            "**Safety-critical** software is code whose failure could hurt people or cause serious damage: car brakes, medical pumps, aircraft controls. Such software follows stricter rules than ordinary firmware. The goal is not only to work, but to **prove with evidence** that it works and to behave safely when something goes wrong.",
          question: {
            type: "mcq",
            prompt: "What makes software safety-critical?",
            options: ["Its failure could cause harm to people or serious damage", "It runs on a small chip", "It uses an RTOS", "It is written in C"],
            answer: "Its failure could cause harm to people or serious damage",
            explanation: "It is defined by the consequence of failure, not by the language or platform.",
          },
        },
        {
          teach:
            "Safety standards tell you how careful to be. Examples are **IEC 61508** (general industrial functional safety), **ISO 26262** (road vehicles), and others for medical and aerospace fields. They define levels of risk. The higher the risk, the more rigorous the development process, testing and documentation must be.",
          question: {
            type: "mcq",
            prompt: "Which standard covers functional safety of road vehicle electronics?",
            options: ["ISO 26262", "IEC 61508 only for aircraft", "MISRA", "POSIX"],
            answer: "ISO 26262",
            explanation: "ISO 26262 is the automotive functional safety standard. IEC 61508 is the more general parent standard.",
          },
        },
        {
          teach:
            "A **hazard** is something that could cause harm (a motor that does not stop). **Risk** combines how severe the harm is with how likely it is. Standards use risk to assign a **safety integrity level**: SIL 1 to 4 in IEC 61508, and ASIL A to D in ISO 26262, where D is the strictest.",
          question: {
            type: "mcq",
            prompt: "In ISO 26262, which ASIL level demands the most rigor?",
            options: ["ASIL D", "ASIL A", "ASIL B", "They are all equal"],
            answer: "ASIL D",
            explanation: "ASIL runs from A (least strict) to D (most strict) as the risk rises.",
          },
        },
        {
          teach:
            "A core idea is the **safe state**: a condition the system can enter where harm is not possible, such as motor off, valve closed, or output zero. Good safety design asks \"what happens when X fails?\" and makes sure the answer is to go to the safe state, not to continue blindly.",
          question: {
            type: "truefalse",
            prompt: "When a safety-critical system detects a serious fault, it should move to a defined safe state.",
            answer: "true",
            explanation: "Reaching a known safe state limits harm when the system can no longer be trusted.",
          },
        },
      ],
      [
        {
          teach:
            "**MISRA C** (and MISRA C++) is a set of coding rules for safety-related embedded code. It limits risky features of the language: for example, avoiding unclear type conversions, banning dynamic memory allocation in many setups, forbidding recursion and requiring that every function return value be handled. A checker tool reports violations.",
          question: {
            type: "mcq",
            prompt: "What is MISRA C?",
            options: ["A coding rule set for safer C in embedded systems", "A type of microcontroller", "An RTOS", "A debugger"],
            answer: "A coding rule set for safer C in embedded systems",
            explanation: "MISRA defines rules that restrict risky C constructs, and tools check code against them.",
          },
        },
        {
          teach:
            "Rules like \"no recursion\" and \"no dynamic allocation after startup\" exist because they make behaviour **predictable and checkable**: stack use can be computed, memory cannot run out at random, and loops have known bounds. Safety code favours simple, boring constructs that tools and reviewers can fully analyse.",
          question: {
            type: "mcq",
            prompt: "Why do safety coding rules often ban recursion?",
            options: ["Stack depth becomes hard to bound and verify", "Recursion is too fast", "Compilers cannot compile it", "It uses no stack"],
            answer: "Stack depth becomes hard to bound and verify",
            explanation: "Unbounded recursion can overflow the stack, and proving a bound is difficult, so safety rules avoid it.",
          },
        },
        {
          teach:
            "**Defensive programming** assumes inputs and states can be wrong. Check function arguments, validate sensor ranges, and use `assert`-like checks on internal invariants. For example, if a temperature reads -300 degrees, which is impossible, treat the sensor as failed instead of acting on it.\n\n```c\nif (t < -50.0f || t > 150.0f) { enter_fault_state(); }\n```",
          question: {
            type: "mcq",
            prompt: "A sensor reports a value that is physically impossible. What does defensive design do?",
            options: ["Treats the reading as a failure and reacts safely", "Uses the value anyway", "Averages it with old values silently", "Ignores range checks"],
            answer: "Treats the reading as a failure and reacts safely",
            explanation: "An out-of-range value means the sensor or data is bad, and the system must not trust it.",
          },
        },
        {
          teach:
            "Safety needs **traceability**: every requirement links to the design, the code that implements it, and the tests that prove it. If a regulator or reviewer asks \"how do you know requirement 42 is met?\", you can point to the evidence. Writing tests and documentation is a required part of the work.",
          question: {
            type: "truefalse",
            prompt: "In safety-critical development, each requirement should link to the code and the tests that show it is met.",
            answer: "true",
            explanation: "That linkage is traceability, which gives the evidence that the requirement is satisfied.",
          },
        },
      ],
      [
        {
          teach:
            "Software alone is rarely enough, so safety designs add **independent layers of protection**. A watchdog resets a hung CPU. A separate hardware monitor can cut power to the actuator if the controller misbehaves. If one layer fails, another still protects. The layers should not share the same single cause of failure (**common cause failure**), such as the same clock or power rail.",
          question: {
            type: "mcq",
            prompt: "Why should protection layers be independent?",
            options: ["One failure should not disable all the protection at once", "To make the design cheaper", "To avoid writing code", "To reduce the number of tests"],
            answer: "One failure should not disable all the protection at once",
            explanation: "If layers share a cause, such as one clock, a single fault defeats them all.",
          },
        },
        {
          teach:
            "**Redundancy** means duplicating something so a failure is detected or tolerated. Two sensors measuring the same thing can be compared, and if they disagree beyond a limit, you know something is wrong. Some systems keep two copies of critical variables (one stored inverted) and compare them, to catch memory corruption.",
          question: {
            type: "mcq",
            prompt: "Two redundant sensors disagree by far more than the allowed difference. What does that tell you?",
            options: ["At least one is wrong, so the system should treat it as a fault", "Both are exactly right", "The tick is too slow", "Average them and carry on"],
            answer: "At least one is wrong, so the system should treat it as a fault",
            explanation: "Redundancy exists to expose disagreement. You cannot tell which is wrong, so you must handle the fault.",
          },
        },
        {
          teach:
            "Safety needs **freedom from interference** between parts of different criticality. A low-criticality task, like a display, must not be able to corrupt or starve a high-criticality one, like braking. Tools: MPU memory partitions, separate priorities and time budgets, and sometimes separate processors. Without it, you must treat all the code as the highest criticality.",
          question: {
            type: "truefalse",
            prompt: "If a display task can overwrite a brake task's memory, the display code must be treated as safety-critical too.",
            answer: "true",
            explanation: "Without isolation, a bug in the display could cause a brake failure, so it inherits the higher criticality.",
          },
        },
        {
          teach:
            "Tools and the RTOS must be trusted too. Safety projects use compilers and kernels that come with **certification evidence** (some RTOS vendors offer certified versions), or they qualify the tools themselves with extra testing. Using an uncertified component is possible only with a justified argument. Do not assume \"popular\" means \"certified\".",
          question: {
            type: "mcq",
            prompt: "A project needs a certified RTOS for its safety level. What is the right approach?",
            options: ["Use a kernel with certification evidence for that standard", "Use any popular RTOS and assume it is fine", "Skip the kernel", "Remove the need for tests"],
            answer: "Use a kernel with certification evidence for that standard",
            explanation: "Safety standards need evidence for each component. Popularity does not substitute for it.",
          },
        },
      ],
    ],
  },
];
