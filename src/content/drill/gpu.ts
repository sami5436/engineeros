import type { DrillUnitSeed } from "../types";

export const gpuDrill: DrillUnitSeed[] = [
  {
    skillId: "gpu-computer-architecture",
    levels: [
      [
        {
          teach:
            "A **CPU** runs a program as a list of **instructions**: tiny steps like \"add these two numbers\" or \"load a value from memory\". The CPU does not finish one instruction completely before starting the next. Instead it uses a **pipeline**, like a car wash with stages: while one instruction is being decoded, the next is already being fetched, and the one before is executing.\n\nThis overlap lets the CPU complete close to one instruction per clock cycle even though each one takes several stages.",
          question: {
            type: "mcq",
            prompt: "What is the main benefit of a CPU pipeline?",
            options: ["Several instructions are in different stages at once", "Each instruction finishes in one single step", "Memory becomes faster", "The program is compiled twice"],
            answer: "Several instructions are in different stages at once",
            explanation: "A pipeline overlaps the stages of consecutive instructions, so throughput rises. It does not make any single instruction skip stages.",
          },
        },
        {
          teach:
            "Reading from main memory (**RAM**) is slow compared to the CPU: a single read can cost hundreds of CPU cycles. To hide that, the CPU keeps a small, very fast memory close to it called a **cache**. When you read an address, the CPU copies a nearby chunk (a **cache line**, commonly 64 bytes on x86 and many ARM chips) into the cache.\n\nIf the data is already there, that is a **cache hit**: fast. If not, it is a **cache miss**: slow.",
          question: {
            type: "truefalse",
            prompt: "A cache miss means the data had to be fetched from a slower level of memory.",
            answer: "true",
            explanation: "A miss means the cache did not hold the data, so the CPU waits while it is loaded from the next, slower level such as RAM.",
          },
        },
        {
          teach:
            "Caches work because programs show **locality**. **Spatial locality**: if you read address 100, you will probably read 101, 102 soon. **Temporal locality**: if you read something now, you will probably read it again soon.\n\n```c\nint sum = 0;\nfor (int i = 0; i < n; i++)\n  sum += a[i];\n```\n\nThis loop walks an array in order, so each loaded cache line serves many later reads. Jumping around randomly would miss far more often.",
          question: {
            type: "mcq",
            prompt: "Why does reading an array from start to end in order tend to be fast?",
            options: ["Each cache line fetched covers several upcoming elements", "Arrays are stored in the CPU registers", "The compiler removes all memory reads", "RAM is faster for arrays than other data"],
            answer: "Each cache line fetched covers several upcoming elements",
            explanation: "Spatial locality: one cache line holds neighbouring elements, so one slow fetch serves many reads. Arrays are in RAM, not registers.",
          },
        },
        {
          teach:
            "**SIMD** stands for Single Instruction, Multiple Data. Normal (scalar) code adds one pair of numbers per instruction. A SIMD instruction works on a **vector** of values at once, for example adding 4 floats to 4 other floats in one step.\n\nThe CPU has wide **vector registers** to hold those values. SIMD helps most when you do the same operation on many items, like brightening every pixel of an image.",
          question: {
            type: "mcq",
            prompt: "Which job benefits most from SIMD?",
            options: ["Adding 1 to every element of a large float array", "Following a linked list node by node", "Waiting for a network reply", "Parsing a file with many different branches"],
            answer: "Adding 1 to every element of a large float array",
            explanation: "SIMD needs the same operation over many independent values. Linked lists and branchy parsing do not line up that way.",
          },
        },
      ],
      [
        {
          teach:
            "The **memory hierarchy** is a ladder from small and fast to big and slow: **registers** (inside the CPU, about one cycle), then **L1**, **L2**, **L3** caches, then **RAM**, then storage (SSD). Each step down is larger and slower. Exact sizes and latencies vary by chip, but the shape is always the same.\n\nPerformance work is mostly about keeping the data you need near the top of this ladder.",
          question: {
            type: "mcq",
            prompt: "Which of these is the fastest level of the memory hierarchy?",
            options: ["Registers", "L3 cache", "RAM", "SSD"],
            answer: "Registers",
            explanation: "Registers are inside the CPU core and take about a cycle. L3, RAM and SSD are progressively further away and slower.",
          },
        },
        {
          teach:
            "How you lay out data matters. Compare two ways to store points:\n\n```cpp\nstruct PointAoS { float x, y, z; };\nPointAoS a[1000];      // array of structs\n\nstruct PointsSoA {\n  float x[1000], y[1000], z[1000];\n}; // struct of arrays\n```\n\nIf a loop only needs `x`, the **SoA** layout packs only `x` values together, so every cache line is useful and SIMD loads are simple. **AoS** drags `y` and `z` through the cache for nothing.",
          question: {
            type: "mcq",
            prompt: "A loop reads only `x` from 1000 points. Which layout wastes less cache bandwidth?",
            options: ["SoA, since the x values sit together", "AoS, since each point is in one place", "Both are identical", "Neither, they use the same cache lines"],
            answer: "SoA, since the x values sit together",
            explanation: "With SoA every byte loaded is an x value. With AoS two thirds of each cache line is y and z that the loop never uses.",
          },
        },
        {
          teach:
            "You rarely write SIMD by hand. The compiler can **auto-vectorize** a simple loop when it can prove the iterations are independent. With GCC or Clang, `-O3` enables this, and `-march=native` lets it use the vector instructions of your own CPU.\n\n```cpp\nvoid add(float* a, const float* b, int n) {\n  for (int i = 0; i < n; i++) a[i] += b[i];\n}\n```\n\nIf `a` and `b` might overlap in memory, the compiler may refuse, because the iterations would not be independent.",
          question: {
            type: "truefalse",
            prompt: "The compiler can always vectorize a loop, even if the arrays might overlap.",
            answer: "false",
            explanation: "If the arrays might alias, iterations could depend on each other, so the compiler must be careful and may skip vectorizing or add runtime checks.",
          },
        },
        {
          teach:
            "Hardware also **prefetches**: it notices a regular access pattern, like walking forward through an array, and loads the next cache lines before you ask. This is why sequential access is so friendly.\n\nPointer chasing, like a linked list, defeats it: the next address is only known after the current node is loaded, so each step can be a full miss. This is why `std::vector` is usually faster than `std::list` for iteration.",
          question: {
            type: "fill",
            prompt: "Which standard container is usually faster to iterate: vector or list?",
            answer: "vector|std::vector",
            explanation: "A vector is contiguous, so prefetching and cache lines work for you. A list scatters nodes in memory and each hop can miss.",
          },
        },
      ],
      [
        {
          teach:
            "**False sharing** is a hidden multi-core slowdown. Cores keep their own caches and must agree on each cache line. If two threads write to **different variables that sit on the same cache line**, the line bounces between cores, even though the threads never touch each other's data.\n\n```cpp\nstruct Counters {\n  long a; // thread 1 writes\n  long b; // thread 2 writes\n};\n```\n\nBoth fields likely share one 64-byte line. Padding them apart (for example with `alignas(64)`) fixes it.",
          question: {
            type: "mcq",
            prompt: "Two threads each increment their own counter, but both counters share a cache line. What is the likely result?",
            options: ["Slower than expected, because the line bounces between cores", "A data race that corrupts the values", "The counters automatically merge", "No effect, since the variables differ"],
            answer: "Slower than expected, because the line bounces between cores",
            explanation: "The values stay correct since they are different variables, but cache coherence forces the line to move between cores on every write. Different variables do not mean different cache lines.",
          },
        },
        {
          teach:
            "**Branch prediction**: the pipeline needs to fetch the next instructions before an `if` is decided, so the CPU **guesses** the outcome. A right guess is free. A **misprediction** throws away the partly-processed instructions and costs roughly ten to twenty cycles on typical modern CPUs.\n\nBranches that follow a pattern, or are nearly always the same, predict well. Random data-dependent branches, like `if (x[i] > 128)` on shuffled values, predict poorly.",
          question: {
            type: "mcq",
            prompt: "Which branch is hardest for the predictor?",
            options: ["`if (v > 128)` where v is random each time", "A loop condition that is true 999 times then false once", "`if (ptr != NULL)` where ptr is almost never NULL", "A branch that always goes the same way"],
            answer: "`if (v > 128)` where v is random each time",
            explanation: "A random outcome has no pattern to learn, so about half the guesses are wrong. The other branches are heavily biased and predict well.",
          },
        },
        {
          teach:
            "**Memory-bound** versus **compute-bound**: if your loop does little math per byte it loads, the CPU spends most of its time waiting for memory, so faster arithmetic will not help. If it does a lot of math per byte, the arithmetic units are the limit.\n\nSumming a huge array is usually memory-bound. Before optimizing, work out which one you are. Making a memory-bound loop use SIMD often gains little, because the bottleneck is the data arriving.",
          question: {
            type: "truefalse",
            prompt: "If a loop is memory-bound, making its arithmetic faster will greatly speed it up.",
            answer: "false",
            explanation: "A memory-bound loop is waiting on data, not on math. Faster arithmetic leaves the wait unchanged.",
          },
        },
        {
          teach:
            "Measure instead of guessing. On Linux, `perf stat` reports hardware counters such as cache misses and branch mispredictions for a program.\n\n```\nperf stat -e cache-misses,branch-misses ./app\n```\n\nCompare runs before and after a change. Also be careful with microbenchmarks: the compiler may delete work whose result is unused, and the first run is slower because the caches are cold.",
          question: {
            type: "mcq",
            prompt: "Why can a microbenchmark of a loop show an impossibly fast time?",
            options: ["The compiler may remove work whose result is unused", "The CPU skips loops under 1 ms", "Caches make every loop instant", "perf stat shortens runs"],
            answer: "The compiler may remove work whose result is unused",
            explanation: "Dead-code elimination can delete the whole loop if nothing reads its result. Caches help speed but cannot make work take zero time.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-cpu-vs-gpu",
    levels: [
      [
        {
          teach:
            "A **CPU** has a few powerful **cores** (often 4 to 64). Each core is built to finish one stream of work as fast as possible, with big caches and clever prediction. A **GPU** (graphics processing unit) has thousands of much simpler cores. Each is slower on its own, but together they can do enormous amounts of work at once.\n\nThink of a CPU as a few expert chefs and a GPU as a huge kitchen of line cooks.",
          question: {
            type: "mcq",
            prompt: "How does a GPU generally differ from a CPU?",
            options: ["Many simpler cores working at the same time", "A single core that is much faster", "No memory of its own", "It only runs graphics code"],
            answer: "Many simpler cores working at the same time",
            explanation: "A GPU trades single-core strength for sheer core count. It is also used for general computing, not only graphics.",
          },
        },
        {
          teach:
            "Two goals: **latency** is how long one task takes from start to finish. **Throughput** is how many tasks finish per second.\n\nA CPU is designed for low latency: get this one thing done fast. A GPU is designed for high throughput: get a huge number of things done per second, even if each one takes longer. Washing one shirt quickly versus washing a thousand shirts per hour are different goals.",
          question: {
            type: "mcq",
            prompt: "Which pairing is correct?",
            options: ["CPU favors low latency, GPU favors high throughput", "CPU favors high throughput, GPU favors low latency", "Both optimize latency only", "Both optimize throughput only"],
            answer: "CPU favors low latency, GPU favors high throughput",
            explanation: "CPUs spend their transistors making one thread fast. GPUs spend them on running many threads at once.",
          },
        },
        {
          teach:
            "GPUs shine on **data-parallel** work: the same small program applied to many independent data items. Example: for every pixel in a 4K image, compute a new colour. No pixel needs another pixel's result, so thousands can be computed simultaneously.\n\nWork where each step depends on the previous one, like decoding a stream byte by byte, cannot be split up this way and is better on a CPU.",
          question: {
            type: "mcq",
            prompt: "Which task fits a GPU best?",
            options: ["Scaling every value in a 10 million element array", "Running a state machine one step at a time", "Reading a config file", "Handling one network request"],
            answer: "Scaling every value in a 10 million element array",
            explanation: "Each element is independent, so millions can be processed in parallel. The other tasks are sequential or tiny.",
          },
        },
        {
          teach:
            "A GPU is usually a separate device with its own memory. The CPU is called the **host** and the GPU the **device**. The program starts on the host, copies data to the device, launches work there, then copies results back.\n\nThose copies travel over a bus (like PCIe) that is much slower than the GPU's own memory, so moving data has a real cost. A GPU only pays off if the compute saved outweighs the transfer.",
          question: {
            type: "truefalse",
            prompt: "Copying data between host and device is free, so it never affects total time.",
            answer: "false",
            explanation: "Transfers cross a comparatively slow bus. For small jobs the copy can cost more than the computation you offloaded.",
          },
        },
      ],
      [
        {
          teach:
            "GPUs run threads in groups. In NVIDIA hardware a group of **32 threads** is a **warp**. All threads in a warp execute the **same instruction at the same time**, each on its own data. This model is called **SIMT** (single instruction, multiple threads). It looks like SIMD, but you write code as if for one thread.",
          question: {
            type: "fill",
            prompt: "On NVIDIA GPUs, how many threads are in a warp?",
            answer: "32|32 threads",
            explanation: "A warp is 32 threads that run in lockstep, which is the unit the hardware schedules.",
          },
        },
        {
          teach:
            "Because a warp shares one instruction stream, an `if` that splits the warp causes **divergence**: some threads take the `if`, others the `else`. The hardware runs one path with the other threads switched off, then the other path.\n\n```cuda\nif (threadIdx.x % 2 == 0) doA();\nelse doB();\n```\n\nHere every warp has both kinds of threads, so it runs `doA` and then `doB`, taking the time of both.",
          question: {
            type: "mcq",
            prompt: "In the code above, how long does one warp take compared with the slower of doA and doB alone?",
            options: ["About the sum of both, since both paths run", "The same, both run at once", "Half, since half the threads work", "Zero, as divergence is skipped"],
            answer: "About the sum of both, since both paths run",
            explanation: "The warp executes each path in turn with the non-matching threads idle. Running both at once is not possible with one instruction stream.",
          },
        },
        {
          teach:
            "How does a GPU stay busy while a thread waits for memory? It **switches to another warp**. Each core keeps many warps resident, and switching between them costs essentially nothing. While one warp waits hundreds of cycles for data, others compute.\n\nThis is **latency hiding**: the GPU does not make memory faster, it overlaps the waiting with other work. It needs lots of warps ready to do that.",
          question: {
            type: "mcq",
            prompt: "How does a GPU mostly hide memory latency?",
            options: ["It runs other warps while one waits", "It uses huge CPU-style caches", "It predicts which branch to take", "It lowers the clock speed"],
            answer: "It runs other warps while one waits",
            explanation: "Cheap warp switching keeps the cores busy. GPUs have comparatively small caches and rely on parallelism rather than prediction.",
          },
        },
        {
          teach:
            "A rough rule for choosing: use the GPU when you have **a lot of data**, the same operation on each item, and enough math per byte to pay for the transfer. Use the CPU when the job is small, branchy, sequential, or latency-sensitive.\n\nOne image resize may be faster on the CPU. Resizing ten thousand images in a batch is a GPU job. Always measure with real sizes, including the copies.",
          question: {
            type: "truefalse",
            prompt: "A GPU is always faster than a CPU for any computation.",
            answer: "false",
            explanation: "Small, sequential or branchy work, plus transfer cost, often makes the CPU faster. The GPU wins on large data-parallel jobs.",
          },
        },
      ],
      [
        {
          teach:
            "Divergence only hurts **within a warp**. If all 32 threads of a warp take the same side of a branch, there is no penalty, even if different warps take different sides. So you can arrange data so neighbouring threads behave alike.\n\n```cuda\nif (blockIdx.x == 0) doA();   // whole block agrees\nif (threadIdx.x % 2 == 0) doA(); // splits every warp\n```\n\nThe first branch is uniform across each warp. The second splits every warp.",
          question: {
            type: "mcq",
            prompt: "Which condition causes warp divergence?",
            options: ["threadIdx.x % 2 == 0", "blockIdx.x == 0", "A kernel argument equal to 5 for all threads", "A constant compile-time flag"],
            answer: "threadIdx.x % 2 == 0",
            explanation: "Neighbouring threads in one warp get different results. The other conditions have the same value for every thread in a warp.",
          },
        },
        {
          teach:
            "**Occupancy** is how many warps are resident on a core compared with the maximum it can hold. More resident warps means more chances to hide latency. Occupancy is limited by resources each thread uses, like registers and shared memory, which the core must split among all its threads.\n\nHigher occupancy helps only up to a point. A kernel with enough independent work per thread can run well at moderate occupancy.",
          question: {
            type: "mcq",
            prompt: "What can reduce occupancy?",
            options: ["Each thread using many registers", "Using fewer threads per block", "Having more data in global memory", "Writing shorter kernels"],
            answer: "Each thread using many registers",
            explanation: "Registers are a fixed pool per core, so heavy per-thread use leaves room for fewer warps. Data size in global memory does not limit residency.",
          },
        },
        {
          teach:
            "Latency versus throughput shows up in measurement too. A single GPU operation can have a latency of tens of microseconds just to **launch**, regardless of size. For tiny jobs this overhead dominates.\n\nA common fix is to give the GPU bigger chunks of work or to combine many small operations into one. Ten thousand tiny launches are usually slower than one launch that does the same total work.",
          question: {
            type: "mcq",
            prompt: "Why are many tiny GPU launches often slow?",
            options: ["Each launch has a fixed overhead", "The GPU cannot run small kernels", "Small kernels use more memory", "Launches are always serialized by the OS clock"],
            answer: "Each launch has a fixed overhead",
            explanation: "Fixed launch cost is paid every time, so it dominates when each job is small. The GPU can run small kernels, just inefficiently.",
          },
        },
        {
          teach:
            "Transfers can be hidden too. Instead of copy, then compute, then copy back in strict order, you split the data into chunks and **overlap**: while chunk 1 computes, chunk 2 copies in. This needs asynchronous copies and separate work queues (CUDA calls them streams).\n\nThe goal is the same as warp switching: never leave an expensive resource idle waiting for another.",
          question: {
            type: "truefalse",
            prompt: "Overlapping copies with compute can reduce total time compared with doing them strictly one after another.",
            answer: "true",
            explanation: "The copy engine and the compute cores are separate hardware, so they can work on different chunks at once.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-parallel-programming",
    levels: [
      [
        {
          teach:
            "**Parallel** programming means doing several things at the same time to finish sooner. The first question is always: what can be done independently? Two pieces of work are independent if neither needs the other's result.\n\nExample: adding two lists element by element. `c[0] = a[0] + b[0]` does not need `c[1]`, so all the additions can happen together. Computing a running total, where each step needs the one before, is harder to split.",
          question: {
            type: "mcq",
            prompt: "Which work is easiest to run in parallel?",
            options: ["c[i] = a[i] + b[i] for every i", "Each step uses the previous step's result", "Reading one line at a time from a stream", "Walking a linked list"],
            answer: "c[i] = a[i] + b[i] for every i",
            explanation: "Each output depends only on its own inputs. The other options have each step depending on a previous one.",
          },
        },
        {
          teach:
            "There are two main shapes. **Data parallelism**: the same operation is applied to different pieces of data (brighten every pixel). **Task parallelism**: different operations run at the same time (one thread decodes audio while another updates the screen).\n\nGPUs are built mainly for data parallelism. Threads on a CPU are often used for task parallelism.",
          question: {
            type: "mcq",
            prompt: "Applying the same filter to every frame of a video, with each frame handled separately, is an example of:",
            options: ["Data parallelism", "Task parallelism", "A race condition", "A pipeline stall"],
            answer: "Data parallelism",
            explanation: "One operation over many independent data items is data parallelism. Task parallelism would mean different jobs running side by side.",
          },
        },
        {
          teach:
            "Parallel code can go wrong when threads share data. A **race condition** happens when two threads access the same memory, at least one writes, and the result depends on timing.\n\nExample: two threads both do `count = count + 1` on a shared variable. Each reads 5, adds 1, writes 6. The count ends at 6 instead of 7. The safest design gives each thread its own data to write.",
          question: {
            type: "mcq",
            prompt: "Two threads each run `count = count + 1` on one shared variable that starts at 5, with no protection. What can the final value be?",
            options: ["6 or 7, depending on timing", "Always 7", "Always 6", "Always 5"],
            answer: "6 or 7, depending on timing",
            explanation: "If both read 5 before either writes, both write 6. If they happen to run one after the other, it becomes 7. Unprotected shared writes give timing-dependent results.",
          },
        },
        {
          teach:
            "Not everything speeds up by adding workers. Some part of any program is **serial**, meaning it must run one step at a time: setting up, reading input, combining results. Adding more workers only shrinks the parallel part.\n\nIf 10% of a job is serial, then even with infinite workers, the serial 10% still takes the same time. That limit is the idea behind Amdahl's law, which you will use in the next level.",
          question: {
            type: "truefalse",
            prompt: "Adding more workers can shrink the serial part of a program.",
            answer: "false",
            explanation: "The serial part by definition cannot be split, so extra workers only speed up the parallel portion.",
          },
        },
      ],
      [
        {
          teach:
            "**Amdahl's law** gives the best possible speedup. If a fraction `p` of the work can be parallelized and you use `n` workers:\n\n`speedup = 1 / ((1 - p) + p / n)`\n\nWith `p = 0.9` and `n = 10`: `1 / (0.1 + 0.09) = 1 / 0.19`, about 5.3. With infinite workers it approaches `1 / 0.1 = 10`. The serial fraction sets the ceiling.",
          question: {
            type: "mcq",
            prompt: "A program is 50% parallelizable (p = 0.5). What is the maximum speedup with unlimited workers?",
            options: ["2", "4", "50", "Unlimited"],
            answer: "2",
            explanation: "With p = 0.5 the serial half stays, so the limit is 1 / 0.5 = 2. Infinite workers cannot remove the serial part.",
          },
        },
        {
          teach:
            "A **reduction** combines many values into one: sum, max, min, count. A naive loop `sum += a[i]` is serial. In parallel, you do it as a **tree**: pair up values and add each pair at the same time, then pair up the results, and repeat.\n\nFor 8 values, that takes 3 rounds (8 to 4 to 2 to 1) instead of 7 sequential adds. In general it takes about `log2(n)` rounds.",
          question: {
            type: "fill",
            prompt: "How many tree rounds does a parallel sum of 8 values need?",
            answer: "3|three",
            explanation: "8 values become 4, then 2, then 1: three rounds. A serial sum would need 7 steps.",
          },
        },
        {
          teach:
            "To avoid races on a shared total, use **atomic** operations: hardware-guaranteed read-modify-write steps that cannot be interleaved. In C++ that is `std::atomic<int>`.\n\n```cpp\nstd::atomic<int> total{0};\n// in each thread:\ntotal.fetch_add(1);\n```\n\nAtomics are correct but make threads take turns on that one variable, so a heavily shared counter is slow. Per-thread partial results combined at the end scale better.",
          question: {
            type: "mcq",
            prompt: "Why is one shared atomic counter updated by every thread often slow?",
            options: ["Threads must take turns on that one location", "Atomics are not correct", "Atomics use the network", "The compiler forbids them"],
            answer: "Threads must take turns on that one location",
            explanation: "Atomics are correct, but updates to one location are effectively serialized. Giving each thread a local partial sum avoids the contention.",
          },
        },
        {
          teach:
            "Real code uses libraries so you do not hand-write the pattern. C++17 has parallel algorithms: pass an execution policy.\n\n```cpp\n#include <numeric>\n#include <execution>\nlong s = std::reduce(std::execution::par,\n                     v.begin(), v.end(), 0L);\n```\n\n`std::reduce` may combine elements in any order, so the operation must be **associative** (grouping does not change the result). Addition of integers is. Subtraction is not.",
          question: {
            type: "mcq",
            prompt: "Which operation is safe for a parallel `std::reduce`?",
            options: ["Integer addition", "Subtraction", "Division", "String removal of a prefix"],
            answer: "Integer addition",
            explanation: "Addition is associative, so any grouping gives the same sum. (a - b) - c differs from a - (b - c), so subtraction is not safe.",
          },
        },
      ],
      [
        {
          teach:
            "Amdahl's law assumes a fixed problem size. **Gustafson's law** points out that with more workers people usually solve a **bigger** problem in the same time, where the parallel part grows and the serial part stays small. Both are true: Amdahl describes speeding up a fixed job, Gustafson describes scaling the job.\n\nSo a program that stops scaling in a fixed-size test may still be useful at larger sizes.",
          question: {
            type: "mcq",
            prompt: "What does Gustafson's view add to Amdahl's law?",
            options: ["Bigger problems can use more workers well", "Serial work is always zero", "Speedup is unlimited for any job", "Parallel code needs no synchronization"],
            answer: "Bigger problems can use more workers well",
            explanation: "When the problem grows with the machine, the parallel share grows, so scaling looks better. Serial work does not vanish.",
          },
        },
        {
          teach:
            "**Floating-point addition is not associative.** Because of rounding, `(a + b) + c` can differ slightly from `a + (b + c)`. A parallel reduction changes the grouping, so its result can differ from the serial sum, and can even differ from run to run if the grouping depends on timing.\n\nThis is not a bug in the hardware. If you need bit-exact repeatability, use a fixed reduction order.",
          question: {
            type: "truefalse",
            prompt: "A parallel float sum can give a slightly different result than the serial sum, even without a bug.",
            answer: "true",
            explanation: "Rounding makes float addition order-dependent, and a parallel sum groups values differently than a left-to-right loop.",
          },
        },
        {
          teach:
            "**Load imbalance**: if you split work into equal chunks but some chunks take longer, the whole job waits for the slowest worker while the others sit idle. Splitting a list of files by count fails if one file is 100 times bigger.\n\nFixes: split into many small chunks and let workers take the next one when free (dynamic scheduling), or estimate cost and split by cost instead of count.",
          question: {
            type: "mcq",
            prompt: "8 workers each get 1/8 of the work, but one chunk is far more expensive. What limits total time?",
            options: ["The slowest worker's chunk", "The average chunk time", "The fastest worker", "The number of workers"],
            answer: "The slowest worker's chunk",
            explanation: "Everyone must finish before the job is done, so the straggler sets the time. The average only matters if chunks are balanced.",
          },
        },
        {
          teach:
            "**Synchronization** costs time: locks, barriers (everyone waits for everyone) and atomics all force workers to wait or to take turns. A design that synchronizes constantly can be slower than the serial version.\n\nGood parallel designs minimize sharing: each worker computes on its own data, and results are combined rarely, ideally once at the end. When a parallel version is slower, look first at how often workers have to wait for each other.",
          question: {
            type: "mcq",
            prompt: "A parallel version is slower than the serial one. What is a likely cause to check first?",
            options: ["Workers synchronize or share data too often", "The CPU has too many cores", "The compiler used -O3", "The data is too well organized"],
            answer: "Workers synchronize or share data too often",
            explanation: "Frequent locks, barriers or shared writes make workers wait on each other, erasing the gain. Having many cores is not itself a cause.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-cuda-fundamentals",
    levels: [
      [
        {
          teach:
            "**CUDA** is NVIDIA's platform for writing programs that run on its GPUs. You write C++ with a few extensions. A function that runs on the GPU is called a **kernel**, marked with `__global__`.\n\n```cuda\n__global__ void hello() {\n  // runs on the GPU\n}\n```\n\nThe rest of your program (the **host** code) runs on the CPU as normal and decides when to start kernels.",
          question: {
            type: "mcq",
            prompt: "What marks a CUDA function as a kernel that the host launches on the GPU?",
            options: ["__global__", "__host__", "static", "inline"],
            answer: "__global__",
            explanation: "`__global__` declares a kernel: called from the host, run on the device. `__host__` means ordinary CPU code.",
          },
        },
        {
          teach:
            "When you launch a kernel, it runs once for **each thread** you ask for, thousands at a time. All threads run the same code. To make them do different work, each thread asks \"which one am I?\" using built-in variables like `threadIdx.x`, its index within a group.\n\nThreads are grouped into **blocks**, and all the blocks together form a **grid**. So: grid contains blocks, blocks contain threads.",
          question: {
            type: "mcq",
            prompt: "In CUDA, what does a grid contain?",
            options: ["Blocks, which contain threads", "Warps, which contain blocks", "Kernels, which contain grids", "Threads, which contain blocks"],
            answer: "Blocks, which contain threads",
            explanation: "The hierarchy is grid, then blocks, then threads. Warps are a hardware grouping of 32 threads, not a level you launch.",
          },
        },
        {
          teach:
            "To give every thread a unique number across the whole grid, combine its block index and thread index:\n\n```cuda\nint i = blockIdx.x * blockDim.x + threadIdx.x;\n```\n\n`blockDim.x` is the number of threads per block. With 256 threads per block, thread 3 of block 2 gets `2 * 256 + 3 = 515`. This global index is usually used to pick which array element the thread handles.",
          question: {
            type: "output",
            prompt: "With blockDim.x = 128, what is i for threadIdx.x = 5 in blockIdx.x = 3?",
            code: "int i = blockIdx.x * blockDim.x + threadIdx.x;",
            options: ["389", "384", "133", "5"],
            answer: "389",
            explanation: "3 * 128 = 384, plus 5 gives 389. Using only threadIdx.x would ignore which block the thread is in.",
          },
        },
        {
          teach:
            "The GPU has its own memory, separate from the CPU's. Data must be copied across. The basic flow is: allocate on the device with `cudaMalloc`, copy host to device with `cudaMemcpy`, launch the kernel, copy results back, free with `cudaFree`.\n\nA pointer to device memory points into GPU memory. The CPU must not dereference it directly.",
          question: {
            type: "truefalse",
            prompt: "Host code can freely read a pointer returned by `cudaMalloc` as if it were normal CPU memory.",
            answer: "false",
            explanation: "`cudaMalloc` returns a device address. Reading it on the CPU is invalid, so you copy the data back first with `cudaMemcpy`.",
          },
        },
      ],
      [
        {
          teach:
            "You launch a kernel with the triple-angle-bracket syntax: blocks first, then threads per block.\n\n```cuda\nint n = 1000;\nint threads = 256;\nint blocks = (n + threads - 1) / threads;\nadd<<<blocks, threads>>>(d_a, d_b, d_c, n);\n```\n\nThe expression `(n + threads - 1) / threads` rounds **up**, so 1000 elements need 4 blocks (1024 threads), not 3.",
          question: {
            type: "mcq",
            prompt: "With n = 1000 and 256 threads per block, how many blocks does the round-up formula give?",
            options: ["4", "3", "5", "1000"],
            answer: "4",
            explanation: "(1000 + 255) / 256 = 4 in integer math. Three blocks would only cover 768 elements.",
          },
        },
        {
          teach:
            "Because the last block may have extra threads, each thread must check its index before touching memory:\n\n```cuda\n__global__ void add(const float* a, const float* b,\n                    float* c, int n) {\n  int i = blockIdx.x * blockDim.x + threadIdx.x;\n  if (i < n) c[i] = a[i] + b[i];\n}\n```\n\nWithout the `if (i < n)` guard, threads 1000 to 1023 would write past the end of the arrays.",
          question: {
            type: "mcq",
            prompt: "What does the `if (i < n)` guard prevent?",
            options: ["Out-of-bounds access by the extra threads", "Slow memory copies", "Warp divergence in every case", "Compilation errors"],
            answer: "Out-of-bounds access by the extra threads",
            explanation: "The grid is rounded up, so some threads have an index past the data. Without the check they read and write outside the arrays.",
          },
        },
        {
          teach:
            "The full host-side flow, with error checking you should always do. CUDA calls return a `cudaError_t`.\n\n```cuda\nfloat *d_a;\ncudaMalloc(&d_a, n * sizeof(float));\ncudaMemcpy(d_a, h_a, n * sizeof(float),\n           cudaMemcpyHostToDevice);\n/* launch, then copy back with\n   cudaMemcpyDeviceToHost */\ncudaFree(d_a);\n```\n\nSizes are in **bytes**, so multiply the element count by `sizeof`.",
          question: {
            type: "mcq",
            prompt: "Which `cudaMemcpy` direction copies results from the GPU back to the CPU?",
            options: ["cudaMemcpyDeviceToHost", "cudaMemcpyHostToDevice", "cudaMemcpyDeviceToDevice", "cudaMemcpyHostToHost"],
            answer: "cudaMemcpyDeviceToHost",
            explanation: "Direction is named source to destination. Device to host moves data from GPU memory into CPU memory.",
          },
        },
        {
          teach:
            "Kernel launches are **asynchronous**: the host call returns immediately while the GPU is still working. To wait, call `cudaDeviceSynchronize()`. A blocking `cudaMemcpy` from device to host also waits for earlier work on the same stream to finish.\n\nA launch itself returns no error. Check `cudaGetLastError()` right after it to catch things like a bad launch configuration.",
          question: {
            type: "truefalse",
            prompt: "When the host line `add<<<blocks, threads>>>(...)` returns, the kernel has already finished.",
            answer: "false",
            explanation: "The launch is asynchronous. The host continues immediately, so you must synchronize (or do a blocking copy) before using results.",
          },
        },
      ],
      [
        {
          teach:
            "Threads in a block can cooperate: they can share fast memory and wait for each other with `__syncthreads()`, a **barrier** where every thread in the block must arrive before any continues. Threads in **different blocks** cannot synchronize with each other inside a kernel, and blocks may run in any order.\n\nSo never write a kernel where block 1 waits for block 0's result.",
          question: {
            type: "mcq",
            prompt: "What does `__syncthreads()` synchronize?",
            options: ["All threads within one block", "All threads in the whole grid", "The host and the device", "Only the threads of one warp"],
            answer: "All threads within one block",
            explanation: "It is a block-level barrier. Grid-wide ordering needs separate kernel launches, and host-device sync uses other calls.",
          },
        },
        {
          teach:
            "A common bug is a **missing error check**. A wrong launch (too many threads per block, which is limited, often to 1024) fails silently, and your output is just untouched garbage.\n\n```cuda\nadd<<<blocks, threads>>>(...);\ncudaError_t e = cudaGetLastError();\nif (e != cudaSuccess)\n  printf(\"%s\\n\", cudaGetErrorString(e));\n```\n\nWrap checks in a macro and use them after every CUDA call while developing.",
          question: {
            type: "mcq",
            prompt: "A kernel launch with an invalid configuration produces no crash, just wrong output. What would reveal the cause?",
            options: ["Calling cudaGetLastError after the launch", "Adding more threads", "Removing cudaFree", "Using printf on the host before launch"],
            answer: "Calling cudaGetLastError after the launch",
            explanation: "Launch failures are reported through the error state, not by crashing the host. Checking it immediately after the launch exposes them.",
          },
        },
        {
          teach:
            "Choosing block size: use a **multiple of 32** (the warp size) so no warp is partly empty. Common choices are 128 or 256. A block of 33 threads uses two warps, with the second nearly empty, wasting hardware.\n\nThe best value depends on the kernel's register and shared memory use, so try a few and measure rather than assuming.",
          question: {
            type: "truefalse",
            prompt: "A block of 33 threads wastes hardware because the second warp is almost empty.",
            answer: "true",
            explanation: "A partial warp still occupies a full warp's hardware, so 33 threads cost two warps. A multiple of 32 avoids that waste.",
          },
        },
        {
          teach:
            "For arrays larger than the grid, use a **grid-stride loop**: each thread handles element `i`, then `i + stride`, and so on, where the stride is the total number of threads.\n\n```cuda\nint i = blockIdx.x * blockDim.x + threadIdx.x;\nint stride = gridDim.x * blockDim.x;\nfor (; i < n; i += stride) c[i] = a[i] + b[i];\n```\n\nThis works for any `n` and any launch size, and adjacent threads still touch adjacent elements.",
          question: {
            type: "mcq",
            prompt: "In a grid-stride loop, what is the stride?",
            options: ["Total threads in the grid", "Threads per block", "The array length", "The warp size"],
            answer: "Total threads in the grid",
            explanation: "After handling its element, each thread jumps ahead by the number of threads launched so all elements are covered without overlap.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-memory-hierarchy",
    levels: [
      [
        {
          teach:
            "A GPU has several kinds of memory, like a CPU, with different sizes and speeds. The big one is **global memory**: the GPU's main RAM, visible to every thread, large (gigabytes) but slow compared with on-chip memory. Data you copy with `cudaMemcpy` lands here.\n\nEvery thread in every block can read and write global memory, and it lasts as long as you keep it allocated.",
          question: {
            type: "mcq",
            prompt: "Which memory is large, visible to all threads, and holds data copied from the host?",
            options: ["Global memory", "Registers", "Shared memory", "The instruction cache"],
            answer: "Global memory",
            explanation: "Global memory is the device's main memory. Registers are private to a thread and shared memory is private to a block.",
          },
        },
        {
          teach:
            "**Registers** are the fastest memory. Each thread's ordinary local variables live in registers, and they are private to that thread. There is a limited pool per core, so a kernel using many variables per thread leaves room for fewer threads.\n\n```cuda\nfloat x = a[i] * 2.0f; // x is in a register\n```\n\nNothing else can read `x`, not even the thread next to it.",
          question: {
            type: "truefalse",
            prompt: "A thread's ordinary local variable (kept in a register) is visible to the other threads in its block.",
            answer: "false",
            explanation: "Registers are private per thread. To share data between threads you need shared memory.",
          },
        },
        {
          teach:
            "**Shared memory** is a small, fast, on-chip memory that all threads **in one block** share. You declare it with `__shared__`. Threads load data into it, synchronize, then read each other's values at on-chip speed instead of re-reading slow global memory.\n\n```cuda\n__shared__ float tile[256];\n```\n\nIt is like a scratchpad you manage yourself, and it disappears when the block finishes.",
          question: {
            type: "mcq",
            prompt: "Who can see a `__shared__` array?",
            options: ["Threads in the same block", "Only one thread", "Every thread in the grid", "Only the host"],
            answer: "Threads in the same block",
            explanation: "Shared memory is per block. Other blocks get their own separate copy, and the host cannot access it.",
          },
        },
        {
          teach:
            "Why bother with shared memory? The idea is **reuse**. If many threads in a block need the same input values, load each value from global memory **once** into shared memory, then let every thread read it from there.\n\nGlobal memory is far slower than shared memory, so fewer global reads means a faster kernel. This only helps when data is actually reused: if each value is read once, shared memory just adds extra steps.",
          question: {
            type: "mcq",
            prompt: "When does staging data in shared memory help most?",
            options: ["When several threads reuse the same values", "When each value is read exactly once", "When the data is tiny", "When using only one thread per block"],
            answer: "When several threads reuse the same values",
            explanation: "The gain comes from replacing many slow global reads with one load plus fast shared reads. With no reuse there is nothing to save.",
          },
        },
      ],
      [
        {
          teach:
            "Threads in a warp read global memory together, and the hardware combines their requests. If the 32 threads read **consecutive addresses**, it can serve them with a few wide transactions. This is **coalescing**.\n\n```cuda\nfloat v = a[blockIdx.x * blockDim.x + threadIdx.x];\n```\n\nThread k reads element k, so neighbouring threads read neighbouring floats. This is the pattern to aim for.",
          question: {
            type: "mcq",
            prompt: "Which access pattern is coalesced?",
            options: ["Thread k reads a[k]", "Thread k reads a[k * 32]", "Thread k reads a[random]", "Every thread reads a different array row"],
            answer: "Thread k reads a[k]",
            explanation: "Consecutive threads touching consecutive addresses can be merged into few transactions. Strided or random reads touch many separate regions.",
          },
        },
        {
          teach:
            "Strided access breaks coalescing. If thread k reads `a[k * 32]`, each thread lands in a different memory segment, so a single warp can need up to 32 separate transactions instead of a few. Same data volume requested, much more memory traffic.\n\nThis commonly appears with 2D arrays: walking **down a column** of a row-major matrix gives a stride equal to the row length.",
          question: {
            type: "mcq",
            prompt: "In a row-major matrix, threads of a warp each read a different row of the same column. How is the access?",
            options: ["Strided and poorly coalesced", "Perfectly coalesced", "Cached in registers", "Always shared memory"],
            answer: "Strided and poorly coalesced",
            explanation: "Elements in one column are a full row apart in memory, so each thread hits a different segment. Having threads walk along a row fixes it.",
          },
        },
        {
          teach:
            "A classic shared-memory use is a **tile**: load a block of data cooperatively, sync, compute from it.\n\n```cuda\n__shared__ float t[256];\nt[threadIdx.x] = in[i];\n__syncthreads();\nfloat left = t[(threadIdx.x + 255) % 256];\n```\n\nThe `__syncthreads()` is essential: without it a thread might read `t[...]` before the neighbour thread has written it.",
          question: {
            type: "truefalse",
            prompt: "Without `__syncthreads()` between writing and reading shared memory, a thread might read a value another thread has not written yet.",
            answer: "true",
            explanation: "Threads in a block do not run in lockstep guaranteed, so the barrier is what orders the writes before the reads.",
          },
        },
        {
          teach:
            "Other memory spaces exist. **Constant memory** holds read-only data, cached and fast when all threads read the same address. **Local memory** is per-thread storage that spills to slow global memory when registers run out (or for big per-thread arrays). Despite its name, local memory is **not fast**.",
          question: {
            type: "mcq",
            prompt: "Which statement about local memory is correct?",
            options: ["It is per-thread but physically in slow global memory", "It is the same as shared memory", "It lives in registers always", "It is read-only"],
            answer: "It is per-thread but physically in slow global memory",
            explanation: "The name means private to a thread, not close to the core. Spills go to device memory, which is slow.",
          },
        },
      ],
      [
        {
          teach:
            "Shared memory is split into **banks** (32 on current NVIDIA GPUs), like lanes that can each serve one access per cycle. If the 32 threads of a warp read from 32 different banks, it takes one cycle. If several threads hit **different addresses in the same bank**, those accesses are serialized: a **bank conflict**.\n\nIf all threads read the very same address, it is a broadcast and has no conflict.",
          question: {
            type: "mcq",
            prompt: "When does a bank conflict happen?",
            options: ["Threads in a warp access different addresses in the same bank", "All threads read the same address", "Each thread reads its own bank", "Threads use registers"],
            answer: "Threads in a warp access different addresses in the same bank",
            explanation: "Each bank serves one address per cycle, so different addresses in one bank take turns. Same-address reads are broadcast and are free.",
          },
        },
        {
          teach:
            "Bank assignment: consecutive 4-byte words go to consecutive banks, wrapping at 32. So `tile[threadIdx.x]` is conflict-free. But `tile[threadIdx.x * 32]` makes every thread land in bank 0, a 32-way conflict.\n\nA common fix for a 32 by 32 tile is **padding**: declare `tile[32][33]`. The extra column shifts each row by one bank, spreading column accesses across banks.",
          question: {
            type: "mcq",
            prompt: "Why declare a shared tile as `[32][33]` instead of `[32][32]`?",
            options: ["Padding spreads column accesses across banks", "To make it bigger for more data", "To align with global memory", "To avoid needing __syncthreads()"],
            answer: "Padding spreads column accesses across banks",
            explanation: "With 33 columns, element (r, c) falls in bank (r + c) mod 32 for 4-byte values, so a column touches different banks. The padding column holds no data.",
          },
        },
        {
          teach:
            "**Register spilling**: if a kernel needs more registers per thread than allowed, the compiler moves some values to local memory, which is slow. Using fewer live variables, or limiting registers per thread (a compiler option or `__launch_bounds__`), changes the balance.\n\nThere is a trade-off: more registers per thread means fewer resident threads (lower occupancy), but too few causes spills. You find the sweet spot by measuring.",
          question: {
            type: "mcq",
            prompt: "What is a downside of forcing a kernel to use fewer registers per thread?",
            options: ["Values may spill to slow local memory", "Fewer threads can be resident", "Shared memory becomes unavailable", "Coalescing stops working"],
            answer: "Values may spill to slow local memory",
            explanation: "Squeezing registers can push variables out to local memory. It actually raises occupancy, so fewer resident threads is the downside of using more registers.",
          },
        },
        {
          teach:
            "Putting it together, a senior engineer's checklist for a memory-heavy kernel: (1) are global accesses coalesced? (2) is reused data staged in shared memory? (3) are there bank conflicts? (4) are registers spilling?\n\nOrder matters: fix global memory access first, since it is usually the largest cost. Profile to confirm, which is the next unit's topic.",
          question: {
            type: "fill",
            prompt: "In a memory-bound kernel, which kind of global memory access should you check first (two words)?",
            answer: "uncoalesced|uncoalesced access|uncoalesced reads|non-coalesced",
            explanation: "Global memory is the slowest level and typically dominates cost. Bank conflicts and padding are finer tuning afterwards.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-profiling",
    levels: [
      [
        {
          teach:
            "**Profiling** means measuring where a program spends its time, so you fix the real slow part instead of guessing. On GPUs, intuition is often wrong: a kernel you think is slow may be fine while the real cost is copying data or waiting between launches.\n\nThe rule: measure first, change one thing, measure again.",
          question: {
            type: "mcq",
            prompt: "What is the first step in speeding up a slow GPU program?",
            options: ["Measure where the time goes", "Rewrite the biggest kernel", "Add more threads", "Switch to a newer GPU"],
            answer: "Measure where the time goes",
            explanation: "Without measurement you may optimize something that is not the bottleneck. The slow part may not even be a kernel.",
          },
        },
        {
          teach:
            "NVIDIA ships two main profilers. **Nsight Systems** gives the big picture: a timeline showing CPU work, memory copies and kernel launches, so you can see gaps and overlaps. **Nsight Compute** zooms into one kernel and reports detailed hardware metrics about how it uses the GPU.\n\nSimple rule: start wide with Systems, then zoom in with Compute.",
          question: {
            type: "mcq",
            prompt: "Which tool shows a timeline of the whole application, including copies and gaps?",
            options: ["Nsight Systems", "Nsight Compute", "printf", "cudaMalloc"],
            answer: "Nsight Systems",
            explanation: "Systems is the timeline view of the whole run. Compute analyzes the inside of individual kernels.",
          },
        },
        {
          teach:
            "A timeline can reveal problems no kernel analysis would. Look for: **gaps** where the GPU is idle (the CPU is slow to launch the next thing), long **memory copies**, and kernels that run one after another that could overlap.\n\nIf the GPU is idle half the time waiting on the CPU, a faster kernel will not help. You need to fix the gaps.",
          question: {
            type: "truefalse",
            prompt: "If a timeline shows the GPU idle between kernels, making each kernel faster will fully fix the slowness.",
            answer: "false",
            explanation: "Idle gaps are time spent outside kernels, so faster kernels do not remove them. The cause is usually launch overhead, CPU work, or copies.",
          },
        },
        {
          teach:
            "Before using profilers you can get a quick number with **CUDA events**, which timestamp GPU work.\n\n```cuda\ncudaEvent_t s, e;\ncudaEventCreate(&s); cudaEventCreate(&e);\ncudaEventRecord(s);\nkernel<<<b, t>>>(...);\ncudaEventRecord(e);\ncudaEventSynchronize(e);\n```\n\nBecause launches are asynchronous, timing with a plain CPU clock around the launch measures only the launch, not the kernel.",
          question: {
            type: "mcq",
            prompt: "Why can a CPU timer around a kernel launch be misleading?",
            options: ["The launch returns before the kernel finishes", "CPU timers are always inaccurate", "Kernels run on the CPU first", "Events are slower than clocks"],
            answer: "The launch returns before the kernel finishes",
            explanation: "Launches are asynchronous, so the timer stops while the GPU is still working. Events (or a synchronize) capture the real duration.",
          },
        },
      ],
      [
        {
          teach:
            "Run Nsight Systems from the command line with `nsys profile`, which writes a report you open in the GUI.\n\n```\nnsys profile -o report ./app\nnsys stats report.nsys-rep\n```\n\n`-o` names the output. `nsys stats` prints summary tables such as time per kernel and per memory copy, so you can spot the top time consumers without the GUI.",
          question: {
            type: "fill",
            prompt: "Which command-line tool records an Nsight Systems profile?",
            answer: "nsys|nsys profile",
            explanation: "`nsys profile` records the timeline. Nsight Compute has a different command, `ncu`.",
          },
        },
        {
          teach:
            "Nsight Compute's command-line tool is `ncu`. It re-runs a kernel several times to collect many hardware counters, so it is **much slower** than a normal run and is aimed at one kernel at a time.\n\n```\nncu --kernel-name add ./app\n```\n\nIt reports things like how close you are to peak compute and memory throughput, which tells you whether a kernel is limited by math or by memory.",
          question: {
            type: "mcq",
            prompt: "Why should you profile a single kernel with ncu rather than the whole app?",
            options: ["It replays kernels to collect counters, so it is slow", "It cannot see more than one kernel ever", "It only works on tiny data", "It deletes the other kernels"],
            answer: "It replays kernels to collect counters, so it is slow",
            explanation: "Gathering many counters needs multiple passes, so whole-app runs get very slow. Selecting the kernel keeps it practical.",
          },
        },
        {
          teach:
            "**Occupancy** (from the earlier unit) is reported in Nsight Compute as theoretical and achieved values. **Theoretical occupancy** is the maximum the launch configuration allows given registers and shared memory. **Achieved occupancy** is what actually happened at runtime.\n\nAchieved is usually lower, for example when blocks finish unevenly or there are too few blocks to fill the GPU.",
          question: {
            type: "mcq",
            prompt: "Achieved occupancy is much lower than theoretical. A plausible reason is:",
            options: ["Too few blocks launched to fill the GPU", "Too many registers were free", "The kernel used global memory", "The profiler lowered the clock"],
            answer: "Too few blocks launched to fill the GPU",
            explanation: "If there is not enough work to keep every core loaded, resident warps stay below what the configuration allows.",
          },
        },
        {
          teach:
            "Use **named ranges** so a timeline is readable. NVTX lets you label regions of host code, and they show up in Nsight Systems.\n\n```cpp\n#include <nvtx3/nvToolsExt.h>\nnvtxRangePushA(\"preprocess\");\n// work\nnvtxRangePop();\n```\n\nWithout labels, a long run is a wall of anonymous blocks. Labels connect what you see to your code.",
          question: {
            type: "truefalse",
            prompt: "NVTX ranges let you label regions of code so they appear by name on the profiler timeline.",
            answer: "true",
            explanation: "NVTX annotations are shown in Nsight Systems, making it easy to map timeline sections back to your own phases.",
          },
        },
      ],
      [
        {
          teach:
            "Do not chase occupancy blindly. **High occupancy does not guarantee speed**, and a kernel can run at its best at modest occupancy if each thread does enough independent work (instruction-level parallelism) to hide latency itself.\n\nOccupancy is a diagnostic, not a goal. Check whether the kernel is actually limited by memory or compute first, then decide if more resident warps would help.",
          question: {
            type: "mcq",
            prompt: "A kernel has 100% occupancy but is slow. What is the right conclusion?",
            options: ["Occupancy is not the bottleneck, look at other limits", "Occupancy must be misreported", "Add even more registers", "The GPU is broken"],
            answer: "Occupancy is not the bottleneck, look at other limits",
            explanation: "Full occupancy only means many warps are resident. Memory throughput, divergence or math limits can still dominate.",
          },
        },
        {
          teach:
            "**Warm-up and measurement noise.** The first kernel launch includes one-time costs (loading code, initializing the context), so it is unusually slow. Good methodology: do a few **warm-up** runs, then time many runs and report the median or a percentile, not a single run.\n\nAlso keep the clock settings and other GPU load stable, or runs will not be comparable.",
          question: {
            type: "mcq",
            prompt: "Why discard or separate the first GPU run when benchmarking?",
            options: ["It includes one-time initialization cost", "It always crashes", "It uses a different algorithm", "It measures the CPU only"],
            answer: "It includes one-time initialization cost",
            explanation: "The first launch pays startup costs that later runs do not, so it overstates steady-state time.",
          },
        },
        {
          teach:
            "A frequent trap: profiling changes behaviour. Heavy profiling modes slow the program and can distort timing, and adding `cudaDeviceSynchronize()` calls everywhere to time things removes the overlap you may be relying on.\n\nUse light profiling to find the hotspot, then use focused tools on that spot. Confirm any win with an **unprofiled** timing run, since that is what users experience.",
          question: {
            type: "truefalse",
            prompt: "A speedup seen only under a heavy profiler is enough proof that the unprofiled program is faster.",
            answer: "false",
            explanation: "Profilers add overhead and can change scheduling. Always confirm with a normal, unprofiled measurement.",
          },
        },
        {
          teach:
            "Turn a profile into action with a loop: find the biggest block of time (top kernel, big copy, or idle gap), form a hypothesis (uncoalesced reads, too many small launches), change one thing, re-measure.\n\nStop when the remaining gains are small. If the top kernel takes 5% of total time, even making it infinitely fast only saves 5%: that is Amdahl's law again.",
          question: {
            type: "mcq",
            prompt: "A kernel is 5% of total runtime. What is the most you can save by optimizing it?",
            options: ["5% of total time", "50% of total time", "Everything", "It depends only on the GPU model"],
            answer: "5% of total time",
            explanation: "Even if the kernel took zero time, the other 95% remains. Focus on the largest contributors.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-memory-bandwidth",
    levels: [
      [
        {
          teach:
            "**Memory bandwidth** is how much data a memory can deliver per second, for example in gigabytes per second (GB/s). A GPU can have a very high bandwidth, but your kernel can still be limited by it: if it asks for more data per second than memory supplies, the cores wait.\n\nIt works like a pipe: a wide pipe moves more water per second, but no faster than its width.",
          question: {
            type: "mcq",
            prompt: "What does memory bandwidth measure?",
            options: ["Data delivered per second", "The size of memory", "The time of one access", "The number of cores"],
            answer: "Data delivered per second",
            explanation: "Bandwidth is a rate (bytes per second). Capacity is how much fits, and latency is the time for one access.",
          },
        },
        {
          teach:
            "**FLOPs** are floating-point operations, like one add or one multiply. **FLOP/s** is how many the hardware can do per second, its **peak compute**. A GPU has two key limits: peak compute (FLOP/s) and peak memory bandwidth (bytes/s).\n\nA kernel is slow if it hits either limit. To know which, you compare how much math it does to how much data it moves.",
          question: {
            type: "mcq",
            prompt: "Which two hardware limits decide a kernel's speed ceiling?",
            options: ["Peak FLOP/s and memory bandwidth", "Clock name and GPU price", "Block size and grid size", "Cache name and bus color"],
            answer: "Peak FLOP/s and memory bandwidth",
            explanation: "Either the arithmetic units or the memory system can be the limit. Launch sizes are software choices, not hardware ceilings.",
          },
        },
        {
          teach:
            "**Arithmetic intensity** is the number of FLOPs a kernel does per byte it moves to or from memory: `FLOPs / bytes`.\n\nExample: `c[i] = a[i] + b[i]` on floats does 1 FLOP, and moves 12 bytes (read 4, read 4, write 4). Intensity is `1 / 12`, about 0.08. That is very low: this kernel does almost no math for the data it moves.",
          question: {
            type: "output",
            prompt: "What is the arithmetic intensity of `y[i] = x[i] * 2.0f` on float arrays, counting 1 FLOP and the bytes read and written?",
            code: "y[i] = x[i] * 2.0f;",
            options: ["1/8 FLOP per byte", "1 FLOP per byte", "8 FLOP per byte", "1/4 FLOP per byte"],
            answer: "1/8 FLOP per byte",
            explanation: "1 FLOP over 8 bytes (4 read, 4 written) is 1/8. Counting only one of the transfers would give the wrong answer of 1/4.",
          },
        },
        {
          teach:
            "Low intensity means **memory-bound**: the kernel waits for data, so memory bandwidth sets its speed and making the math faster does nothing. High intensity means **compute-bound**: arithmetic units are the limit.\n\nMost simple kernels (copy, add, scale) are memory-bound. Large matrix multiplies, which reuse each loaded value many times, can be compute-bound.",
          question: {
            type: "truefalse",
            prompt: "An element-wise add of two big arrays is typically memory-bound.",
            answer: "true",
            explanation: "It does about one FLOP per twelve bytes, so the cores spend most of the time waiting on memory.",
          },
        },
      ],
      [
        {
          teach:
            "The **roofline model** is a chart: x-axis is arithmetic intensity (FLOP/byte), y-axis is performance (FLOP/s). It draws two limits: a slanted line from memory bandwidth, and a flat line at peak compute. Together they look like a roof.\n\nPerformance is at most `min(peak_compute, bandwidth * intensity)`. Left of the corner, bandwidth limits you. Right of it, compute does.",
          question: {
            type: "mcq",
            prompt: "In the roofline model, a kernel on the slanted part of the roof is:",
            options: ["Memory-bound", "Compute-bound", "Idle", "Limited by launch overhead"],
            answer: "Memory-bound",
            explanation: "The slanted segment is where bandwidth times intensity is below peak compute, so memory is the limit. The flat segment is compute-bound.",
          },
        },
        {
          teach:
            "A worked example: a GPU with 1000 GB/s bandwidth and 20 TFLOP/s peak compute (20,000 GFLOP/s). A kernel with intensity 0.5 FLOP/byte can reach at most `1000 * 0.5 = 500 GFLOP/s`, far under 20,000. Memory-bound.\n\nThe **ridge point** where the two limits meet is `peak compute / bandwidth = 20,000 / 1000 = 20` FLOP/byte. Above that intensity you become compute-bound.",
          question: {
            type: "fill",
            prompt: "With 500 GB/s bandwidth and 10,000 GFLOP/s peak, what is the ridge point in FLOP/byte?",
            answer: "20|20 FLOP/byte",
            explanation: "Ridge point is peak compute divided by bandwidth: 10,000 / 500 = 20. Below 20 you are memory-bound.",
          },
        },
        {
          teach:
            "To raise performance of a memory-bound kernel you must either **move fewer bytes** or **do more work per byte**. Ideas: **fuse** two kernels so the intermediate result stays in registers instead of going to memory and back, use smaller types (FP16 instead of FP32), and reuse data through shared memory.\n\nThese all move the kernel to the right on the roofline.",
          question: {
            type: "mcq",
            prompt: "Two kernels run back to back, the second reading the first's output. How does fusing them help a memory-bound case?",
            options: ["The intermediate data is never written to and read from memory", "It lowers peak compute", "It adds more bandwidth", "It increases the number of FLOPs required"],
            answer: "The intermediate data is never written to and read from memory",
            explanation: "Fusion removes a full round trip through memory, cutting bytes moved. It does not change the hardware limits.",
          },
        },
        {
          teach:
            "You can estimate achieved bandwidth yourself: `bytes moved / time`. If a kernel moves 2 GB in 4 ms, that is `2 / 0.004 = 500 GB/s`. Compare that number with the GPU's rated peak. Reaching a large fraction of peak (often well above half) means the kernel is using memory well.\n\nA very low fraction suggests problems like uncoalesced access.",
          question: {
            type: "output",
            prompt: "A kernel moves 6 GB in 10 ms. What is the achieved bandwidth?",
            code: "bandwidth = bytes / time",
            options: ["600 GB/s", "60 GB/s", "6000 GB/s", "0.6 GB/s"],
            answer: "600 GB/s",
            explanation: "6 GB / 0.010 s = 600 GB/s. Forgetting to convert 10 ms to 0.010 s is the common slip.",
          },
        },
      ],
      [
        {
          teach:
            "The simple roofline uses **peak** numbers, which real kernels rarely hit. There can be extra, lower ceilings: for instance, without special matrix units or vector instructions, the compute ceiling is lower. Real results sit under the roof.\n\nUse the model as a guide to the bottleneck type and to estimate headroom, not as a prediction of exact speed.",
          question: {
            type: "truefalse",
            prompt: "The roofline gives the exact runtime a kernel will achieve.",
            answer: "false",
            explanation: "It gives an upper bound from peak numbers. Real kernels fall below it for reasons like access patterns and divergence.",
          },
        },
        {
          teach:
            "Data **reuse** is what raises intensity. Compare naive and tiled matrix multiply. Naively, each of the N cubed multiply-adds may read from global memory. With tiling in shared memory, each loaded value is reused across a tile, so global traffic drops by roughly the tile width and intensity rises by that factor.\n\nThis is why a well-tiled matrix multiply can become compute-bound while a naive one is memory-bound.",
          question: {
            type: "mcq",
            prompt: "Why does tiling raise a kernel's arithmetic intensity?",
            options: ["Each loaded value is reused for more FLOPs", "It reduces the number of FLOPs", "It raises peak bandwidth", "It makes memory slower but larger"],
            answer: "Each loaded value is reused for more FLOPs",
            explanation: "Same math, fewer global bytes, so FLOPs per byte goes up. Bandwidth of the hardware is unchanged.",
          },
        },
        {
          teach:
            "Not every low-intensity kernel is hopeless. If a kernel is memory-bound, the target is to reach **close to peak bandwidth**, not peak FLOP/s. A copy kernel reaching 90% of rated bandwidth is already excellent.\n\nSo judge a kernel against the ceiling that applies to it. Reporting a memory-bound kernel as 2% of peak FLOP/s is correct but misleading.",
          question: {
            type: "mcq",
            prompt: "A memory-bound kernel reaches 90% of peak bandwidth but 2% of peak FLOP/s. How good is it?",
            options: ["Very good for its limiting resource", "Poor, since FLOP/s is low", "Broken", "Impossible"],
            answer: "Very good for its limiting resource",
            explanation: "The relevant ceiling is bandwidth, and it is nearly saturated. Low FLOP/s is expected at low intensity.",
          },
        },
        {
          teach:
            "Intensity also depends on **which memory level** you count. Global traffic uses DRAM bandwidth, but on-chip caches and shared memory have far higher bandwidth. A kernel that looks memory-bound against DRAM can be fine once reuse happens on chip.\n\nWhen analyzing, state which level your bytes refer to, and use profiler counters of actual traffic rather than counting from the source alone.",
          question: {
            type: "mcq",
            prompt: "Why prefer profiler counters over source-level byte counts for intensity?",
            options: ["They show actual memory traffic, including cache effects", "They are always smaller", "Source code has no bytes", "They ignore global memory"],
            answer: "They show actual memory traffic, including cache effects",
            explanation: "Caches and coalescing change real traffic, which the source cannot show. Counters measure what really moved.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-model-inference",
    levels: [
      [
        {
          teach:
            "A **neural network** is a function built from many layers of simple math. It has **weights**: numbers learned during **training**. **Inference** means using the trained model to produce an answer for new input, with the weights fixed. Training changes the weights. Inference only reads them.\n\nExample: you give a trained image model a photo, and it returns \"cat\" with a score.",
          question: {
            type: "mcq",
            prompt: "What happens to the weights during inference?",
            options: ["They stay fixed and are only read", "They are updated on every input", "They are deleted afterwards", "They are recomputed from scratch"],
            answer: "They stay fixed and are only read",
            explanation: "Updating weights is training. Inference runs the already-trained model forward to get a result.",
          },
        },
        {
          teach:
            "The **forward pass** is one run of the model from input to output. Data is stored in **tensors**: arrays with any number of dimensions. A photo might be a tensor of shape `[3, 224, 224]` (3 colour channels, 224 by 224 pixels).\n\nEach layer takes tensors in, applies math, and passes tensors to the next layer until the final output comes out.",
          question: {
            type: "mcq",
            prompt: "What is a tensor?",
            options: ["A multi-dimensional array of numbers", "A single integer", "A type of GPU core", "A training algorithm"],
            answer: "A multi-dimensional array of numbers",
            explanation: "Tensors generalize vectors and matrices to any number of dimensions. They carry both inputs and intermediate results.",
          },
        },
        {
          teach:
            "Each layer is made of **operators** (ops): basic building blocks such as matrix multiply, add, and the ReLU activation, which turns negative numbers into 0. A model is a graph of these ops.\n\nMost of the time in many models goes into a few heavy ops, especially matrix multiplies and convolutions. These are exactly the data-parallel work a GPU is good at.",
          question: {
            type: "truefalse",
            prompt: "Inference on a model is largely built from operators like matrix multiply that suit a GPU.",
            answer: "true",
            explanation: "Matrix multiplies and convolutions apply the same math over lots of data, which fits GPU parallelism well.",
          },
        },
        {
          teach:
            "**Batching** means feeding several inputs at once as one bigger tensor, for example 8 images as shape `[8, 3, 224, 224]`. The weights are loaded once and reused for all 8, and the GPU has more parallel work to chew on, so total throughput rises.\n\nThe catch: the first input now waits for the others to be collected, which can add delay.",
          question: {
            type: "mcq",
            prompt: "What is the main benefit of batching inputs on a GPU?",
            options: ["Higher throughput by reusing weights across inputs", "Each single input finishes sooner", "The model gets more accurate", "Weights shrink in size"],
            answer: "Higher throughput by reusing weights across inputs",
            explanation: "Batching shares the cost of loading weights and keeps the GPU busy. It does not make one request faster and may delay it.",
          },
        },
      ],
      [
        {
          teach:
            "To run a model you load it into a **runtime**: software that executes the graph efficiently on your hardware. Examples: PyTorch (eager, with Python), ONNX Runtime, and NVIDIA TensorRT. A framework is convenient for research. A dedicated runtime is usually tuned for faster, leaner deployment.\n\nThe model definition is the same idea, but each runtime runs it differently.",
          question: {
            type: "mcq",
            prompt: "Why deploy with a dedicated inference runtime instead of the training framework?",
            options: ["It is tuned for fast, lean execution", "It changes the weights", "It is required by the GPU", "It makes the model deeper"],
            answer: "It is tuned for fast, lean execution",
            explanation: "Runtimes optimize the graph for inference only, with no training machinery. They do not alter what the model computes.",
          },
        },
        {
          teach:
            "In PyTorch, inference needs two habits:\n\n```python\nmodel.eval()\nwith torch.no_grad():\n    out = model(x)\n```\n\n`model.eval()` switches layers like dropout and batch norm to their inference behaviour. `torch.no_grad()` skips recording information needed for training, saving memory and time. Forgetting either gives wrong or slower results.",
          question: {
            type: "mcq",
            prompt: "What does `torch.no_grad()` do during inference?",
            options: ["Skips gradient tracking to save memory and time", "Turns off the GPU", "Freezes the input", "Converts the model to INT8"],
            answer: "Skips gradient tracking to save memory and time",
            explanation: "Gradients are only needed for training. Disabling them reduces memory use and work, and does not change the numeric precision.",
          },
        },
        {
          teach:
            "Input data needs **preprocessing** to match what the model was trained on: resize, convert to float, and normalize with the same mean and standard deviation as in training. **Postprocessing** turns raw output scores into answers, such as picking the class with the highest score.\n\nSkipping or changing preprocessing is a classic reason a working model gives poor results.",
          question: {
            type: "truefalse",
            prompt: "If you normalize inputs differently at inference than during training, accuracy can drop even though the code runs.",
            answer: "true",
            explanation: "The model learned on one input distribution. A mismatch will run without errors but give worse predictions.",
          },
        },
        {
          teach:
            "Data type and device matter. Weights and inputs must be on the same device (CPU or GPU), and have compatible types.\n\n```python\nmodel = model.to(\"cuda\")\nx = x.to(\"cuda\")\nout = model(x)\n```\n\nIf the model is on the GPU and the input is still on the CPU, PyTorch raises an error. Copying data between devices also costs time, so keep tensors on the GPU between steps when possible.",
          question: {
            type: "mcq",
            prompt: "The model is on the GPU and the input tensor is on the CPU. What happens?",
            options: ["An error about mismatched devices", "It runs and is faster", "The input moves automatically for free", "The weights move back to the CPU"],
            answer: "An error about mismatched devices",
            explanation: "Frameworks do not silently move data between devices in a forward call. You must move the input yourself.",
          },
        },
      ],
      [
        {
          teach:
            "Models differ in what limits them. Large language models generate text one **token** at a time, and each new token needs the whole model's weights read from memory, so generation is often **memory-bandwidth-bound**. Image models with big convolutions are often more compute-bound.\n\nKnowing which regime you are in tells you which optimizations will matter.",
          question: {
            type: "mcq",
            prompt: "Why is one-token-at-a-time text generation often memory-bound?",
            options: ["Weights are read from memory for little math per token", "Tokens need huge convolutions", "The CPU does the math", "Batches are always huge"],
            answer: "Weights are read from memory for little math per token",
            explanation: "At small batch sizes each token does little arithmetic per byte of weights loaded, so memory bandwidth is the limit.",
          },
        },
        {
          teach:
            "**Dynamic shapes**: inputs may vary in size (different image sizes, text lengths, batch sizes). Runtimes can be faster when shapes are fixed, since they can plan memory and pick kernels ahead of time. Variable shapes may need extra setup or cause slow first runs for each new shape.\n\nA common approach is to pad or bucket inputs into a few fixed sizes.",
          question: {
            type: "mcq",
            prompt: "Why do some runtimes prefer fixed input shapes?",
            options: ["They can plan memory and kernels ahead of time", "Fixed shapes make weights larger", "Variable shapes are illegal in all models", "It removes the need for a GPU"],
            answer: "They can plan memory and kernels ahead of time",
            explanation: "Known shapes allow ahead-of-time planning and tuning. Dynamic shapes are supported but may cost extra work.",
          },
        },
        {
          teach:
            "**Warm-up and state**: the first call often includes one-time costs like loading kernels and allocating memory, so it is much slower. In production, run a few dummy inputs at startup so real users do not pay for it.\n\nAlso beware **non-determinism**: some GPU ops can give slightly different results between runs, so test outputs with a tolerance, not exact equality.",
          question: {
            type: "truefalse",
            prompt: "Comparing floating-point model outputs from two runs with exact equality is always a reliable test.",
            answer: "false",
            explanation: "Small floating-point differences between runs or backends are normal. Compare within a tolerance instead.",
          },
        },
        {
          teach:
            "Correctness checks when changing runtimes or precision: run the same inputs through the reference model and the new one, then compare outputs numerically and compare final task accuracy on a validation set.\n\nA model that produces plausible-looking output can still have lost accuracy after a conversion. Never trust a speedup until you have checked the accuracy did not move more than you can accept.",
          question: {
            type: "mcq",
            prompt: "After converting a model to a faster runtime, what should you verify besides speed?",
            options: ["Outputs and accuracy match the reference closely", "That the file is smaller", "That the GPU is hot", "That training loss rose"],
            answer: "Outputs and accuracy match the reference closely",
            explanation: "A faster model that gives wrong answers is useless. Comparing against the reference catches silent conversion errors.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-onnx",
    levels: [
      [
        {
          teach:
            "Different frameworks save models in different private formats, which makes moving a model between tools painful. **ONNX** (Open Neural Network Exchange) is a common, open file format for models. An `.onnx` file stores the model's **graph** (the ops and how they connect) and its weights.\n\nTrain in one framework, export to ONNX, and run it in another tool.",
          question: {
            type: "mcq",
            prompt: "What problem does ONNX mainly solve?",
            options: ["A shared format for moving models between tools", "Training models faster", "Adding GPU cores", "Compressing images"],
            answer: "A shared format for moving models between tools",
            explanation: "ONNX is an exchange format. It does not train anything by itself.",
          },
        },
        {
          teach:
            "An ONNX file is a **computation graph**: nodes are operators (like `Conv`, `Relu`, `MatMul`) and edges are tensors flowing between them. Each ONNX operator has a defined meaning, so any tool that supports it computes the same thing.\n\nThe graph also lists **inputs** and **outputs** with names and shapes, which is how you know what to feed it.",
          question: {
            type: "mcq",
            prompt: "In an ONNX graph, what do the nodes represent?",
            options: ["Operators such as Conv or MatMul", "Training epochs", "GPU devices", "Python files"],
            answer: "Operators such as Conv or MatMul",
            explanation: "Nodes are ops. The edges between them carry tensors from one op to the next.",
          },
        },
        {
          teach:
            "To run an ONNX file you use **ONNX Runtime**, an engine that loads the graph and executes it, on CPU or on other hardware through plug-ins called **execution providers**.\n\n```python\nimport onnxruntime as ort\ns = ort.InferenceSession(\"model.onnx\")\n```\n\nThe session holds the loaded model, ready to run on inputs.",
          question: {
            type: "fill",
            prompt: "What is the name of the engine that runs ONNX models?",
            answer: "ONNX Runtime|onnxruntime|ort",
            explanation: "ONNX Runtime loads an .onnx graph and executes it. ONNX itself is just the file format.",
          },
        },
        {
          teach:
            "An ONNX model is a file, so it is portable but also **frozen**: the weights and graph are fixed at export time. To change the model you re-export from the original framework.\n\nBecause the file does not need the original Python training code, you can run it from C++, C#, or other languages, which is useful on devices where Python is not available.",
          question: {
            type: "truefalse",
            prompt: "An ONNX model can be run without the original Python training code.",
            answer: "true",
            explanation: "The file contains the graph and weights, so a runtime can execute it directly, including from C++.",
          },
        },
      ],
      [
        {
          teach:
            "Export from PyTorch with `torch.onnx.export`. You pass the model, an example input, and a file name. The example input lets PyTorch **trace** the model and record the ops.\n\n```python\nmodel.eval()\nx = torch.randn(1, 3, 224, 224)\ntorch.onnx.export(model, x, \"model.onnx\",\n                  input_names=[\"image\"],\n                  output_names=[\"scores\"])\n```\n\nCall `model.eval()` first so inference behaviour is exported.",
          question: {
            type: "mcq",
            prompt: "Why does `torch.onnx.export` need an example input?",
            options: ["To trace the model and record its ops", "To train the model", "To pick the GPU", "To set the file name"],
            answer: "To trace the model and record its ops",
            explanation: "The export runs the model once on the example to capture the graph. It does not train or choose hardware.",
          },
        },
        {
          teach:
            "By default an exported model fixes the shape of the example, so batch size 1 stays 1. To allow a variable batch size, mark that dimension as **dynamic**.\n\n```python\ndynamic_axes={\"image\": {0: \"batch\"},\n              \"scores\": {0: \"batch\"}}\n```\n\nPass this as `dynamic_axes=` to the export call. Dimension 0 now accepts any batch size.",
          question: {
            type: "mcq",
            prompt: "Which export setting lets the model accept different batch sizes?",
            options: ["dynamic_axes", "input_names", "eval()", "output_names"],
            answer: "dynamic_axes",
            explanation: "Names only label tensors. `dynamic_axes` marks which dimensions may vary at runtime.",
          },
        },
        {
          teach:
            "Run the exported model with ONNX Runtime by passing a dictionary from input names to NumPy arrays.\n\n```python\nimport numpy as np\ns = ort.InferenceSession(\"model.onnx\")\nx = np.random.rand(1, 3, 224, 224).astype(np.float32)\nout = s.run(None, {\"image\": x})\n```\n\n`None` means return all outputs. The dtype must match the model's input type: a float64 array where float32 is expected raises an error.",
          question: {
            type: "mcq",
            prompt: "The model expects float32 input and you pass a float64 array. What is likely?",
            options: ["An error about the wrong input type", "It silently converts and works", "It runs on the GPU automatically", "The output is all zeros"],
            answer: "An error about the wrong input type",
            explanation: "ONNX Runtime checks input types and rejects a mismatch. Use `.astype(np.float32)`.",
          },
        },
        {
          teach:
            "To inspect a model, the `onnx` Python package loads and checks it.\n\n```python\nimport onnx\nm = onnx.load(\"model.onnx\")\nonnx.checker.check_model(m)\nprint([i.name for i in m.graph.input])\n```\n\n`check_model` validates the structure. Viewer tools such as Netron display the graph visually, which is the easiest way to see what the exporter actually produced.",
          question: {
            type: "truefalse",
            prompt: "`onnx.checker.check_model` validates the structure of a loaded ONNX model.",
            answer: "true",
            explanation: "It checks that the graph is well formed. It does not check accuracy.",
          },
        },
      ],
      [
        {
          teach:
            "Export can fail or change behaviour. Tracing records only the path the example input took, so Python `if` statements that depend on data get **baked in** as if one branch always happened. A model with data-dependent control flow may export silently with the wrong logic.\n\nAlways test: run the original and the ONNX model on several inputs, including ones that would take other branches.",
          question: {
            type: "mcq",
            prompt: "Why can tracing a model with data-dependent `if` statements go wrong?",
            options: ["Only the branch taken by the example is recorded", "Tracing deletes all weights", "ONNX has no operators", "The GPU rejects branches"],
            answer: "Only the branch taken by the example is recorded",
            explanation: "A trace follows one concrete run, so other branches are missing from the graph. Testing on varied inputs catches this.",
          },
        },
        {
          teach:
            "**Opset versions**: ONNX operators are versioned by an **opset** number, and newer ops need a newer opset. The exporter takes `opset_version=`. If your runtime supports an older opset than the file uses, loading fails with an error about an unsupported or unknown op.\n\nSo pin the opset to what your target runtime supports, and test loading on the target, not just on your laptop.",
          question: {
            type: "mcq",
            prompt: "A model loads on your laptop but fails on the target device with an unsupported op error. Likely cause?",
            options: ["Target runtime does not support the file's opset or op", "The GPU has too little memory", "The weights are too accurate", "The file has no graph"],
            answer: "Target runtime does not support the file's opset or op",
            explanation: "Runtime versions support different opsets. A newer-opset file can fail on an older runtime.",
          },
        },
        {
          teach:
            "ONNX Runtime picks hardware through **execution providers**, listed in priority order. If a provider cannot run an op, ONNX Runtime falls back to the next one, usually the CPU.\n\n```python\nort.InferenceSession(\"m.onnx\",\n  providers=[\"CUDAExecutionProvider\",\n             \"CPUExecutionProvider\"])\n```\n\nFallbacks can silently move part of the graph to the CPU and add copies, so check which provider each part actually used.",
          question: {
            type: "truefalse",
            prompt: "If the GPU provider cannot run some op, ONNX Runtime may run it on the CPU, which can slow the model.",
            answer: "true",
            explanation: "Unsupported ops fall back to the next provider, and moving data between devices adds cost.",
          },
        },
        {
          teach:
            "ONNX Runtime can **optimize the graph** when loading: it fuses ops, removes redundant nodes, and folds constants. This is controlled by session options.\n\nWhen results differ from the original, compare layer outputs: export intermediate tensors as extra outputs and find the first node where the two diverge. That bisects a conversion bug much faster than staring at the final output.",
          question: {
            type: "mcq",
            prompt: "Original and ONNX outputs differ. What is an effective debugging step?",
            options: ["Compare intermediate outputs to find where they first diverge", "Retrain the model", "Increase the batch size", "Rename the output"],
            answer: "Compare intermediate outputs to find where they first diverge",
            explanation: "Finding the first diverging node localizes the bug. Retraining or renaming does not address a conversion error.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-tensorrt",
    levels: [
      [
        {
          teach:
            "**TensorRT** is NVIDIA's inference optimizer and runtime for its GPUs. You give it a trained model (commonly as ONNX) and it produces a faster version tuned for your exact GPU. It is for inference only, not training.\n\nThe idea: spend effort once, ahead of time, to make every later run faster.",
          question: {
            type: "mcq",
            prompt: "What is TensorRT used for?",
            options: ["Optimizing trained models for fast inference on NVIDIA GPUs", "Training models from scratch", "Writing CUDA kernels by hand", "Storing datasets"],
            answer: "Optimizing trained models for fast inference on NVIDIA GPUs",
            explanation: "TensorRT takes an existing model and optimizes it. Training and data storage are done elsewhere.",
          },
        },
        {
          teach:
            "The optimized result is called an **engine**: a serialized file containing a plan tuned for one specific GPU and TensorRT version. Building an engine can take seconds to minutes. Running it is then very fast.\n\nBecause the engine is tuned to the hardware, an engine built on one GPU model generally should not be assumed to work on a different one.",
          question: {
            type: "truefalse",
            prompt: "A TensorRT engine built on one GPU model is generally safe to assume works on any other GPU.",
            answer: "false",
            explanation: "Engines are tuned to the specific GPU architecture and TensorRT version, so you normally rebuild per target.",
          },
        },
        {
          teach:
            "One big trick is **layer fusion**. Running a convolution, then adding a bias, then ReLU as three separate GPU operations means writing results to memory and reading them back twice. TensorRT can merge them into one kernel that does all three while the data stays on-chip.\n\nFewer launches and less memory traffic means faster inference with the same math.",
          question: {
            type: "mcq",
            prompt: "What does fusing conv, bias and ReLU into one kernel save?",
            options: ["Memory round trips and kernel launches", "The model weights", "The need for a GPU", "Input preprocessing"],
            answer: "Memory round trips and kernel launches",
            explanation: "The intermediate results stay on-chip instead of going out to memory and back, and there are fewer launches.",
          },
        },
        {
          teach:
            "Another trick is lower **precision**. Models are normally computed with 32-bit floats (FP32). TensorRT can use 16-bit floats (FP16) or 8-bit integers (INT8), which are smaller and faster on supported GPUs. Smaller numbers mean less memory traffic and faster math, at some risk of lower accuracy, so you check results.",
          question: {
            type: "mcq",
            prompt: "Why can FP16 inference be faster than FP32?",
            options: ["Smaller values mean less memory traffic and faster math", "It uses more weights", "It adds more layers", "It disables the GPU"],
            answer: "Smaller values mean less memory traffic and faster math",
            explanation: "Half-size numbers move through memory twice as fast and many GPUs compute them faster. The cost is reduced numeric precision.",
          },
        },
      ],
      [
        {
          teach:
            "The simplest way to build an engine is the `trtexec` command line tool that ships with TensorRT.\n\n```\ntrtexec --onnx=model.onnx --saveEngine=model.plan\n```\n\nIt parses the ONNX file, optimizes it, builds the engine, saves it, and prints timing information. It is a quick way to test whether a model converts and how fast it runs, before writing any code.",
          question: {
            type: "fill",
            prompt: "Which command line tool ships with TensorRT to build and benchmark engines?",
            answer: "trtexec",
            explanation: "`trtexec` builds an engine from ONNX and reports timing, making it the standard first test.",
          },
        },
        {
          teach:
            "To enable lower precision with `trtexec`, add flags:\n\n```\ntrtexec --onnx=model.onnx --fp16\ntrtexec --onnx=model.onnx --int8\n```\n\n`--fp16` allows half precision. `--int8` allows 8-bit, which normally needs **calibration** data or a model prepared for it, covered in the quantization unit. TensorRT chooses per layer what is fastest among the allowed precisions.",
          question: {
            type: "mcq",
            prompt: "What does `--fp16` do?",
            options: ["Allows TensorRT to use half precision", "Forces every layer to INT8", "Doubles the batch size", "Reduces the model to 16 layers"],
            answer: "Allows TensorRT to use half precision",
            explanation: "It permits FP16, and TensorRT picks per layer what is fastest. It does not change the layer count or batch.",
          },
        },
        {
          teach:
            "At runtime you **deserialize** the saved engine and create an **execution context** to run it. The engine is the shared, read-only optimized model. Each context holds the per-run state, so you can use one context per thread or stream.\n\nYou also allocate GPU buffers for inputs and outputs, copy input in, run, and copy output out, like in plain CUDA.",
          question: {
            type: "mcq",
            prompt: "In TensorRT, what holds the per-run state for executing an engine?",
            options: ["The execution context", "The ONNX file", "The calibration set", "The engine file on disk"],
            answer: "The execution context",
            explanation: "The engine is the optimized model. Contexts created from it hold the state for each concurrent run.",
          },
        },
        {
          teach:
            "For variable input sizes, TensorRT uses **optimization profiles**: you give a minimum, an optimal and a maximum shape for each dynamic input. The engine is tuned for the optimal shape and works anywhere in the range.\n\nExample: batch minimum 1, optimal 8, maximum 32. Running a batch of 64 would be outside the profile and fail.",
          question: {
            type: "truefalse",
            prompt: "An engine built with a maximum batch of 32 can run a batch of 64.",
            answer: "false",
            explanation: "Inputs must lie within the profile's min and max. Larger shapes need an engine built with a bigger range.",
          },
        },
      ],
      [
        {
          teach:
            "Not every ONNX op is supported by TensorRT. Unsupported ops make the parse fail, and the fixes are: use a newer TensorRT version, rewrite that part of the model with supported ops, or write a **plugin** (custom layer).\n\nCheck the parser's error output to see which node failed. This is a common first hurdle with newer or unusual architectures.",
          question: {
            type: "mcq",
            prompt: "TensorRT fails to parse a model because of one unsupported op. Which is a valid fix?",
            options: ["Replace it with supported ops or add a plugin", "Increase the GPU clock", "Rename the op", "Lower the batch size to 1"],
            answer: "Replace it with supported ops or add a plugin",
            explanation: "The op has no implementation, so you must supply one or avoid it. Clock speed, names or batch size are unrelated.",
          },
        },
        {
          teach:
            "Engines are **tied to the environment**: TensorRT version, GPU architecture and often the driver stack. Upgrading TensorRT or moving to a different GPU can make a saved engine fail to load, or run non-optimally.\n\nProduction practice: keep the ONNX model as the source of truth, rebuild engines as part of deployment for each target, and version them together with the TensorRT version.",
          question: {
            type: "mcq",
            prompt: "What should be the source of truth you keep, rather than only the engine file?",
            options: ["The ONNX (or original) model", "Only the engine", "The build logs", "The GPU serial number"],
            answer: "The ONNX (or original) model",
            explanation: "Engines depend on version and hardware, so you rebuild them. The portable model lets you do that.",
          },
        },
        {
          teach:
            "Lower precision is not free. FP16 is usually safe. INT8 can hurt accuracy if calibration data is not representative. Some layers (like softmax or layers with big value ranges) are sensitive.\n\nAlways compare against the FP32 result on a real validation set. If accuracy drops, keep sensitive layers in higher precision (mixed precision) instead of dropping everything to INT8.",
          question: {
            type: "mcq",
            prompt: "INT8 accuracy dropped noticeably. What is a reasonable response?",
            options: ["Keep sensitive layers in higher precision", "Reduce the calibration data further", "Switch off validation", "Lower the batch size to 0"],
            answer: "Keep sensitive layers in higher precision",
            explanation: "Mixed precision protects fragile layers while keeping most of the speed. Less or unrepresentative calibration data tends to make things worse.",
          },
        },
        {
          teach:
            "Benchmarking: build time is not run time. `trtexec` reports latency and throughput statistics for the engine, usually after warm-up runs. Compare against the same model in ONNX Runtime or PyTorch **with the same batch and precision**.\n\nA speedup number is meaningless if the two setups use different batch sizes or precisions.",
          question: {
            type: "truefalse",
            prompt: "Comparing a TensorRT FP16 engine at batch 32 with PyTorch FP32 at batch 1 is a fair speed comparison.",
            answer: "false",
            explanation: "Batch size and precision both change speed, so the comparison must hold them equal to isolate the runtime's effect.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-quantization",
    levels: [
      [
        {
          teach:
            "Models store each weight as a number. A normal choice is a 32-bit float (FP32), taking 4 bytes. **Quantization** stores and computes with **fewer bits**, such as 16-bit floats (FP16, 2 bytes) or 8-bit integers (INT8, 1 byte).\n\nSmaller numbers mean a smaller model, less memory traffic, and often faster math. The price is some loss of precision.",
          question: {
            type: "mcq",
            prompt: "How many bytes does one INT8 weight take?",
            options: ["1", "2", "4", "8"],
            answer: "1",
            explanation: "8 bits is 1 byte. FP16 is 2 bytes and FP32 is 4 bytes.",
          },
        },
        {
          teach:
            "How do you fit decimals into an 8-bit integer? With a **scale**. INT8 can hold whole numbers from -128 to 127. If your real values range from about -1.0 to 1.0, you pick a scale so that 1.0 maps to about 127.\n\nExample: with scale `1/127`, the real value 0.5 is stored as the integer 64 (0.5 times 127, rounded). To use it, multiply back by the scale.",
          question: {
            type: "output",
            prompt: "Using a scale where 1.0 maps to 127, which integer stores 0.5 (rounded)?",
            code: "stored = round(0.5 * 127)",
            options: ["64", "50", "127", "5"],
            answer: "64",
            explanation: "0.5 times 127 is 63.5, which rounds to 64. Multiplying back (64 / 127) gives about 0.504, not exactly 0.5: that is the precision loss.",
          },
        },
        {
          teach:
            "Notice the tiny error: 0.5 came back as about 0.504. That is **quantization error**, from rounding to the nearest allowed value. With only 256 INT8 values, many different real numbers share one stored value.\n\nA well-trained model usually tolerates small errors in its weights, which is why quantization often works, but too much error hurts accuracy.",
          question: {
            type: "truefalse",
            prompt: "Quantization can introduce small rounding errors into weights and results.",
            answer: "true",
            explanation: "Fewer representable values means numbers are rounded, so recovered values are slightly off.",
          },
        },
        {
          teach:
            "Why do it? Three benefits. **Size**: INT8 weights are a quarter of FP32. **Memory bandwidth**: less data to move, which matters since many models are memory-bound. **Speed**: many GPUs and chips have fast hardware for FP16 and INT8 math.\n\nThe trade-off: some accuracy may be lost, so you always measure it.",
          question: {
            type: "mcq",
            prompt: "Which is a typical benefit of quantizing a model?",
            options: ["Smaller model and less memory traffic", "Higher training accuracy", "More layers", "Longer battery of tests"],
            answer: "Smaller model and less memory traffic",
            explanation: "Fewer bits per value shrink storage and data movement. It does not add layers or improve training.",
          },
        },
      ],
      [
        {
          teach:
            "**FP16** (half precision) is the easy first step. Its range and precision are lower than FP32 but usually enough for inference, and many GPUs run it much faster. In PyTorch you can convert with `model.half()` and send `x.half()` inputs, or let TensorRT or ONNX Runtime pick FP16.\n\nIt rarely needs extra data to work, which is why FP16 is often tried before INT8.",
          question: {
            type: "mcq",
            prompt: "Why is FP16 usually tried before INT8?",
            options: ["It rarely needs calibration and usually keeps accuracy", "It is always more accurate than FP32", "It uses 1 byte per value", "It needs retraining"],
            answer: "It rarely needs calibration and usually keeps accuracy",
            explanation: "FP16 is a simple change with small accuracy impact. It uses 2 bytes, not 1, and is not more accurate than FP32.",
          },
        },
        {
          teach:
            "INT8 needs to know the **range** of each tensor to choose scales. **Calibration** finds those ranges by running a few hundred representative inputs through the model and recording the typical min and max of each layer's values.\n\nThis is **post-training quantization (PTQ)**: you quantize an already trained model, with no retraining, using just a small calibration set.",
          question: {
            type: "mcq",
            prompt: "What is calibration used for in INT8 quantization?",
            options: ["Finding value ranges to set the scales", "Training new weights", "Adding layers", "Compressing the dataset"],
            answer: "Finding value ranges to set the scales",
            explanation: "Calibration measures activation ranges on sample data, which determine the scale of each tensor.",
          },
        },
        {
          teach:
            "Calibration data must be **representative**: drawn from the same kind of inputs the model sees in production. If you calibrate an image model on only night photos, the ranges will be wrong for daytime images, and accuracy will suffer there.\n\nA few hundred varied real samples is a common starting point. Never calibrate on random noise.",
          question: {
            type: "truefalse",
            prompt: "Calibrating on random noise instead of real inputs is a good way to get accurate INT8 ranges.",
            answer: "false",
            explanation: "Ranges are measured from the data you feed, so unrepresentative data gives wrong scales and poor accuracy.",
          },
        },
        {
          teach:
            "Two ways to get a quantized model. **Post-training quantization (PTQ)**: quick, no training, small accuracy loss usually. **Quantization-aware training (QAT)**: simulate quantization during training so the model learns to cope with the rounding. It costs more effort and needs training, but often recovers accuracy that PTQ loses.",
          question: {
            type: "mcq",
            prompt: "PTQ loses too much accuracy. What option can recover more?",
            options: ["Quantization-aware training", "Using fewer calibration samples", "Skipping validation", "Using FP64"],
            answer: "Quantization-aware training",
            explanation: "QAT trains with simulated rounding so the weights adapt. Less calibration data or no validation would not help.",
          },
        },
      ],
      [
        {
          teach:
            "**Outliers** are the main difficulty. If one activation value is far larger than the rest, the range is stretched so the scale becomes coarse, and all the normal small values get squeezed into just a few integers.\n\nFixes include clipping the range at a percentile (accepting that a few outliers are clipped), using a **per-channel** scale instead of one for the whole tensor, or keeping those layers in higher precision.",
          question: {
            type: "mcq",
            prompt: "Why do outliers hurt INT8 quantization?",
            options: ["They stretch the range, so normal values get coarse resolution", "They make weights negative", "They add layers", "They disable calibration"],
            answer: "They stretch the range, so normal values get coarse resolution",
            explanation: "A huge max forces a big scale, so most values round to a handful of integers and lose detail.",
          },
        },
        {
          teach:
            "**Per-tensor** quantization uses one scale for a whole tensor. **Per-channel** uses a separate scale for each output channel of a weight tensor. Per-channel follows each channel's own range better, so it usually keeps more accuracy for weights, at small extra cost.\n\nMany toolchains default to per-channel for weights and per-tensor for activations.",
          question: {
            type: "mcq",
            prompt: "What is an advantage of per-channel scales for weights?",
            options: ["Each channel's range is fitted more closely", "Fewer scales to store", "No calibration needed ever", "Weights become FP32"],
            answer: "Each channel's range is fitted more closely",
            explanation: "Channels differ in range, so separate scales waste less resolution. It stores more scales, not fewer.",
          },
        },
        {
          teach:
            "Not all layers should be quantized. The first and last layers, and layers like softmax or normalization, are often more sensitive. A **mixed-precision** model keeps those in FP16 or FP32 and quantizes the rest.\n\nFind sensitive layers by quantizing one layer at a time and measuring the accuracy change, then leave out the worst offenders.",
          question: {
            type: "truefalse",
            prompt: "Quantizing every layer to INT8 is always the best choice for accuracy and speed together.",
            answer: "false",
            explanation: "Sensitive layers can lose too much accuracy. Mixed precision protects them while keeping most of the gain.",
          },
        },
        {
          teach:
            "Always evaluate on the **real task metric**, not just output similarity. A model can match the FP32 output closely on average yet fail on rare but important cases.\n\nReport accuracy, the speedup, and the model size together, on a held-out set and on a slice of hard cases. A quantization result is only trusted when all three look acceptable for your use.",
          question: {
            type: "mcq",
            prompt: "What should you check before trusting a quantized model?",
            options: ["Task accuracy on held-out data, plus speed and size", "Only that the file loads", "Only that it is smaller", "Only the average output difference"],
            answer: "Task accuracy on held-out data, plus speed and size",
            explanation: "A loaded or smaller file proves nothing about quality. Average similarity can hide failures on rare cases.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-model-optimization",
    levels: [
      [
        {
          teach:
            "A trained model is often bigger and slower than you need. **Model optimization** means making it cheaper to run while keeping accuracy close. Cheaper can mean faster, smaller, or using less energy, which matters on devices with limited power and memory.\n\nThere are three common families of tricks: **pruning**, **distillation**, and **operator fusion**. This level introduces each idea.",
          question: {
            type: "mcq",
            prompt: "What is the goal of model optimization?",
            options: ["Cheaper to run with accuracy kept close", "Higher training loss", "More layers for the same task", "A larger file size"],
            answer: "Cheaper to run with accuracy kept close",
            explanation: "You trade a little effort (and sometimes a little accuracy) for speed, size or energy. Adding layers or size goes the wrong way.",
          },
        },
        {
          teach:
            "**Pruning** removes parts of the network that contribute little. Many weights in a trained model are very close to zero, and setting them to exactly zero, or removing them entirely, changes the output very little.\n\nThink of trimming a hedge: you cut the leaves that barely matter and the shape stays the same. After pruning, the model is usually fine-tuned briefly to recover accuracy.",
          question: {
            type: "mcq",
            prompt: "What does pruning remove?",
            options: ["Weights or units that contribute little", "The input data", "The output layer always", "The GPU drivers"],
            answer: "Weights or units that contribute little",
            explanation: "Small-magnitude weights barely affect the output, so removing them shrinks the model with little accuracy loss.",
          },
        },
        {
          teach:
            "**Distillation** trains a small **student** model to imitate a large **teacher** model. Instead of learning only from the correct labels, the student also learns from the teacher's output scores, which carry extra information (for example, that a photo looks a bit like a dog and a bit like a wolf).\n\nThe result is a small model that is often more accurate than if it were trained alone.",
          question: {
            type: "mcq",
            prompt: "In distillation, who imitates whom?",
            options: ["The small student imitates the large teacher", "The teacher imitates the student", "Both are deleted", "The data imitates the model"],
            answer: "The small student imitates the large teacher",
            explanation: "The big teacher's outputs guide the small student's training. The goal is a small model that keeps most of the teacher's skill.",
          },
        },
        {
          teach:
            "**Operator fusion** merges several small operations into one, so intermediate results are not written to memory and read back. For example, a convolution followed by a bias add and a ReLU can run as one kernel.\n\nUnlike pruning and distillation, fusion does not change the model's result at all. It only changes how the same math is executed.",
          question: {
            type: "truefalse",
            prompt: "Operator fusion changes what the model computes, so accuracy may drop.",
            answer: "false",
            explanation: "Fusion rearranges execution, not the math. The outputs stay the same apart from tiny floating-point differences.",
          },
        },
      ],
      [
        {
          teach:
            "Pruning comes in two styles. **Unstructured** pruning zeroes individual weights anywhere. The matrix keeps its shape but is full of zeros, so ordinary hardware often runs it at the same speed. **Structured** pruning removes whole rows, channels or attention heads, so the layers really become smaller and run faster on normal hardware.",
          question: {
            type: "mcq",
            prompt: "Which pruning style usually speeds up a model on ordinary GPUs?",
            options: ["Structured, removing whole channels", "Unstructured, zeroing scattered weights", "Neither can ever help", "Pruning the input images"],
            answer: "Structured, removing whole channels",
            explanation: "Smaller dense layers run faster directly. Scattered zeros still occupy a full dense matrix unless special sparse support exists.",
          },
        },
        {
          teach:
            "PyTorch includes pruning helpers in `torch.nn.utils.prune`.\n\n```python\nimport torch.nn.utils.prune as prune\nprune.l1_unstructured(layer, name=\"weight\",\n                      amount=0.3)\n```\n\nThis zeroes the 30% of weights with the smallest absolute value (L1 magnitude) in that layer. The usual workflow is prune, then fine-tune a bit, then measure accuracy.",
          question: {
            type: "output",
            prompt: "A layer has 1000 weights. How many does `amount=0.3` prune?",
            code: "prune.l1_unstructured(layer, \"weight\", amount=0.3)",
            options: ["300", "30", "700", "3"],
            answer: "300",
            explanation: "0.3 of 1000 is 300 weights, the smallest by magnitude. 700 would be the number that remain.",
          },
        },
        {
          teach:
            "A distillation loss usually mixes two terms: the normal loss against the true labels, and a term that makes the student's output probabilities match the teacher's. A **temperature** value softens both outputs so that small differences between classes are visible.\n\n```python\nloss = a * ce(student, labels) + (1 - a) * kd(student, teacher)\n```\n\nThe weight `a` balances them. The teacher is frozen during this training.",
          question: {
            type: "truefalse",
            prompt: "During distillation the teacher model is usually kept fixed while the student trains.",
            answer: "true",
            explanation: "The teacher provides targets only. Only the student's weights are updated.",
          },
        },
        {
          teach:
            "Fusion is usually done for you by a compiler or runtime. TensorRT and ONNX Runtime fuse common patterns automatically, and PyTorch has `torch.compile` which can fuse operations.\n\nYour job is mostly to avoid blocking fusion: unusual ops or custom code in the middle of a chain can stop a runtime from merging the pieces around it.",
          question: {
            type: "mcq",
            prompt: "Who typically performs operator fusion?",
            options: ["The compiler or inference runtime", "The training dataset", "The user, by hand, every time", "The operating system"],
            answer: "The compiler or inference runtime",
            explanation: "Runtimes like TensorRT detect fusible patterns on their own. You mainly keep the graph friendly to them.",
          },
        },
      ],
      [
        {
          teach:
            "Optimizations stack, but they interact. Quantization plus pruning plus distillation can each cost accuracy, and the losses may add up. The sensible order is to apply one at a time and measure, then combine.\n\nA good habit: set an accuracy budget first (for example, lose at most 1 percentage point) and stop optimizing when you run out of budget or hit the speed target.",
          question: {
            type: "mcq",
            prompt: "Why apply optimizations one at a time and measure?",
            options: ["Accuracy losses can add up and you need to find the cause", "Order never matters", "Each one always improves accuracy", "It is required by the file format"],
            answer: "Accuracy losses can add up and you need to find the cause",
            explanation: "Combining everything at once hides which step hurt. Measuring after each lets you back out the culprit.",
          },
        },
        {
          teach:
            "Sparsity is not automatically faster. A model that is 50% zeros in scattered positions often runs at the **same speed** on a regular GPU because the hardware still does the full dense math. Speedups need support: structured patterns, or special sparse hardware paths.\n\nSo report both the sparsity and the measured latency. Zeros alone are not a win.",
          question: {
            type: "truefalse",
            prompt: "A model with 50% scattered zero weights always runs about twice as fast on any GPU.",
            answer: "false",
            explanation: "Dense kernels still process the zeros. Real speedups need structured removal or hardware and libraries that exploit sparsity.",
          },
        },
        {
          teach:
            "Distillation has limits. The student has less capacity, so it cannot hold everything the teacher knows. It tends to match the teacher on common cases and lose on rare ones. The training data also matters: a student trained on data unlike production will not inherit the teacher's behaviour there.\n\nEvaluate the student on hard and rare slices, not only the overall average.",
          question: {
            type: "mcq",
            prompt: "Where is a distilled student most likely to fall short of the teacher?",
            options: ["Rare, hard cases", "The most common cases", "File size", "Startup time"],
            answer: "Rare, hard cases",
            explanation: "Small capacity usually costs the long tail first. Overall averages can hide this, so check slices.",
          },
        },
        {
          teach:
            "Pick the technique by the bottleneck. Memory-bound and too large: quantization or structured pruning. Too slow because of many small ops: fusion or a better runtime. Need a much smaller architecture: distillation. Try the cheap, safe options (runtime, fusion, FP16) before the ones that need retraining.",
          question: {
            type: "mcq",
            prompt: "Which is usually the cheapest first step to speed up inference?",
            options: ["Use an optimized runtime with fusion and FP16", "Train a new architecture from scratch", "Distill with a new dataset", "Prune then retrain for a week"],
            answer: "Use an optimized runtime with fusion and FP16",
            explanation: "It needs no retraining and rarely hurts accuracy. The other options cost far more effort.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-inference-latency",
    levels: [
      [
        {
          teach:
            "**Latency** is the time from when a request arrives to when its answer is ready, for example 25 ms. **Throughput** is how many requests are finished per second. They are related but different: a system can finish many requests per second and still make each one wait a long time.\n\nUsers feel latency. Your bill and capacity depend on throughput.",
          question: {
            type: "mcq",
            prompt: "Which describes latency?",
            options: ["Time for one request to be answered", "Requests finished per second", "Model file size", "Number of GPUs"],
            answer: "Time for one request to be answered",
            explanation: "Latency is per request time. The count of requests per second is throughput.",
          },
        },
        {
          teach:
            "Latency varies from request to request, so one number is not enough. **p50** (the median) is the time that half of requests beat. **p99** is the time that 99% of requests beat, so only the slowest 1% are slower.\n\nIf p50 is 20 ms and p99 is 200 ms, most users are happy but 1 in 100 waits ten times longer.",
          question: {
            type: "mcq",
            prompt: "What does p99 = 200 ms mean?",
            options: ["99% of requests finish within 200 ms", "Requests always take 200 ms", "99 requests were counted", "1% of requests finish within 200 ms"],
            answer: "99% of requests finish within 200 ms",
            explanation: "p99 is a percentile: 99% of requests are at or under that time. The slowest 1% can be worse.",
          },
        },
        {
          teach:
            "Why not just report the average? Because averages hide the slow tail. Ten requests at 10 ms and one at 1000 ms average about 100 ms, which describes none of them. Percentiles show what a typical user and an unlucky user each experience.\n\nThat is why latency goals are usually written as percentiles, like \"p99 under 100 ms\".",
          question: {
            type: "truefalse",
            prompt: "The average latency is enough to describe the experience of the slowest users.",
            answer: "false",
            explanation: "A few very slow requests barely move the average but matter a lot to the users who hit them.",
          },
        },
        {
          teach:
            "Total latency for one request is the **sum of stages**: waiting in a queue, preprocessing, copying data to the GPU, running the model, copying results back, and postprocessing. The model run is often only one part.\n\nTo reduce latency you first find which stage is biggest, then fix that one.",
          question: {
            type: "mcq",
            prompt: "A request takes 80 ms, of which the model runs for 10 ms. Where should you look?",
            options: ["The other stages, such as queueing and copies", "Only the model", "The GPU clock only", "Nothing, it is fine"],
            answer: "The other stages, such as queueing and copies",
            explanation: "70 of the 80 ms is outside the model. Speeding up the model alone cannot fix that.",
          },
        },
      ],
      [
        {
          teach:
            "Batching trades latency for throughput. A larger batch makes the GPU more efficient, so more requests per second, but each request waits for the batch to fill and takes longer to compute.\n\nExample: batch 1 gives 5 ms per request, 200 requests/s. Batch 16 might take 20 ms per batch, giving 800 requests/s, but each request now sees 20 ms plus waiting time.",
          question: {
            type: "mcq",
            prompt: "How does increasing batch size usually affect latency and throughput?",
            options: ["Throughput rises, per-request latency rises", "Both fall", "Latency falls, throughput falls", "Neither changes"],
            answer: "Throughput rises, per-request latency rises",
            explanation: "The GPU works more efficiently, but each request waits for a bigger batch to fill and to compute.",
          },
        },
        {
          teach:
            "**Dynamic batching** is how servers handle this. The server collects requests for a short window (for example a few milliseconds) or until a maximum batch size is reached, whichever comes first, and runs them together.\n\nTwo knobs: max batch size and max wait time. A small wait cap keeps latency bounded when traffic is light.",
          question: {
            type: "mcq",
            prompt: "Why does dynamic batching use a maximum wait time?",
            options: ["So requests are not delayed waiting for a full batch", "To increase the batch size", "To slow the GPU", "To avoid using memory"],
            answer: "So requests are not delayed waiting for a full batch",
            explanation: "When traffic is light the batch may never fill, so the timeout makes the server run what it has.",
          },
        },
        {
          teach:
            "Measuring GPU timing correctly: kernels are asynchronous, so you must **synchronize** before stopping a timer, or use CUDA events. Also do **warm-up runs** first, then time many iterations and report percentiles.\n\n```python\ntorch.cuda.synchronize()\nt0 = time.perf_counter()\nout = model(x)\ntorch.cuda.synchronize()\nms = (time.perf_counter() - t0) * 1000\n```",
          question: {
            type: "mcq",
            prompt: "Why call `torch.cuda.synchronize()` before reading the end time?",
            options: ["GPU work is asynchronous and may not be finished yet", "It makes the model faster", "It clears the cache", "It converts to milliseconds"],
            answer: "GPU work is asynchronous and may not be finished yet",
            explanation: "Without it the timer stops when the launch returns, not when the GPU is done, giving a falsely small time.",
          },
        },
        {
          teach:
            "Compute percentiles from many samples: sort the latencies and pick the value at the right position. With 1000 samples, p99 is about the 990th smallest. A handful of samples cannot estimate p99 reliably.\n\nUse at least hundreds of runs, and thousands to see the tail properly.",
          question: {
            type: "truefalse",
            prompt: "p99 can be estimated reliably from 10 timing samples.",
            answer: "false",
            explanation: "With 10 samples the 99th percentile is essentially just the slowest sample. You need many runs to see the real tail.",
          },
        },
      ],
      [
        {
          teach:
            "**Tail latency** has many causes: garbage collection or allocation pauses, a request hitting a cold path, CPU contention, a request that waits behind a large batch, or clock changes on the GPU. Averages smooth these away, but p99 exposes them.\n\nTo find one, correlate the slow requests with timestamps and events in your traces rather than looking at the average.",
          question: {
            type: "mcq",
            prompt: "What is the best way to investigate a bad p99?",
            options: ["Examine the slowest individual requests and what happened then", "Look only at the average", "Increase the batch size blindly", "Remove monitoring"],
            answer: "Examine the slowest individual requests and what happened then",
            explanation: "Rare slow requests have specific causes that traces reveal. Averages hide them.",
          },
        },
        {
          teach:
            "**Queueing** dominates under load. When requests arrive faster than the system can serve them, a queue forms and waiting time grows quickly as utilization approaches 100%. A server at 95% utilization can have far worse tail latency than one at 60%, even with the same model speed.\n\nThis is why systems keep spare capacity and set limits on queue length.",
          question: {
            type: "mcq",
            prompt: "Why does latency rise sharply as utilization nears 100%?",
            options: ["Requests queue up behind each other", "The model gets slower", "The GPU overheats instantly", "Batches get smaller"],
            answer: "Requests queue up behind each other",
            explanation: "With little spare capacity, any burst builds a queue. The model's own speed is unchanged.",
          },
        },
        {
          teach:
            "Set a **latency budget** and measure against it end to end, from the client's view. If the target is 100 ms at p99, divide it among the stages (network, queue, preprocessing, model, postprocessing) and check each. Client-side measurements include network time, which server-side timers miss.",
          question: {
            type: "truefalse",
            prompt: "A server-side timer around the model call captures the full latency users see.",
            answer: "false",
            explanation: "It misses network, queueing and pre/postprocessing. User latency must be measured end to end.",
          },
        },
        {
          teach:
            "**Open-loop versus closed-loop** testing: a closed-loop load tester waits for each response before sending the next, so when the server slows down the tester also slows down and hides the problem. An open-loop tester sends at a fixed rate regardless, as real users do, and reveals queueing. Prefer open-loop for latency tests.",
          question: {
            type: "mcq",
            prompt: "Why can a closed-loop load test under-report latency problems?",
            options: ["It slows its own sending when the server slows down", "It sends too many requests", "It ignores the network", "It uses percentiles"],
            answer: "It slows its own sending when the server slows down",
            explanation: "Waiting for each reply reduces the load exactly when the server struggles, hiding queue buildup.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-ai-infra",
    levels: [
      [
        {
          teach:
            "Once a model works on your laptop, **serving** means making it available to other programs as a service. Typically a server loads the model once, listens for requests over the network (for example HTTP), runs inference, and returns results.\n\nLoading the model once at startup matters: loading takes seconds, so you never want to do it per request.",
          question: {
            type: "mcq",
            prompt: "When should a model server load the model?",
            options: ["Once at startup", "On every request", "Only after a crash", "Never, it reads from the client"],
            answer: "Once at startup",
            explanation: "Loading is slow, so you do it once and reuse the loaded model for all requests.",
          },
        },
        {
          teach:
            "GPUs are expensive and limited, so you must decide **which job gets which GPU**. That is GPU scheduling. A simple setup gives one model one GPU. Cluster systems such as Kubernetes track the GPUs on each machine and place workloads onto machines that have free ones.\n\nA job that asks for a GPU waits until one is available.",
          question: {
            type: "truefalse",
            prompt: "A scheduler decides which workload runs on which GPU based on what is free.",
            answer: "true",
            explanation: "Placing workloads on available GPUs is exactly what a GPU scheduler does.",
          },
        },
        {
          teach:
            "**Autoscaling** adds or removes copies (**replicas**) of your service as demand changes. At night with few users, run one replica. At peak, run ten. This saves money because idle GPUs are costly.\n\nThe rule of thumb: scale on a signal that reflects load, such as requests per second or queue length.",
          question: {
            type: "mcq",
            prompt: "What does autoscaling do?",
            options: ["Changes the number of replicas with demand", "Makes the model larger", "Shuts down the cluster", "Edits the weights"],
            answer: "Changes the number of replicas with demand",
            explanation: "More replicas serve more traffic, fewer save cost. The model itself is not changed.",
          },
        },
        {
          teach:
            "**Observability** is being able to see what a running system is doing. Three basics: **metrics** (numbers over time such as request rate, latency percentiles, GPU utilization), **logs** (text records of events), and **traces** (the path of one request through the system).\n\nWithout them, you find out about problems from users.",
          question: {
            type: "mcq",
            prompt: "Which is a metric rather than a log?",
            options: ["p99 latency over time", "An error message line", "A stack trace", "A request's path through services"],
            answer: "p99 latency over time",
            explanation: "Metrics are numeric time series. The others are logs or traces.",
          },
        },
      ],
      [
        {
          teach:
            "Model servers do the common work for you. **Triton Inference Server** (NVIDIA) serves models from several frameworks, supports dynamic batching, and can run multiple models on one GPU. Other options include TorchServe, vLLM (for language models) and KServe on Kubernetes.\n\nYou configure a model repository and the server exposes network endpoints for inference.",
          question: {
            type: "fill",
            prompt: "Name NVIDIA's inference server product (one word).",
            answer: "Triton|Triton Inference Server",
            explanation: "Triton serves models with features like dynamic batching. TorchServe and vLLM are other servers.",
          },
        },
        {
          teach:
            "Packaging: the usual unit is a **container** (for example with Docker) holding the server, the model files and exact library versions. Running it on a GPU machine needs the NVIDIA container toolkit so the container can see the GPU.\n\n```\ndocker run --gpus all my-model-server\n```\n\nThe `--gpus` flag exposes GPUs to the container.",
          question: {
            type: "mcq",
            prompt: "What does `--gpus all` do in `docker run`?",
            options: ["Makes the host's GPUs visible to the container", "Buys more GPUs", "Disables GPU use", "Compresses the image"],
            answer: "Makes the host's GPUs visible to the container",
            explanation: "Without it the container cannot use the GPU, even if the host has one.",
          },
        },
        {
          teach:
            "In Kubernetes, a pod requests GPUs through a resource limit, for example `nvidia.com/gpu: 1`, which needs the NVIDIA device plugin installed. The scheduler places the pod only on a node with a free GPU.\n\nAutoscalers (such as the Horizontal Pod Autoscaler) can then adjust the replica count based on a metric you choose.",
          question: {
            type: "truefalse",
            prompt: "In Kubernetes a pod can request a GPU as a resource, and the scheduler places it on a node that has one free.",
            answer: "true",
            explanation: "GPUs are exposed as a schedulable resource through the device plugin.",
          },
        },
        {
          teach:
            "What to watch: request rate, error rate, latency percentiles, queue length, GPU utilization and GPU memory used. Tools like Prometheus collect metrics and Grafana shows dashboards. For GPUs, NVIDIA's DCGM exporter provides GPU metrics.\n\nSet **alerts** on user-facing symptoms such as high p99 latency or error rate, not only on machine stats.",
          question: {
            type: "mcq",
            prompt: "What is a good basis for alerts?",
            options: ["User-facing symptoms such as high p99 or error rate", "Only the machine's fan speed", "Nothing, check manually", "The number of dashboards"],
            answer: "User-facing symptoms such as high p99 or error rate",
            explanation: "Symptoms reflect what users feel. Low-level stats alone can be noisy or miss real problems.",
          },
        },
      ],
      [
        {
          teach:
            "**Cold start**: a new replica must start the container, load the model and warm up, which can take tens of seconds or more. If autoscaling reacts only when load is already high, new replicas arrive too late and users see errors or slow replies.\n\nMitigations: keep a minimum number of replicas, scale on early signals, and make model loading fast.",
          question: {
            type: "mcq",
            prompt: "Why can reactive autoscaling fail during a sudden traffic spike?",
            options: ["New replicas take time to load before they help", "Replicas cannot be added", "Spikes do not need capacity", "Metrics are not available"],
            answer: "New replicas take time to load before they help",
            explanation: "Startup and model load delay the extra capacity, so users suffer in the meantime.",
          },
        },
        {
          teach:
            "**GPU sharing** is a trade-off. A small model can leave a GPU mostly idle, so you can run several on one GPU, or split a GPU into slices on hardware that supports it (NVIDIA calls one such feature MIG). Sharing raises utilization and lowers cost but jobs can interfere with each other's latency, unless the GPU is partitioned in hardware.",
          question: {
            type: "mcq",
            prompt: "What is the risk of running several models on one shared GPU without partitioning?",
            options: ["They can slow each other down", "The GPU stops working", "Models lose accuracy", "Batching is disabled"],
            answer: "They can slow each other down",
            explanation: "They compete for compute and memory bandwidth, so one busy model can hurt another's latency.",
          },
        },
        {
          teach:
            "**Safe rollouts**: a new model version can behave worse in production than in tests. Use a **canary**: send a small share of traffic (say 5%) to the new version, compare its metrics with the old one, and roll back quickly if it looks worse. Keep the previous version available.",
          question: {
            type: "truefalse",
            prompt: "A canary rollout sends a small portion of traffic to the new version first to check it.",
            answer: "true",
            explanation: "A small exposure limits damage if the new version misbehaves, and lets you compare against the old one.",
          },
        },
        {
          teach:
            "**Cost and capacity**: GPUs idle at 10% utilization waste money, but running at 100% leaves no headroom for bursts and ruins tail latency. A common target is moderate utilization with headroom, tuned by measurement. Track cost per request, not just per GPU hour, to compare optimizations fairly.",
          question: {
            type: "mcq",
            prompt: "Why not run GPUs at 100% utilization at all times?",
            options: ["No headroom for bursts, so tail latency suffers", "It breaks the hardware instantly", "Metrics stop working", "It is not possible to measure"],
            answer: "No headroom for bursts, so tail latency suffers",
            explanation: "Without spare capacity, bursts queue up and latency spikes. Idle waste and overload are both costs.",
          },
        },
      ],
    ],
  },
  {
    skillId: "gpu-distributed",
    levels: [
      [
        {
          teach:
            "Some jobs are too big or too slow for one GPU. **Distributed computing** spreads the work across several GPUs, possibly on several machines. Two reasons: the model or data does not fit in one GPU's memory, or you want to finish training faster.\n\nThe new difficulty is that the GPUs must communicate, and communication costs time.",
          question: {
            type: "mcq",
            prompt: "Why spread work across several GPUs?",
            options: ["It may not fit on one, or you want it done faster", "To reduce the number of cores", "To avoid using memory", "To remove the need for code"],
            answer: "It may not fit on one, or you want it done faster",
            explanation: "More GPUs give more memory and more compute, at the price of communication.",
          },
        },
        {
          teach:
            "**Data parallelism**: every GPU holds a full copy of the model. Each GPU processes a different slice of the batch, then the GPUs combine their results (for training, their gradients) so the copies stay identical.\n\nIt is the simplest approach and works when the whole model fits on one GPU.",
          question: {
            type: "mcq",
            prompt: "In data parallelism, what does each GPU hold?",
            options: ["A full copy of the model", "A different layer only", "Nothing but data", "A tiny part of the dataset only"],
            answer: "A full copy of the model",
            explanation: "Each replica sees different data but has the whole model. Splitting the model itself is model parallelism.",
          },
        },
        {
          teach:
            "**Model parallelism**: the model is split across GPUs because it is too big for one. For example, layers 1 to 10 live on GPU 0 and layers 11 to 20 on GPU 1, and activations pass from one GPU to the next. Each GPU holds only part of the model.",
          question: {
            type: "mcq",
            prompt: "When do you need model parallelism?",
            options: ["The model is too large for one GPU", "The dataset is small", "You only have one GPU", "You want a smaller batch"],
            answer: "The model is too large for one GPU",
            explanation: "Splitting the model across GPUs is the way to handle a model whose weights do not fit in one GPU's memory.",
          },
        },
        {
          teach:
            "GPUs talk through **interconnects**: links with a certain bandwidth. Within one machine, GPUs may use a fast direct link such as NVLink, or the slower PCIe bus. Between machines they use the network. The further apart, the slower the link.\n\nCommunication speed often decides whether adding GPUs actually helps.",
          question: {
            type: "truefalse",
            prompt: "Communication between GPUs on different machines is generally slower than between GPUs in one machine.",
            answer: "true",
            explanation: "Network links are usually slower than the links inside one machine, so cross-machine traffic costs more.",
          },
        },
      ],
      [
        {
          teach:
            "GPUs exchange data using **collective operations**, where all participants take part together. **All-reduce** combines a value from every GPU (for example a sum of gradients) and gives the result to every GPU. **Broadcast** sends one GPU's data to all. In NVIDIA setups the library for these is **NCCL**.",
          question: {
            type: "mcq",
            prompt: "What does all-reduce do with gradients across GPUs?",
            options: ["Combines them and gives the result to every GPU", "Deletes them", "Sends them to one GPU only", "Splits them into smaller pieces without combining"],
            answer: "Combines them and gives the result to every GPU",
            explanation: "All-reduce sums (or otherwise combines) the values and leaves the same combined result on every participant.",
          },
        },
        {
          teach:
            "In PyTorch, data parallel training uses `DistributedDataParallel` (DDP). You launch one process per GPU, wrap the model, and DDP all-reduces gradients during the backward pass.\n\n```python\nmodel = DDP(model, device_ids=[rank])\n```\n\nEach process gets a different part of the data, commonly through a `DistributedSampler`. Launch tools like `torchrun` start the processes.",
          question: {
            type: "mcq",
            prompt: "In PyTorch DDP, how many processes are typically launched per machine?",
            options: ["One per GPU", "One in total", "One per layer", "One per sample"],
            answer: "One per GPU",
            explanation: "DDP runs one process per GPU, each with its own model copy and its own data slice.",
          },
        },
        {
          teach:
            "Effective **batch size** grows with data parallelism: if each of 8 GPUs uses a batch of 32, the combined step uses 256 samples. Larger batches often need the learning rate adjusted. Scaling it up in proportion is a common starting rule, but should be tested rather than trusted.",
          question: {
            type: "output",
            prompt: "8 GPUs each process a batch of 32. What is the effective batch per step?",
            code: "gpus = 8\nper_gpu = 32\neffective = gpus * per_gpu",
            options: ["256", "32", "40", "8"],
            answer: "256",
            explanation: "8 times 32 is 256 samples per optimizer step, since every GPU contributes its own batch.",
          },
        },
        {
          teach:
            "Distributed inference also exists. Replicas behind a load balancer are data parallelism for serving: each replica holds the full model. Very large models are split across GPUs (model parallelism), with each request using several GPUs at once. Choose by whether the model fits on a single GPU.",
          question: {
            type: "truefalse",
            prompt: "If a model fits on one GPU, running several full replicas behind a load balancer is a simple way to serve more traffic.",
            answer: "true",
            explanation: "Replicas add capacity without splitting the model, and need no GPU-to-GPU communication per request.",
          },
        },
      ],
      [
        {
          teach:
            "Scaling is not linear. Communication takes time, so doubling GPUs gives less than double the speed. **Scaling efficiency** is actual speedup divided by the number of GPUs. If 8 GPUs give 6x, efficiency is 75%. Slow interconnects, small per-GPU batches, and big models (more gradients to exchange) all lower it.",
          question: {
            type: "fill",
            prompt: "8 GPUs give a 6x speedup. What is the scaling efficiency in percent?",
            answer: "75|75%",
            explanation: "6 divided by 8 is 0.75, or 75%. The missing 25% goes to communication and waiting.",
          },
        },
        {
          teach:
            "Frameworks hide some communication by **overlapping** it with computation: while earlier layers' gradients are being exchanged, later layers are still computing. When communication takes longer than computation, the GPUs sit idle waiting. Bigger per-GPU batches make computation longer, which helps hide it.",
          question: {
            type: "mcq",
            prompt: "Why do larger per-GPU batches often improve scaling efficiency?",
            options: ["More compute time hides communication time", "They reduce the model size", "They remove the need for all-reduce", "They make the network faster"],
            answer: "More compute time hides communication time",
            explanation: "Communication per step is the same size, but it is a smaller fraction of a longer step.",
          },
        },
        {
          teach:
            "Large models need more than data parallelism. Memory per GPU holds weights, gradients and optimizer state. Techniques split these across GPUs: **sharding** (for example PyTorch FSDP, or ZeRO in DeepSpeed) keeps only a shard of each on every GPU, gathering pieces when needed. **Pipeline parallelism** splits layers into stages that process micro-batches in turn.",
          question: {
            type: "mcq",
            prompt: "What does sharding weights across GPUs achieve?",
            options: ["Each GPU stores only a part, reducing memory per GPU", "It copies the full model to every GPU", "It removes communication", "It makes weights smaller in precision automatically"],
            answer: "Each GPU stores only a part, reducing memory per GPU",
            explanation: "Sharding trades extra communication for lower memory per GPU. Full copies are what plain data parallelism uses.",
          },
        },
        {
          teach:
            "Failures and debugging: a multi-GPU job is only as reliable as its slowest or most broken member. One slow GPU (a **straggler**) delays every collective. If one process crashes, the others often hang waiting for it. Use timeouts, log per-rank information, save **checkpoints** regularly, and test on 2 GPUs before scaling up.",
          question: {
            type: "truefalse",
            prompt: "One slow GPU can slow down the whole job because collectives wait for every participant.",
            answer: "true",
            explanation: "Collective operations finish only when all ranks arrive, so the slowest rank sets the pace.",
          },
        },
      ],
    ],
  },
];
