// Weekly bosses: one famous class of bug each. `howTo` is real advice, unlocked reading while you fight it.

export interface Boss {
  id: string;
  name: string;
  tagline: string;
  howTo: string;
  skillId: string;
}

export const bosses: Boss[] = [
  { id: "race-condition", name: "The Race Condition", tagline: "Only appears when nobody is watching.", howTo: "Run the tests under ThreadSanitizer. Then shrink what is shared: a queue between two owners beats a lock around one thing both touch.", skillId: "rtos-deadlock-race" },
  { id: "heap-fragmenter", name: "The Fragmenter", tagline: "Plenty of memory. None of it in one piece.", howTo: "Allocate at startup, then use fixed size pools. Track the largest free block as well as total free bytes.", skillId: "rtos-memory-mgmt" },
  { id: "undefined-behavior", name: "The Undefined", tagline: "Worked in debug. Deleted your check in release.", howTo: "Build with `-fsanitize=undefined,address` in CI. The optimizer assumes undefined behavior never happens, so a check placed after it can vanish.", skillId: "cpp-undefined-behavior" },
  { id: "priority-inverter", name: "The Inverter", tagline: "Makes your most important task wait for your least.", howTo: "Use mutexes with priority inheritance, never a binary semaphore, for shared data. Keep the locked section a few lines long.", skillId: "rtos-priority-inversion" },
  { id: "stack-smasher", name: "The Stack Smasher", tagline: "One deep call from someone else's memory.", howTo: "Fill stacks with a known pattern and measure the high water mark under load. Add an MPU guard region so overflow faults at once.", skillId: "cpp-stack-heap" },
  { id: "deadlock-twins", name: "The Deadlock Twins", tagline: "After you. No, after you.", howTo: "Give locks a fixed global order, or take them together with `std::scoped_lock`. In a debugger, dump every thread's stack and look for the cycle.", skillId: "rtos-deadlock-race" },
  { id: "silent-overflow", name: "The Silent Overflow", tagline: "Patient. It can wait 49.7 days.", howTo: "Compare ticks by unsigned subtraction, `now - start >= timeout`, never `now >= start + timeout`. Start counters near the wrap in tests.", skillId: "rtos-deadlines" },
  { id: "heisenbug", name: "The Heisenbug", tagline: "Add one print and it is gone.", howTo: "Logging changes timing, so record into a RAM ring buffer and read it after the failure. Hardware trace is even quieter.", skillId: "pro-debugging-method" },
  { id: "leak", name: "The Slow Leak", tagline: "Fine for an hour. Dead by Sunday.", howTo: "Give every resource one owner through RAII. In a soak test, plot memory over hours: a slope matters more than a level.", skillId: "linux-valgrind-sanitizers" },
  { id: "cache-misser", name: "The Cache Misser", tagline: "Your algorithm is fine. Your memory layout is not.", howTo: "Measure misses with `perf stat`. Store data you scan in flat arrays, and split hot fields from cold ones.", skillId: "cpp-alignment-padding" },
];
