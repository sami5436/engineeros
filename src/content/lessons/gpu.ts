import type { LessonSeed } from "../types";

export const gpuLessons: LessonSeed[] = [
  {
    skillId: "gpu-computer-architecture",
    title: "Computer Architecture: Caches, Pipelines and SIMD",
    objective: "Explain how pipelines, the cache hierarchy and SIMD determine real program speed.",
    explanation: `Modern CPUs hide latency with **pipelining** (overlapping instruction stages), **out-of-order execution** and **branch prediction**. A mispredicted branch flushes the pipeline and costs roughly 10-20 cycles.

The bigger cost is memory. A register access is about 1 cycle, L1 cache about 4 cycles, L2 about 12, L3 about 40, and main memory (DRAM) 200+ cycles. Data moves in **cache lines** (typically 64 bytes), so touching one byte loads 64. Code that walks memory sequentially uses the **hardware prefetcher** and gets most bytes for free; code that jumps around pays a miss on nearly every access.

**SIMD** (single instruction, multiple data) applies one operation to a vector register: SSE handles 4 floats, AVX2 handles 8, AVX-512 handles 16, and Arm NEON handles 4. Compilers auto-vectorize simple loops when they can prove there is no aliasing or dependency.

${"```"}cpp
// Row-major traversal: stride-1, cache and SIMD friendly
for (int i = 0; i < N; ++i)
    for (int j = 0; j < N; ++j)
        sum += a[i * N + j];

// Column-major traversal of the same array: stride-N, cache hostile
for (int j = 0; j < N; ++j)
    for (int i = 0; i < N; ++i)
        sum += a[i * N + j];
${"```"}

Both loops do identical arithmetic, yet for a large N the second can be several times slower purely from cache misses. The lesson carries straight over to GPUs: performance is mostly about moving data, not about arithmetic.`,
    whyItMatters: "GPU performance work (coalescing, shared memory tiling) is the same idea as CPU cache blocking at a larger scale. Embedded work on Cortex-M and Cortex-A cores also lives or dies by cache and alignment behavior, so this is the foundation for both your RTOS background and AI infrastructure.",
    estimatedMinutes: 45,
    exercise: `Measure the cache effect on your own machine.

1. Write a C++ program that allocates a 4096 x 4096 float matrix in one contiguous array.
2. Time a row-major sum and a column-major sum with std::chrono::steady_clock, compiled with -O2. Run each 5 times and take the median.
3. Compile with -O3 -march=native and compare the row-major loop with and without -fno-tree-vectorize.
4. Print the ratio of column-major time to row-major time.

Done when: you can show the two timings and explain the ratio in terms of cache lines (64 bytes = 16 floats per line).`,
    advancedChallenge: `Implement a cache-blocked matrix transpose (tile size 32 or 64) and compare against the naive transpose for N = 4096. Sweep the tile size from 4 to 256 and plot time versus tile size. Explain where the sweet spot sits relative to your L1 data cache size (check sysctl hw.l1dcachesize on macOS).`,
    resourceIds: ["arm-developer", "compiler-explorer", "brendan-gregg-perf"],
    questions: [
      { type: "mcq", prompt: "Why is traversing a large 2D array row by row (row-major) usually faster than column by column?", options: ["Sequential accesses use whole cache lines and the prefetcher", "Rows are stored in registers", "Column access needs extra instructions", "The compiler always unrolls rows"], answer: "Sequential accesses use whole cache lines and the prefetcher", explanation: "A cache line brings in 64 contiguous bytes. Stride-1 access uses all of them and lets the prefetcher stream ahead, while large strides miss on nearly every access." },
      { type: "truefalse", prompt: "A 256-bit AVX2 register can hold 8 single-precision floats.", answer: "true", explanation: "A float is 32 bits, and 256 / 32 = 8 lanes processed by one instruction." },
      { type: "fill", prompt: "The typical size in bytes of a CPU cache line on x86-64 is ____.", answer: "64", explanation: "64 bytes is the cache line size on virtually all current x86-64 CPUs (and many Arm cores, though some use 128)." },
      { type: "mcq", prompt: "Which access is the slowest on a typical CPU?", options: ["Register", "L1 cache hit", "L2 cache hit", "DRAM access"], answer: "DRAM access", explanation: "DRAM latency is typically 200+ cycles, far above the single-digit to tens of cycles for registers and caches." }
    ],
    flashcards: [
      { front: "What is a cache line and how big is it typically?", back: "The unit of transfer between memory and cache, usually 64 bytes. Touching one byte loads the whole line." },
      { front: "What does SIMD mean and why does it matter?", back: "Single instruction, multiple data: one instruction operates on a whole vector of values, multiplying throughput for data-parallel loops." },
      { front: "Why does a branch misprediction hurt?", back: "The pipeline has speculatively executed the wrong path and must flush it, wasting roughly 10-20 cycles." }
    ]
  },
  {
    skillId: "gpu-cpu-vs-gpu",
    title: "CPU vs GPU Execution: Latency, Throughput and Warps",
    objective: "Contrast latency-optimized CPU cores with throughput-optimized GPU execution and describe SIMT warps.",
    explanation: `A CPU core is built to finish **one thread fast**: deep caches, big out-of-order machinery, branch prediction. A GPU is built to finish **many threads in total time**: thousands of simple lanes, small caches per lane, and latency hidden by switching between threads for free.

NVIDIA GPUs are organized as **streaming multiprocessors (SMs)**. Threads are launched in groups of 32 called **warps**. All threads in a warp execute the same instruction at the same time: this is **SIMT** (single instruction, multiple threads). Each thread still has its own registers and program counter state, so code looks scalar, but the hardware runs it in lockstep.

**Warp divergence**: if threads in a warp take different sides of a branch, the warp runs both paths one after another with inactive lanes masked off.

${"```"}cpp
// Divergent: even and odd lanes split inside one warp
if (threadIdx.x % 2 == 0) a(); else b();

// Not divergent: whole warps take the same path
if ((threadIdx.x / 32) % 2 == 0) a(); else b();
${"```"}

GPUs hide memory latency by oversubscription: when one warp waits on a load, the SM issues instructions from another resident warp. This needs **many** resident warps, which is why a GPU with 10 threads is slower than a CPU but one with 10 million threads can be 50x faster.

Rule of thumb: GPUs win on large, regular, data-parallel work with high arithmetic per byte. CPUs win on branchy, serial, small, or latency-critical work.`,
    whyItMatters: "Deciding what belongs on the GPU versus the CPU is the first design call in any inference pipeline or robot perception stack. Understanding warps explains why branchy preprocessing code often stays on the CPU while dense tensor math moves to the GPU.",
    estimatedMinutes: 30,
    exercise: `CPU-side part (local Mac): write a C++ loop that applies y[i] = a * x[i] + y[i] over 100M floats, then add an unpredictable branch (if x[i] < 0.5f) with random data versus sorted data. Time both. This shows the cost of divergence-like behavior on one thread.

GPU part (free): open a Google Colab notebook, set Runtime > Change runtime type > GPU, and run nvidia-smi in a cell. Record the GPU model, SM count (look it up) and memory size.

Done when: you have the sorted vs random timing difference, and a note listing your Colab GPU model and its memory.`,
    advancedChallenge: `In Colab, write a CUDA kernel (via a %%writefile .cu cell compiled with nvcc) where threads branch on threadIdx.x % 2 versus on (threadIdx.x / 32) % 2, each doing a nontrivial amount of math in both branches. Time with cudaEvent_t and report the slowdown from divergence.`,
    resourceIds: ["cuda-docs", "mit-ocw"],
    questions: [
      { type: "mcq", prompt: "How many threads are in a warp on NVIDIA GPUs?", options: ["16", "32", "64", "128"], answer: "32", explanation: "A warp is 32 threads scheduled together by an SM." },
      { type: "truefalse", prompt: "GPUs hide memory latency mainly with large per-thread caches and out-of-order execution.", answer: "false", explanation: "GPUs hide latency by switching between many resident warps, not by large caches or out-of-order cores." },
      { type: "fill", prompt: "NVIDIA calls its execution model Single Instruction, Multiple ____ (SIMT).", answer: "Threads|Thread", explanation: "SIMT stands for single instruction, multiple threads." },
      { type: "mcq", prompt: "What happens when threads in one warp take different branch paths?", options: ["The GPU crashes", "Both paths run serially with inactive lanes masked", "Only the first path runs", "The warp splits into separate SMs"], answer: "Both paths run serially with inactive lanes masked", explanation: "This is warp divergence: the warp executes each taken path in turn, wasting lanes." }
    ],
    flashcards: [
      { front: "CPU vs GPU design goal in one line each?", back: "CPU minimizes latency of one thread. GPU maximizes total throughput across many threads." },
      { front: "What is a warp?", back: "A group of 32 threads that execute the same instruction together on an NVIDIA SM." },
      { front: "What is warp divergence?", back: "Threads in one warp taking different branches, forcing the paths to run serially and wasting lanes." }
    ]
  },
  {
    skillId: "gpu-parallel-programming",
    title: "Parallel Programming: Amdahl, Reductions and Data Parallelism",
    objective: "Apply Amdahl's law and design a correct parallel reduction.",
    explanation: `**Data parallelism** applies the same operation to many elements (vector add, image filter). **Task parallelism** runs different jobs concurrently (decode one stream while inferring on another). GPUs excel at the first.

**Amdahl's law** bounds speedup when a fraction p of the work is parallelizable across N workers:

speedup = 1 / ((1 - p) + p / N)

With p = 0.95 and N = 1000, speedup is about 19.6, not 1000. The 5 percent serial part dominates. Always profile the serial parts (file I/O, host-device copies) before buying more cores.

A **reduction** combines many values into one (sum, max). Naive shared accumulation is a data race. The standard pattern is a tree: each worker reduces a chunk, then partial results are combined pairwise in log2(N) steps. Floating-point addition is **not associative**, so a parallel sum can differ in the last bits from a serial one.

${"```"}cpp
#include <numeric>
#include <execution>
// C++17 parallel reduction (reordering allowed)
double s = std::reduce(std::execution::par,
                       v.begin(), v.end(), 0.0);
${"```"}

Note: std::accumulate is strictly left-to-right and cannot be parallelized; std::reduce permits reordering. On macOS the parallel execution policies may not be available in libc++, so test with a manual std::thread version if needed.`,
    whyItMatters: "Every GPU kernel for softmax, layer norm, loss computation or a metrics aggregation is built on reductions. Amdahl's law is also how you justify (or kill) a GPU offload in a design review.",
    estimatedMinutes: 45,
    exercise: `Local, no GPU needed.

1. Write a C++ program summing 100M floats with N std::thread workers (N = 1, 2, 4, 8), each summing a contiguous chunk into a per-thread local variable, then combine at the end.
2. Record time versus N and compute the measured speedup.
3. Fit p in Amdahl's law to your measurements (solve for p from the N = 8 result).
4. Compare the parallel result with the serial sum and print the absolute difference.

Done when: you have a table of N, time, speedup, the fitted p, and an explanation of why the float sums differ slightly.`,
    advancedChallenge: `Implement a pairwise (tree) reduction on a single thread and compare its numerical error against naive left-to-right summation for 100M floats, using a double-precision sum as ground truth. Explain why pairwise summation is both parallel-friendly and more accurate.`,
    resourceIds: ["cppreference", "cuda-docs", "mit-ocw"],
    questions: [
      { type: "output", prompt: "Using Amdahl's law, what is the maximum speedup if 50 percent of a program is serial, even with infinite processors?", code: "// p (parallel fraction) = 0.5\n// speedup_max = 1 / (1 - p)", options: ["1.5", "2", "4", "Infinite"], answer: "2", explanation: "With infinite workers the parallel term vanishes, leaving 1 / (1 - 0.5) = 2." },
      { type: "truefalse", prompt: "Floating-point addition is associative, so a parallel sum always gives bit-identical results to a serial sum.", answer: "false", explanation: "Rounding makes (a + b) + c differ from a + (b + c), so reordering can change low-order bits." },
      { type: "mcq", prompt: "Which C++17 algorithm is allowed to reorder operations and so can run in parallel?", options: ["std::accumulate", "std::reduce", "std::partial_sum", "std::adjacent_difference"], answer: "std::reduce", explanation: "std::reduce requires an associative and commutative operation and may reorder, unlike std::accumulate." },
      { type: "fill", prompt: "A tree reduction of N values takes about log2(N) ____ (steps or rounds).", answer: "steps|rounds|stages", explanation: "Each round halves the number of partial results, so about log2(N) rounds are needed." }
    ],
    flashcards: [
      { front: "State Amdahl's law.", back: "speedup = 1 / ((1 - p) + p / N), where p is the parallelizable fraction and N the number of workers." },
      { front: "Why is a shared accumulator a bug in parallel code?", back: "Concurrent read-modify-write is a data race. Use per-worker partials and combine them, or atomics." },
      { front: "Data parallelism vs task parallelism?", back: "Data: same operation over many elements. Task: different operations running concurrently." }
    ]
  },
  {
    skillId: "gpu-cuda-fundamentals",
    title: "CUDA Fundamentals: Kernels, Grids and Memory Copies",
    objective: "Write, launch and verify a CUDA kernel with explicit host and device memory management.",
    explanation: `A CUDA program has **host** code (CPU) and **device** code (GPU). A function marked ${"`"}__global__${"`"} is a **kernel**: it runs on the device and is launched from the host. Threads are organized in a **grid** of **blocks**; each block holds up to 1024 threads. Built-in variables give each thread its identity: ${"`"}threadIdx${"`"}, ${"`"}blockIdx${"`"}, ${"`"}blockDim${"`"}, ${"`"}gridDim${"`"}.

${"```"}cpp
__global__ void vadd(const float* a, const float* b, float* c, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) c[i] = a[i] + b[i];   // bounds check is essential
}

int main() {
    int n = 1 << 20;
    size_t bytes = n * sizeof(float);
    float *d_a, *d_b, *d_c;
    cudaMalloc(&d_a, bytes); cudaMalloc(&d_b, bytes); cudaMalloc(&d_c, bytes);
    cudaMemcpy(d_a, h_a, bytes, cudaMemcpyHostToDevice);
    cudaMemcpy(d_b, h_b, bytes, cudaMemcpyHostToDevice);
    int threads = 256;
    int blocks = (n + threads - 1) / threads;
    vadd<<<blocks, threads>>>(d_a, d_b, d_c, n);
    cudaMemcpy(h_c, d_c, bytes, cudaMemcpyDeviceToHost);
    cudaFree(d_a); cudaFree(d_b); cudaFree(d_c);
}
${"```"}

Key facts: kernel launches are **asynchronous** with respect to the host, though a blocking cudaMemcpy on the default stream waits for prior work. Errors are silent unless you check: call ${"`"}cudaGetLastError()${"`"} after a launch and check every API return code against ${"`"}cudaSuccess${"`"}. Round block counts up with ceiling division so every element is covered.`,
    whyItMatters: "Custom CUDA kernels appear in inference runtimes, preprocessing (resize, normalize, NMS) and any op a framework does not fuse for you. Reading and debugging them is a core AI infrastructure skill.",
    estimatedMinutes: 60,
    exercise: `You do not need a local NVIDIA GPU.

1. Open Google Colab, choose a GPU runtime, and use a %%writefile vadd.cu cell with the kernel above plus a main that fills inputs, copies, launches, copies back and checks the result against a CPU loop.
2. Compile with !nvcc -o vadd vadd.cu and run it.
3. Add an error-check macro that wraps every CUDA call and calls cudaGetLastError() after the launch.
4. Local part on your Mac: write the same CPU reference and the ceiling-division block calculation in plain C++ and test n values like 1, 255, 256, 257 to confirm every index is covered exactly once.

Done when: the GPU result matches the CPU result for n = 1 << 20 and your index-coverage test passes for the edge cases.`,
    advancedChallenge: `Rewrite the kernel with a grid-stride loop (for i = idx; i < n; i += blockDim.x * gridDim.x) so one launch config handles any n. Time both versions with cudaEvent_t and compare to a CPU run for n = 1 << 26.`,
    resourceIds: ["cuda-docs", "nsight", "compiler-explorer"],
    questions: [
      { type: "mcq", prompt: "Which expression computes a thread's global 1D index?", options: ["threadIdx.x + blockDim.x", "blockIdx.x * blockDim.x + threadIdx.x", "blockIdx.x + threadIdx.x", "gridDim.x * threadIdx.x"], answer: "blockIdx.x * blockDim.x + threadIdx.x", explanation: "Block offset (blockIdx.x * blockDim.x) plus the thread's position within its block." },
      { type: "truefalse", prompt: "A kernel launch with <<<blocks, threads>>> returns only after the kernel has finished running.", answer: "false", explanation: "Launches are asynchronous. The host continues immediately unless you synchronize (for example with cudaDeviceSynchronize or a blocking copy)." },
      { type: "output", prompt: "How many blocks are launched for n = 1000 elements with 256 threads per block, using ceiling division?", code: "int threads = 256;\nint blocks = (1000 + threads - 1) / threads;", options: ["3", "4", "5", "1000"], answer: "4", explanation: "(1000 + 255) / 256 = 1255 / 256 = 4 in integer division, covering 1024 threads." },
      { type: "fill", prompt: "The function that allocates memory on the GPU is cuda____.", answer: "Malloc", explanation: "cudaMalloc allocates device global memory; free it with cudaFree." }
    ],
    flashcards: [
      { front: "What does __global__ mean?", back: "The function is a kernel: it runs on the device and is launched from host code with <<<grid, block>>>." },
      { front: "Why add if (i < n) in a kernel?", back: "The last block may have extra threads past the end of the array; the check prevents out-of-bounds access." },
      { front: "How do you detect a failed kernel launch?", back: "Check cudaGetLastError() after the launch (and cudaDeviceSynchronize() for execution errors); also check every API return code." }
    ]
  },
  {
    skillId: "gpu-memory-hierarchy",
    title: "GPU Memory Hierarchy: Coalescing, Shared Memory and Bank Conflicts",
    objective: "Use global, shared and register memory correctly, including coalesced access and tiling.",
    explanation: `GPU memory has levels with very different cost. **Registers** are per-thread and fastest. **Shared memory** (${"`"}__shared__${"`"}) is a small on-chip scratchpad shared by the threads of one block, with latency near L1. **Global memory** is large off-chip DRAM, with hundreds of cycles of latency. There is also read-only constant memory and the L2 cache.

**Coalescing**: when the 32 threads of a warp access consecutive addresses, the hardware merges them into a few wide transactions. Strided or scattered access multiplies transactions and wastes bandwidth.

${"```"}cpp
// Coalesced: thread i reads element i
float x = in[blockIdx.x * blockDim.x + threadIdx.x];
// Strided: thread i reads element i * 32 (poor)
float y = in[(blockIdx.x * blockDim.x + threadIdx.x) * 32];
${"```"}

**Shared memory tiling** loads a tile from global memory once, then reuses it many times (matrix multiply, stencils).

${"```"}cpp
__shared__ float tile[32][32];
tile[threadIdx.y][threadIdx.x] = in[...];
__syncthreads();   // all loads finish before anyone reads
${"```"}

${"`"}__syncthreads()${"`"} is a block-wide barrier. It must be reached by all threads in the block, so never place it inside divergent code.

Shared memory is split into 32 **banks**. If several threads in a warp hit different addresses in the same bank, accesses serialize (a **bank conflict**). A common fix is padding: declare ${"`"}tile[32][33]${"`"} so column accesses spread across banks.`,
    whyItMatters: "Memory behavior, not FLOPs, usually decides kernel speed. Flash-attention style kernels, fused layer norms and convolution implementations all depend on tiling into shared memory and coalesced loads.",
    estimatedMinutes: 60,
    exercise: `GPU part (Colab or a Linux NVIDIA box): implement a matrix transpose kernel three ways for a 4096 x 4096 float matrix: (a) naive, (b) shared-memory tiled 32x32, (c) tiled with a padded tile[32][33]. Time each with cudaEvent_t and compute effective bandwidth as 2 * bytes / time.

Local part (Mac): write the CPU reference transpose and a checker that compares GPU output after copying back.

Done when: all three kernels match the CPU reference and you can state which was fastest and why (coalescing for writes, then bank conflicts).`,
    advancedChallenge: `Implement a tiled matrix multiply (32x32 tiles) and compare against the naive kernel for 2048 x 2048. Then try register blocking, where each thread computes a 2x2 patch of outputs, and report GFLOP/s for each version versus cuBLAS sgemm.`,
    resourceIds: ["cuda-docs", "nsight"],
    questions: [
      { type: "mcq", prompt: "What makes a global memory access pattern coalesced?", options: ["Threads in a warp access consecutive addresses", "Each thread uses a different bank", "The data lives in constant memory", "Each thread reads the same address"], answer: "Threads in a warp access consecutive addresses", explanation: "Consecutive addresses across the warp merge into a small number of wide memory transactions." },
      { type: "truefalse", prompt: "It is safe to call __syncthreads() inside an if branch that only some threads of the block take.", answer: "false", explanation: "All threads in the block must reach the barrier. Conditional use can deadlock or cause undefined behavior." },
      { type: "fill", prompt: "Shared memory is divided into how many banks on modern NVIDIA GPUs?", answer: "32", explanation: "There are 32 banks, matching the warp size, each serving 4 bytes per cycle." },
      { type: "mcq", prompt: "Why declare a shared tile as tile[32][33] instead of tile[32][32]?", options: ["To use more memory for alignment", "To avoid bank conflicts on column access", "To enable coalescing in global memory", "To make __syncthreads unnecessary"], answer: "To avoid bank conflicts on column access", explanation: "The extra column shifts each row by one bank so a warp reading a column hits 32 different banks." }
    ],
    flashcards: [
      { front: "Order of GPU memory from fastest to slowest?", back: "Registers, shared memory (on-chip), L2 cache, global memory (DRAM)." },
      { front: "What is a bank conflict?", back: "Multiple threads of a warp accessing different addresses in the same shared memory bank, which serializes the accesses." },
      { front: "What does __syncthreads() do?", back: "A barrier for all threads in a block: everyone must arrive before any continues, and prior shared memory writes become visible." }
    ]
  },
  {
    skillId: "gpu-profiling",
    title: "GPU Profiling: Nsight Systems, Nsight Compute and Occupancy",
    objective: "Choose the right profiler to find whether a GPU workload is limited by launches, copies or kernels.",
    explanation: `Never optimize a GPU program from guesses. Use a two-level workflow.

**Nsight Systems** (${"`"}nsys${"`"}) gives a **timeline** of the whole application: CPU threads, CUDA API calls, kernel launches, memory copies and stream activity. Use it first to answer: are there gaps between kernels (launch overhead, CPU stalls)? Are host-device copies dominating? Is anything serialized that could overlap?

${"```"}bash
nsys profile -o report --stats=true ./app
${"```"}

**Nsight Compute** (${"`"}ncu${"`"}) profiles **individual kernels** in depth: achieved memory bandwidth, SM throughput, warp stall reasons, cache hit rates and occupancy.

${"```"}bash
ncu --set full -o kernel_report ./app
${"```"}

**Occupancy** is the ratio of active warps per SM to the maximum supported. It is limited by registers per thread, shared memory per block and block size. Higher occupancy helps hide latency, but it is not the goal: a kernel with 50 percent occupancy can beat one at 100 percent if it uses registers to reuse data.

Time kernels correctly. Because launches are asynchronous, a CPU timer around a launch measures nothing. Use ${"`"}cudaEvent_t${"`"} with ${"`"}cudaEventRecord${"`"} and ${"`"}cudaEventElapsedTime${"`"}, warm up first, and average many runs.

Also use NVTX ranges to label phases (preprocess, inference, postprocess) so they appear on the timeline.`,
    whyItMatters: "In production inference, the fix is often not a faster kernel but removing a stall, a redundant copy or a launch storm. Profiling skill is what separates tuning from guessing, and it is a standard interview topic for AI infrastructure roles.",
    estimatedMinutes: 45,
    exercise: `Colab or Linux NVIDIA box, since profilers need a GPU.

1. Take your vector add or transpose kernel from earlier lessons.
2. Time it correctly with cudaEvent_t after one warm-up launch, averaging 20 runs.
3. In Colab run nsys profile --stats=true on the binary and identify the percentage of time in memcpy versus kernel.
4. If ncu is available, collect the memory throughput percentage for the kernel.

Local part (Mac): write a CPU-side benchmarking harness in C++ with warm-up, N repetitions and median reporting, which you will reuse for any timing task.

Done when: you have a short table showing memcpy time, kernel time and the reason each dominates.`,
    advancedChallenge: `Add NVTX ranges around three phases of a toy pipeline (H2D copy, kernel, D2H copy). Use two CUDA streams and pinned memory (cudaMallocHost) to overlap copy and compute across chunks, and show on the nsys timeline that the copy and kernel now overlap.`,
    resourceIds: ["nsight", "cuda-docs"],
    questions: [
      { type: "mcq", prompt: "Which tool gives an application-wide timeline of CPU, API calls, kernels and copies?", options: ["Nsight Systems", "Nsight Compute", "cuda-gdb", "nvidia-smi"], answer: "Nsight Systems", explanation: "Nsight Systems (nsys) is the timeline tool. Nsight Compute (ncu) is for per-kernel deep dives." },
      { type: "truefalse", prompt: "Wrapping a kernel launch in a CPU std::chrono timer reliably measures kernel execution time.", answer: "false", explanation: "Launches are asynchronous, so the timer measures launch overhead unless you synchronize. Prefer cudaEvent_t timing." },
      { type: "fill", prompt: "The ratio of active warps to the maximum warps an SM supports is called ____.", answer: "occupancy", explanation: "Occupancy is limited by registers, shared memory and block size." },
      { type: "mcq", prompt: "Which tool would you use to see warp stall reasons for one kernel?", options: ["Nsight Systems", "Nsight Compute", "top", "nvcc --ptxas-options"], answer: "Nsight Compute", explanation: "ncu reports per-kernel metrics including warp stall reasons, throughput and cache behavior." }
    ],
    flashcards: [
      { front: "nsys vs ncu?", back: "nsys: whole-application timeline. ncu: detailed per-kernel metrics. Start with nsys, drill into kernels with ncu." },
      { front: "How do you time a kernel correctly?", back: "Warm up, then use cudaEventRecord around the launch and cudaEventElapsedTime, averaged over many runs." },
      { front: "Is 100 percent occupancy always the goal?", back: "No. Occupancy hides latency, but a lower-occupancy kernel with better data reuse can be faster." }
    ]
  },
  {
    skillId: "gpu-memory-bandwidth",
    title: "Memory Bandwidth and the Roofline Model",
    objective: "Compute arithmetic intensity and use the roofline model to decide whether a kernel is memory-bound or compute-bound.",
    explanation: `Every kernel moves bytes and does math. **Arithmetic intensity (AI)** is FLOPs performed per byte moved to or from DRAM:

AI = FLOPs / bytes

The **roofline model** says attainable performance is

P = min(peak_FLOPs, AI * peak_bandwidth)

The crossover, peak_FLOPs / peak_bandwidth, is the **ridge point**. Left of it a kernel is **memory-bound**; right of it, **compute-bound**.

Worked example, SAXPY (y = a*x + y) on float32: per element it reads x and y (8 bytes), writes y (4 bytes), so 12 bytes, and does 2 FLOPs. AI = 2/12 ≈ 0.17 FLOP/byte. A GPU with 10 TFLOP/s and 500 GB/s has a ridge of 20 FLOP/byte, so SAXPY is firmly memory-bound: expected performance is about 0.17 * 500 GB/s = 83 GFLOP/s, under 1 percent of peak.

Large matrix multiply has AI that grows with matrix size (about n/6 for float32 with ideal reuse), so it can become compute-bound. Elementwise ops (ReLU, add, GELU) and small-batch inference are almost always memory-bound.

Consequences: optimizing arithmetic in a memory-bound kernel does nothing. Instead reduce bytes: fuse operations so intermediates stay in registers, use FP16 or INT8 (half the bytes), improve coalescing, and reuse data via shared memory.

Measure achieved bandwidth as (bytes read + bytes written) / time and compare with the spec sheet number.`,
    whyItMatters: "LLM decoding at small batch size is memory-bandwidth-bound, which is why quantization and kernel fusion are central to AI infrastructure cost. The roofline gives you a quick, principled way to predict the payoff before writing code.",
    estimatedMinutes: 45,
    exercise: `Mostly local, with an optional GPU part.

1. For these ops on float32, compute bytes moved, FLOPs and AI by hand: vector add, SAXPY, dot product, and n x n matrix multiply (assume ideal reuse).
2. Write a Python script (NumPy) that, given peak FLOP/s and bandwidth for a GPU you choose from a public spec sheet, prints the ridge point and the predicted bound for each op.
3. Optional on Colab: run a SAXPY kernel, compute achieved GB/s, and compare to the spec bandwidth.

Done when: a table of op, AI, bound (memory or compute) is printed by your script and matches your hand calculations.`,
    advancedChallenge: `Plot a roofline chart with matplotlib (log-log axes) with your ops placed at their AI. Then show what happens to SAXPY's position if you switch to FP16 (bytes halve, FLOPs unchanged) and explain the predicted speedup.`,
    resourceIds: ["nsight", "cuda-docs", "mit-ocw"],
    questions: [
      { type: "output", prompt: "A float32 vector add c[i] = a[i] + b[i] reads two floats and writes one per element, doing 1 FLOP. What is its arithmetic intensity?", code: "// bytes per element = 3 * 4 = 12\n// flops per element = 1", options: ["12 FLOP/byte", "1/12 FLOP/byte", "3 FLOP/byte", "1/3 FLOP/byte"], answer: "1/12 FLOP/byte", explanation: "AI = FLOPs / bytes = 1 / 12, about 0.083, which is extremely memory-bound." },
      { type: "truefalse", prompt: "If a kernel is memory-bound, adding more arithmetic optimizations is the best way to speed it up.", answer: "false", explanation: "A memory-bound kernel is limited by bytes moved. Reduce traffic through fusion, lower precision, coalescing or reuse." },
      { type: "mcq", prompt: "The ridge point of a roofline is:", options: ["peak FLOP/s divided by peak bandwidth", "peak bandwidth divided by peak FLOP/s", "the occupancy at which kernels saturate", "the cache size"], answer: "peak FLOP/s divided by peak bandwidth", explanation: "The ridge, in FLOP/byte, is where the memory roof meets the compute roof." },
      { type: "fill", prompt: "FLOPs divided by bytes moved is called arithmetic ____.", answer: "intensity", explanation: "Arithmetic intensity, in FLOP per byte, positions a kernel on the roofline." }
    ],
    flashcards: [
      { front: "Write the roofline formula.", back: "P = min(peak_FLOPs, AI * peak_bandwidth)." },
      { front: "Name three ways to reduce bytes moved in a memory-bound kernel.", back: "Fuse kernels, use lower precision (FP16 or INT8), and improve coalescing or data reuse through shared memory." },
      { front: "Why are elementwise ops memory-bound?", back: "They do very few FLOPs per element but still read and write every element, so AI is tiny." }
    ]
  },
  {
    skillId: "gpu-model-inference",
    title: "Model Inference: Forward Pass, Batching and Runtimes",
    objective: "Describe what happens during an inference forward pass and how batching and runtimes affect throughput.",
    explanation: `**Inference** runs a trained model's forward pass only: no gradients, no optimizer state. A model is a graph of **operators** (matmul, convolution, layer norm, softmax, activations) applied to tensors.

In PyTorch, put the model in eval mode and disable autograd:

${"```"}python
import torch
model.eval()
with torch.inference_mode():
    out = model(x)
${"```"}

Training behavior such as dropout and batch-norm statistics changes under ${"`"}eval()${"`"}, so forgetting it gives wrong results.

**Batching** stacks multiple requests into one tensor so each weight read from memory is reused across many inputs. Throughput rises with batch size because matmuls become more compute-efficient, but per-request latency rises while requests wait to form a batch. Serving systems pick a **max batch size and max wait time** to balance this.

Where does the time go? Many models are memory-bound at batch size 1, since every weight must be streamed from memory for one sample. For a transformer language model decoding one token, weight bytes read per token is roughly parameter count times bytes per parameter, which is why lower precision directly speeds decoding.

A **runtime** (ONNX Runtime, TensorRT, PyTorch itself) takes the graph and executes it with optimized kernels, fusing operators and choosing precision. Separate the stages when measuring: preprocessing, host-device transfer, model execution and postprocessing.`,
    whyItMatters: "Serving models efficiently is the daily problem in AI infrastructure and in robotics perception, where a detector must fit within a frame budget. Knowing the batching and memory-bound story lets you reason about cost and latency before touching code.",
    estimatedMinutes: 45,
    exercise: `Runs on a Mac CPU, no GPU required.

1. Install torch and torchvision (CPU build) in a virtualenv and load a small pretrained model such as resnet18 with random-initialized weights if you prefer to avoid downloads.
2. Under torch.inference_mode(), time a forward pass on batch sizes 1, 2, 4, 8, 16, 32 with a 3x224x224 random input, after 3 warm-up runs.
3. Compute and print throughput (images per second) and latency per batch for each size.
4. Repeat once with model.train() active to see that outputs differ for the same input when dropout or BN are involved.

Done when: you have a table of batch size, latency and throughput, plus a sentence explaining why throughput grows but latency also grows.`,
    advancedChallenge: `Write a tiny dynamic batcher in Python with a queue: collect requests until max_batch or max_wait_ms is reached, run one forward pass, and return results to each caller. Simulate Poisson arrivals and plot p50 latency and throughput as you vary max_wait_ms.`,
    resourceIds: ["pytorch-docs", "onnxruntime"],
    questions: [
      { type: "mcq", prompt: "Which PyTorch context is the right choice for inference?", options: ["torch.inference_mode()", "model.train()", "torch.enable_grad()", "optimizer.step()"], answer: "torch.inference_mode()", explanation: "inference_mode disables autograd tracking and reduces overhead; pair it with model.eval()." },
      { type: "truefalse", prompt: "Increasing batch size typically increases throughput but can also increase per-request latency.", answer: "true", explanation: "Bigger batches use hardware more efficiently but each request waits for the whole batch to form and run." },
      { type: "fill", prompt: "Calling model.____() switches layers like dropout and batch norm to inference behavior in PyTorch.", answer: "eval", explanation: "model.eval() sets inference behavior; it does not disable gradient tracking by itself." },
      { type: "mcq", prompt: "Why is batch-size-1 inference on a large model often memory-bound?", options: ["Weights must be read from memory for just one sample", "GPUs cannot run one sample", "Python overhead dominates compute always", "FP32 cannot be used"], answer: "Weights must be read from memory for just one sample", explanation: "Each weight is loaded once but used for only one input, giving low arithmetic intensity." }
    ],
    flashcards: [
      { front: "What differs between training and inference?", back: "Inference runs only the forward pass: no gradients, no optimizer, and layers like dropout and batch norm use inference behavior." },
      { front: "Why does batching help throughput?", back: "Weights read from memory are reused across many inputs, raising arithmetic intensity and hardware utilization." },
      { front: "What does a dynamic batcher trade off?", back: "Max batch size (throughput) against max wait time (latency)." }
    ]
  },
  {
    skillId: "gpu-onnx",
    title: "ONNX: Exporting and Running Models Across Runtimes",
    objective: "Export a PyTorch model to ONNX, inspect its graph and run it with ONNX Runtime.",
    explanation: `**ONNX** (Open Neural Network Exchange) is a portable file format for model graphs: a set of operators (with an **opset version**), tensors, and weights. It decouples the framework you train in from the runtime you deploy on.

Export from PyTorch by tracing the model with an example input:

${"```"}python
import torch
torch.onnx.export(
    model.eval(), dummy,           # dummy = torch.randn(1, 3, 224, 224)
    "model.onnx",
    input_names=["input"], output_names=["logits"],
    dynamic_axes={"input": {0: "batch"}, "logits": {0: "batch"}},
    opset_version=17,
)
${"```"}

Without ${"`"}dynamic_axes${"`"} the batch dimension is baked in as a constant. Data-dependent Python control flow is captured only for the path taken during tracing, which is a common source of subtle bugs.

Run with **ONNX Runtime**, choosing an execution provider:

${"```"}python
import onnxruntime as ort
sess = ort.InferenceSession("model.onnx", providers=["CPUExecutionProvider"])
out = sess.run(None, {"input": x_numpy})[0]
${"```"}

Providers such as CUDAExecutionProvider and TensorrtExecutionProvider move work to a GPU. Inspect a graph with the ${"`"}onnx${"`"} Python package (${"`"}onnx.load${"`"}, ${"`"}onnx.checker.check_model${"`"}) or the Netron viewer.

Always **validate numerically**: compare PyTorch and ONNX Runtime outputs on the same inputs with ${"`"}np.allclose${"`"} (tolerances around 1e-4 for float32).`,
    whyItMatters: "ONNX is the usual bridge from a research framework to production runtimes and to TensorRT, and it is how perception models get onto robots and edge devices. Export bugs are a frequent real-world failure mode.",
    estimatedMinutes: 45,
    exercise: `Runs on a Mac CPU.

1. Build or load a small PyTorch model (resnet18 or a small MLP).
2. Export it to ONNX with a dynamic batch axis.
3. Validate with onnx.checker.check_model, then print the list of op types in the graph and count each.
4. Run both PyTorch and ONNX Runtime on a random input batch of size 1 and size 4, and assert np.allclose with atol=1e-4.
5. Time 100 runs of each and report the ratio.

Done when: the checker passes, both batch sizes match the PyTorch output within tolerance, and you have the op-type histogram and timing ratio.`,
    advancedChallenge: `Run onnxruntime graph optimization at levels basic and extended (SessionOptions.graph_optimization_level), save the optimized model with optimized_model_filepath, and compare op counts before and after to identify fused operators.`,
    resourceIds: ["onnx", "onnxruntime", "pytorch-docs"],
    questions: [
      { type: "mcq", prompt: "What does dynamic_axes do in torch.onnx.export?", options: ["Marks dimensions such as batch as variable size", "Enables GPU execution", "Quantizes the model", "Removes unused weights"], answer: "Marks dimensions such as batch as variable size", explanation: "Without it, the traced input shape (including batch size) is fixed in the exported graph." },
      { type: "truefalse", prompt: "Tracing a model with torch.onnx.export always captures every branch of data-dependent Python control flow.", answer: "false", explanation: "Tracing records only the path executed for the example input, so other branches are lost." },
      { type: "fill", prompt: "In ONNX Runtime, the argument that selects hardware backends such as CUDA is called execution ____.", answer: "providers|provider", explanation: "Execution providers (CPUExecutionProvider, CUDAExecutionProvider, ...) pick the backend." },
      { type: "mcq", prompt: "After exporting, what is the right validation step?", options: ["Compare outputs with the original framework on the same inputs", "Check that the file size is smaller", "Re-train the model", "Nothing, export is lossless by definition"], answer: "Compare outputs with the original framework on the same inputs", explanation: "Numerical comparison with tolerance catches unsupported ops, tracing problems and shape bugs." }
    ],
    flashcards: [
      { front: "What is ONNX?", back: "A portable graph format with versioned operator sets that lets models move between frameworks and runtimes." },
      { front: "What is an execution provider?", back: "An ONNX Runtime backend (CPU, CUDA, TensorRT, and others) that runs graph partitions on specific hardware." },
      { front: "Common export pitfall?", back: "Baked-in batch size or traced-only control flow. Use dynamic_axes and verify numerically on multiple shapes." }
    ]
  },
  {
    skillId: "gpu-tensorrt",
    title: "TensorRT Fundamentals: Engines, Fusion and Precision",
    objective: "Explain how TensorRT builds an optimized engine from a network and how precision modes affect it.",
    explanation: `**TensorRT** is NVIDIA's inference optimizer and runtime. You give it a network (typically from ONNX) and it produces a **serialized engine** specialized for a specific GPU architecture and TensorRT version.

The build phase does three main things:

1. **Layer and tensor fusion**: for example Conv + Bias + ReLU becomes one kernel, removing intermediate memory traffic.
2. **Kernel auto-tuning**: for each layer it times candidate implementations (tactics) on your actual GPU and picks the fastest.
3. **Precision selection**: FP32 by default, with FP16 and INT8 available (INT8 needs calibration data or a quantization-aware trained model).

A typical command-line flow uses ${"`"}trtexec${"`"}:

${"```"}bash
trtexec --onnx=model.onnx --saveEngine=model.plan --fp16
${"```"}

Then at runtime you deserialize the engine, create an execution context, allocate input and output device buffers, and execute. The engine file is **not portable** across GPU architectures or TensorRT versions, so build it on (or for) the deployment target, often at container startup or in CI per hardware type.

For variable shapes, define **optimization profiles** with min, opt and max dimensions; the engine is tuned for the opt shape. Check accuracy after lowering precision, since FP16 or INT8 can change outputs.

Build time can be minutes, but it is a one-time cost, so benchmarking should only time the execution, not the build.`,
    whyItMatters: "TensorRT is the standard way to meet latency and cost targets for NVIDIA inference in data centers and on Jetson robots. Knowing why engines are hardware-specific prevents painful deployment surprises.",
    estimatedMinutes: 60,
    exercise: `Requires an NVIDIA GPU: use a Colab GPU runtime (install tensorrt via pip) or a Linux NVIDIA box. If you cannot get one, do the local part and read the trtexec output of a published example.

1. Export your resnet18 to ONNX (from the previous lesson).
2. Build engines with trtexec in FP32 and FP16, saving the logs.
3. From the logs, record latency (median) and throughput for each.

Local part: write a Python script that parses two trtexec log files and prints a comparison table (use regular expressions on the latency lines).

Done when: you have FP32 vs FP16 latency numbers and can name at least two fusions TensorRT performed (look at the verbose build log or layer info).`,
    advancedChallenge: `Build an engine with an optimization profile for batch sizes 1 to 32 (opt = 8) and measure latency at 1, 8 and 32. Explain why latency at batch 8 per sample is best while batch 1 may be slower per sample.`,
    resourceIds: ["tensorrt-docs", "onnx", "nsight"],
    questions: [
      { type: "mcq", prompt: "Which is a core optimization TensorRT performs at build time?", options: ["Layer fusion", "Retraining the model", "Pruning labels", "Compiling Python to C++"], answer: "Layer fusion", explanation: "Fusing layers such as Conv + Bias + ReLU removes memory round trips between operations." },
      { type: "truefalse", prompt: "A TensorRT engine built on one GPU architecture can be reliably reused on any other GPU and TensorRT version.", answer: "false", explanation: "Engines are tied to the GPU architecture and TensorRT version that built them." },
      { type: "fill", prompt: "The command-line tool bundled with TensorRT for building and benchmarking engines is ____.", answer: "trtexec", explanation: "trtexec can parse ONNX, build an engine, and report latency and throughput." },
      { type: "mcq", prompt: "INT8 mode in TensorRT requires:", options: ["Calibration data or a quantization-aware model", "Nothing, it is automatic and lossless", "A CPU-only device", "A bigger batch size than FP32"], answer: "Calibration data or a quantization-aware model", explanation: "INT8 needs scale factors derived from calibration data or from quantization-aware training." }
    ],
    flashcards: [
      { front: "What does TensorRT produce?", back: "A serialized engine optimized (fused, auto-tuned, lowered precision) for a specific GPU and TensorRT version." },
      { front: "What are optimization profiles?", back: "Min, opt and max shape ranges for dynamic inputs; the engine is tuned for the opt shape." },
      { front: "Why benchmark only execution, not the build?", back: "Building an engine is a one-time, possibly slow step; production latency is the execute call." }
    ]
  },
  {
    skillId: "gpu-quantization",
    title: "Quantization: INT8, FP16 and Accuracy Trade-offs",
    objective: "Apply affine quantization math and judge accuracy versus speed trade-offs of lower-precision inference.",
    explanation: `**Quantization** stores weights (and often activations) in fewer bits. FP32 uses 4 bytes per value, FP16 or BF16 uses 2, INT8 uses 1. Fewer bytes means less memory traffic, a smaller model and often faster integer or tensor-core math.

**Affine (uniform) quantization** maps a real value x to an integer q:

q = clamp(round(x / scale) + zero_point, qmin, qmax)
x_hat = scale * (q - zero_point)

For INT8 the range is [-128, 127] (signed). With a symmetric scheme, zero_point = 0 and scale = max(|x|) / 127. The rounding step loses information: the error per value is at most scale / 2.

${"```"}python
import numpy as np
x = np.array([-1.0, -0.2, 0.0, 0.5, 2.0], dtype=np.float32)
scale = np.abs(x).max() / 127
q = np.clip(np.round(x / scale), -128, 127).astype(np.int8)
x_hat = q.astype(np.float32) * scale
${"```"}

Two main approaches: **post-training quantization (PTQ)**, which picks scales from a small **calibration** set of representative inputs, and **quantization-aware training (QAT)**, which simulates quantization during training so the model adapts. A few outlier values can blow up the scale and crush precision for everything else, which is why per-channel scales and outlier handling matter for large language models.

Always measure accuracy on a real validation set, not only speed. FP16 is usually nearly free; INT8 can need calibration care.`,
    whyItMatters: "Quantization is the main lever for cutting inference cost and fitting models into limited memory, from LLM serving on GPUs to vision models on Jetson and microcontrollers.",
    estimatedMinutes: 45,
    exercise: `Mac-friendly, pure Python and PyTorch CPU.

1. Implement symmetric INT8 quantize and dequantize in NumPy, as shown.
2. Take a random weight matrix (1024 x 1024, normal distribution), quantize with per-tensor scale, and compute mean absolute error and max error.
3. Repeat with per-row scales and compare errors.
4. Insert one outlier value (say 50 times the standard deviation) and repeat both. Print the errors.

Done when: you can show that per-row scaling reduces error and that a single outlier inflates per-tensor error, with printed numbers.`,
    advancedChallenge: `Apply torch.ao.quantization dynamic quantization (torch.quantization.quantize_dynamic on nn.Linear layers) to a small MLP or transformer block. Compare model size on disk, CPU latency and output difference against the FP32 baseline.`,
    resourceIds: ["pytorch-docs", "tensorrt-docs", "tflite-micro"],
    questions: [
      { type: "output", prompt: "Symmetric INT8 quantization with scale = 0.1 (zero_point 0). What integer does the value 0.74 map to?", code: "q = clamp(round(x / scale), -128, 127)\nx = 0.74, scale = 0.1", options: ["7", "8", "74", "0"], answer: "7", explanation: "0.74 / 0.1 = 7.4, which rounds to 7. Dequantized, this becomes 0.7, an error of 0.04." },
      { type: "truefalse", prompt: "Quantization-aware training simulates quantization effects during training so the model can adapt to them.", answer: "true", explanation: "QAT inserts fake-quantize operations in the forward pass, letting weights compensate for rounding error." },
      { type: "mcq", prompt: "What does calibration do in post-training INT8 quantization?", options: ["Chooses scales from representative input data", "Retrains the model for 100 epochs", "Removes batch norm", "Converts INT8 back to FP32"], answer: "Chooses scales from representative input data", explanation: "Calibration observes activation ranges on sample data to set quantization scales." },
      { type: "fill", prompt: "How many bytes does one INT8 value occupy?", answer: "1", explanation: "INT8 is 8 bits, which is 1 byte, versus 4 bytes for FP32." }
    ],
    flashcards: [
      { front: "Write the affine quantization formulas.", back: "q = clamp(round(x / scale) + zero_point, qmin, qmax); x_hat = scale * (q - zero_point)." },
      { front: "PTQ vs QAT?", back: "PTQ quantizes a trained model using calibration data. QAT simulates quantization during training for better accuracy." },
      { front: "Why do outliers hurt quantization?", back: "A large outlier forces a large scale, so most values map to only a few integer levels and lose precision." }
    ]
  },
  {
    skillId: "gpu-model-optimization",
    title: "Model Optimization: Pruning, Distillation and Fusion",
    objective: "Compare pruning, knowledge distillation and operator fusion and pick one for a given deployment constraint.",
    explanation: `Besides quantization, three techniques shrink or speed up models.

**Pruning** removes weights or structures. *Unstructured* pruning zeroes individual weights by magnitude; it shrinks storage but rarely speeds up dense GPU kernels unless the hardware supports a pattern (NVIDIA Ampere and later support 2:4 structured sparsity, two nonzeros in every four values). *Structured* pruning removes whole channels, heads or layers, giving real speedups on ordinary hardware. Pruned models usually need fine-tuning to recover accuracy.

**Knowledge distillation** trains a small **student** to imitate a large **teacher**. The loss blends the usual label loss with a term matching the teacher's softened outputs, using a temperature T:

${"```"}python
import torch.nn.functional as F
soft_t = F.softmax(t_logits / T, dim=-1)
soft_s = F.log_softmax(s_logits / T, dim=-1)
kd = F.kl_div(soft_s, soft_t, reduction="batchmean") * T * T
loss = alpha * kd + (1 - alpha) * F.cross_entropy(s_logits, y)
${"```"}

**Operator fusion** combines adjacent ops (for example matmul + bias + activation, or normalization folded into a preceding convolution) into one kernel to avoid writing intermediates to memory. Runtimes like TensorRT and torch.compile do this automatically; for memory-bound ops it is often the biggest win.

Choosing: need smaller memory and have training budget, distill or prune structurally; need lower latency without retraining, fuse and quantize; always measure latency on target hardware, since fewer FLOPs does not guarantee faster.`,
    whyItMatters: "Edge robots and cost-sensitive serving fleets cannot run the biggest model. Picking the right compression technique, and proving it with measurements, is a recurring task in applied AI infrastructure.",
    estimatedMinutes: 45,
    exercise: `Mac CPU, PyTorch.

1. Train (or just initialize) a small MLP on a toy dataset such as sklearn digits.
2. Apply torch.nn.utils.prune.l1_unstructured at 50 percent and 90 percent sparsity to the Linear layers and evaluate accuracy at each.
3. Count the actual fraction of zero weights and compare CPU latency before and after (note whether it improved).
4. Write a distillation loss as above and train a half-width student; compare accuracy against the teacher and a student trained without distillation.

Done when: you have accuracy at 0, 50 and 90 percent sparsity, the latency observation, and the distilled versus plain student accuracy.`,
    advancedChallenge: `Implement structured pruning by removing the lowest-norm hidden neurons from a Linear layer and rebuilding smaller Linear layers (adjust the next layer's input dimension). Verify real latency drops and fine-tune to recover accuracy.`,
    resourceIds: ["pytorch-docs", "tensorrt-docs", "onnxruntime"],
    questions: [
      { type: "mcq", prompt: "Which pruning type most reliably speeds up inference on ordinary dense hardware?", options: ["Structured pruning (channels or heads)", "Unstructured random weight zeroing", "Increasing the batch size", "Adding dropout"], answer: "Structured pruning (channels or heads)", explanation: "Removing whole structures yields genuinely smaller dense tensors. Unstructured zeros still compute unless sparse kernels exist." },
      { type: "truefalse", prompt: "In knowledge distillation the student is trained to match the teacher's softened output distribution.", answer: "true", explanation: "A temperature softens logits so the student learns relative class similarities, not just the argmax." },
      { type: "fill", prompt: "NVIDIA Ampere supports ____ structured sparsity (two nonzeros per four values).", answer: "2:4", explanation: "The 2:4 pattern lets sparse tensor cores skip half the multiplications." },
      { type: "mcq", prompt: "What is the main benefit of fusing matmul, bias and activation into one kernel?", options: ["Avoids writing and rereading intermediates in memory", "Increases model parameters", "Improves training accuracy", "Removes the need for calibration"], answer: "Avoids writing and rereading intermediates in memory", explanation: "Fusion keeps intermediates in registers, cutting DRAM traffic for memory-bound ops." }
    ],
    flashcards: [
      { front: "Structured vs unstructured pruning?", back: "Structured removes whole channels, heads or layers (real speedups). Unstructured zeroes individual weights (smaller storage, speedup only with sparse hardware support)." },
      { front: "What is knowledge distillation?", back: "Training a small student model to mimic a large teacher's outputs, usually with a temperature-softened KL loss." },
      { front: "Why does fusion help?", back: "It removes memory round trips between consecutive ops, which matters most for memory-bound operations." }
    ]
  },
  {
    skillId: "gpu-inference-latency",
    title: "Inference Latency: p50, p99 and Measuring Correctly",
    objective: "Measure inference latency with proper warm-up and percentiles, and reason about batching and queueing effects.",
    explanation: `Averages hide tail behavior. Report **percentiles**: p50 (median), p95, p99. A service with 20 ms p50 and 400 ms p99 feels broken to 1 percent of users, and with fan-out across many calls the tail dominates.

**Measure correctly:**

- **Warm up**: the first runs include lazy initialization, cache fills, JIT and cuDNN autotuning. Discard them.
- **Synchronize**: GPU calls are asynchronous, so call ${"`"}torch.cuda.synchronize()${"`"} (or use CUDA events) before reading the clock.
- **Use a monotonic clock** (${"`"}time.perf_counter${"`"}).
- Run enough iterations (hundreds to thousands) for stable tail percentiles.
- Measure **end to end** (preprocess, transfer, execute, postprocess) as well as model-only.

${"```"}python
import time, numpy as np
lat = []
for _ in range(1000):
    t0 = time.perf_counter()
    run_once()
    lat.append((time.perf_counter() - t0) * 1000)
print(np.percentile(lat, [50, 95, 99]))
${"```"}

**Latency vs throughput**: batching raises throughput but adds queueing delay. **Little's law** relates them: in-flight requests L = arrival rate lambda x average time in system W. Under load, queueing makes latency explode as utilization nears 100 percent, so provision headroom (many teams target 60 to 70 percent utilization).

**Coordinated omission**: a closed-loop benchmark that waits for each response before sending the next hides the queueing a real open-loop client would see. Use fixed-rate load generation.`,
    whyItMatters: "Service level objectives for AI products are stated in p99 latency, and robot perception loops need hard frame deadlines. Wrong benchmarking leads to bad capacity plans and missed deadlines.",
    estimatedMinutes: 45,
    exercise: `Runs on a Mac CPU.

1. Take any model from earlier lessons (or a function that does a NumPy matmul of size 512).
2. Write a benchmark harness that does 10 warm-up runs, then 2000 timed runs with time.perf_counter, and prints p50, p95, p99, max and mean.
3. Run it once with the machine idle and once while a CPU-heavy process runs in another terminal. Compare tail percentiles.
4. Write down which statistic changed most.

Done when: you have both percentile sets and a one-line explanation of why the tail moved more than the median.`,
    advancedChallenge: `Build an open-loop load generator with asyncio that sends requests at a fixed rate (Poisson arrivals) to a simulated server with a single worker and 10 ms service time. Plot p99 latency versus arrival rate and show the knee as utilization approaches 100 percent.`,
    resourceIds: ["nsight", "pytorch-docs", "brendan-gregg-perf"],
    questions: [
      { type: "mcq", prompt: "Why must you call torch.cuda.synchronize() (or use CUDA events) when timing GPU inference?", options: ["GPU launches are asynchronous", "It frees GPU memory", "It speeds up the kernel", "It enables FP16"], answer: "GPU launches are asynchronous", explanation: "Without synchronization the timer stops before the GPU has finished the work." },
      { type: "truefalse", prompt: "A low average latency guarantees a good p99 latency.", answer: "false", explanation: "A few slow requests barely move the mean but define the tail. Always report percentiles." },
      { type: "output", prompt: "Little's law: arrival rate is 200 requests/s and average time in system is 0.05 s. How many requests are in flight on average?", code: "L = lambda * W\nlambda = 200, W = 0.05", options: ["4", "10", "40", "250"], answer: "10", explanation: "L = 200 * 0.05 = 10 requests in the system on average." },
      { type: "fill", prompt: "Discarding the first few runs before timing is called a ____ period.", answer: "warm-up|warmup|warm up", explanation: "Warm-up absorbs lazy initialization, JIT and cache effects that would distort timing." }
    ],
    flashcards: [
      { front: "Why report p99 and not just the mean?", back: "The tail reflects the worst experiences and dominates under fan-out; the mean hides it." },
      { front: "State Little's law.", back: "L = lambda * W: average in-flight requests equals arrival rate times average time in system." },
      { front: "What is coordinated omission?", back: "A closed-loop benchmark that waits for each response before sending the next, hiding queueing delay that real clients would see." }
    ]
  },
  {
    skillId: "gpu-ai-infra",
    title: "AI Infrastructure Fundamentals: Serving, Scheduling and Observability",
    objective: "Describe the components of a GPU model-serving stack and how it scales and is monitored.",
    explanation: `A production model-serving stack has these parts:

- **Model server**: loads the model onto GPUs and exposes an API (HTTP or gRPC). Examples include Triton Inference Server, vLLM for LLMs, TorchServe, or a custom FastAPI service. Features to look for: dynamic batching, multiple model instances per GPU, and model versioning.
- **Container image**: pinned CUDA, driver-compatible runtime and model weights fetched at start or baked in. The host needs the NVIDIA driver and the NVIDIA Container Toolkit so containers see GPUs (${"`"}docker run --gpus all${"`"}).
- **Orchestrator**: Kubernetes with the NVIDIA device plugin schedules pods that request ${"`"}nvidia.com/gpu: 1${"`"} in resource limits. GPUs are scheduled as whole units unless you use MIG (Multi-Instance GPU) or time-slicing.
- **Autoscaling**: scale on a meaningful signal such as queue depth or request concurrency, not CPU. GPU nodes are slow to start (image pull, model load), so keep a warm pool or scale ahead of demand.
- **Observability**: request rate, error rate, latency percentiles, GPU utilization, GPU memory, batch size distribution. NVIDIA DCGM exposes GPU metrics, often scraped by Prometheus.

${"```"}yaml
resources:
  limits:
    nvidia.com/gpu: 1
${"```"}

Cost is dominated by GPU idle time, so utilization, batching and right-sizing matter. Use health checks that verify the model is actually loaded, and plan rollouts so a bad model version can be reverted quickly.`,
    whyItMatters: "This is the day-to-day surface of AI infrastructure roles: keeping GPU fleets busy, reliable and observable. Your embedded systems habits (determinism, watchdogs, fault handling) transfer directly to reliability in serving.",
    estimatedMinutes: 60,
    exercise: `On your Mac with Docker.

1. Wrap your ONNX Runtime CPU model from the ONNX lesson in a small FastAPI app with /predict and /healthz endpoints.
2. Add a Prometheus-style /metrics endpoint exposing a request counter and a latency histogram (prometheus_client library).
3. Containerize it with a Dockerfile and run it with Docker.
4. Use a simple load script (Python requests or hey if installed) to send 500 requests and inspect the metrics.

Done when: the container serves predictions, /healthz returns OK only after the model is loaded, and /metrics shows nonzero counters and a latency histogram.`,
    advancedChallenge: `Write (without necessarily deploying) a Kubernetes Deployment, Service and HorizontalPodAutoscaler manifest for the service requesting one GPU per pod, with readiness and liveness probes. Explain in comments which custom metric you would autoscale on and why not CPU.`,
    resourceIds: ["docker-docs", "onnxruntime", "cuda-docs"],
    questions: [
      { type: "mcq", prompt: "How does a Kubernetes pod request one NVIDIA GPU?", options: ["nvidia.com/gpu: 1 in resource limits", "cpu: gpu in annotations", "A privileged container only", "By naming the pod gpu-pod"], answer: "nvidia.com/gpu: 1 in resource limits", explanation: "The NVIDIA device plugin advertises nvidia.com/gpu as an extended resource that pods request in limits." },
      { type: "truefalse", prompt: "CPU utilization is always the best signal for autoscaling GPU inference services.", answer: "false", explanation: "GPU services are better scaled on queue depth, concurrency or latency, since CPU usage may stay low while the GPU is saturated." },
      { type: "fill", prompt: "NVIDIA's toolkit that exposes GPU metrics such as utilization and memory for monitoring is called ____.", answer: "DCGM", explanation: "Data Center GPU Manager (DCGM) and its exporter feed GPU metrics into Prometheus." },
      { type: "mcq", prompt: "What does dynamic batching in a model server do?", options: ["Groups concurrent requests into one forward pass", "Changes the model architecture", "Compresses weights", "Moves the model to CPU"], answer: "Groups concurrent requests into one forward pass", explanation: "It raises GPU utilization by combining requests that arrive within a short window." }
    ],
    flashcards: [
      { front: "What do you need so Docker containers can use NVIDIA GPUs?", back: "The host NVIDIA driver plus the NVIDIA Container Toolkit, then run with --gpus." },
      { front: "Why is GPU autoscaling harder than CPU?", back: "Nodes are slow to start (image pull, model load) and GPUs are expensive, so you need good signals and warm capacity." },
      { front: "Key metrics for a serving stack?", back: "Request rate, errors, latency percentiles, GPU utilization and memory, batch size, queue depth." }
    ]
  },
  {
    skillId: "gpu-distributed",
    title: "Distributed Computing: Parallelism Strategies and Collectives",
    objective: "Distinguish data, tensor and pipeline parallelism and explain the collectives and interconnects they rely on.",
    explanation: `When a model or dataset exceeds one GPU, work is split across devices.

**Data parallelism (DP)**: every GPU holds a full model copy and processes a different slice of the batch. After the backward pass, gradients are averaged with an **all-reduce** so the replicas stay identical. PyTorch's DistributedDataParallel does this and overlaps communication with backward compute.

**Model parallelism** splits the model itself:
- **Tensor parallelism**: split individual matrices across GPUs; needs frequent communication, so it is used within a node over fast links.
- **Pipeline parallelism**: put consecutive layers on different GPUs and stream micro-batches through; idle time at start and end is the "pipeline bubble".
- **Sharded data parallelism** (FSDP, ZeRO) shards parameters, gradients and optimizer state across GPUs to save memory.

**Collectives** are the communication primitives: all-reduce, broadcast, all-gather, reduce-scatter. NCCL is NVIDIA's library implementing them. A ring all-reduce over N GPUs transfers about 2 * (N - 1) / N times the data size per GPU, nearly independent of N, which is why it scales well.

${"```"}python
import torch.distributed as dist
dist.init_process_group("nccl")
dist.all_reduce(tensor, op=dist.ReduceOp.SUM)
${"```"}

**Interconnects matter**: NVLink inside a node offers much higher bandwidth than PCIe, and across nodes InfiniBand or fast Ethernet is used. Communication time can erase the benefit of extra GPUs, which is Amdahl's law again.`,
    whyItMatters: "Training and serving large models is a distributed systems problem. Knowing which parallelism fits which bottleneck (memory versus compute versus network) is central to AI infrastructure design reviews.",
    estimatedMinutes: 60,
    exercise: `Mac CPU is fine: PyTorch supports the gloo backend on CPU.

1. Write a script using torch.distributed with backend "gloo" and torch.multiprocessing.spawn to start 4 processes on your laptop.
2. Each rank creates a tensor filled with its rank value; call all_reduce (SUM) and print the result on each rank. Then try broadcast from rank 0 and all_gather.
3. Implement a toy data-parallel step by hand: each rank computes a gradient on its own data shard for a linear regression, all_reduce averages it, and all ranks apply the same update.

Done when: all ranks print identical parameters after 50 steps and the loss decreases.`,
    advancedChallenge: `Implement ring all-reduce yourself with point-to-point torch.distributed send and recv across 4 ranks (scatter-reduce then all-gather phases). Verify it matches dist.all_reduce and compute the bytes sent per rank.`,
    resourceIds: ["pytorch-docs", "cuda-docs", "mit-ocw"],
    questions: [
      { type: "mcq", prompt: "In data parallelism, what is synchronized across GPUs after each backward pass?", options: ["Gradients (via all-reduce)", "Input images", "Python processes", "Compiler flags"], answer: "Gradients (via all-reduce)", explanation: "Averaged gradients keep all model replicas identical after the optimizer step." },
      { type: "truefalse", prompt: "Pipeline parallelism places different layers on different devices and can suffer idle time called the pipeline bubble.", answer: "true", explanation: "Early and late stages wait while the pipeline fills and drains; micro-batching reduces the bubble." },
      { type: "fill", prompt: "NVIDIA's library implementing collectives like all-reduce on GPUs is ____.", answer: "NCCL", explanation: "NCCL (NVIDIA Collective Communications Library) is the standard backend for GPU collectives." },
      { type: "mcq", prompt: "Why is tensor parallelism usually kept within a single node?", options: ["It needs very frequent communication that needs high-bandwidth links like NVLink", "It cannot use GPUs on other nodes by definition of CUDA", "It requires CPU-only training", "It uses less memory than data parallelism"], answer: "It needs very frequent communication that needs high-bandwidth links like NVLink", explanation: "Splitting each matmul requires collectives every layer, so slow inter-node links would dominate." }
    ],
    flashcards: [
      { front: "Data vs tensor vs pipeline parallelism?", back: "Data: replicate model, split batch. Tensor: split matrices across GPUs. Pipeline: put consecutive layers on different GPUs and stream micro-batches." },
      { front: "What does all-reduce do?", back: "Combines (for example sums) a tensor from all ranks and leaves the result on every rank." },
      { front: "Why does ring all-reduce scale well?", back: "Each GPU transfers about 2 * (N - 1) / N of the data, roughly constant in N, and uses bandwidth in a balanced way." }
    ]
  }
];
