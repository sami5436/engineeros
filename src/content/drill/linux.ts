import type { DrillUnitSeed } from "../types";

export const linuxDrill: DrillUnitSeed[] = [
  {
    skillId: "linux-internals",
    levels: [
      [
        {
          teach:
            "An operating system has one special program, the **kernel**. It controls the hardware (CPU, memory, disks, network cards) and decides who gets to use it. Everything else, your editor, your compiler, your own programs, runs in **user space**, where code has limited privileges and cannot touch hardware directly.\n\nThis split protects the system: a bug in your program crashes your program, not the whole machine.",
          question: {
            type: "mcq",
            prompt: "Your C program wants to read from a disk. What must it do?",
            options: ["Ask the kernel, which talks to the disk for it", "Talk to the disk controller directly", "Switch itself into kernel space and run the driver code", "Copy the disk into its own memory first"],
            answer: "Ask the kernel, which talks to the disk for it",
            explanation: "User-space code is not allowed to touch hardware, so it asks the kernel to do it. Programs cannot simply promote themselves into kernel space.",
          },
        },
        {
          teach:
            "When a Linux machine powers on, **firmware** runs first and starts a **bootloader**. The bootloader loads the kernel into memory and starts it. The kernel sets up memory and drivers, then launches the very first user-space program.\n\nThat first program always gets **process ID (PID) 1**. Every other process on the system descends from it.",
          question: {
            type: "fill",
            prompt: "What PID does the first user-space process get?",
            answer: "1|pid 1",
            explanation: "The kernel starts exactly one process by itself, and it is PID 1. All other processes are started by it or by its descendants.",
          },
        },
        {
          teach:
            "PID 1 is the **init system**. Its job is to start and supervise the **services** (background programs) that make the machine useful: networking, logging, a login prompt, your own daemons.\n\nOn most desktop and server Linux distributions the init system is **systemd**. Smaller embedded systems often use something simpler, such as BusyBox init.",
          question: {
            type: "mcq",
            prompt: "What is the main job of the init system?",
            options: ["Start and supervise services after the kernel boots", "Load the kernel from disk into memory, then start it", "Translate virtual addresses to physical ones", "Compile programs the user writes"],
            answer: "Start and supervise services after the kernel boots",
            explanation: "Loading the kernel is the bootloader's job, and address translation is done by the kernel and the CPU. Init runs after the kernel is already up.",
          },
        },
        {
          teach:
            "Linux organizes everything in a single tree of directories that starts at the **root**, written `/`. There are no drive letters. Some well-known places:\n\n- `/etc`: system configuration files\n- `/home`: users' personal files\n- `/dev`: device files that represent hardware\n- `/proc`: live information about the kernel and processes\n\nOther disks and partitions are **mounted** (attached) somewhere into this one tree.",
          question: {
            type: "mcq",
            prompt: "Where would you normally look for system-wide configuration files?",
            options: ["/etc", "/dev", "/proc", "/home"],
            answer: "/etc",
            explanation: "`/etc` holds configuration. `/dev` is hardware devices, `/proc` is live kernel and process info, and `/home` is user data.",
          },
        },
      ],
      [
        {
          teach:
            "You can ask a running system about itself from the shell. `uname -r` prints the **kernel release** (its version string), and `uname -m` prints the CPU architecture such as `x86_64` or `aarch64`.\n\n```sh\n$ uname -r\n6.5.0-generic\n$ uname -m\nx86_64\n```\n\nThese are the first commands to run when you log into an unfamiliar board or server.",
          question: {
            type: "mcq",
            prompt: "Which command tells you the CPU architecture of the machine you are logged into?",
            options: ["uname -m", "cat /etc/os-release", "ls /dev", "ps -p 1"],
            answer: "uname -m",
            explanation: "`uname -m` prints the machine architecture. `uname -r` is the kernel version, which is a different fact.",
          },
        },
        {
          teach:
            "`/proc` is a **virtual filesystem**: the kernel generates its contents on the fly. Each running process has a directory `/proc/<pid>/`, and `/proc/self` always points at the process reading it.\n\n```sh\ncat /proc/cpuinfo        # CPU details\ncat /proc/meminfo        # memory totals\ncat /proc/self/status    # info about this very process\n```\n\n`/sys` is a sibling that exposes devices and kernel settings in a structured way.",
          question: {
            type: "mcq",
            prompt: "Where do you look for live details about the process with PID 4242?",
            options: ["/proc/4242/", "/etc/4242/", "/var/run/4242/", "/home/4242/"],
            answer: "/proc/4242/",
            explanation: "The kernel publishes per-process information under `/proc/<pid>/`. The other directories do not hold process state.",
          },
        },
        {
          teach:
            "On systemd machines you manage services with `systemctl` and read their logs with `journalctl`.\n\n```sh\nsystemctl status sshd        # is it running?\nsystemctl restart myapp      # restart a service\njournalctl -u myapp          # logs for one unit\njournalctl -u myapp -f       # follow logs live\n```\n\nA **unit** is systemd's word for one managed thing, most often a service.",
          question: {
            type: "mcq",
            prompt: "Your service `myapp` is crashing. Which command shows its logs?",
            options: ["journalctl -u myapp", "systemctl show myapp --logs", "uname -u myapp", "cat /proc/myapp"],
            answer: "journalctl -u myapp",
            explanation: "`journalctl -u <unit>` filters the journal to one unit. `systemctl status` shows state and a few recent lines, but there is no `systemctl logs` command.",
          },
        },
        {
          teach:
            "Hardware shows up as files in `/dev`. `ls -l` reveals the kind of file in its first character: `c` is a **character device** (a stream of bytes, like a serial port), `b` is a **block device** (fixed-size chunks, like a disk), and `-` is a normal file.\n\n```sh\n$ ls -l /dev/null /dev/sda\ncrw-rw-rw- 1 root root 1, 3 ... /dev/null\nbrw-rw---- 1 root disk 8, 0 ... /dev/sda\n```",
          question: {
            type: "truefalse",
            prompt: "A device file whose `ls -l` line starts with `b` is a block device, such as a disk.",
            answer: "true",
            explanation: "`b` marks block devices and `c` marks character devices. Serial ports are character devices, disks are block devices.",
          },
        },
      ],
      [
        {
          teach:
            "A disk driver cannot be used until the root filesystem is mounted, but mounting needs drivers. Linux solves this chicken-and-egg problem with an **initramfs**: a small filesystem loaded into RAM by the bootloader along with the kernel. It holds the few drivers and tools needed to find and mount the real root filesystem, then hands control over to it.",
          question: {
            type: "mcq",
            prompt: "Why does a boot often include an initramfs?",
            options: ["It carries the drivers needed to mount the real root filesystem", "It replaces the kernel after boot finishes", "It stores user files for faster login", "It is where systemd keeps its logs"],
            answer: "It carries the drivers needed to mount the real root filesystem",
            explanation: "The initramfs exists to bridge the gap before the real root is reachable. It does not replace the kernel or store user data.",
          },
        },
        {
          teach:
            "The kernel keeps its own log in a ring buffer: messages about hardware detection, driver errors and boot progress. Read it with `dmesg`.\n\n```sh\ndmesg | tail -20\ndmesg -w        # follow new messages\n```\n\nOn many systems unprivileged users are blocked from reading it, so you may need `sudo`. When a device will not work, `dmesg` is the first place to look.",
          question: {
            type: "mcq",
            prompt: "A USB device is not detected. Where is the best first place to look for kernel-level errors?",
            options: ["dmesg", "/etc/passwd", "uname -r", "ls /home"],
            answer: "dmesg",
            explanation: "Driver and hardware messages go to the kernel log, which `dmesg` prints. The other options do not contain kernel messages.",
          },
        },
        {
          teach:
            "Not every directory lives on a disk. `/proc`, `/sys` and often `/dev` and `/tmp` are **virtual** or memory-backed filesystems. Use `findmnt` or `mount` to see what is attached where.\n\n```sh\nfindmnt /proc\nfindmnt /\n```\n\nReading `/proc/meminfo` does not read a disk. The kernel builds the answer when you ask.",
          question: {
            type: "truefalse",
            prompt: "Files under `/proc` are stored on the disk and take up disk space.",
            answer: "false",
            explanation: "`/proc` is a virtual filesystem generated by the kernel on demand. That is also why most of its files show a size of zero.",
          },
        },
        {
          teach:
            "PID 1 has special duties. When a process dies, its parent should **reap** it by reading its exit status. If a parent dies first, its children become **orphans** and are adopted by PID 1, which reaps them when they exit.\n\nThis matters in containers: if your app is PID 1 inside one and never reaps adopted children, dead processes pile up as **zombies**.",
          question: {
            type: "mcq",
            prompt: "Your app runs as PID 1 in a container and zombie processes keep accumulating. What is the likely cause?",
            options: ["It never reaps orphaned children adopted by PID 1", "The kernel ran out of PIDs below 1", "The root filesystem is mounted read-only", "dmesg is full of messages"],
            answer: "It never reaps orphaned children adopted by PID 1",
            explanation: "Orphans are re-parented to PID 1, so PID 1 must wait on them. Filesystem and log state do not create zombies.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-processes-threads",
    levels: [
      [
        {
          teach:
            "A **process** is a running instance of a program. The program is a file on disk, the process is that file alive in memory. Each process gets its own **address space** (its private view of memory), its own **PID**, and its own set of open files.\n\nTwo processes running the same program are still separate: one cannot read the other's variables by accident.",
          question: {
            type: "mcq",
            prompt: "You start the same program twice. What do you have?",
            options: ["Two processes with separate memory", "One process with two copies of memory", "Two processes sharing all variables", "One process with two PIDs"],
            answer: "Two processes with separate memory",
            explanation: "Each run creates its own process with a private address space. Sharing only happens if you set it up on purpose.",
          },
        },
        {
          teach:
            "A **thread** is a unit of execution inside a process. A process always has at least one thread, and can start more. Threads in the same process **share** the same memory (globals and heap), but each thread has its **own stack** and its own CPU registers.\n\nSharing makes communication easy, but it also means two threads can step on the same data.",
          question: {
            type: "truefalse",
            prompt: "Two threads in the same process can both read and write the same global variable.",
            answer: "true",
            explanation: "Threads share their process's address space, including globals and the heap. That is the main difference from separate processes.",
          },
        },
        {
          teach:
            "On Linux you create a new process with the system call `fork()`. It makes a near-exact copy of the calling process. The twist: `fork()` returns **twice**, once in each process.\n\n- In the **child**, it returns `0`.\n- In the **parent**, it returns the child's PID.\n\nThat return value is how each copy knows which one it is.",
          question: {
            type: "fill",
            prompt: "What does `fork()` return inside the child process?",
            answer: "0|zero",
            explanation: "The child gets 0 and the parent gets the child's PID, so code can branch with `if (pid == 0)`. A negative value means fork failed.",
          },
        },
        {
          teach:
            "A forked child is just a copy of the parent. To run a different program, the child calls one of the **exec** functions, which replaces its code and memory with a new program. The PID stays the same.\n\nThe parent calls **wait** to pause until the child finishes and to collect its **exit status**. This fork, exec, wait pattern is exactly how a shell runs `ls`.",
          question: {
            type: "mcq",
            prompt: "When a shell runs `ls`, what is the usual sequence?",
            options: ["fork a child, exec ls in it, wait for it", "create a thread that runs ls", "wait first, then exec, then fork", "exec ls in the shell, then fork a child to print the output"],
            answer: "fork a child, exec ls in it, wait for it",
            explanation: "If the shell exec'd `ls` directly it would replace itself and vanish. It forks first so only the child is replaced.",
          },
        },
      ],
      [
        {
          teach:
            "Here is `fork` and `waitpid` together. The parent waits, so the output order is guaranteed.\n\n```c\npid_t p = fork();\nif (p == 0) {\n  printf(\"child\\n\");\n  return 0;\n}\nwaitpid(p, NULL, 0);\nprintf(\"parent\\n\");\n```\n\n`waitpid(p, &status, 0)` blocks until child `p` exits. Without the wait, the two lines could print in either order.",
          question: {
            type: "output",
            prompt: "What does this program print?",
            code: "pid_t p = fork();\nif (p == 0) {\n  printf(\"child\\n\");\n  return 0;\n}\nwaitpid(p, NULL, 0);\nprintf(\"parent\\n\");",
            options: ["child, then parent", "parent, then child", "child only", "parent only"],
            answer: "child, then parent",
            explanation: "The parent blocks in `waitpid` until the child has printed and exited. Only then does it print `parent`.",
          },
        },
        {
          teach:
            "`execlp` replaces the process with a new program. If it succeeds it **never returns**. So code right after it only runs on failure, and the child should exit immediately.\n\n```c\nif (p == 0) {\n  execlp(\"echo\", \"echo\", \"hi\", (char *)NULL);\n  _exit(127); // only reached if exec failed\n}\n```\n\nThe argument list ends with a null pointer. Use `_exit` in a forked child so buffered output is not flushed twice.",
          question: {
            type: "mcq",
            prompt: "In the snippet, when does `_exit(127)` run?",
            options: ["Only when execlp fails", "After echo finishes printing", "Every time, before execlp", "Only in the parent"],
            answer: "Only when execlp fails",
            explanation: "A successful exec replaces the process image, so the next line never executes. Reaching it means exec failed.",
          },
        },
        {
          teach:
            "POSIX threads (**pthreads**) are the standard thread API on Linux. You pass `pthread_create` a function that takes and returns `void *`, and later join the thread.\n\n```c\nvoid *work(void *arg) { return NULL; }\n\npthread_t t;\npthread_create(&t, NULL, work, NULL);\npthread_join(t, NULL);\n```\n\nCompile with the `-pthread` flag so the right library and settings are used.",
          question: {
            type: "fill",
            prompt: "Which compiler flag should you pass when building pthread code with gcc?",
            answer: "-pthread|pthread",
            explanation: "`-pthread` sets up both compilation and linking for threads. Forgetting it can produce link errors or subtle misbehavior.",
          },
        },
        {
          teach:
            "The **scheduler** decides which thread runs on each CPU. By default Linux threads use a fair time-sharing policy called `SCHED_OTHER`, adjustable with the **nice** value. For timing-critical work there are real-time policies:\n\n- `SCHED_FIFO`: runs until it blocks, yields, or a higher priority thread appears\n- `SCHED_RR`: like FIFO, but equal-priority threads take turns\n\nThe `chrt` command sets them, and they normally need elevated privileges.",
          question: {
            type: "mcq",
            prompt: "Two SCHED_FIFO threads of the same priority are both ready. The first one never blocks. What happens to the second?",
            options: ["It keeps waiting for the first to block or yield", "It gets a time slice after a few milliseconds", "The kernel kills the first thread", "It takes turns with the first, since their priorities match"],
            answer: "It keeps waiting for the first to block or yield",
            explanation: "FIFO has no time slicing among equal priorities, that is what `SCHED_RR` adds. Time-sliced round robin is not FIFO behavior.",
          },
        },
      ],
      [
        {
          teach:
            "When a child exits, the kernel keeps a small record of its exit status until the parent collects it with `wait`. A child in that state is a **zombie**, shown as `Z` in `ps`. It uses no CPU but holds a PID slot.\n\nA parent that never calls `wait` leaks zombies. You cannot kill a zombie, because it is already dead. You fix the parent, or end the parent so PID 1 adopts and reaps them.",
          question: {
            type: "mcq",
            prompt: "`ps` shows many `Z` processes under your server. What is the real fix?",
            options: ["Make the parent call wait or waitpid on its children", "Send SIGKILL to each zombie", "Increase the nice value of the zombies", "Reboot the kernel module"],
            answer: "Make the parent call wait or waitpid on its children",
            explanation: "Zombies are already dead, so signals do nothing. Only the parent collecting the status (or the parent exiting) removes them.",
          },
        },
        {
          teach:
            "Copying a whole address space on `fork` would be slow, so Linux uses **copy-on-write** (COW). Parent and child initially share the same physical memory pages, marked read-only. Only when one of them writes to a page does the kernel make a private copy of that page.\n\nThis is why `fork` followed quickly by `exec` is cheap even for a big process.",
          question: {
            type: "truefalse",
            prompt: "Right after `fork`, the kernel immediately copies all of the parent's memory for the child.",
            answer: "false",
            explanation: "Pages are shared and copied lazily, only when written. Eager copying would make `fork` expensive for large processes.",
          },
        },
        {
          teach:
            "Mixing `fork` and threads is dangerous. In a multithreaded program, `fork` copies **only the calling thread** into the child. If another thread held a lock (such as `malloc`'s internal lock) at that moment, the child inherits that lock held forever with nobody to release it.\n\nThe safe rule: in the child of a multithreaded program, do almost nothing before `exec`.",
          question: {
            type: "mcq",
            prompt: "Why can calling `malloc` in the child right after `fork` in a threaded program deadlock?",
            options: ["Another thread may have held malloc's lock, and that thread does not exist in the child", "fork gives the child a smaller heap", "malloc is a system call and fork blocks it", "Threads are copied but lose their stacks"],
            answer: "Another thread may have held malloc's lock, and that thread does not exist in the child",
            explanation: "Only the forking thread survives, but locks are copied in whatever state they were. A lock held by a vanished thread never unlocks.",
          },
        },
        {
          teach:
            "A real-time thread that never blocks can starve everything at lower priority on that CPU, including the shell you would use to stop it. Linux reduces this danger with **RT throttling**: by default the kernel limits how much CPU time real-time tasks may use per period, so ordinary tasks still get some.\n\nStill, give real-time threads a design where they block on events rather than spin.",
          question: {
            type: "mcq",
            prompt: "Which design is safest for a high-priority SCHED_FIFO thread?",
            options: ["Block waiting for an event, do work, block again", "Busy-loop checking a flag for lowest latency", "Poll for work in a loop and call sched_yield between checks", "Run at the highest priority and nice -20"],
            answer: "Block waiting for an event, do work, block again",
            explanation: "A thread that blocks gives lower priorities a chance to run. A spinning FIFO thread can lock out the rest of that CPU.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-virtual-memory",
    levels: [
      [
        {
          teach:
            "Every process sees memory as if it owned a huge private range of addresses. These are **virtual addresses**. The real chips in your machine have **physical addresses**. The kernel and CPU translate between them behind the scenes.\n\nThis gives isolation: address `0x1000` in process A and address `0x1000` in process B point to different physical memory.",
          question: {
            type: "mcq",
            prompt: "Process A and process B both use virtual address 0x1000. What does that mean?",
            options: ["They usually map to different physical memory", "They overwrite each other's data", "Only one of them is allowed to run", "They are guaranteed to share it"],
            answer: "They usually map to different physical memory",
            explanation: "Each process has its own virtual-to-physical mapping, so the same number means different places. Sharing only happens if explicitly arranged.",
          },
        },
        {
          teach:
            "Memory is not translated byte by byte. It is divided into fixed-size chunks called **pages**. On common x86-64 and ARM Linux systems a page is **4096 bytes** (4 KB), though other sizes exist. The matching chunk of physical RAM is called a **frame**.\n\nThe kernel hands out and moves memory one page at a time.",
          question: {
            type: "fill",
            prompt: "How many bytes is a typical page on x86-64 Linux?",
            answer: "4096|4 KB|4KB|4k",
            explanation: "4 KB, which is 4096 bytes, is the usual base page size. Bigger sizes exist but are not the default.",
          },
        },
        {
          teach:
            "The **page table** is a data structure, one per process, that records which physical frame each virtual page maps to. The CPU has a hardware unit, the **MMU** (memory management unit), that consults it on every memory access.\n\nIf a virtual page has no valid entry, the access cannot complete normally, and the CPU asks the kernel what to do.",
          question: {
            type: "mcq",
            prompt: "What does the page table store?",
            options: ["The mapping from virtual pages to physical frames", "The list of files a process has open", "The contents of every variable", "The order threads are scheduled in"],
            answer: "The mapping from virtual pages to physical frames",
            explanation: "It is a translation map, not the data itself. File lists and scheduling are tracked elsewhere.",
          },
        },
        {
          teach:
            "A **page fault** happens when a program touches a virtual page that is not currently mapped to RAM. It is not always an error. The kernel looks at why:\n\n- the page is valid but not loaded yet: the kernel loads it and the program continues unaware\n- the address is not valid at all: the kernel sends the process **SIGSEGV** (segmentation fault)",
          question: {
            type: "truefalse",
            prompt: "Every page fault means the program has a bug and will crash.",
            answer: "false",
            explanation: "Many faults are routine, the kernel fixes them and resumes the program. Only accesses to invalid addresses end in SIGSEGV.",
          },
        },
      ],
      [
        {
          teach:
            "`mmap` asks the kernel for a region of virtual memory. This call requests 1 MB of fresh, zeroed memory not backed by a file:\n\n```c\nvoid *p = mmap(NULL, 1 << 20,\n               PROT_READ | PROT_WRITE,\n               MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);\nif (p == MAP_FAILED) { perror(\"mmap\"); }\n```\n\nOn failure `mmap` returns the special value `MAP_FAILED`, not `NULL`.",
          question: {
            type: "mcq",
            prompt: "How should you check whether `mmap` failed?",
            options: ["Compare the result to MAP_FAILED", "Compare the result to NULL", "Check that the result is above zero", "Call fsync on it"],
            answer: "Compare the result to MAP_FAILED",
            explanation: "`MAP_FAILED` is `(void *)-1`, so a NULL check would miss failures. It is the one error value `mmap` uses.",
          },
        },
        {
          teach:
            "`mmap` can also map a **file** into memory, so you read it through a pointer instead of calling `read`. Pass the file's descriptor instead of `-1`.\n\n```c\nint fd = open(\"data.bin\", O_RDWR);\nchar *m = mmap(NULL, len, PROT_READ | PROT_WRITE,\n               MAP_SHARED, fd, 0);\nm[0] = 'X';  // changes the file\n```\n\nWith `MAP_SHARED`, writes reach the file. With `MAP_PRIVATE`, they stay a private copy.",
          question: {
            type: "truefalse",
            prompt: "With `MAP_PRIVATE`, writing through the mapping modifies the underlying file.",
            answer: "false",
            explanation: "`MAP_PRIVATE` gives copy-on-write semantics, so your changes stay in your process. `MAP_SHARED` is the one that carries writes to the file.",
          },
        },
        {
          teach:
            "To see a process's regions, read `/proc/<pid>/maps`. Each line is one mapped region: its address range, permissions (`r`, `w`, `x`, plus `p` for private or `s` for shared), and what backs it, such as a file, `[heap]` or `[stack]`.\n\n```sh\ncat /proc/self/maps\n```\n\nIt is a quick way to find where a library was loaded or confirm a mapping exists.",
          question: {
            type: "mcq",
            prompt: "Which file lists the memory regions mapped into process 812?",
            options: ["/proc/812/maps", "/proc/812/cmdline", "/etc/maps/812", "/dev/812"],
            answer: "/proc/812/maps",
            explanation: "`maps` is the per-process memory map. `cmdline` shows the command line, which is a different thing.",
          },
        },
        {
          teach:
            "Two numbers describe a process's memory, and they differ a lot. **VSZ** (virtual size) is all the address space it has mapped. **RSS** (resident set size) is how much is actually sitting in physical RAM right now.\n\n```sh\nps -o pid,vsz,rss,comm -p 812\n```\n\nA process can have a huge VSZ and a small RSS, since mapped pages cost RAM only once they are used.",
          question: {
            type: "mcq",
            prompt: "Which number tells you how much physical RAM a process is using right now?",
            options: ["RSS", "VSZ", "PID", "The page size"],
            answer: "RSS",
            explanation: "RSS counts pages resident in RAM. VSZ counts address space, including parts never touched, so it overstates real use.",
          },
        },
      ],
      [
        {
          teach:
            "Linux allocates memory **lazily**. When you `mmap` or `malloc` 1 GB, the kernel mostly just records that the range is valid. Physical pages are assigned only when you first touch them, each first touch causing a page fault. This is **demand paging**.\n\nSo a program that allocates a huge buffer but writes only a little of it uses little RAM.",
          question: {
            type: "mcq",
            prompt: "A program mmaps 1 GB but writes to only the first 4 KB. Roughly how much RAM does it use for that region?",
            options: ["About one page, plus overhead", "The full 1 GB", "Half of 1 GB", "Nothing, writes to mmap are discarded"],
            answer: "About one page, plus overhead",
            explanation: "Only touched pages get physical frames. Reserving address space does not consume RAM by itself.",
          },
        },
        {
          teach:
            "Because allocation is lazy, Linux can **overcommit**: promise more memory than it could actually back. The policy is controlled by `vm.overcommit_memory`. The trouble comes later. If programs really touch more pages than exist, the kernel runs out and the **OOM killer** picks a process and kills it.\n\nSo a successful `malloc` does not guarantee the memory will be there when you use it.",
          question: {
            type: "mcq",
            prompt: "Why might a process be killed by the OOM killer even though every `malloc` it made returned non-NULL?",
            options: ["The memory was promised but actual use later exceeded what was available", "malloc returned pointers into the kernel", "The pages were all swapped to the CPU cache", "Overcommit makes malloc always return NULL"],
            answer: "The memory was promised but actual use later exceeded what was available",
            explanation: "With overcommit, success means address space was granted, not RAM reserved. Real shortage shows up at touch time.",
          },
        },
        {
          teach:
            "Page faults come in two costs. A **minor fault** is fixed without disk access, for example giving a zeroed page to a first touch. A **major fault** needs I/O, for example reading a page from a file or swap. Major faults are thousands of times slower.\n\n```sh\n/usr/bin/time -v ./prog\n```\n\nThe output includes counts of minor and major page faults.",
          question: {
            type: "truefalse",
            prompt: "A major page fault is one that needs disk I/O to resolve.",
            answer: "true",
            explanation: "Major means the data had to be fetched from storage. Minor faults are resolved from memory alone and cost far less.",
          },
        },
        {
          teach:
            "For real-time or latency-sensitive code, a page fault at the wrong moment adds unpredictable delay. `mlockall` asks the kernel to keep a process's pages in RAM and never swap them out.\n\n```c\nmlockall(MCL_CURRENT | MCL_FUTURE);\n```\n\nTypical practice: lock memory at startup, and touch your buffers once before the time-critical loop so first-touch faults happen early.",
          question: {
            type: "mcq",
            prompt: "Why would a real-time Linux program call `mlockall` at startup?",
            options: ["To avoid page-fault delays during time-critical work", "To make its memory shareable with other processes", "To increase its virtual address space", "To disable the scheduler"],
            answer: "To avoid page-fault delays during time-critical work",
            explanation: "Locked pages stay resident, so latency stops depending on swap or reloads. It does not share memory or enlarge address space.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-syscalls",
    levels: [
      [
        {
          teach:
            "User-space programs cannot read files, create processes or send network data on their own. A **system call** (syscall) is the official doorway: the program asks the kernel to do something privileged on its behalf, the CPU switches into kernel mode, the kernel does the work, and control returns.\n\nExamples: `read`, `write`, `open`, `fork`, `mmap`.",
          question: {
            type: "mcq",
            prompt: "What is a system call?",
            options: ["A request from a program for the kernel to do a privileged job", "A function that calls another program over the network", "A command typed into the shell", "A kernel function that anyone can edit"],
            answer: "A request from a program for the kernel to do a privileged job",
            explanation: "It is the controlled boundary between user space and the kernel. It has nothing to do with networks or shell commands specifically.",
          },
        },
        {
          teach:
            "You rarely invoke syscalls by hand. The C library (**libc**) provides wrapper functions. `printf` is not a syscall: it formats text into a buffer, and eventually libc calls the `write` syscall to hand the bytes to the kernel.\n\nSo a single `printf` may cause no syscall at all (data stays buffered), or one `write` for many `printf`s.",
          question: {
            type: "truefalse",
            prompt: "`printf` is itself a system call.",
            answer: "false",
            explanation: "`printf` is a libc function that buffers and formats. The kernel is entered through `write` when the buffer is flushed.",
          },
        },
        {
          teach:
            "Switching into the kernel and back costs far more than an ordinary function call. That is why libc **buffers** output: writing 1000 bytes in one `write` is much cheaper than 1000 one-byte `write` calls.\n\nA rule of thumb for performance: fewer, larger syscalls beat many tiny ones.",
          question: {
            type: "mcq",
            prompt: "Which approach is generally faster for writing 1 MB of data?",
            options: ["A few large write calls", "One write call per byte", "One write call per line, always", "Calling fsync after each byte"],
            answer: "A few large write calls",
            explanation: "Each syscall has a fixed crossing cost, so fewer calls amortize it. Per-byte calls pay that cost a million times.",
          },
        },
        {
          teach:
            "Most syscall wrappers report failure the same way: they return **-1** and set the global variable **`errno`** to a code saying what went wrong, such as `ENOENT` (no such file) or `EACCES` (permission denied).\n\n```c\nint fd = open(\"missing.txt\", O_RDONLY);\nif (fd == -1) {\n  // errno is now ENOENT\n}\n```",
          question: {
            type: "fill",
            prompt: "What value does `open` return when it fails?",
            answer: "-1|minus 1|minus one",
            explanation: "Failure is signaled by -1, and the reason is in `errno`. A valid descriptor is always zero or greater.",
          },
        },
      ],
      [
        {
          teach:
            "Always check the return value, and only then look at `errno`. It is meaningful **only right after a call that failed**, a successful call may leave an old or unrelated value there. Use `perror` or `strerror` for readable text.\n\n```c\nif (open(\"x\", O_RDONLY) == -1) {\n  perror(\"open\");   // open: No such file or directory\n}\n```",
          question: {
            type: "mcq",
            prompt: "When is `errno` safe to interpret?",
            options: ["Immediately after a call reported failure", "After any call, even a successful one", "Only at program start", "Only inside signal handlers"],
            answer: "Immediately after a call reported failure",
            explanation: "Success does not reset `errno`, so it can hold stale data. The return value tells you whether to look at it.",
          },
        },
        {
          teach:
            "`strace` runs a program and prints every system call it makes, with arguments and results. It is the fastest way to see what a program is really doing.\n\n```sh\nstrace ./prog              # all syscalls\nstrace -e trace=openat ./prog   # only openat\nstrace -f ./prog           # follow child processes\nstrace -o out.txt ./prog   # write to a file\n```",
          question: {
            type: "mcq",
            prompt: "Which `strace` flag also traces child processes created by fork?",
            options: ["-f", "-o", "-e", "-c"],
            answer: "-f",
            explanation: "`-f` follows forks. `-o` picks an output file and `-e` filters which calls to show.",
          },
        },
        {
          teach:
            "Learn to read one `strace` line: the call, its arguments, then `=` and the result. A failure shows the errno name too.\n\n```text\nopenat(AT_FDCWD, \"/etc/app.conf\", O_RDONLY) = -1 ENOENT (No such file or directory)\n```\n\nThis says the program tried to open `/etc/app.conf` and it does not exist. Often that single line explains a \"mysterious\" startup failure.",
          question: {
            type: "fill",
            prompt: "An strace line ends with `= -1 ENOENT`. Does the file exist (yes or no)?",
            answer: "no",
            explanation: "`ENOENT` means no such file or directory. Permission problems would show `EACCES` instead.",
          },
        },
        {
          teach:
            "`strace -c` does not print every call. It runs the program and prints a **summary table** at the end: each syscall with its count, errors, and time spent.\n\n```sh\nstrace -c ./prog\n```\n\nUse it to find out which syscalls dominate, for example discovering a loop doing millions of tiny `read` calls.",
          question: {
            type: "mcq",
            prompt: "You suspect a program makes millions of tiny read calls. Which command gives a quick count per syscall?",
            options: ["strace -c ./prog", "strace -f ./prog", "uname -a", "ps -o rss"],
            answer: "strace -c ./prog",
            explanation: "`-c` aggregates counts and times. `-f` only adds child processes and still prints every call.",
          },
        },
      ],
      [
        {
          teach:
            "A blocking syscall can be interrupted by a signal. It then returns -1 with `errno == EINTR`, and the operation did not complete. This is not a real failure. The standard fix is to retry.\n\n```c\nssize_t n;\ndo {\n  n = read(fd, buf, len);\n} while (n == -1 && errno == EINTR);\n```",
          question: {
            type: "mcq",
            prompt: "`read` returns -1 with errno EINTR. What should the code usually do?",
            options: ["Retry the call", "Close the file descriptor", "Abort the program", "Assume end of file"],
            answer: "Retry the call",
            explanation: "EINTR only means a signal arrived first. Treating it as EOF or fatal would break programs that receive signals normally.",
          },
        },
        {
          teach:
            "`read` and `write` may transfer **fewer bytes than you asked for** and still succeed. The return value is how many actually moved. This is common with pipes, sockets and signals. Robust code loops until everything is done.\n\n```c\nwhile (left > 0) {\n  ssize_t n = write(fd, p, left);\n  if (n < 0) { if (errno == EINTR) continue; break; }\n  p += n; left -= n;\n}\n```",
          question: {
            type: "truefalse",
            prompt: "If `write(fd, buf, 100)` returns 40, it has failed and nothing was written.",
            answer: "false",
            explanation: "A positive return means that many bytes were written. The remaining 60 still need another call.",
          },
        },
        {
          teach:
            "`errno` can be overwritten by any later library call, even one that succeeds, such as `printf` or `fprintf`. If you want to log the error and then act on it, **save it first**.\n\n```c\nif (read(fd, buf, n) == -1) {\n  int saved = errno;\n  log_message(\"read failed\");   // may change errno\n  handle(saved);\n}\n```",
          question: {
            type: "mcq",
            prompt: "Why copy `errno` into a local variable before calling a logging function?",
            options: ["The logging call may overwrite errno", "errno is read-only inside functions", "Local variables run faster", "errno is reset each time a function returns"],
            answer: "The logging call may overwrite errno",
            explanation: "Other calls can change `errno` as a side effect. It is not reset on every return, which is why stale values also exist.",
          },
        },
        {
          teach:
            "Not every call that looks like a syscall is one. Functions such as `clock_gettime` are often served by the **vDSO**, a small piece of kernel-provided code mapped into your process, so they run entirely in user space and are very fast. They may not appear in `strace` at all.\n\nSo a missing line in `strace` does not always mean the call was not made.",
          question: {
            type: "mcq",
            prompt: "Your program calls `clock_gettime` constantly but `strace` shows none. What is the likely explanation?",
            options: ["It is served by the vDSO without entering the kernel", "strace hides all time functions by design", "The kernel cached the call forever", "The program is not running"],
            answer: "It is served by the vDSO without entering the kernel",
            explanation: "The vDSO lets some read-only kernel services run in user space, so no real syscall occurs for strace to see.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-posix",
    levels: [
      [
        {
          teach:
            "When a program opens a file, the kernel hands back a small number called a **file descriptor** (fd). From then on, you use that number to read, write and close the file. Three descriptors exist from the start: `0` is **stdin** (input), `1` is **stdout** (normal output), and `2` is **stderr** (error output).\n\nOn Linux, sockets, pipes and devices also use descriptors.",
          question: {
            type: "fill",
            prompt: "Which file descriptor number is stderr?",
            answer: "2",
            explanation: "0 is stdin, 1 is stdout and 2 is stderr. Mixing up 1 and 2 sends errors to the wrong stream.",
          },
        },
        {
          teach:
            "**POSIX** is a standard that defines a common set of functions so the same C code works across Unix-like systems such as Linux and macOS. The core file functions are:\n\n- `open`: opens a file, returns a descriptor\n- `read` and `write`: move bytes using a descriptor\n- `close`: gives the descriptor back\n\nThey work on a descriptor number, not a `FILE *`.",
          question: {
            type: "mcq",
            prompt: "What does a successful `open` call return?",
            options: ["A file descriptor, a small non-negative integer", "A pointer to a FILE structure", "The file's contents as a string", "The file's size in bytes"],
            answer: "A file descriptor, a small non-negative integer",
            explanation: "`open` returns a descriptor. `fopen` is the one that returns a `FILE *`, and it is a library wrapper, not the raw POSIX call.",
          },
        },
        {
          teach:
            "A **signal** is a short notification the kernel sends to a process. Pressing Ctrl+C sends `SIGINT`. The `kill` command sends `SIGTERM` by default, a polite request to exit. A process can usually choose to catch a signal and handle it.\n\nTwo cannot be caught or ignored: `SIGKILL` and `SIGSTOP`. They are the kernel's last resort.",
          question: {
            type: "mcq",
            prompt: "Which signal can a process NOT catch or ignore?",
            options: ["SIGKILL", "SIGINT", "SIGTERM", "SIGHUP"],
            answer: "SIGKILL",
            explanation: "SIGKILL always ends the process immediately. SIGINT and SIGTERM can be handled so a program can clean up first.",
          },
        },
        {
          teach:
            "Often a program needs to wait or act after some time has passed. The wrong way is **busy-waiting**: spinning in a loop checking the clock, which burns CPU. The right way is a **timer** or a sleep call: you tell the kernel when you want to wake, and the process uses no CPU until then.\n\nPOSIX offers `nanosleep` for simple waits and `timer_create` for repeating notifications.",
          question: {
            type: "truefalse",
            prompt: "Spinning in a `while` loop until the clock reaches a target time is the preferred way to wait.",
            answer: "false",
            explanation: "A spin loop keeps the CPU busy the whole time. A sleep or timer lets the kernel run other work and wake you on time.",
          },
        },
      ],
      [
        {
          teach:
            "`open` takes flags that say how to use the file. These can be combined with `|`:\n\n```c\nint fd = open(\"log.txt\",\n              O_WRONLY | O_CREAT | O_APPEND,\n              0644);\n```\n\n`O_CREAT` makes the file if missing (and needs the third argument, the permission bits). `O_APPEND` makes every write go to the end of the file.",
          question: {
            type: "mcq",
            prompt: "What does `O_APPEND` do?",
            options: ["Every write goes to the end of the file", "It creates the file if it is missing", "It opens the file read-only", "It deletes old contents first"],
            answer: "Every write goes to the end of the file",
            explanation: "Creating a missing file is `O_CREAT`, and discarding contents is `O_TRUNC`. `O_APPEND` only controls where writes land.",
          },
        },
        {
          teach:
            "`dup2(old, new)` makes descriptor `new` refer to the same thing as `old`. This is how shells implement redirection like `cmd > out.txt`: open the file, `dup2` it onto descriptor 1, then exec the command.\n\n```c\nint fd = open(\"out.txt\", O_WRONLY | O_CREAT, 0644);\ndup2(fd, STDOUT_FILENO);\nclose(fd);\nprintf(\"hello\\n\");\n```",
          question: {
            type: "output",
            prompt: "After this code runs, where does `hello` go (assuming stdout is not buffered away)?",
            code: "int fd = open(\"out.txt\", O_WRONLY | O_CREAT, 0644);\ndup2(fd, STDOUT_FILENO);\nclose(fd);\nprintf(\"hello\\n\");",
            options: ["Into out.txt", "To the terminal", "To stderr", "It is lost"],
            answer: "Into out.txt",
            explanation: "`dup2` rewired descriptor 1 to the file, and `printf` writes to descriptor 1. Closing the original `fd` does not undo that.",
          },
        },
        {
          teach:
            "To handle a signal, install a handler with `sigaction`. Prefer it over the older `signal` function because its behavior is well defined across systems.\n\n```c\nvoid on_int(int sig) { got_int = 1; }\n\nstruct sigaction sa = {0};\nsa.sa_handler = on_int;\nsigemptyset(&sa.sa_mask);\nsigaction(SIGINT, &sa, NULL);\n```",
          question: {
            type: "mcq",
            prompt: "Which function is the recommended way to install a signal handler on POSIX systems?",
            options: ["sigaction", "signal", "sigsend", "alarm"],
            answer: "sigaction",
            explanation: "`sigaction` has precisely specified semantics. `signal` has historically differed between systems, so it is discouraged.",
          },
        },
        {
          teach:
            "POSIX clocks are chosen by id. `CLOCK_REALTIME` is the wall-clock time and can jump when someone changes the date. `CLOCK_MONOTONIC` only moves forward at a steady rate, so it is the right clock for measuring **intervals**.\n\n```c\nstruct timespec t0, t1;\nclock_gettime(CLOCK_MONOTONIC, &t0);\nwork();\nclock_gettime(CLOCK_MONOTONIC, &t1);\n```",
          question: {
            type: "mcq",
            prompt: "Which clock should you use to measure how long `work()` took?",
            options: ["CLOCK_MONOTONIC", "CLOCK_REALTIME", "Either, they never differ", "The file's modification time"],
            answer: "CLOCK_MONOTONIC",
            explanation: "Wall-clock time can be adjusted (by NTP or a user) mid-measurement, giving wrong or negative durations. Monotonic never goes backward.",
          },
        },
      ],
      [
        {
          teach:
            "A signal handler can interrupt your code at any instruction, so it may only call **async-signal-safe** functions. `printf` and `malloc` are not on that list: if the main code was inside `malloc` when the signal hit, the handler calling `malloc` can corrupt state or deadlock.\n\nThe safe pattern: the handler just sets a flag of type `volatile sig_atomic_t`, and the main loop checks it.",
          question: {
            type: "mcq",
            prompt: "What is the safest thing for a SIGINT handler to do?",
            options: ["Set a volatile sig_atomic_t flag and return", "Call printf and free to clean up", "Lock a mutex then update a log", "Call malloc to build a message"],
            answer: "Set a volatile sig_atomic_t flag and return",
            explanation: "Setting a flag involves no locks or library state. printf, free, malloc and mutexes can deadlock if the interrupted code held the same lock.",
          },
        },
        {
          teach:
            "Each process has a limit on open descriptors, shown by `ulimit -n`. If you forget to `close`, you eventually get `EMFILE` (too many open files). Descriptors also leak into programs you `exec` unless you open them with the `O_CLOEXEC` flag, which closes them automatically on exec.\n\nA steadily growing count in `/proc/<pid>/fd` is the classic sign of a leak.",
          question: {
            type: "truefalse",
            prompt: "`O_CLOEXEC` makes a descriptor close automatically when the process calls exec.",
            answer: "true",
            explanation: "Without it, the new program inherits the open descriptor. That can leak files or keep pipes open and prevent EOF.",
          },
        },
        {
          teach:
            "Threads coordinate with a **mutex** (one thread at a time in a section) and a **condition variable** (sleep until something changes). Always wait on a condition variable inside a loop, because it can wake spuriously.\n\n```c\npthread_mutex_lock(&m);\nwhile (!ready)\n  pthread_cond_wait(&cv, &m);\npthread_mutex_unlock(&m);\n```",
          question: {
            type: "mcq",
            prompt: "Why is `pthread_cond_wait` placed in a `while` loop rather than an `if`?",
            options: ["It can wake up even though the condition is still false", "The loop makes the mutex faster", "cond_wait only works inside loops", "The compiler removes a plain if"],
            answer: "It can wake up even though the condition is still false",
            explanation: "Spurious wakeups are allowed, so you must recheck the real condition. A plain `if` would continue with `ready` still false.",
          },
        },
        {
          teach:
            "Sleeping for a fixed amount in a loop **drifts**: the work time adds to each period, so a 10 ms loop actually runs slightly slower. For steady periods, compute an absolute wake time and sleep until it.\n\n```c\nclock_gettime(CLOCK_MONOTONIC, &next);\nfor (;;) {\n  next.tv_nsec += 10000000; /* normalize */\n  clock_nanosleep(CLOCK_MONOTONIC, TIMER_ABSTIME, &next, NULL);\n  work();\n}\n```",
          question: {
            type: "mcq",
            prompt: "Why does `TIMER_ABSTIME` help a periodic loop?",
            options: ["Each wake time is fixed in advance, so work time does not accumulate drift", "It makes sleep use no CPU at all", "It switches to the wall clock", "It prevents signals from interrupting"],
            answer: "Each wake time is fixed in advance, so work time does not accumulate drift",
            explanation: "A relative sleep restarts the countdown after the work, so the period grows by the work time every cycle. An absolute target does not.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-networking",
    levels: [
      [
        {
          teach:
            "Computers talk over a network by splitting data into small pieces called **packets** and sending them one at a time. A **protocol** is an agreed set of rules for how packets are formatted and exchanged, so two machines built by different people can understand each other.\n\nWeb pages, SSH and email each use their own protocol.",
          question: {
            type: "mcq",
            prompt: "What is a network protocol?",
            options: ["An agreed set of rules for exchanging data", "A cable that connects two computers", "A program that moves packets between two computers", "A type of IP address"],
            answer: "An agreed set of rules for exchanging data",
            explanation: "A protocol is rules, not hardware or storage. It is what lets different machines interoperate.",
          },
        },
        {
          teach:
            "Networking is built in **layers**, each one using the layer below it. The TCP/IP model has four:\n\n- **Link**: moves bits on one local network (Ethernet, Wi-Fi)\n- **Internet**: addresses and routes packets across networks (IP)\n- **Transport**: delivers to the right program (TCP, UDP)\n- **Application**: the actual service (HTTP, DNS, SSH)\n\nThe older **OSI** model splits the same ideas into seven layers.",
          question: {
            type: "mcq",
            prompt: "In the TCP/IP model, which layer does HTTP belong to?",
            options: ["Application", "Network access", "Internet", "Transport"],
            answer: "Application",
            explanation: "HTTP is a service-level protocol, so it is application layer. IP is the Internet layer and TCP is the transport layer it runs on.",
          },
        },
        {
          teach:
            "An **IP address** identifies a machine on a network. An IPv4 address is written as four numbers from 0 to 255, like `192.168.1.10`. Under the hood it is **32 bits** long. IPv6 addresses are longer, 128 bits.\n\nAn IP address finds the machine. To reach a specific program on it, you also need a **port number**, covered later.",
          question: {
            type: "fill",
            prompt: "How many bits long is an IPv4 address?",
            answer: "32|32 bits",
            explanation: "Four numbers of 8 bits each make 32 bits. 128 bits is IPv6.",
          },
        },
        {
          teach:
            "Machines on the same local network can reach each other directly. To reach anything else, a packet goes to a **router**, a device connecting networks. Each router looks at the destination address and forwards the packet one **hop** closer.\n\nYour machine keeps a **default gateway**: the router it sends everything to when no more specific route applies.",
          question: {
            type: "mcq",
            prompt: "Your laptop wants to send a packet to a server on the internet. Where does it first send it?",
            options: ["To its default gateway", "Directly to the server", "To the nearest DNS record", "Back to its own loopback address"],
            answer: "To its default gateway",
            explanation: "The laptop does not know the path across the internet. It hands the packet to its gateway router, which forwards it onward.",
          },
        },
      ],
      [
        {
          teach:
            "Two commands show your machine's network setup. `ip addr` lists interfaces (like `eth0` or `wlan0`) with their addresses. `ip route` shows the routing table, including the default route.\n\n```sh\nip addr\nip route\n# default via 192.168.1.1 dev eth0\n```\n\nThe line starting with `default` names your gateway.",
          question: {
            type: "mcq",
            prompt: "Which command shows the default gateway?",
            options: ["ip route", "ip addr", "uname -r", "cat /etc/hosts"],
            answer: "ip route",
            explanation: "`ip addr` shows interface addresses. The gateway is a routing fact, so it appears in `ip route`.",
          },
        },
        {
          teach:
            "A **subnet** is a block of addresses that share a prefix. **CIDR notation** writes it as an address plus the number of fixed bits: `192.168.1.0/24` means the first 24 bits are the network part, leaving 8 bits for hosts (256 addresses).\n\nTwo hosts in the same subnet talk directly. Others go through a router.",
          question: {
            type: "mcq",
            prompt: "Which address is in the same /24 subnet as 192.168.1.10?",
            options: ["192.168.1.200", "192.168.100.10", "192.169.1.10", "10.168.1.10"],
            answer: "192.168.1.200",
            explanation: "A /24 fixes the first three numbers (192.168.1), so only the last number may differ. The others change a fixed part.",
          },
        },
        {
          teach:
            "Two everyday diagnostic tools: `ping host` sends small test packets (using a protocol called ICMP) to check a host is reachable and how long a round trip takes. `ss -tuln` lists which TCP and UDP ports are **listening** on your machine.\n\n```sh\nping 192.168.1.1\nss -tuln\n```",
          question: {
            type: "mcq",
            prompt: "You started a server and want to confirm it is listening on a port. Which command helps?",
            options: ["ss -tuln", "ping localhost", "ip route", "uname -m"],
            answer: "ss -tuln",
            explanation: "`ss` lists sockets. `ping` only tells you whether a host answers, not which ports are open.",
          },
        },
        {
          teach:
            "People use names, not numbers. **DNS** (Domain Name System) translates a name like `example.com` into an IP address. Your machine asks a configured DNS server and gets the address back before connecting.\n\n```sh\ndig example.com\ngetent hosts example.com\n```\n\nIf a name fails but the raw IP works, the problem is DNS, not the connection.",
          question: {
            type: "truefalse",
            prompt: "If you can reach a server by its IP address but not by its name, DNS is a likely suspect.",
            answer: "true",
            explanation: "The IP path works, so routing is fine. The step that turns the name into an address is DNS.",
          },
        },
      ],
      [
        {
          teach:
            "Every link has a **MTU** (maximum transmission unit): the largest packet it carries. Standard Ethernet uses **1500 bytes**. A larger IP packet is either **fragmented** into pieces or dropped if marked not to fragment. Fragmenting costs performance and loses the whole packet if one piece is lost.\n\nThis is why UDP payloads are kept small.",
          question: {
            type: "mcq",
            prompt: "What happens to a 4000-byte IP packet sent over a link with a 1500-byte MTU?",
            options: ["It is fragmented or dropped, depending on its flags", "It is sent whole at lower speed", "The link grows its MTU", "It is converted to TCP"],
            answer: "It is fragmented or dropped, depending on its flags",
            explanation: "A link cannot carry packets above its MTU. Either the packet is split or, if it forbids splitting, discarded.",
          },
        },
        {
          teach:
            "When several routes match a destination, a router picks the **most specific** one: the longest prefix. With routes `10.0.0.0/8` and `10.1.0.0/16`, a packet for `10.1.2.3` matches both, but `/16` is longer, so that route wins.\n\nThe default route `0.0.0.0/0` matches everything and is the least specific, used last.",
          question: {
            type: "mcq",
            prompt: "Routes: 10.0.0.0/8 via A, 10.1.0.0/16 via B, default via C. Where does a packet for 10.1.2.3 go?",
            options: ["B", "A", "C", "It is dropped"],
            answer: "B",
            explanation: "Both /8 and /16 match, and the longer prefix is more specific. The default is only used when nothing else matches.",
          },
        },
        {
          teach:
            "Some address ranges are **private** and not routed on the public internet: `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`. Home and office networks use them. A router doing **NAT** (network address translation) rewrites the source address to its own public one for outgoing traffic and maps replies back.\n\nOutside machines cannot start connections to a private address behind NAT.",
          question: {
            type: "truefalse",
            prompt: "A device with the address 192.168.1.50 can be reached directly from any machine on the public internet.",
            answer: "false",
            explanation: "192.168.x.x is a private range that is not routed publicly. Reaching it from outside needs port forwarding or a tunnel.",
          },
        },
        {
          teach:
            "When tools like `ping` only say \"failed\", look at the actual packets. `tcpdump` captures them on an interface.\n\n```sh\nsudo tcpdump -i eth0 port 80\nsudo tcpdump -i any host 192.168.1.20\n```\n\nSeeing whether requests leave your machine, and whether replies come back, tells you which side is at fault.",
          question: {
            type: "mcq",
            prompt: "A client says it sent a request but never got a reply. Which tool shows whether the packets leave and answers arrive?",
            options: ["tcpdump", "uname", "mkfifo", "dmesg only"],
            answer: "tcpdump",
            explanation: "`tcpdump` shows traffic on the wire. The others do not display network packets.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-tcp-udp",
    levels: [
      [
        {
          teach:
            "**TCP** (Transmission Control Protocol) gives you a reliable, ordered **stream** of bytes between two programs. If a packet is lost, TCP notices and sends it again. Data arrives in the order it was sent, with nothing missing, or you get an error.\n\nWeb pages, SSH and file transfers use TCP because they cannot tolerate missing pieces.",
          question: {
            type: "mcq",
            prompt: "Which is a guarantee of TCP?",
            options: ["Bytes arrive in order, with lost data re-sent", "Messages arrive as fast as possible even if lost", "Each send is one separate message", "Data is encrypted"],
            answer: "Bytes arrive in order, with lost data re-sent",
            explanation: "Ordering and retransmission are TCP's core promises. Encryption comes from a separate layer like TLS.",
          },
        },
        {
          teach:
            "**UDP** (User Datagram Protocol) is the simpler cousin. It sends independent packets called **datagrams** with no connection, no retransmission and no ordering. A datagram may be lost, duplicated or arrive out of order, and UDP will not tell you.\n\nIn return it is light and fast, because it does no bookkeeping.",
          question: {
            type: "truefalse",
            prompt: "UDP guarantees that every datagram you send will arrive.",
            answer: "false",
            explanation: "UDP offers no delivery guarantee. If you need one, TCP provides it or your application must build it on top of UDP.",
          },
        },
        {
          teach:
            "Before TCP sends data, the two sides set up a connection with a **three-way handshake**:\n\n1. Client sends **SYN** (\"I want to talk\")\n2. Server replies **SYN-ACK** (\"OK, me too\")\n3. Client sends **ACK** (\"confirmed\")\n\nOnly then does data flow. UDP skips this: it just sends.",
          question: {
            type: "fill",
            prompt: "What is the first message the client sends in a TCP handshake?",
            answer: "SYN",
            explanation: "The client opens with SYN, the server answers SYN-ACK, and the client confirms with ACK.",
          },
        },
        {
          teach:
            "How does data reach the right program on a machine? Through a **port**, a 16-bit number from 0 to 65535. A running server **listens** on a port, such as 22 for SSH or 80 for HTTP. A connection is identified by four values: source IP, source port, destination IP and destination port.\n\nTCP and UDP each have their own separate port numbers.",
          question: {
            type: "mcq",
            prompt: "What is the largest valid port number?",
            options: ["65535", "255", "1024", "32767"],
            answer: "65535",
            explanation: "Ports are 16 bits, so the maximum is 2^16 - 1 = 65535. 1024 is where the well-known range ends, not the limit.",
          },
        },
      ],
      [
        {
          teach:
            "**Flow control** stops a fast sender from overwhelming a slow receiver. The receiver tells the sender how much space is left in its buffer, called the **receive window**. The sender never has more unacknowledged data in flight than that window.\n\nIf the receiving program stops reading, its buffer fills, the window shrinks to zero, and the sender must pause.",
          question: {
            type: "mcq",
            prompt: "A TCP receiver's application stops calling `recv`. What eventually happens to the sender?",
            options: ["It is told the window is zero and must stop sending", "TCP deletes the receiver's old data", "The sender switches to UDP", "The connection resets instantly"],
            answer: "It is told the window is zero and must stop sending",
            explanation: "The full buffer shrinks the advertised window to zero, which is flow control working. Nothing is silently discarded.",
          },
        },
        {
          teach:
            "Don't confuse two similar ideas. **Flow control** protects the *receiver*. **Congestion control** protects the *network*: TCP starts sending slowly, speeds up while packets get through, and backs off when it detects loss. A fast receiver on a jammed link still gets slowed by congestion control.",
          question: {
            type: "mcq",
            prompt: "Which mechanism slows TCP down because the network between the two hosts is overloaded?",
            options: ["Congestion control", "Flow control", "The three-way handshake", "Port numbering"],
            answer: "Congestion control",
            explanation: "Flow control reacts to the receiver's buffer, not the path. Congestion control reacts to loss and delay on the path.",
          },
        },
        {
          teach:
            "TCP is a **byte stream**, with no message boundaries. If you `send` 10 bytes and then `send` 20 bytes, the other side may get them in a single `recv` of 30 bytes, or in several smaller pieces. The protocol you build on top must mark where messages begin and end, for example with a length prefix.",
          question: {
            type: "truefalse",
            prompt: "If one side calls `send` twice, the other side's `recv` always returns exactly two separate chunks.",
            answer: "false",
            explanation: "TCP preserves order but not boundaries, so reads can merge or split your sends. UDP is the one that keeps each datagram separate.",
          },
        },
        {
          teach:
            "Choose UDP when **fresh data beats complete data**: a sensor sending its reading 100 times a second, a voice call, a game position, a DNS lookup. Retransmitting an old reading is useless because a newer one is already coming.\n\nIf you need order or loss detection, add a sequence number in your own payload.",
          question: {
            type: "mcq",
            prompt: "A device sends its latest temperature 50 times a second to a dashboard. Which transport fits best?",
            options: ["UDP, since a lost old reading does not matter", "TCP, because losing any reading is unacceptable", "TCP, because UDP cannot send numbers", "Neither can send small packets"],
            answer: "UDP, since a lost old reading does not matter",
            explanation: "A newer reading replaces a lost one, so waiting for retransmission only adds delay. TCP would suit data that must all arrive.",
          },
        },
      ],
      [
        {
          teach:
            "When a TCP connection closes, the side that closes first goes into **TIME_WAIT** for a while. It keeps the connection's identity so stray delayed packets from the old connection are not mistaken for a new one. A server that restarts quickly may fail to bind its port with \"Address already in use\".\n\nSetting `SO_REUSEADDR` on the listening socket normally fixes that.",
          question: {
            type: "mcq",
            prompt: "Your server restarts and `bind` fails with \"Address already in use\" though no process runs. What is a common fix?",
            options: ["Set SO_REUSEADDR before bind", "Switch the server to UDP", "Raise the MTU", "Run the server as PID 1"],
            answer: "Set SO_REUSEADDR before bind",
            explanation: "Old connections lingering in TIME_WAIT hold the address. SO_REUSEADDR allows binding despite them.",
          },
        },
        {
          teach:
            "**Nagle's algorithm** reduces tiny packets: TCP holds back small writes briefly and combines them. That saves bandwidth but can add delay to small request/response messages. Latency-sensitive programs set the socket option `TCP_NODELAY` to send immediately.\n\nNote this trades more small packets for lower latency.",
          question: {
            type: "mcq",
            prompt: "A control protocol sends many tiny messages and each feels delayed. Which option is the likely remedy?",
            options: ["Set TCP_NODELAY", "Increase the port number", "Enable SO_REUSEADDR", "Use a larger MTU"],
            answer: "Set TCP_NODELAY",
            explanation: "Nagle batches small writes, causing waits. TCP_NODELAY turns that batching off.",
          },
        },
        {
          teach:
            "Because TCP delivers bytes strictly in order, one lost segment blocks everything after it, even data that already arrived, until the lost one is retransmitted. This is **head-of-line blocking**. It is the price of ordering, and one reason real-time systems often choose UDP.",
          question: {
            type: "truefalse",
            prompt: "In TCP, a lost segment can delay delivery of later data that has already arrived.",
            answer: "true",
            explanation: "TCP must deliver in order, so later bytes wait for the missing piece. UDP has no such wait because it has no ordering.",
          },
        },
        {
          teach:
            "With UDP the application owns reliability. Datagrams can be **lost, duplicated and reordered**, so a careful receiver tolerates all three. Also keep payloads below the path MTU (roughly 1400 bytes is a safe habit on Ethernet) so datagrams are not fragmented, since losing one fragment loses the whole datagram.",
          question: {
            type: "mcq",
            prompt: "Why keep UDP datagrams below roughly the MTU?",
            options: ["Fragmented datagrams are lost if any fragment is lost", "UDP refuses packets over 100 bytes", "Larger datagrams bypass the checksum", "The kernel turns them into TCP"],
            answer: "Fragmented datagrams are lost if any fragment is lost",
            explanation: "Oversized datagrams get fragmented, and UDP never retransmits, so one missing fragment kills the whole datagram.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-ipc",
    levels: [
      [
        {
          teach:
            "Processes have separate memory, so one cannot just read another's variables. **Inter-process communication (IPC)** is the set of ways the kernel lets them exchange data on purpose. The main options on Linux are **pipes**, **FIFOs**, **message queues** and **Unix domain sockets**. Each trades simplicity against features.",
          question: {
            type: "mcq",
            prompt: "Why do processes need IPC mechanisms?",
            options: ["Their memory is private, so they cannot share variables directly", "They share one address space and need locking", "The kernel forbids all communication", "Threads cannot exist without them"],
            answer: "Their memory is private, so they cannot share variables directly",
            explanation: "Separate address spaces are the whole reason IPC exists. Shared memory within one process is a thread feature.",
          },
        },
        {
          teach:
            "A **pipe** is a one-way channel of bytes: what one process writes at one end, another reads at the other end, in order. The shell uses it when you type `ls | wc -l`: the output of `ls` flows into the input of `wc`.\n\nA plain pipe has no name and normally connects a parent with its child.",
          question: {
            type: "mcq",
            prompt: "In `ls | wc -l`, what does the `|` create?",
            options: ["A pipe carrying ls output into wc", "A file named wc", "A shared memory region", "A new thread"],
            answer: "A pipe carrying ls output into wc",
            explanation: "The shell connects stdout of the first command to stdin of the second through a kernel pipe. No file or memory region is involved.",
          },
        },
        {
          teach:
            "A **FIFO**, or **named pipe**, works like a pipe but has a **name in the filesystem**, so unrelated processes can both open it by path. Create one with `mkfifo`:\n\n```sh\nmkfifo /tmp/events\necho hi > /tmp/events &\ncat /tmp/events\n```\n\nThe data still passes through the kernel, never onto the disk.",
          question: {
            type: "truefalse",
            prompt: "Two unrelated programs can communicate through a FIFO by opening the same path.",
            answer: "true",
            explanation: "That is the point of a named pipe, it has a filesystem name. A plain pipe has none, so unrelated processes cannot find it.",
          },
        },
        {
          teach:
            "Two more tools. A **message queue** stores discrete **messages**, keeping each one separate, unlike a pipe's blur of bytes. A **Unix domain socket** is like a network socket, but it only connects processes on the **same machine** and uses a filesystem path as its address. It is **two-way**.",
          question: {
            type: "mcq",
            prompt: "Which option is a two-way channel between processes on the same machine, addressed by a path?",
            options: ["Unix domain socket", "Plain pipe", "FIFO", "Signal"],
            answer: "Unix domain socket",
            explanation: "A pipe and a FIFO are one-way. A signal carries no data. Unix domain sockets are bidirectional.",
          },
        },
      ],
      [
        {
          teach:
            "`pipe(fd)` creates a pipe and fills an array of two descriptors: `fd[0]` is the **read end** and `fd[1]` is the **write end**.\n\n```c\nint fd[2];\npipe(fd);\nwrite(fd[1], \"hi\", 2);\nchar buf[2];\nread(fd[0], buf, 2);\n```\n\nIn practice you call `pipe` before `fork`, so both parent and child hold both ends.",
          question: {
            type: "fill",
            prompt: "In `int fd[2]; pipe(fd);`, which array element is the read end?",
            answer: "fd[0]|0|fd0",
            explanation: "Index 0 is for reading and index 1 is for writing. Mixing them up makes reads fail or block forever.",
          },
        },
        {
          teach:
            "After `fork`, each process should **close the pipe ends it does not use**. This matters: a reader only sees **end-of-file** (a `read` returning 0) once **every** write end is closed. If the reader forgets to close its own copy of the write end, it will wait forever.\n\n```c\n// in the reading process\nclose(fd[1]);\nwhile (read(fd[0], buf, n) > 0) { /* ... */ }\n```",
          question: {
            type: "mcq",
            prompt: "A reader loops on `read` and never gets EOF even though the writer finished. What is a likely cause?",
            options: ["Some process still holds an open write end", "The pipe is too small", "read only returns EOF on FIFOs", "The writer used SIGKILL"],
            answer: "Some process still holds an open write end",
            explanation: "EOF needs all write ends closed, including the reader's own unused copy. Pipe size and process kills are not what blocks EOF.",
          },
        },
        {
          teach:
            "Opening a FIFO has a quirk: `open` for reading **blocks** until some process opens it for writing, and vice versa. Both sides must show up, which acts as a built-in rendezvous.\n\n```c\nint fd = open(\"/tmp/events\", O_RDONLY); // waits for a writer\n```\n\nOpen with `O_NONBLOCK` if you cannot afford to wait.",
          question: {
            type: "mcq",
            prompt: "A process opens a FIFO with `O_RDONLY` and no writer exists yet. What happens?",
            options: ["open blocks until a writer opens it", "open fails at once with ENOENT", "It returns descriptor 0 immediately", "The FIFO is deleted"],
            answer: "open blocks until a writer opens it",
            explanation: "Blocking until the other end appears is the default FIFO behavior. ENOENT would only occur if the path did not exist.",
          },
        },
        {
          teach:
            "POSIX message queues use `mq_open`, `mq_send` and `mq_receive`. The queue name must start with a slash, and each message is delivered whole.\n\n```c\nmqd_t q = mq_open(\"/jobs\", O_CREAT | O_RDWR, 0644, NULL);\nmq_send(q, \"go\", 2, 0);   // last arg: priority\n```\n\nHigher-priority messages are received first.",
          question: {
            type: "mcq",
            prompt: "Which name is a valid POSIX message queue name?",
            options: ["/jobs", "jobs", "/tmp/jobs/q", "jobs.mq"],
            answer: "/jobs",
            explanation: "A portable queue name is a single leading slash followed by characters with no more slashes. The others do not follow that form.",
          },
        },
      ],
      [
        {
          teach:
            "A pipe has a limited buffer. When it is full, `write` **blocks** until the reader drains it. Writes of at most `PIPE_BUF` bytes are **atomic**: they will not be interleaved with another process's writes, so several writers can safely share one pipe with small messages. Larger writes may be split and mixed.",
          question: {
            type: "mcq",
            prompt: "Several processes write short log lines into one pipe. Why are lines up to PIPE_BUF bytes safe?",
            options: ["Writes up to PIPE_BUF are atomic and not interleaved", "Pipes lock the whole file for each process", "The kernel sorts lines alphabetically", "Only one process may write at a time"],
            answer: "Writes up to PIPE_BUF are atomic and not interleaved",
            explanation: "Small writes land whole, while bigger ones can be split and mixed with others. There is no sorting or per-process lock.",
          },
        },
        {
          teach:
            "If you write to a pipe or socket whose reader has closed, the kernel sends your process `SIGPIPE`, whose default action is to **terminate** it. Servers usually ignore `SIGPIPE` so that `write` returns -1 with `errno` set to `EPIPE` instead, which they can handle.",
          question: {
            type: "truefalse",
            prompt: "By default, writing to a pipe with no remaining readers can terminate your process via SIGPIPE.",
            answer: "true",
            explanation: "SIGPIPE's default action ends the process. Ignoring it turns the situation into an EPIPE error you can handle.",
          },
        },
        {
          teach:
            "Unix domain sockets have a feature the others lack: they can **pass an open file descriptor** to another process using ancillary data (`SCM_RIGHTS`). The receiver gets its own descriptor for the same open file or socket. Daemons use this to hand a connection to a worker. They also support datagram mode that keeps message boundaries.",
          question: {
            type: "mcq",
            prompt: "Which IPC mechanism can transfer an open file descriptor to another process?",
            options: ["Unix domain socket", "Plain pipe", "POSIX message queue", "FIFO"],
            answer: "Unix domain socket",
            explanation: "Sending descriptors with `SCM_RIGHTS` is specific to Unix domain sockets. Pipes and queues only carry bytes or messages.",
          },
        },
        {
          teach:
            "A classic deadlock: a parent writes a large input to a child's stdin pipe and only afterwards reads the child's stdout pipe. The child fills its output pipe and blocks writing; the parent blocks writing its input; **neither can proceed**. The cure is to read and write at the same time, with `poll`, threads, or by using files for large data.",
          question: {
            type: "mcq",
            prompt: "A parent writes megabytes to a child and only then reads the reply, and both hang. What is happening?",
            options: ["Both pipes are full and each side waits for the other", "The kernel lost the child process", "SIGPIPE was ignored", "The FIFO was never created"],
            answer: "Both pipes are full and each side waits for the other",
            explanation: "Each blocked write waits for a read that the other side will not do until its own write finishes. That is a deadlock, not a lost process.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-shared-memory",
    levels: [
      [
        {
          teach:
            "Pipes and sockets copy data through the kernel. **Shared memory** skips the copy: the kernel maps the **same physical memory** into the address spaces of two or more processes. When one process writes a value, the others see it right away, as if it were an ordinary variable.\n\nThis makes it the fastest way for processes to exchange large amounts of data.",
          question: {
            type: "mcq",
            prompt: "Why is shared memory usually the fastest IPC for big data?",
            options: ["Processes access the same memory, so no per-message copy through the kernel", "The kernel compresses the data", "It uses the network card", "It avoids using RAM"],
            answer: "Processes access the same memory, so no per-message copy through the kernel",
            explanation: "Both processes read and write the same physical pages. Pipes and sockets copy each message through kernel buffers.",
          },
        },
        {
          teach:
            "Sharing memory brings a danger. Nothing stops two processes from touching the same bytes **at the same time**, and a reader may see half-written data. This is a **race condition**. Shared memory gives you speed but no coordination, so you must add **synchronization** yourself, for example with a mutex or an atomic flag.",
          question: {
            type: "truefalse",
            prompt: "Once two processes map the same shared memory, the kernel automatically prevents them from writing at the same time.",
            answer: "false",
            explanation: "The kernel only sets up the mapping. Preventing races is entirely your job, using locks or atomics.",
          },
        },
        {
          teach:
            "POSIX shared memory objects have a **name** that starts with a slash, like `/sensor_buf`. Any process that knows the name can open it. On Linux these objects appear as files in `/dev/shm`, a memory-backed filesystem, so they live in RAM and not on your disk.",
          question: {
            type: "mcq",
            prompt: "Which is a valid name for a POSIX shared memory object?",
            options: ["/sensor_buf", "sensor_buf.txt", "C:/sensor_buf", "/dev/shm/a/b/c"],
            answer: "/sensor_buf",
            explanation: "A portable name is one leading slash followed by a simple name. The others are paths or have extra slashes.",
          },
        },
        {
          teach:
            "Using shared memory is a three-step recipe:\n\n1. `shm_open`: create or open the named object, getting a descriptor\n2. `ftruncate`: set its size (a new object starts at size zero)\n3. `mmap`: map it into your address space and get a pointer\n\nAfter that you use the pointer like normal memory.",
          question: {
            type: "mcq",
            prompt: "What is the correct order for creating a new shared region?",
            options: ["shm_open, ftruncate, mmap", "mmap, shm_open, ftruncate", "ftruncate, mmap, shm_open", "shm_open, mmap, ftruncate"],
            answer: "shm_open, ftruncate, mmap",
            explanation: "The object must exist and have a size before it can be mapped. Mapping a zero-size object is useless.",
          },
        },
      ],
      [
        {
          teach:
            "The creating process opens the object and sets its size:\n\n```c\nint fd = shm_open(\"/demo\", O_CREAT | O_RDWR, 0600);\nftruncate(fd, 4096);\n```\n\nA freshly created object has size **zero**. Without `ftruncate`, the mapping has nothing behind it and touching it can crash with `SIGBUS`.",
          question: {
            type: "mcq",
            prompt: "Why is `ftruncate` needed after creating a new shared memory object?",
            options: ["A new object has size zero and must be given a size", "It locks the object for other processes", "It converts the object into a file on disk", "It removes the leading slash from the name"],
            answer: "A new object has size zero and must be given a size",
            explanation: "Mapping needs backing space, and `ftruncate` provides it. It does not lock anything.",
          },
        },
        {
          teach:
            "Map it with `MAP_SHARED`, so writes are visible to every process mapping the object:\n\n```c\nvoid *p = mmap(NULL, 4096, PROT_READ | PROT_WRITE,\n               MAP_SHARED, fd, 0);\nif (p == MAP_FAILED) { perror(\"mmap\"); }\n```\n\nOther processes call `shm_open` (without `O_CREAT`) and the same `mmap`.",
          question: {
            type: "truefalse",
            prompt: "Using `MAP_PRIVATE` when mapping shared memory still lets other processes see your writes.",
            answer: "false",
            explanation: "`MAP_PRIVATE` makes a copy-on-write view, so your writes stay private. `MAP_SHARED` is required to share them.",
          },
        },
        {
          teach:
            "Clean up in three parts: `munmap` removes your mapping, `close` releases the descriptor, and `shm_unlink` removes the **name** so the object disappears once everyone has unmapped it. If nobody calls `shm_unlink`, the object stays in `/dev/shm` until reboot, even after all processes exit.",
          question: {
            type: "fill",
            prompt: "Which function removes the name of a POSIX shared memory object?",
            answer: "shm_unlink",
            explanation: "`munmap` and `close` only release your own handle. `shm_unlink` is what deletes the name.",
          },
        },
        {
          teach:
            "A normal mutex only works inside one process by default. To lock across processes, place a `pthread_mutex_t` **inside the shared memory** and mark it process-shared:\n\n```c\npthread_mutexattr_t a;\npthread_mutexattr_init(&a);\npthread_mutexattr_setpshared(&a, PTHREAD_PROCESS_SHARED);\npthread_mutex_init(&shm->lock, &a);\n```\n\nOnly one process should initialize it.",
          question: {
            type: "mcq",
            prompt: "Which setting lets a pthread mutex coordinate separate processes?",
            options: ["PTHREAD_PROCESS_SHARED, with the mutex stored in shared memory", "Declaring it as a global variable in each process", "Marking it volatile", "Calling fork after locking"],
            answer: "PTHREAD_PROCESS_SHARED, with the mutex stored in shared memory",
            explanation: "Globals are separate in each process, so each would lock its own copy. The mutex itself must live in the shared region and be process-shared.",
          },
        },
      ],
      [
        {
          teach:
            "Each process may map the same object at a **different address**. A raw pointer stored inside shared memory is valid only in the process that wrote it. If you build a linked list there, store **offsets** from the start of the region, and add the local base address when you use them.",
          question: {
            type: "mcq",
            prompt: "Why is storing a raw `Node *` inside shared memory dangerous?",
            options: ["Another process may map the region at a different address", "Pointers cannot be stored in memory", "The kernel zeroes pointers on fork", "Shared memory only holds integers"],
            answer: "Another process may map the region at a different address",
            explanation: "A pointer is an address in one process's view. Offsets relative to the region start are the same in every view.",
          },
        },
        {
          teach:
            "What if a process dies while holding a process-shared mutex? The others would wait forever. A **robust mutex** (`PTHREAD_MUTEX_ROBUST`) fixes this: the next locker gets the error `EOWNERDEAD`, which tells it the previous owner died. It can repair the data and call `pthread_mutex_consistent`.",
          question: {
            type: "mcq",
            prompt: "A process crashes while holding a robust process-shared mutex. What does the next locker see?",
            options: ["Lock succeeds with EOWNERDEAD so it can recover", "It blocks forever", "The mutex is silently reset", "The kernel kills all processes"],
            answer: "Lock succeeds with EOWNERDEAD so it can recover",
            explanation: "That is the purpose of robust mutexes. A normal mutex would stay locked forever.",
          },
        },
        {
          teach:
            "Even without locks, plain reads and writes between processes are not safe: the compiler and CPU may reorder them. For a simple flag or counter, use **atomic** operations. The `volatile` keyword alone does **not** give ordering or atomicity, it only stops certain compiler optimizations.",
          question: {
            type: "truefalse",
            prompt: "Marking a shared flag `volatile` is enough to make cross-process communication safe.",
            answer: "false",
            explanation: "`volatile` does not provide atomicity or memory ordering guarantees. Use atomics or a lock.",
          },
        },
        {
          teach:
            "A mapping is only valid as far as the object's size. If one process shrinks the object with `ftruncate` while another still has it mapped, accessing the removed part raises **SIGBUS** (bus error) rather than the usual SIGSEGV. Agree on a fixed size up front and avoid resizing a live region.",
          question: {
            type: "mcq",
            prompt: "A process touches part of a mapped shared object that another process has truncated away. Which signal typically results?",
            options: ["SIGBUS", "SIGPIPE", "SIGCHLD", "SIGHUP"],
            answer: "SIGBUS",
            explanation: "The address is mapped but has no backing data any more, which gives SIGBUS. SIGPIPE concerns broken pipes.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-sockets",
    levels: [
      [
        {
          teach:
            "A **socket** is one endpoint of a conversation between two programs, usually over a network. You create it with `socket()`, which returns a **file descriptor**, so you can use `read`, `write` and `close` on it like a file.\n\nThere are two main types: `SOCK_STREAM` (TCP) and `SOCK_DGRAM` (UDP).",
          question: {
            type: "mcq",
            prompt: "What does the `socket()` call return on success?",
            options: ["A file descriptor", "A connected TCP stream", "An IP address", "A port number"],
            answer: "A file descriptor",
            explanation: "The socket is just a descriptor at first. Connecting or binding it to an address are separate steps.",
          },
        },
        {
          teach:
            "A TCP **server** follows four steps:\n\n1. `socket`: create the endpoint\n2. `bind`: attach it to a local address and port\n3. `listen`: mark it as ready to accept connections\n4. `accept`: wait for a client and return a connection\n\n`accept` blocks until someone connects.",
          question: {
            type: "fill",
            prompt: "Which call waits for and returns a new client connection?",
            answer: "accept",
            explanation: "`listen` only marks the socket as passive. `accept` is where the server actually receives a client.",
          },
        },
        {
          teach:
            "A TCP **client** is simpler: `socket`, then `connect` to the server's address and port. It does not normally call `bind`, `listen` or `accept`: the kernel picks a free local port automatically.\n\nOnce `connect` succeeds, the client can send and receive.",
          question: {
            type: "truefalse",
            prompt: "A typical TCP client calls `listen` and `accept` before connecting.",
            answer: "false",
            explanation: "Those calls are for servers waiting for others. A client just creates a socket and connects.",
          },
        },
        {
          teach:
            "A detail that surprises beginners: `accept` returns a **new** descriptor for that one client. The original **listening socket** stays open and keeps accepting more clients. You talk to the client over the new descriptor and `close` it when finished.",
          question: {
            type: "mcq",
            prompt: "After `accept` returns, which descriptor do you use to talk to that client?",
            options: ["The new descriptor accept returned", "The original listening descriptor", "Descriptor 0", "The bind address"],
            answer: "The new descriptor accept returned",
            explanation: "The listening socket only accepts connections. Each client gets its own connected descriptor.",
          },
        },
      ],
      [
        {
          teach:
            "To fill in an address you use `struct sockaddr_in`. Port numbers must be in **network byte order** (big-endian), so convert with `htons`.\n\n```c\nstruct sockaddr_in a = {0};\na.sin_family = AF_INET;\na.sin_port = htons(8080);\na.sin_addr.s_addr = htonl(INADDR_ANY);\nbind(fd, (struct sockaddr *)&a, sizeof a);\n```\n\n`INADDR_ANY` means all local interfaces.",
          question: {
            type: "mcq",
            prompt: "Why is the port passed through `htons`?",
            options: ["The network expects big-endian byte order", "It encrypts the port", "It checks the port is free", "It converts the port to text"],
            answer: "The network expects big-endian byte order",
            explanation: "Many CPUs store numbers little-endian, so values must be converted to the network's agreed order.",
          },
        },
        {
          teach:
            "`listen(fd, backlog)` takes a **backlog**: roughly how many pending connections the kernel may queue while your code is not yet calling `accept`. A typical accept loop looks like this:\n\n```c\nlisten(fd, 16);\nfor (;;) {\n  int c = accept(fd, NULL, NULL);\n  if (c < 0) continue;\n  handle(c);\n  close(c);\n}\n```",
          question: {
            type: "mcq",
            prompt: "What does the second argument of `listen` control?",
            options: ["How many pending connections the kernel may queue", "The port number to listen on", "How many bytes one client may send", "The timeout for accept"],
            answer: "How many pending connections the kernel may queue",
            explanation: "It is the backlog of connections waiting for `accept`. The port was already set by `bind`.",
          },
        },
        {
          teach:
            "`recv` returns the number of bytes read. Three cases matter: greater than 0 means data, **0 means the peer closed the connection** (a clean end), and -1 means an error, so check `errno`.\n\n```c\nssize_t n = recv(c, buf, sizeof buf, 0);\nif (n == 0) { /* peer closed */ }\n```",
          question: {
            type: "truefalse",
            prompt: "When `recv` on a TCP socket returns 0, it means an error occurred.",
            answer: "false",
            explanation: "Zero means the peer closed its side cleanly. Errors are reported as -1 with `errno` set.",
          },
        },
        {
          teach:
            "One thread blocked in `accept` cannot serve other clients. `poll` lets one thread wait on **many descriptors** at once and tells you which are ready.\n\n```c\nstruct pollfd fds[2] = {\n  { .fd = listen_fd, .events = POLLIN },\n  { .fd = client_fd, .events = POLLIN },\n};\npoll(fds, 2, 1000);   // timeout in ms\n```",
          question: {
            type: "mcq",
            prompt: "What does `poll` do?",
            options: ["Waits until at least one of many descriptors is ready", "Sends data to many sockets at once", "Creates multiple threads", "Closes idle sockets"],
            answer: "Waits until at least one of many descriptors is ready",
            explanation: "`poll` only reports readiness, you still call `accept` or `recv` yourself. It does not send, create threads or close sockets.",
          },
        },
      ],
      [
        {
          teach:
            "`poll` makes the kernel scan the whole array on every call, which gets slow with thousands of descriptors. Linux's `epoll` keeps the interest list inside the kernel: you register descriptors once with `epoll_ctl`, then `epoll_wait` returns only the ones that are ready.\n\nThis scales much better for many mostly idle connections.",
          question: {
            type: "mcq",
            prompt: "Why does `epoll` scale better than `poll` with many connections?",
            options: ["The kernel keeps the registered list and returns only ready descriptors", "It uses more threads automatically", "It skips TCP", "It avoids using file descriptors"],
            answer: "The kernel keeps the registered list and returns only ready descriptors",
            explanation: "Work is proportional to ready events, not to total descriptors. It does not spawn threads for you.",
          },
        },
        {
          teach:
            "`epoll` has two modes. **Level-triggered** (default) reports a descriptor as long as data is waiting. **Edge-triggered** (`EPOLLET`) reports only when new data arrives, so you must read until `read` returns `EAGAIN`, and the socket must be **non-blocking**. If you read only part, the rest may never be reported.",
          question: {
            type: "mcq",
            prompt: "With edge-triggered epoll, how much should you read after being notified?",
            options: ["Until read returns EAGAIN", "Exactly one byte", "Nothing, the kernel reads for you", "One call is always enough"],
            answer: "Until read returns EAGAIN",
            explanation: "You are told only about the change, not about leftover data. Stopping early can leave data stranded.",
          },
        },
        {
          teach:
            "A **non-blocking** socket never waits. If the operation cannot proceed now, it returns -1 with `errno` set to `EAGAIN` (also named `EWOULDBLOCK`). That is not a failure, it means \"try again when ready\".\n\n```c\nint flags = fcntl(fd, F_GETFL, 0);\nfcntl(fd, F_SETFL, flags | O_NONBLOCK);\n```",
          question: {
            type: "truefalse",
            prompt: "On a non-blocking socket, `read` returning -1 with `EAGAIN` means the connection is broken.",
            answer: "false",
            explanation: "EAGAIN just means no data is available right now. A broken connection shows other errors or a return of 0.",
          },
        },
        {
          teach:
            "Writing to a socket whose peer has gone can raise `SIGPIPE` and kill your server. On Linux you can pass the `MSG_NOSIGNAL` flag to `send` so the call fails with `EPIPE` instead of delivering the signal.\n\n```c\nssize_t n = send(fd, buf, len, MSG_NOSIGNAL);\n```\n\nIgnoring `SIGPIPE` process-wide is the other common approach.",
          question: {
            type: "mcq",
            prompt: "What does `MSG_NOSIGNAL` do on Linux?",
            options: ["Makes send return EPIPE instead of raising SIGPIPE", "Disables the checksum", "Prevents blocking", "Sends without a connection"],
            answer: "Makes send return EPIPE instead of raising SIGPIPE",
            explanation: "It only affects the signal. It does not change blocking behavior or checksums.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-cmake",
    levels: [
      [
        {
          teach:
            "A real program has many source files, and each must be compiled with the right flags and then linked. Typing that by hand is error-prone. **CMake** is a **build-system generator**: you describe the project in a file, and CMake generates the real build files (such as Makefiles or Ninja files) that do the compiling.\n\nCMake itself does not compile your code.",
          question: {
            type: "mcq",
            prompt: "What does CMake do?",
            options: ["Generates build files for another tool to run", "Compiles and links C++ code with its own compiler", "Debugs programs", "Downloads libraries from the web by default"],
            answer: "Generates build files for another tool to run",
            explanation: "CMake generates Makefiles or Ninja files, which then invoke the compiler. It is not a compiler.",
          },
        },
        {
          teach:
            "The core idea in modern CMake is the **target**: something to build, such as an executable or a library. You declare it and list its source files.\n\n```cmake\nadd_executable(app main.cpp util.cpp)\nadd_library(mathlib math.cpp)\n```\n\nFlags, include paths and dependencies then attach to targets.",
          question: {
            type: "mcq",
            prompt: "In CMake, what is a target?",
            options: ["A thing to build, like an executable or library", "A remote server to deploy to", "The operating system and CPU you are building for", "A folder of headers"],
            answer: "A thing to build, like an executable or library",
            explanation: "Targets are the build outputs. Flags and folders are properties attached to them.",
          },
        },
        {
          teach:
            "CMake reads a file named `CMakeLists.txt` at the top of your project. The smallest useful one:\n\n```cmake\ncmake_minimum_required(VERSION 3.16)\nproject(demo LANGUAGES CXX)\nadd_executable(app main.cpp)\n```\n\n`project` names it and says which languages are used.",
          question: {
            type: "fill",
            prompt: "What is the exact file name CMake reads for project instructions?",
            answer: "CMakeLists.txt",
            explanation: "The name is fixed, with that capitalization. Other names are ignored.",
          },
        },
        {
          teach:
            "You run CMake in two steps. **Configure** reads `CMakeLists.txt` and generates build files. **Build** runs them. Keep outputs in a separate folder, an **out-of-source build**, so your sources stay clean.\n\n```sh\ncmake -S . -B build\ncmake --build build\n```\n\n`-S` is the source folder and `-B` is the build folder.",
          question: {
            type: "mcq",
            prompt: "Which command builds the project after configuring into `build`?",
            options: ["cmake --build build", "cmake -S build", "cmake --install build", "make cmake"],
            answer: "cmake --build build",
            explanation: "`--build` runs the generated build system. `-S` is for the source directory, used when configuring.",
          },
        },
      ],
      [
        {
          teach:
            "To use one target from another, link them with `target_link_libraries`.\n\n```cmake\nadd_library(mathlib math.cpp)\nadd_executable(app main.cpp)\ntarget_link_libraries(app PRIVATE mathlib)\n```\n\nThe app now links against `mathlib`, and CMake also takes care of the build order.",
          question: {
            type: "mcq",
            prompt: "What does `target_link_libraries(app PRIVATE mathlib)` do?",
            options: ["Makes app link against mathlib", "Copies mathlib's source into app", "Builds mathlib as an executable", "Deletes mathlib after building"],
            answer: "Makes app link against mathlib",
            explanation: "It declares a dependency from `app` on `mathlib`, so mathlib is built first and linked in.",
          },
        },
        {
          teach:
            "`target_include_directories` tells a target where to find headers. The keyword says who needs it:\n\n- `PRIVATE`: only this target\n- `PUBLIC`: this target and anything that links to it\n- `INTERFACE`: only the things that link to it\n\n```cmake\ntarget_include_directories(mathlib PUBLIC include)\n```",
          question: {
            type: "mcq",
            prompt: "`mathlib` has public headers in `include`. Programs that link `mathlib` must find them too. Which keyword fits?",
            options: ["PUBLIC", "PRIVATE", "OPTIONAL", "LOCAL"],
            answer: "PUBLIC",
            explanation: "PUBLIC applies the setting to mathlib and to its users. PRIVATE would hide the headers from anyone linking it.",
          },
        },
        {
          teach:
            "Ask for a language standard per target with `target_compile_features`, which lets CMake choose the right compiler flag:\n\n```cmake\ntarget_compile_features(app PRIVATE cxx_std_20)\n```\n\nThis applies only to `app`, not to every target in the project.",
          question: {
            type: "truefalse",
            prompt: "With `PRIVATE`, `target_compile_features(app PRIVATE cxx_std_20)` only requires C++20 for `app` itself.",
            answer: "true",
            explanation: "PRIVATE keeps the requirement local to that target. PUBLIC would spread it to anything linking it.",
          },
        },
        {
          teach:
            "The **build type** selects optimization and debug flags. With single-configuration generators (Makefiles, Ninja) you choose it when configuring, with the cache variable `CMAKE_BUILD_TYPE`: common values are `Debug`, `Release`, `RelWithDebInfo`.\n\n```sh\ncmake -S . -B build -DCMAKE_BUILD_TYPE=Release\n```",
          question: {
            type: "mcq",
            prompt: "Which command configures an optimized build with Ninja or Makefiles?",
            options: ["cmake -S . -B build -DCMAKE_BUILD_TYPE=Release", "cmake --release build", "cmake -S . -B build -O3", "cmake --build build --config Release --target all"],
            answer: "cmake -S . -B build -DCMAKE_BUILD_TYPE=Release",
            explanation: "`-D` sets a cache variable at configure time. The other flags do not exist for that purpose.",
          },
        },
      ],
      [
        {
          teach:
            "Old-style CMake used global commands like `include_directories` and `add_definitions` that affect everything below them. Modern CMake sets everything on **targets** (`target_include_directories`, `target_compile_options`, `target_compile_definitions`), so each target's needs are explicit and do not leak into unrelated ones.",
          question: {
            type: "mcq",
            prompt: "Why do experienced CMake users prefer `target_*` commands over global ones?",
            options: ["Settings stay attached to the target that needs them", "They compile faster", "They work without a compiler", "Global commands were removed from CMake"],
            answer: "Settings stay attached to the target that needs them",
            explanation: "Scoped settings avoid accidental effects on other targets. Global commands still exist, they are just harder to reason about.",
          },
        },
        {
          teach:
            "For cross compiling you give CMake a **toolchain file** that names the target system and its compilers:\n\n```cmake\nset(CMAKE_SYSTEM_NAME Linux)\nset(CMAKE_SYSTEM_PROCESSOR aarch64)\nset(CMAKE_C_COMPILER aarch64-linux-gnu-gcc)\nset(CMAKE_CXX_COMPILER aarch64-linux-gnu-g++)\n```\n\nPass it at configure time with `-DCMAKE_TOOLCHAIN_FILE=path`.",
          question: {
            type: "mcq",
            prompt: "How do you tell CMake to use a cross-compiling toolchain file?",
            options: ["-DCMAKE_TOOLCHAIN_FILE=file when configuring", "Rename it to CMakeLists.txt", "Add it to the build command only", "Put it in /dev"],
            answer: "-DCMAKE_TOOLCHAIN_FILE=file when configuring",
            explanation: "The toolchain must be known at configure time, since that is when compilers are detected.",
          },
        },
        {
          teach:
            "**Presets** put your configure and build options in a shared JSON file, `CMakePresets.json`, so everyone uses the same settings without long command lines.\n\n```sh\ncmake --preset release\ncmake --build --preset release\n```\n\nPresets can name the generator, build folder, build type and toolchain file.",
          question: {
            type: "fill",
            prompt: "What is the file name that stores shared CMake presets?",
            answer: "CMakePresets.json",
            explanation: "CMake looks for `CMakePresets.json` (and a personal `CMakeUserPresets.json`) in the project root.",
          },
        },
        {
          teach:
            "CMake caches settings in `CMakeCache.txt` inside the build folder. That makes a change of compiler or toolchain **not take effect** in an existing build folder, the old value sticks. When settings change in a way that confuses things, delete the build folder and configure again.",
          question: {
            type: "mcq",
            prompt: "You edit the toolchain file but the build still uses the old compiler. What is the likely fix?",
            options: ["Delete the build folder and reconfigure", "Run make twice", "Rename main.cpp", "Add PUBLIC to every target"],
            answer: "Delete the build folder and reconfigure",
            explanation: "The compiler was cached at the first configure. A fresh build folder forces detection again.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-gdb",
    levels: [
      [
        {
          teach:
            "A **debugger** runs your program under its control so you can pause it, look at variables and step through code line by line. On Linux the standard one is **GDB**. For it to show source lines and variable names, compile with the `-g` flag, which adds **debug symbols**.\n\n```sh\ng++ -g -O0 main.cpp -o app\ngdb ./app\n```",
          question: {
            type: "fill",
            prompt: "Which compiler flag adds debug symbols for GDB?",
            answer: "-g|g",
            explanation: "`-g` embeds the information GDB needs to map machine code back to source lines and variable names.",
          },
        },
        {
          teach:
            "A **breakpoint** tells GDB to stop when execution reaches a spot. Set one, then start the program with `run`:\n\n```text\n(gdb) break main\n(gdb) break util.cpp:42\n(gdb) run\n```\n\nWhen it stops, the program is frozen and you can inspect it.",
          question: {
            type: "mcq",
            prompt: "What does `break util.cpp:42` do?",
            options: ["Pauses execution when it reaches line 42 of util.cpp", "Deletes line 42", "Crashes the program on purpose", "Prints line 42"],
            answer: "Pauses execution when it reaches line 42 of util.cpp",
            explanation: "A breakpoint only stops the program there so you can look around. It does not change code.",
          },
        },
        {
          teach:
            "Once stopped, move through the code:\n\n- `next` (or `n`): run one line, **stepping over** function calls\n- `step` (or `s`): run one line, **stepping into** a called function\n- `continue` (or `c`): run until the next breakpoint\n\nUse `next` when you do not care about the details of a call.",
          question: {
            type: "mcq",
            prompt: "You are on a line that calls `parse()` and want to go inside it. Which command?",
            options: ["step", "next", "continue", "run"],
            answer: "step",
            explanation: "`step` enters the called function. `next` would execute the entire call and stop at the following line.",
          },
        },
        {
          teach:
            "A **backtrace** shows the chain of function calls that led to the current spot, innermost first. Type `backtrace` or `bt`. It is the first thing to check after a crash: it tells you where the program was and how it got there.\n\n```text\n#0 divide (a=4, b=0) at math.cpp:7\n#1 compute () at main.cpp:15\n#2 main () at main.cpp:30\n```",
          question: {
            type: "truefalse",
            prompt: "In a backtrace, frame #0 is the function currently executing.",
            answer: "true",
            explanation: "Frame 0 is the innermost, current call. Higher numbers are its callers, ending at `main`.",
          },
        },
      ],
      [
        {
          teach:
            "At a stop, inspect data with `print`. It evaluates expressions, including dereferencing pointers. `info locals` lists all local variables in the current function.\n\n```text\n(gdb) print count\n(gdb) print *node\n(gdb) print arr[2]\n(gdb) info locals\n```",
          question: {
            type: "mcq",
            prompt: "Which command lists every local variable in the current function?",
            options: ["info locals", "print all", "backtrace", "list vars"],
            answer: "info locals",
            explanation: "`info locals` shows the current frame's locals. `backtrace` shows calls, not variables.",
          },
        },
        {
          teach:
            "A **conditional breakpoint** stops only when an expression is true. It avoids stopping 10,000 times in a loop.\n\n```text\n(gdb) break loop.cpp:20 if i == 9999\n```\n\nYou can add or change the condition later with `condition <number> <expr>`.",
          question: {
            type: "mcq",
            prompt: "A loop runs 100000 times and fails on iteration 9999. Which breakpoint is the best fit?",
            options: ["break loop.cpp:20 if i == 9999", "break loop.cpp:20, then press continue 9999 times", "break main", "watch i"],
            answer: "break loop.cpp:20 if i == 9999",
            explanation: "The condition makes GDB stop only at the interesting iteration. Pressing continue thousands of times wastes effort.",
          },
        },
        {
          teach:
            "A **watchpoint** stops the program when a value **changes**, wherever in the code it happens. This finds bugs where you know a variable gets a bad value but not who wrote it.\n\n```text\n(gdb) watch total\n(gdb) continue\n```\n\nGDB reports the old and new value and the line that changed it.",
          question: {
            type: "truefalse",
            prompt: "A watchpoint pauses the program when the watched variable's value changes.",
            answer: "true",
            explanation: "That is exactly its purpose, it finds who modified a value without knowing the location in advance.",
          },
        },
        {
          teach:
            "A **core dump** is a snapshot of a crashed program's memory. Linux often disables them, so enable with `ulimit -c unlimited`, rerun until it crashes, then open the dump with the same binary:\n\n```sh\nulimit -c unlimited\n./app            # crashes, writes core\ngdb ./app core\n(gdb) bt\n```",
          question: {
            type: "mcq",
            prompt: "How do you inspect a crash after the fact with GDB?",
            options: ["gdb ./app core, then bt", "gdb core only, without the binary", "gdb --run ./app", "break core"],
            answer: "gdb ./app core, then bt",
            explanation: "GDB needs the executable (with symbols) plus the core file to show where the crash happened.",
          },
        },
      ],
      [
        {
          teach:
            "With optimization (`-O2`), the compiler reorders code and keeps values in registers, so GDB may show `<optimized out>` for variables and jump around lines. For debugging, build with `-O0` (or `-Og`) plus `-g`. If the bug only appears optimized, use `-O2 -g` and expect some confusion.",
          question: {
            type: "mcq",
            prompt: "GDB prints `<optimized out>` for a variable. What is the usual cause?",
            options: ["The program was compiled with optimization", "The variable is a pointer", "The breakpoint is conditional", "The core file is too big"],
            answer: "The program was compiled with optimization",
            explanation: "Optimization may eliminate or relocate the variable. Rebuilding with `-O0 -g` usually restores it.",
          },
        },
        {
          teach:
            "To debug a board that cannot run GDB itself, run **gdbserver** on the target and GDB on your PC.\n\n```sh\n# on the target\ngdbserver :1234 ./app\n\n# on the host\ngdb ./app\n(gdb) target remote 192.168.1.50:1234\n```\n\nThe host GDB needs the binary with symbols, and it must match what runs on the target.",
          question: {
            type: "mcq",
            prompt: "Which command attaches the host GDB to a gdbserver on the board?",
            options: ["target remote host:port", "run remote", "attach board", "connect core"],
            answer: "target remote host:port",
            explanation: "`target remote` opens the debugging connection to gdbserver. The other commands do not exist for this.",
          },
        },
        {
          teach:
            "In threaded programs, a bug may be in a thread other than the one that stopped. Use `info threads` to list them and `thread apply all bt` to get a backtrace of **every** thread at once. A hang is often found by seeing two threads each waiting on a lock the other holds.",
          question: {
            type: "mcq",
            prompt: "A program hangs. Which command quickly shows what every thread is doing?",
            options: ["thread apply all bt", "info locals", "watch all", "next"],
            answer: "thread apply all bt",
            explanation: "It runs `bt` on each thread. `info locals` only shows the current thread's current frame.",
          },
        },
        {
          teach:
            "A core file only makes sense with the **exact binary** that produced it. A rebuilt or different binary has different addresses, so GDB shows wrong or garbage frames. Keep the binary with symbols for every release you ship, matched to the build.",
          question: {
            type: "truefalse",
            prompt: "A core dump can be analyzed correctly with any recompiled version of the program.",
            answer: "false",
            explanation: "Code layout changes with each build, so only the exact original binary maps addresses to the right functions.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-valgrind-sanitizers",
    levels: [
      [
        {
          teach:
            "C and C++ let you make memory mistakes that often do not crash right away: reading past the end of an array, using memory after freeing it, or forgetting to free it at all (a **leak**). The program may seem to work and fail days later somewhere unrelated.\n\nRuntime **checking tools** watch every memory access while the program runs and report the mistake at the moment it happens.",
          question: {
            type: "mcq",
            prompt: "Why are memory bugs in C and C++ hard to find by just running the program?",
            options: ["They may cause no visible failure until much later or elsewhere", "The compiler always rejects them", "They only happen on Windows", "They crash the program at the exact bad line"],
            answer: "They may cause no visible failure until much later or elsewhere",
            explanation: "Bad accesses often silently corrupt memory. Checking tools exist to catch them at the instant they occur.",
          },
        },
        {
          teach:
            "A **sanitizer** is a checker built into the compiler. You add a flag, the compiler inserts extra checks into your program, and it reports problems when they run. **AddressSanitizer (ASan)** finds out-of-bounds access, use-after-free and leaks:\n\n```sh\ng++ -g -fsanitize=address main.cpp -o app\n./app\n```",
          question: {
            type: "mcq",
            prompt: "Which flag enables AddressSanitizer in GCC or Clang?",
            options: ["-fsanitize=address", "-fcheck=memory", "-Wall", "-O3"],
            answer: "-fsanitize=address",
            explanation: "`-Wall` only enables compile-time warnings and `-O3` is optimization. Only the sanitize flag adds runtime checks.",
          },
        },
        {
          teach:
            "**Valgrind** is a different approach. You do not recompile: it runs your unmodified program on a simulated CPU and checks every memory access. Its main tool, **memcheck**, finds invalid reads and writes, uninitialized values and leaks.\n\n```sh\nvalgrind ./app\n```\n\nThe price is speed: programs run many times slower.",
          question: {
            type: "truefalse",
            prompt: "To check a program with Valgrind memcheck, you must first recompile it with a special flag.",
            answer: "false",
            explanation: "Valgrind works on an existing binary. Compiling with `-g` is recommended only so reports show line numbers.",
          },
        },
        {
          teach:
            "Know the main bug names:\n\n- **Buffer overflow**: reading or writing past the end of an array\n- **Use-after-free**: using memory after `free` or `delete`\n- **Memory leak**: allocating and never freeing\n- **Uninitialized read**: using a variable before giving it a value\n\nEach has a distinct report from the tools.",
          question: {
            type: "mcq",
            prompt: "A program calls `free(p)` and then writes `p[0] = 1`. What bug is this?",
            options: ["Use-after-free", "Memory leak", "Uninitialized read", "Stack overflow"],
            answer: "Use-after-free",
            explanation: "The memory was released and then used. A leak is the opposite: memory never released.",
          },
        },
      ],
      [
        {
          teach:
            "A good ASan build adds debug info and keeps frame pointers so stack traces are clear:\n\n```sh\ng++ -g -O1 -fno-omit-frame-pointer \\\n    -fsanitize=address main.cpp -o app\n```\n\nRun the program normally. ASan prints a report and stops at the first error it finds.",
          question: {
            type: "mcq",
            prompt: "Why add `-g` when building with ASan?",
            options: ["Reports can show file names and line numbers", "It makes ASan run faster", "ASan will not work without it", "It disables optimization completely"],
            answer: "Reports can show file names and line numbers",
            explanation: "ASan works without `-g` but the stack traces would be addresses only. `-g` makes them readable.",
          },
        },
        {
          teach:
            "**UBSan** (UndefinedBehaviorSanitizer) catches things the C and C++ standards call **undefined behavior**: signed integer overflow, shifting too far, dereferencing a null pointer, misaligned access and more.\n\n```sh\ng++ -g -fsanitize=undefined main.cpp -o app\n```\n\nUBSan is cheap, so it is common to combine it with ASan.",
          question: {
            type: "mcq",
            prompt: "Which sanitizer reports signed integer overflow?",
            options: ["UBSan (-fsanitize=undefined)", "ASan (-fsanitize=address)", "TSan (-fsanitize=thread)", "None of them"],
            answer: "UBSan (-fsanitize=undefined)",
            explanation: "Overflow of signed integers is undefined behavior, which is UBSan's job. ASan is about memory errors and TSan about threads.",
          },
        },
        {
          teach:
            "**ThreadSanitizer (TSan)** finds **data races**: two threads touching the same memory with at least one write and no synchronization.\n\n```sh\ng++ -g -fsanitize=thread main.cpp -o app -pthread\n```\n\nTSan cannot be combined with ASan in the same build, so you build and run twice.",
          question: {
            type: "truefalse",
            prompt: "You can enable both ASan and TSan in the same build.",
            answer: "false",
            explanation: "They use incompatible instrumentation. Build separately, once for each sanitizer.",
          },
        },
        {
          teach:
            "For Valgrind, ask for a full leak report with line numbers:\n\n```sh\ng++ -g -O0 main.cpp -o app\nvalgrind --leak-check=full ./app\n```\n\nAt the end it prints a **heap summary**: how many bytes were allocated and still not freed, and where each leaked block was allocated.",
          question: {
            type: "mcq",
            prompt: "Which command gives a detailed leak report with Valgrind?",
            options: ["valgrind --leak-check=full ./app", "valgrind --fast ./app", "valgrind -fsanitize ./app", "valgrind ./app > /dev/null only"],
            answer: "valgrind --leak-check=full ./app",
            explanation: "`--leak-check=full` lists each leak with a stack trace. `-fsanitize` is a compiler flag, not a Valgrind option.",
          },
        },
      ],
      [
        {
          teach:
            "Read an ASan report from the top. The first line names the **error type** and address, like `heap-buffer-overflow`. Below it, the first stack shows **where the bad access happened**. Further sections show **where the memory was allocated**, and for use-after-free, **where it was freed**. Together they tell the whole story.",
          question: {
            type: "mcq",
            prompt: "In an ASan use-after-free report, which sections do you compare to find the cause?",
            options: ["The bad access, the free, and the allocation stacks", "Only the first line", "The compiler version", "The size of the binary"],
            answer: "The bad access, the free, and the allocation stacks",
            explanation: "You need to know who used it, who freed it and where it came from. The first line only names the error type.",
          },
        },
        {
          teach:
            "Valgrind leak summaries use categories. **Definitely lost**: no pointer to the block remains, a real leak. **Indirectly lost**: reachable only from a leaked block. **Still reachable**: a pointer still exists at exit, often global data you simply never freed. Fix \"definitely lost\" first.",
          question: {
            type: "mcq",
            prompt: "Which Valgrind leak category usually deserves attention first?",
            options: ["Definitely lost", "Still reachable", "Suppressed", "All are equally urgent"],
            answer: "Definitely lost",
            explanation: "Definitely lost means the memory can no longer be freed. Still reachable memory is at least still pointed to when the program exits.",
          },
        },
        {
          teach:
            "A clean sanitizer run does not prove your code is correct. Tools only see code that **actually executes**. A bug on an untested path, or a race that did not occur this time, goes unreported. Run sanitizers over your full test suite, and keep adding tests for the paths they have not seen.",
          question: {
            type: "truefalse",
            prompt: "If a program runs under ASan and TSan with no reports, it is proven free of memory and race bugs.",
            answer: "false",
            explanation: "They only report errors on paths that ran and races that happened. Untested paths stay unchecked.",
          },
        },
        {
          teach:
            "Valgrind reports uninitialized values with a message like \"Conditional jump or move depends on uninitialised value(s)\". It tracks which bytes were never assigned and complains when a decision depends on them. The bug may be far from the report: use `--track-origins=yes` to see where the value came from.",
          question: {
            type: "mcq",
            prompt: "Valgrind says a conditional jump depends on uninitialised values. What option helps find the source?",
            options: ["--track-origins=yes", "--leak-check=full", "-fsanitize=thread", "--quiet"],
            answer: "--track-origins=yes",
            explanation: "It records where uninitialized memory was created. Leak checking is about unfreed memory, a different problem.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-perf",
    levels: [
      [
        {
          teach:
            "Programmers are bad at guessing where time goes. **Profiling** means measuring a running program to find which parts use the most time, so you optimize the real **hotspots** and not a function you only suspect. Optimizing code that takes 1 percent of the runtime cannot make the program much faster.",
          question: {
            type: "mcq",
            prompt: "Why profile before optimizing?",
            options: ["To find the parts that actually consume the time", "To make the program use less disk", "Because compilers require it", "To remove all comments"],
            answer: "To find the parts that actually consume the time",
            explanation: "Without measurement you may optimize something irrelevant. Profiling points at the real hotspots.",
          },
        },
        {
          teach:
            "**Sampling** is the most common profiling method. Many times per second, the profiler briefly interrupts the program and records **what it is running** (and its call stack). After thousands of samples, functions that appear often are the ones using the most time. Sampling adds little overhead, so the program behaves almost normally.",
          question: {
            type: "mcq",
            prompt: "In a sampling profiler, a function that appears in 40 percent of samples is...",
            options: ["Using about 40 percent of the sampled time", "Called exactly 40 times", "Using 40 MB of memory", "Failing 40 percent of the time"],
            answer: "Using about 40 percent of the sampled time",
            explanation: "Samples are taken at regular time intervals, so the share of samples approximates the share of time.",
          },
        },
        {
          teach:
            "Modern CPUs contain **hardware performance counters**: tiny built-in counters of events such as CPU **cycles**, **instructions** executed, **cache misses** and **branch mispredictions**. They count with almost no slowdown and reveal why code is slow, for example many cache misses mean the program waits on memory.",
          question: {
            type: "mcq",
            prompt: "What do hardware performance counters count?",
            options: ["CPU events like cycles, instructions and cache misses", "Lines of source code", "Network packets only", "Number of open files"],
            answer: "CPU events like cycles, instructions and cache misses",
            explanation: "They are built into the processor and count low-level events. Source lines are not visible to the hardware.",
          },
        },
        {
          teach:
            "A **flame graph** is a picture of sampled call stacks. Each box is a function. The **width** of a box shows the share of samples it appeared in, and **height** shows call depth, with callers below and callees above. Wide boxes are your hotspots. The left to right order is just alphabetical, not time.",
          question: {
            type: "truefalse",
            prompt: "In a flame graph, a wider box means the function accounted for more of the samples.",
            answer: "true",
            explanation: "Width is the share of samples. The horizontal position carries no time meaning.",
          },
        },
      ],
      [
        {
          teach:
            "Start with `perf stat`. It runs a command and prints hardware counter totals when it ends:\n\n```sh\nperf stat ./app\n```\n\nYou get task time, cycles, instructions, branch misses and often **instructions per cycle**. It does not say *where* time goes, only the overall picture.",
          question: {
            type: "mcq",
            prompt: "What does `perf stat ./app` give you?",
            options: ["Overall counter totals for the whole run", "A line-by-line profile", "A flame graph", "A core dump"],
            answer: "Overall counter totals for the whole run",
            explanation: "`stat` summarizes. For *where* time goes, you record samples with `perf record`.",
          },
        },
        {
          teach:
            "To find hotspots, record samples and then view them:\n\n```sh\nperf record -g ./app\nperf report\n```\n\n`-g` records **call stacks**, not just the current function. `perf report` opens an interactive list sorted by share of samples.",
          question: {
            type: "fill",
            prompt: "Which perf subcommand shows the results after `perf record`?",
            answer: "perf report|report",
            explanation: "`perf record` writes a data file, `perf report` reads and summarizes it.",
          },
        },
        {
          teach:
            "Call stacks need help from your build. Compile with `-g` for symbols and `-fno-omit-frame-pointer` so the stack can be walked reliably. Without frame pointers, stacks may be truncated or wrong, and without symbols you see only addresses.\n\n```sh\ng++ -O2 -g -fno-omit-frame-pointer main.cpp -o app\n```",
          question: {
            type: "mcq",
            prompt: "Your perf call stacks are cut short and show raw addresses. What is a likely fix?",
            options: ["Rebuild with -g and -fno-omit-frame-pointer", "Run perf stat instead", "Disable the CPU counters", "Use a smaller program"],
            answer: "Rebuild with -g and -fno-omit-frame-pointer",
            explanation: "Symbols give names and frame pointers let the stack be unwound. `perf stat` does not record stacks at all.",
          },
        },
        {
          teach:
            "`perf script` prints the recorded samples as text, one stack per sample. A flame graph tool, such as the popular FlameGraph scripts, turns that text into an image.\n\n```sh\nperf record -g ./app\nperf script > out.txt\n```\n\nPerf itself does not draw the flame graph, an extra tool does.",
          question: {
            type: "truefalse",
            prompt: "`perf script` outputs the recorded samples as text that other tools can process.",
            answer: "true",
            explanation: "That text is the input for flame graph generators. Perf's own `report` is an interactive text view, not an image.",
          },
        },
      ],
      [
        {
          teach:
            "**Instructions per cycle (IPC)** is a quick health check. A modern CPU can complete several instructions per cycle, so an IPC far below 1 suggests the CPU spends most cycles **stalled**, usually waiting on memory. Pair a low IPC with a high cache-miss count and you know to look at memory access patterns, not arithmetic.",
          question: {
            type: "mcq",
            prompt: "A hot loop shows very low IPC and many cache misses. What is the most likely problem?",
            options: ["It is waiting on memory, so improve data locality", "The CPU is too hot", "The compiler skipped the loop", "The loop has too few instructions"],
            answer: "It is waiting on memory, so improve data locality",
            explanation: "Stalled cycles with many cache misses point at memory, not computation. Improving access patterns helps most.",
          },
        },
        {
          teach:
            "Sampling has limits. A short program yields very few samples, so the numbers are noisy. Run longer or loop the workload so you gather thousands of samples. You can set the rate with `-F`, for example `perf record -F 99`. Using an odd rate like 99 avoids lining up with periodic work in your program.",
          question: {
            type: "mcq",
            prompt: "A program runs for 20 ms and perf shows a different hotspot each run. What is the likely reason?",
            options: ["Too few samples, so results are noisy", "perf is broken on that CPU", "The kernel changed the program", "-g is missing"],
            answer: "Too few samples, so results are noisy",
            explanation: "A few samples cannot give a stable ranking. Longer runs give statistically meaningful results.",
          },
        },
        {
          teach:
            "By default perf may refuse to run for ordinary users. A kernel setting, `perf_event_paranoid`, controls how much non-root users may profile. Higher values restrict more, so you may see a permission error. Fix by running with `sudo` or lowering the setting if your policy allows it.",
          question: {
            type: "truefalse",
            prompt: "A permission error from `perf record` for a normal user can be caused by the kernel's perf_event_paranoid setting.",
            answer: "true",
            explanation: "That setting gates access to performance events for unprivileged users. It is an intentional security control.",
          },
        },
        {
          teach:
            "Standard perf profiles show **on-CPU** time: where the CPU was running. A thread blocked on a lock, a sleep or disk I/O is not on the CPU, so it hardly appears. If your program is slow but the CPU is mostly idle, an on-CPU flame graph will mislead you. You need **off-CPU** analysis or tracing to see waiting.",
          question: {
            type: "mcq",
            prompt: "A server is slow, but CPU use is only 5 percent and the flame graph looks flat. What is likely?",
            options: ["It is spending time blocked, which on-CPU sampling does not show", "perf cannot read the stacks", "The CPU counters overflowed", "The program is too small to profile"],
            answer: "It is spending time blocked, which on-CPU sampling does not show",
            explanation: "Waiting threads are off the CPU, so they are not sampled. Slowness from waiting needs off-CPU or tracing tools.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-cross-compile",
    levels: [
      [
        {
          teach:
            "Normally you compile a program on the same kind of machine that will run it. **Cross-compilation** means building on one machine, the **host** (your x86 laptop), for a different machine, the **target** (an ARM board). The output is a program the host cannot run itself, but the target can.",
          question: {
            type: "mcq",
            prompt: "You build on an x86 PC a program meant for an ARM board. Which machine is the target?",
            options: ["The ARM board", "The x86 PC", "Both of them", "Neither, it is a library"],
            answer: "The ARM board",
            explanation: "The host is where the compiler runs. The target is where the finished program will run.",
          },
        },
        {
          teach:
            "Why not compile on the board itself? Small devices often have little memory, slow CPUs and no compiler installed. A powerful PC builds in seconds what the board would take many minutes to build, and the board needs only the finished program.",
          question: {
            type: "mcq",
            prompt: "Which is a typical reason to cross-compile for an embedded board?",
            options: ["The board is too slow or limited to build on", "Cross-compiled code always runs faster", "The board's CPU cannot execute any code", "It avoids needing a linker"],
            answer: "The board is too slow or limited to build on",
            explanation: "The reason is convenience and resources. Cross-compiled code is not faster by itself.",
          },
        },
        {
          teach:
            "A **toolchain** is the set of tools that turn source into a program: compiler, assembler, linker, plus the target's C library and headers. A cross toolchain has a **prefix** naming its target, like `aarch64-linux-gnu-gcc`, so it does not clash with your PC's normal `gcc`.\n\n```sh\naarch64-linux-gnu-gcc main.c -o app\n```",
          question: {
            type: "truefalse",
            prompt: "`aarch64-linux-gnu-gcc` is a compiler that runs on your PC and produces code for a 64-bit ARM target.",
            answer: "true",
            explanation: "The prefix names the target. The compiler itself runs on the host.",
          },
        },
        {
          teach:
            "The prefix is a **target triple**, a short description of the target in the form `arch-vendor-os-abi`, often with the vendor left out: `aarch64-linux-gnu` means 64-bit ARM, Linux, GNU C library. `arm-none-eabi` means ARM with **no OS** (bare metal), common for microcontrollers.",
          question: {
            type: "mcq",
            prompt: "In `aarch64-linux-gnu`, what does the first part, `aarch64`, describe?",
            options: ["The CPU architecture", "The operating system", "The C library", "The host machine"],
            answer: "The CPU architecture",
            explanation: "The first field is the architecture. `linux` is the OS and `gnu` the library or ABI.",
          },
        },
      ],
      [
        {
          teach:
            "How do you know the result is really for the target? Use the `file` command or `readelf -h`:\n\n```sh\n$ file app\napp: ELF 64-bit LSB executable, ARM aarch64 ...\n```\n\nIf it says `x86-64` you built for the host by mistake.",
          question: {
            type: "mcq",
            prompt: "Which command quickly tells you what architecture a built binary is for?",
            options: ["file app", "ls app", "cat app", "uname app"],
            answer: "file app",
            explanation: "`file` inspects the ELF header and prints the architecture. `uname` describes the running machine, not a file.",
          },
        },
        {
          teach:
            "You cannot run an ARM binary directly on an x86 PC. Two ways to test it: **copy it to the real board** (for example with `scp`) and run it there, or use **QEMU user mode**, an emulator that runs foreign-architecture programs on your PC:\n\n```sh\nqemu-aarch64 ./app\n```\n\nEmulation is handy for quick checks but is not the real hardware.",
          question: {
            type: "truefalse",
            prompt: "An ARM aarch64 binary can run directly on an x86-64 PC without any emulator.",
            answer: "false",
            explanation: "Different CPU architectures use different machine code. You need the real target or an emulator such as QEMU.",
          },
        },
        {
          teach:
            "Your program uses the target's headers and libraries, not your PC's. A **sysroot** is a directory that mirrors the target's file layout (`usr/include`, `usr/lib`...). You point the compiler at it with `--sysroot`:\n\n```sh\naarch64-linux-gnu-gcc --sysroot=/opt/board-root main.c -o app\n```",
          question: {
            type: "mcq",
            prompt: "What is a sysroot?",
            options: ["A directory holding the target's headers and libraries", "The root user on the target", "A flag that makes builds faster", "A copy of the host's kernel"],
            answer: "A directory holding the target's headers and libraries",
            explanation: "It lets the compiler find target-side files instead of the host's, avoiding architecture mismatches.",
          },
        },
        {
          teach:
            "Clang is a single compiler that can target many architectures, selected at run time instead of by a prefixed binary name:\n\n```sh\nclang --target=aarch64-linux-gnu \\\n      --sysroot=/opt/board-root main.c -o app\n```\n\nYou still need a matching linker and sysroot for the target.",
          question: {
            type: "mcq",
            prompt: "How does Clang choose which architecture to build for?",
            options: ["The --target option", "The name of the binary only", "The host's uname output", "The file extension of the source"],
            answer: "The --target option",
            explanation: "One Clang binary handles many targets, selected by `--target`. GCC uses separate prefixed builds instead.",
          },
        },
      ],
      [
        {
          teach:
            "A common runtime error on the board is `version GLIBC_2.xx not found`. The program was linked against a **newer C library** than the board has. Fix it by building against a sysroot that matches the board's libc, or by linking statically. Always match the toolchain's libc to what the target runs.",
          question: {
            type: "mcq",
            prompt: "The app runs on your build machine's sysroot but on the board says `GLIBC_2.35 not found`. What does this mean?",
            options: ["The board's libc is older than the one used for linking", "The board has no CPU", "The binary is for the wrong architecture", "The sysroot is empty"],
            answer: "The board's libc is older than the one used for linking",
            explanation: "A wrong architecture gives a different error such as `Exec format error`. A missing symbol version means an older libc.",
          },
        },
        {
          teach:
            "Static linking (`-static`) copies the libraries into the executable, so it depends on nothing on the target, which avoids library version problems. The trade-offs: bigger files, no shared security updates for libc, and some features (like name lookups through `getaddrinfo`) behave differently with glibc statically linked.",
          question: {
            type: "mcq",
            prompt: "What is a downside of static linking?",
            options: ["Larger binaries that must be rebuilt to get library fixes", "It needs the board to have a compiler", "It cannot run on Linux", "It makes sysroots unnecessary for everything"],
            answer: "Larger binaries that must be rebuilt to get library fixes",
            explanation: "Libraries are baked in, so updating one means rebuilding. The benefit is independence from the target's libraries.",
          },
        },
        {
          teach:
            "CPU flags matter. Options like `-march` and `-mcpu` choose which instructions are allowed, and the float ABI decides how floating-point values are passed. Code and libraries built with **different ABI settings** may fail to link or misbehave at run time. Use the flags your board vendor documents, consistently across all components.",
          question: {
            type: "truefalse",
            prompt: "Mixing libraries built with different floating-point ABIs is always safe as long as they are for the same CPU family.",
            answer: "false",
            explanation: "ABI differences change how arguments are passed, which can cause link errors or wrong behavior even on the same family.",
          },
        },
        {
          teach:
            "A frequent pitfall: build scripts accidentally pick up **host** libraries or `pkg-config` data instead of the target's. The link may even succeed with the wrong architecture rejected only late. Make sure pkg-config and include paths point into the **sysroot**, and run `file` on the result to confirm the architecture.",
          question: {
            type: "mcq",
            prompt: "A cross build links a library from `/usr/lib` on the host. What is the most likely problem?",
            options: ["The library is for the host's architecture, not the target's", "The library is too fast", "The sysroot is read-only", "The target triple is missing a vendor"],
            answer: "The library is for the host's architecture, not the target's",
            explanation: "Host libraries contain host machine code. Cross builds must use libraries built for the target.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-embedded",
    levels: [
      [
        {
          teach:
            "**Embedded Linux** means Linux running inside a device built for one job: a router, a camera, a drone controller. It uses the same kernel as a desktop but is trimmed down. A working system needs three main pieces: a **bootloader**, the **kernel**, and a **root filesystem**.",
          question: {
            type: "mcq",
            prompt: "Which set lists the three main pieces of an embedded Linux system?",
            options: ["Bootloader, kernel, root filesystem", "Compiler, debugger, editor", "Browser, shell, window manager", "Firmware, RTOS, scheduler"],
            answer: "Bootloader, kernel, root filesystem",
            explanation: "These three get a device from power-on to running software. The others are development tools or unrelated pieces.",
          },
        },
        {
          teach:
            "The **bootloader** is the first software you control after the chip's built-in ROM code. It sets up the RAM, finds the kernel (in flash, an SD card or over the network), loads it into memory and jumps to it. **U-Boot** is the most common bootloader on embedded Linux boards.",
          question: {
            type: "mcq",
            prompt: "What is the bootloader's main job?",
            options: ["Prepare hardware and load the kernel into memory", "Run user applications", "Compile the kernel", "Manage files after boot"],
            answer: "Prepare hardware and load the kernel into memory",
            explanation: "It runs before the kernel and hands over to it. Applications and file management come after.",
          },
        },
        {
          teach:
            "The **root filesystem** (rootfs) holds everything user space needs: `/bin`, `/etc`, libraries and your application. On small devices it is often built around **BusyBox**, one tiny program that provides many common commands (`ls`, `cp`, `sh`) in a single binary.",
          question: {
            type: "mcq",
            prompt: "Why do small devices often use BusyBox?",
            options: ["It packs many common commands into one small binary", "It replaces the kernel", "It speeds up the CPU", "It is required by the bootloader"],
            answer: "It packs many common commands into one small binary",
            explanation: "BusyBox saves space by combining tools. It is part of user space, not a kernel replacement.",
          },
        },
        {
          teach:
            "After mounting the root filesystem, the kernel runs the **init** program as PID 1. It starts your services. Desktops use **systemd**, but embedded systems often use lighter options such as **BusyBox init** or simple scripts, because they need less memory and boot faster.",
          question: {
            type: "truefalse",
            prompt: "Every embedded Linux device must use systemd as its init system.",
            answer: "false",
            explanation: "Many devices use BusyBox init or custom scripts. The choice depends on memory, boot time and features needed.",
          },
        },
      ],
      [
        {
          teach:
            "Follow the boot flow in order. First the SoC's built-in **ROM code** runs and loads the first-stage bootloader. Then **U-Boot** loads the **kernel** and a **device tree** (a description of the hardware). The kernel mounts the **root filesystem** and runs **init**, which starts your application.",
          question: {
            type: "mcq",
            prompt: "Which order is correct?",
            options: ["ROM code, bootloader, kernel, init", "Kernel, ROM code, init, bootloader", "Init, kernel, bootloader, ROM code", "Bootloader, init, ROM code, kernel"],
            answer: "ROM code, bootloader, kernel, init",
            explanation: "Each stage loads the next, and init is last because it needs a running kernel and a mounted root filesystem.",
          },
        },
        {
          teach:
            "The bootloader passes the kernel a **command line** of settings, called `bootargs` in U-Boot:\n\n```text\nconsole=ttyS0,115200 root=/dev/mmcblk0p2 rootwait\n```\n\n`console=` picks where kernel messages go, `root=` says which device holds the root filesystem, and `rootwait` waits for that device to appear.",
          question: {
            type: "mcq",
            prompt: "What does `root=/dev/mmcblk0p2` tell the kernel?",
            options: ["Which device holds the root filesystem", "Which user is root", "Where to send logs", "How many CPUs to use"],
            answer: "Which device holds the root filesystem",
            explanation: "`root=` names the block device to mount as `/`. `console=` controls log output.",
          },
        },
        {
          teach:
            "At the U-Boot prompt you can inspect and change boot settings. `printenv` lists environment variables, `setenv` changes one, `saveenv` writes them to storage, and `boot` runs the boot command.\n\n```text\n=> printenv bootargs\n=> setenv bootargs console=ttyS0,115200 root=/dev/mmcblk0p2\n=> saveenv\n```",
          question: {
            type: "fill",
            prompt: "Which U-Boot command shows the current environment variables?",
            answer: "printenv",
            explanation: "`printenv` prints them, `setenv` changes them, and `saveenv` makes the change permanent.",
          },
        },
        {
          teach:
            "Boot messages and the login prompt usually appear on a **serial console**, a UART connection to your PC through a USB-serial adapter. Open it with a terminal program using the right speed:\n\n```sh\nscreen /dev/ttyUSB0 115200\n```\n\nThe speed must match the board's configured baud rate, often 115200.",
          question: {
            type: "mcq",
            prompt: "You see garbled characters on the serial console. What is a likely cause?",
            options: ["The baud rate does not match the board's setting", "The kernel has no init", "The rootfs is too large", "The compiler is too old"],
            answer: "The baud rate does not match the board's setting",
            explanation: "A wrong baud rate scrambles every character. It is the first thing to check with unreadable serial output.",
          },
        },
      ],
      [
        {
          teach:
            "Flash storage wears out with writes, and sudden power loss can corrupt a filesystem that is being written. Many products mount the root filesystem **read-only** and put changing data in RAM (`tmpfs`) or a separate small writable partition. A read-only root survives power cuts and is easy to reproduce.",
          question: {
            type: "mcq",
            prompt: "Why do many embedded products mount the root filesystem read-only?",
            options: ["It survives sudden power loss and reduces flash wear", "It makes the CPU faster", "Linux cannot write to flash", "It removes the need for a kernel"],
            answer: "It survives sudden power loss and reduces flash wear",
            explanation: "Without writes there is nothing to corrupt on a power cut. Linux can write to flash, it is just risky.",
          },
        },
        {
          teach:
            "A failed firmware update can leave a device unbootable, and nobody can reach it to fix it. The usual defense is **A/B updates**: two copies of the system. The update writes to the inactive slot, the bootloader tries it, and if it fails to come up, it **rolls back** to the old working slot.",
          question: {
            type: "mcq",
            prompt: "What does an A/B update scheme protect against?",
            options: ["A bad update leaving the device unbootable", "Network packet loss", "Memory leaks", "Slow SD card reads"],
            answer: "A bad update leaving the device unbootable",
            explanation: "Keeping the previous working slot means the device can fall back. It does not address leaks or I/O speed.",
          },
        },
        {
          teach:
            "A **watchdog** is a hardware timer that **resets the system** if software does not \"pet\" (refresh) it in time. Your main service pets it regularly. If the system hangs, the pets stop and the watchdog reboots the device. This lets unattended devices recover on their own.",
          question: {
            type: "truefalse",
            prompt: "A hardware watchdog resets the system if software stops refreshing it in time.",
            answer: "true",
            explanation: "That is its purpose: automatic recovery from a hang. The refreshing proves the software is still alive.",
          },
        },
        {
          teach:
            "When boot fails, the last message tells a lot. `VFS: Unable to mount root fs` means the kernel could not mount the root filesystem: usually a wrong `root=` value, a missing storage driver, or a bad filesystem. No output at all usually points to the wrong `console=` setting or a bootloader problem.",
          question: {
            type: "mcq",
            prompt: "The kernel panics with `Unable to mount root fs`. What do you check first?",
            options: ["The root= argument and storage driver support", "The baud rate of your PC", "The CMake version", "The MTU"],
            answer: "The root= argument and storage driver support",
            explanation: "The kernel cannot find or read the device holding `/`. Its name or driver is the first suspect.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-device-trees",
    levels: [
      [
        {
          teach:
            "A PC can discover its hardware at boot. Most ARM boards cannot: a UART or I2C controller sits at a fixed address and nothing announces it. The kernel needs a **description** of what hardware exists and where. On embedded Linux this description is the **device tree**, a data file passed to the kernel at boot.",
          question: {
            type: "mcq",
            prompt: "Why does an ARM board usually need a device tree?",
            options: ["Its hardware cannot be discovered automatically, so it must be described", "The kernel has no drivers", "ARM CPUs cannot run Linux without it being compiled in", "It replaces the bootloader"],
            answer: "Its hardware cannot be discovered automatically, so it must be described",
            explanation: "Without a description, the kernel would not know what devices exist or at which addresses. It does not replace the bootloader.",
          },
        },
        {
          teach:
            "You write the device tree as text in a `.dts` file. The **device tree compiler**, `dtc`, converts it into a compact binary `.dtb` (the **device tree blob**). The bootloader loads the `.dtb` into memory next to the kernel and hands the kernel its address.",
          question: {
            type: "mcq",
            prompt: "What is a `.dtb` file?",
            options: ["The compiled binary form of a device tree", "A kernel driver", "A debug symbol file", "A text log of hardware"],
            answer: "The compiled binary form of a device tree",
            explanation: "The `.dts` is the text source and the `.dtb` is what `dtc` produces for the bootloader to load.",
          },
        },
        {
          teach:
            "A device tree is a **tree of nodes**. Each node represents a piece of hardware or a bus, and holds **properties**, name and value pairs describing it. Children sit inside their parent, so a sensor node lives inside the I2C bus node it is attached to.\n\n```dts\ni2c0: i2c@4000 {\n    temp@48 {\n        reg = <0x48>;\n    };\n};\n```",
          question: {
            type: "mcq",
            prompt: "In the example, why is the `temp@48` node written inside `i2c@4000`?",
            options: ["The sensor is attached to that I2C bus", "It is a comment", "Nodes must be nested two deep", "The bus is a property of the sensor"],
            answer: "The sensor is attached to that I2C bus",
            explanation: "Nesting mirrors the hardware layout: a device is a child of the bus it sits on.",
          },
        },
        {
          teach:
            "Writing every chip's description for every board would repeat a lot. So device trees support includes. A `.dtsi` file (the **i** is for include) describes shared hardware, such as everything inside one SoC. A board's `.dts` includes it, then adds or changes only what the board does differently.",
          question: {
            type: "truefalse",
            prompt: "A `.dtsi` file is meant to be included by other device tree files to share common hardware descriptions.",
            answer: "true",
            explanation: "SoC-level `.dtsi` files are shared across many boards, and each board `.dts` customizes on top of them.",
          },
        },
      ],
      [
        {
          teach:
            "The **`compatible`** property is how the kernel finds the right driver for a node. It is a list of strings from most to least specific, written as `vendor,model`:\n\n```dts\ncompatible = \"acme,tmp-100\", \"generic,temp-sensor\";\n```\n\nA driver declares which compatible strings it supports. When one matches, the driver is attached to that node.",
          question: {
            type: "mcq",
            prompt: "What is the main use of the `compatible` property?",
            options: ["Matching a node to a driver", "Setting the clock speed", "Naming the board", "Choosing the bootloader"],
            answer: "Matching a node to a driver",
            explanation: "The kernel compares compatible strings with those supported by drivers. Clock speed and board names are other properties.",
          },
        },
        {
          teach:
            "The **`reg`** property gives a device's location: typically an **address and a size** of its registers (or, for an I2C device, its bus address). The **`interrupts`** property says which interrupt line it uses.\n\n```dts\nserial@4000 {\n    reg = <0x4000 0x100>;\n    interrupts = <12>;\n};\n```",
          question: {
            type: "mcq",
            prompt: "In `reg = <0x4000 0x100>;` for a memory-mapped device, what do the two values mean?",
            options: ["Start address and size of its registers", "Priority and name", "Two interrupt numbers", "Speed and voltage"],
            answer: "Start address and size of its registers",
            explanation: "A memory-mapped `reg` is an address followed by a length. Interrupts are given by `interrupts`.",
          },
        },
        {
          teach:
            "Boards often include a chip description with a device switched off. The property `status` controls it: `\"okay\"` enables the device and `\"disabled\"` means the kernel ignores it. A board file turns on what it actually wires up:\n\n```dts\n&uart1 {\n    status = \"okay\";\n};\n```",
          question: {
            type: "truefalse",
            prompt: "A node with `status = \"disabled\"` will normally be ignored by the kernel and get no driver.",
            answer: "true",
            explanation: "Disabled nodes are skipped. Boards enable only the peripherals they use.",
          },
        },
        {
          teach:
            "Compile with `dtc`, naming the input and output formats:\n\n```sh\ndtc -I dts -O dtb -o board.dtb board.dts\n```\n\n`-I dts` means the input is source, `-O dtb` means the output is binary. Swap them to decompile a blob back into readable text, handy for checking what a board actually uses.",
          question: {
            type: "fill",
            prompt: "What file extension does the compiled binary device tree have?",
            answer: "dtb|.dtb",
            explanation: "The binary blob is `.dtb`. The text source is `.dts` and shared includes are `.dtsi`.",
          },
        },
      ],
      [
        {
          teach:
            "A driver lists the compatible strings it handles in an **OF match table**, a table inside the driver source. At boot the kernel walks the device tree, and for each enabled node looks for a driver whose table contains one of the node's compatible strings. If none match, the node is present but **no driver binds**, with no error.",
          question: {
            type: "mcq",
            prompt: "A node's `compatible` is a string no driver lists. What happens?",
            options: ["The node exists but no driver attaches to it", "The kernel panics at boot", "The kernel picks any driver", "dtc refuses to compile"],
            answer: "The node exists but no driver attaches to it",
            explanation: "Matching is by string comparison only. A non-matching string is silent, which is why typos are hard to spot.",
          },
        },
        {
          teach:
            "A **device tree overlay** (`.dtbo`) is a small patch applied on top of the base tree, adding or changing nodes without rebuilding the main `.dtb`. It suits add-on boards: plug in a sensor board, apply its overlay, and its device appears. Some systems apply overlays in the bootloader, others at run time.",
          question: {
            type: "mcq",
            prompt: "When is a device tree overlay most useful?",
            options: ["Adding hardware like an add-on board without rebuilding the base tree", "Replacing the kernel", "Speeding up boot", "Storing user files"],
            answer: "Adding hardware like an add-on board without rebuilding the base tree",
            explanation: "Overlays patch the base tree. They do not alter the kernel or store data.",
          },
        },
        {
          teach:
            "To see what the kernel really loaded, look at `/proc/device-tree` (or `/sys/firmware/devicetree/base`) on the running board, where nodes appear as directories and properties as files. You can also decompile the deployed blob:\n\n```sh\ndtc -I dtb -O dts -o out.dts board.dtb\n```",
          question: {
            type: "mcq",
            prompt: "How can you see the device tree the running kernel received?",
            options: ["Browse /proc/device-tree", "Run lsmod", "Read /etc/passwd", "Run ping"],
            answer: "Browse /proc/device-tree",
            explanation: "The kernel exposes the loaded tree there. `lsmod` only lists loaded modules.",
          },
        },
        {
          teach:
            "A device does not work and nothing complains. Check in order: is the node `status = \"okay\"`, does `compatible` exactly match the driver's string, does the driver exist in the kernel, and does `dmesg` mention a probe error or a missing resource? Under `/sys/bus/*/drivers` you can see whether a driver bound.",
          question: {
            type: "truefalse",
            prompt: "A typo in a `compatible` string makes `dtc` fail with a compile error.",
            answer: "false",
            explanation: "To dtc it is just a valid string. The mistake shows up later as a driver that never binds.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-kernel",
    levels: [
      [
        {
          teach:
            "A **kernel module** is a piece of code you can load into the running kernel and remove again without rebooting. Drivers are often modules. Compiled, it is a file ending in `.ko` (kernel object). Loading it makes its code part of the kernel until you unload it.",
          question: {
            type: "mcq",
            prompt: "What is a kernel module?",
            options: ["Code loaded into the running kernel without rebooting", "A program that runs only in user space", "A copy of the bootloader", "A file system type"],
            answer: "Code loaded into the running kernel without rebooting",
            explanation: "Modules extend the kernel on demand. They do not run in user space.",
          },
        },
        {
          teach:
            "Module code runs in **kernel space** with full privileges and no safety net. A bad pointer in a normal program kills that program. A bad pointer in a kernel module can corrupt the whole system or cause a **kernel panic** that halts the machine. Kernel code must be written with far more care.",
          question: {
            type: "truefalse",
            prompt: "A null pointer bug in a kernel module can only crash that module, never the whole system.",
            answer: "false",
            explanation: "Kernel code shares one address space with the entire kernel. A fault there can take the whole machine down.",
          },
        },
        {
          teach:
            "A module has an **init function** that runs when loaded and an **exit function** that runs when removed. Kernel code has no standard C library, so there is no `printf`. Instead you write messages to the kernel log with `printk` (or `pr_info`) and read them with `dmesg`.",
          question: {
            type: "mcq",
            prompt: "How does a kernel module print a message?",
            options: ["pr_info or printk, read with dmesg", "printf, seen in the terminal", "std::cout", "write to stdout"],
            answer: "pr_info or printk, read with dmesg",
            explanation: "The kernel has no libc and no stdout. Its messages go to the kernel log buffer.",
          },
        },
        {
          teach:
            "A **character device** is a device you read and write as a stream of bytes, like a serial port or sensor. User programs reach it through a file in `/dev`. Your driver supplies functions for what happens when a program calls `open`, `read`, `write` and `close` on that file.",
          question: {
            type: "mcq",
            prompt: "How does a user program talk to a character device driver?",
            options: ["By opening and reading or writing a file in /dev", "By calling the module's functions directly", "By sending an email to the kernel", "By editing the .ko file"],
            answer: "By opening and reading or writing a file in /dev",
            explanation: "The `/dev` entry maps ordinary file calls onto the driver's handlers.",
          },
        },
      ],
      [
        {
          teach:
            "Once you have a compiled module you manage it from the shell. Each of these commands does one job, and together they cover load, list, unload, inspect and read its messages:\n\n```sh\nsudo insmod hello.ko     # load\nlsmod | grep hello       # list loaded\nsudo rmmod hello         # unload\nmodinfo hello.ko         # show details\ndmesg | tail             # see its messages\n```\n\n`modprobe` is similar to `insmod` but also loads dependencies.",
          question: {
            type: "mcq",
            prompt: "Which command removes a loaded module?",
            options: ["rmmod", "insmod", "lsmod", "modinfo"],
            answer: "rmmod",
            explanation: "`insmod` loads, `lsmod` lists and `modinfo` shows information. `rmmod` removes.",
          },
        },
        {
          teach:
            "This is a minimal module. It has an init function that runs on load, an exit function that runs on unload, and a license tag. Notice that init returns an integer status:\n\n```c\n#include <linux/module.h>\n\nstatic int __init hello_init(void) {\n  pr_info(\"hello\\n\");\n  return 0;      // 0 means success\n}\nstatic void __exit hello_exit(void) { pr_info(\"bye\\n\"); }\nmodule_init(hello_init);\nmodule_exit(hello_exit);\nMODULE_LICENSE(\"GPL\");\n```",
          question: {
            type: "truefalse",
            prompt: "If the init function returns a non-zero error code, the module fails to load.",
            answer: "true",
            explanation: "Zero means success. A negative error code makes the load fail and the module is not kept in memory.",
          },
        },
        {
          teach:
            "A driver's `read` handler cannot just use a pointer given by the user program: that address belongs to **user space** and may be invalid. The kernel provides `copy_to_user` and `copy_from_user`, which check the address and report failure instead of crashing.\n\n```c\nif (copy_to_user(ubuf, kbuf, n))\n  return -EFAULT;\n```",
          question: {
            type: "mcq",
            prompt: "Why use `copy_to_user` instead of a plain `memcpy` to a user pointer?",
            options: ["It safely validates the user address and handles faults", "It is the only function that is fast", "memcpy does not exist in the kernel", "User pointers are always kernel addresses"],
            answer: "It safely validates the user address and handles faults",
            explanation: "User pointers cannot be trusted. The helper fails cleanly instead of crashing the kernel.",
          },
        },
        {
          teach:
            "You describe your device's behavior in a `struct file_operations`, a table of function pointers, then register it. The kernel calls these when a program uses the device file.\n\n```c\nstatic const struct file_operations fops = {\n  .owner = THIS_MODULE,\n  .open  = dev_open,\n  .read  = dev_read,\n  .write = dev_write,\n};\n```",
          question: {
            type: "mcq",
            prompt: "What does the `.read = dev_read` entry do?",
            options: ["Makes the kernel call dev_read when a program reads the device", "Reads the module from disk", "Prints dev_read to the log", "Marks the device as read-only"],
            answer: "Makes the kernel call dev_read when a program reads the device",
            explanation: "It is a callback table. Each field names the function to run for one kind of file operation.",
          },
        },
      ],
      [
        {
          teach:
            "Kernel code lives under tight rules: no C library, no floating point in most code (the kernel does not save FPU state for you), and a **small fixed-size stack** per thread, so big local arrays are dangerous. Allocate large buffers with `kmalloc` or `vmalloc` instead of on the stack.",
          question: {
            type: "mcq",
            prompt: "Why should you avoid a 64 KB local array inside a kernel function?",
            options: ["Kernel stacks are small, so it can overflow", "Local arrays are not allowed in C", "The array would be read-only", "It would use floating point"],
            answer: "Kernel stacks are small, so it can overflow",
            explanation: "Each kernel thread has a limited stack. Large buffers belong on the heap.",
          },
        },
        {
          teach:
            "Some kernel code runs in **atomic context**, such as interrupt handlers or while holding a spinlock. There you must **not sleep**: no waiting for a mutex, no allocation that can block. Use `kmalloc(size, GFP_ATOMIC)` there. In normal process context `GFP_KERNEL` is fine and may sleep.",
          question: {
            type: "mcq",
            prompt: "You need to allocate memory inside an interrupt handler. Which flag is appropriate?",
            options: ["GFP_ATOMIC", "GFP_KERNEL", "O_NONBLOCK", "MAP_SHARED"],
            answer: "GFP_ATOMIC",
            explanation: "GFP_KERNEL may sleep, which is illegal in atomic context. GFP_ATOMIC never sleeps.",
          },
        },
        {
          teach:
            "If setup fails halfway, you must undo what already succeeded, in **reverse order**, or you leak resources until reboot. The common kernel style uses `goto` labels for cleanup:\n\n```c\nbuf = kmalloc(n, GFP_KERNEL);\nif (!buf) return -ENOMEM;\nret = register_thing();\nif (ret) goto free_buf;\nreturn 0;\nfree_buf:\n  kfree(buf);\n  return ret;\n```",
          question: {
            type: "mcq",
            prompt: "Why are cleanup steps undone in reverse order?",
            options: ["Later steps often depend on earlier ones", "The compiler requires it", "It makes unloading faster", "goto only jumps backward"],
            answer: "Later steps often depend on earlier ones",
            explanation: "You tear down the most recently built things first, since they may rely on the earlier ones.",
          },
        },
        {
          teach:
            "A module is built against one specific kernel's headers and configuration. If you load it into a different kernel, `insmod` refuses with \"Invalid module format\", because a built-in version tag (the **vermagic**) does not match. Build modules against the exact kernel source or headers that run on the target.",
          question: {
            type: "truefalse",
            prompt: "A module built for one kernel build will load on any other kernel version.",
            answer: "false",
            explanation: "Kernel internals change, so modules carry a version check. A mismatch fails with an invalid module format error.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-docker",
    levels: [
      [
        {
          teach:
            "\"It works on my machine\" is a classic problem: different libraries, different compiler versions. A **container** packages a program together with everything it needs, its libraries and tools, and runs it in an isolated environment. The same container behaves the same on any machine that runs Docker.",
          question: {
            type: "mcq",
            prompt: "What problem do containers mainly solve?",
            options: ["Different machines having different dependencies", "Slow internet connections", "Missing source code", "CPU overheating"],
            answer: "Different machines having different dependencies",
            explanation: "Packaging the environment with the program removes differences between machines.",
          },
        },
        {
          teach:
            "Two words you must keep apart. An **image** is a read-only template: a packaged filesystem plus settings. A **container** is a running instance created from an image. You can start many containers from one image, like many processes from one program file.",
          question: {
            type: "mcq",
            prompt: "Which statement is correct?",
            options: ["Many containers can run from a single image", "An image is a running process", "A container is a read-only template", "Each image can only run once"],
            answer: "Many containers can run from a single image",
            explanation: "Images are templates and containers are the running instances, so one image can back many containers.",
          },
        },
        {
          teach:
            "A container is not a virtual machine. A VM simulates a whole computer, with its own kernel. Containers **share the host's Linux kernel** and are isolated using kernel features, so they start in a moment and use little memory. The catch: a Linux container needs a Linux kernel underneath.",
          question: {
            type: "truefalse",
            prompt: "Each Docker container boots its own separate kernel.",
            answer: "false",
            explanation: "Containers share the host kernel. That is what makes them lighter than virtual machines.",
          },
        },
        {
          teach:
            "You describe how to build an image in a text file called a **Dockerfile**: a recipe of instructions run in order. Docker follows it and produces an image.\n\n```dockerfile\nFROM ubuntu:22.04\nRUN apt-get update\nCOPY app /usr/bin/app\n```",
          question: {
            type: "mcq",
            prompt: "What is a Dockerfile?",
            options: ["A recipe of instructions for building an image", "A running container", "A log of container output", "A folder of images"],
            answer: "A recipe of instructions for building an image",
            explanation: "A Dockerfile is the build script. Its result is an image, and running that gives a container.",
          },
        },
      ],
      [
        {
          teach:
            "A build environment Dockerfile for C++ could look like this:\n\n```dockerfile\nFROM ubuntu:22.04\nRUN apt-get update && \\\n    apt-get install -y build-essential cmake\nWORKDIR /src\n```\n\n`FROM` picks the **base image** to start from, `RUN` executes a command while building, and `WORKDIR` sets the folder commands run in.",
          question: {
            type: "mcq",
            prompt: "What does `FROM ubuntu:22.04` do?",
            options: ["Chooses the base image to build on", "Copies files from Ubuntu", "Starts a container", "Installs the Ubuntu kernel"],
            answer: "Chooses the base image to build on",
            explanation: "Every image builds on another. `FROM` names the starting point.",
          },
        },
        {
          teach:
            "Build the image with a name, then run a container from it:\n\n```sh\ndocker build -t myenv .\ndocker run --rm -it -v \"$PWD\":/src myenv bash\n```\n\n`-t` names the image, `--rm` deletes the container when it exits, `-it` gives an interactive terminal, and `-v` **mounts** a host folder inside so your files are visible.",
          question: {
            type: "mcq",
            prompt: "What does `-v \"$PWD\":/src` do?",
            options: ["Shares the current host folder inside the container at /src", "Prints the version", "Copies the container to the host", "Deletes /src"],
            answer: "Shares the current host folder inside the container at /src",
            explanation: "A volume mount links a host directory into the container, so edits on either side are shared.",
          },
        },
        {
          teach:
            "Each Dockerfile instruction creates a **layer**, and Docker **caches** layers. If an instruction and everything before it is unchanged, the cached layer is reused and the build is fast. When one layer changes, all later layers are rebuilt. So put rarely changing steps (installing tools) first and frequently changing ones (copying your code) last.",
          question: {
            type: "mcq",
            prompt: "Where should `COPY . /src` (your changing code) go in a Dockerfile for the best caching?",
            options: ["After the slow, rarely changing install steps", "Before everything else", "It makes no difference", "Only in a second Dockerfile"],
            answer: "After the slow, rarely changing install steps",
            explanation: "Changing code invalidates the cache from that line onward, so slow stable steps placed before it stay cached.",
          },
        },
        {
          teach:
            "These everyday commands let you inspect what Docker is doing on your machine: which containers run, which images exist locally, and what a given container has printed so far:\n\n```sh\ndocker ps          # running containers\ndocker ps -a       # including stopped\ndocker images      # local images\ndocker logs NAME   # a container's output\n```",
          question: {
            type: "fill",
            prompt: "Which command lists the currently running containers?",
            answer: "docker ps",
            explanation: "`docker ps` shows running containers. Add `-a` to include stopped ones.",
          },
        },
      ],
      [
        {
          teach:
            "A tag like `ubuntu:22.04` is better than `latest`, but tags can still be re-pointed at new content. For truly reproducible builds, pin the base image by its **digest** (a hash of the exact content), and pin package versions where you can. An unpinned `apt-get install` today may give a different version in a month.",
          question: {
            type: "mcq",
            prompt: "Which base image reference is the most reproducible?",
            options: ["One pinned by digest", "The latest tag", "A tag with no version", "Whatever is cached locally"],
            answer: "One pinned by digest",
            explanation: "A digest identifies exact content and cannot change. Tags like `latest` move over time.",
          },
        },
        {
          teach:
            "A container's filesystem changes are **ephemeral**. When the container is removed, files written inside it are gone. Data that must survive, such as a database or build output, belongs in a **volume** or a bind mount to the host.",
          question: {
            type: "truefalse",
            prompt: "Files written inside a container's own filesystem are kept after the container is removed.",
            answer: "false",
            explanation: "They live in the container's writable layer, which is deleted with the container. Use a volume for persistence.",
          },
        },
        {
          teach:
            "Layers are additive. Deleting a file in a **later** layer hides it but the earlier layer still contains it, so the image does not shrink. Clean up in the **same** `RUN` command that created the mess:\n\n```dockerfile\nRUN apt-get update && \\\n    apt-get install -y gcc && \\\n    rm -rf /var/lib/apt/lists/*\n```",
          question: {
            type: "mcq",
            prompt: "Why put `rm -rf /var/lib/apt/lists/*` in the same RUN as the install?",
            options: ["A later layer's delete would not shrink the image", "RUN refuses to run without it", "It makes apt faster", "Docker ignores separate RUN lines"],
            answer: "A later layer's delete would not shrink the image",
            explanation: "Earlier layers keep their contents, so cleanup must happen before the layer is sealed.",
          },
        },
        {
          teach:
            "A **multi-stage build** uses one stage with the compiler and tools to build your program, then copies only the result into a small final stage. The shipped image has no compilers or sources.\n\n```dockerfile\nFROM gcc:13 AS build\nRUN gcc app.c -o app\nFROM debian:stable-slim\nCOPY --from=build /app /usr/bin/app\n```",
          question: {
            type: "mcq",
            prompt: "What is the benefit of a multi-stage build?",
            options: ["The final image contains only what is needed to run the program", "It builds on several machines at once", "It removes the need for a Dockerfile", "It makes containers share a kernel"],
            answer: "The final image contains only what is needed to run the program",
            explanation: "Build tools stay in the discarded stage, giving a smaller, safer final image.",
          },
        },
      ],
    ],
  },
  {
    skillId: "linux-buildroot-yocto",
    levels: [
      [
        {
          teach:
            "An embedded device needs a bootloader, a kernel, a root filesystem and your software, all built for the target and matching each other. Assembling that by hand is slow and hard to repeat. **Build systems** like **Buildroot** and **Yocto** automate it: you describe what you want, and they download, cross-compile and package everything into a **system image** ready to flash.",
          question: {
            type: "mcq",
            prompt: "What does a tool like Buildroot or Yocto produce?",
            options: ["A complete system image for the target device", "A web browser", "A debugger", "Only a kernel patch"],
            answer: "A complete system image for the target device",
            explanation: "They build the whole system: bootloader, kernel, rootfs and applications, packaged for flashing.",
          },
        },
        {
          teach:
            "**Buildroot** is the simpler of the two. You choose options in a configuration menu (`make menuconfig`), and it builds a small, custom root filesystem and kernel from scratch. It is easy to learn and the whole system is described in one configuration, which suits small, single-purpose devices.",
          question: {
            type: "mcq",
            prompt: "Which best describes Buildroot?",
            options: ["A simple, configuration-driven system builder", "A package manager that runs on the device", "A kernel debugger", "A cloud service"],
            answer: "A simple, configuration-driven system builder",
            explanation: "Buildroot is a build-time tool configured through menus, favoring simplicity.",
          },
        },
        {
          teach:
            "The **Yocto Project** is a larger, more flexible framework. Its build engine is **BitBake**, which runs **recipes** (instructions for building each piece) organized into **layers**. It has a steeper learning curve, but scales well to many products and teams, and can generate package feeds and SDKs.",
          question: {
            type: "mcq",
            prompt: "What is the name of Yocto's build engine?",
            options: ["BitBake", "Buildroot", "dtc", "CMake"],
            answer: "BitBake",
            explanation: "BitBake executes Yocto's recipes. Buildroot is a separate, different project.",
          },
        },
        {
          teach:
            "In both systems, a **package** definition tells the builder how to get and build one piece of software: where to download the source, how to configure it, how to compile and where to install the result. In Buildroot it is a small package makefile. In Yocto it is a **recipe** file.",
          question: {
            type: "truefalse",
            prompt: "A Yocto recipe describes how to fetch, build and install one piece of software.",
            answer: "true",
            explanation: "Recipes are the build instructions for individual components, collected into layers.",
          },
        },
      ],
      [
        {
          teach:
            "The basic Buildroot flow:\n\n```sh\nmake raspberrypi4_defconfig   # pick a board preset\nmake menuconfig               # adjust options\nmake                          # build everything\n```\n\nA `_defconfig` is a ready-made starting configuration for a board. Expect the first build to take a long time since it builds a toolchain and everything else.",
          question: {
            type: "mcq",
            prompt: "What is a `_defconfig` in Buildroot?",
            options: ["A preset configuration for a particular board", "A compiled kernel", "A log of build errors", "A debugger setting"],
            answer: "A preset configuration for a particular board",
            explanation: "It gives you a sensible starting point, which you then adjust with menuconfig.",
          },
        },
        {
          teach:
            "When Buildroot finishes, the files you flash are in `output/images`: the kernel, the device tree and the root filesystem image. The cross toolchain and intermediate build files stay under `output/` too. Your configuration is saved in `.config`, and `make savedefconfig` writes a short version you can commit.",
          question: {
            type: "truefalse",
            prompt: "In Buildroot, the final images to flash are found under `output/images`.",
            answer: "true",
            explanation: "That folder holds the kernel, device tree and root filesystem images ready to write to the device.",
          },
        },
        {
          teach:
            "A Yocto build starts by setting up the environment, then asking BitBake to build an **image recipe**:\n\n```sh\nsource oe-init-build-env\nbitbake core-image-minimal\n```\n\n`core-image-minimal` is a small example image. Sourcing the script creates a `build` folder and configures your shell for it.",
          question: {
            type: "fill",
            prompt: "Which tool do you run to build an image in Yocto?",
            answer: "bitbake",
            explanation: "`bitbake <image>` executes the recipes needed to produce that image.",
          },
        },
        {
          teach:
            "In Yocto, **layers** are folders of recipes and settings, usually named `meta-something`. The file `conf/bblayers.conf` lists which layers are in use, and `conf/local.conf` holds your local choices, most importantly `MACHINE`, which selects the target board.\n\n```text\nMACHINE = \"raspberrypi4\"\n```",
          question: {
            type: "mcq",
            prompt: "Where do you select the target board in Yocto?",
            options: ["The MACHINE variable in conf/local.conf", "The .dtb file name", "The bitbake command name", "The Dockerfile"],
            answer: "The MACHINE variable in conf/local.conf",
            explanation: "`MACHINE` names the target hardware definition, which comes from a board layer.",
          },
        },
      ],
      [
        {
          teach:
            "Never edit recipes inside someone else's layer, because your changes are lost on update. Instead create **your own layer** and use a **`.bbappend`** file, which extends an existing recipe with your changes, such as an extra patch or a configuration file. The original layer stays untouched.",
          question: {
            type: "mcq",
            prompt: "You need a small change to a vendor's recipe in Yocto. What is the recommended way?",
            options: ["Add a .bbappend in your own layer", "Edit the vendor's recipe directly", "Delete the vendor layer", "Rewrite the kernel"],
            answer: "Add a .bbappend in your own layer",
            explanation: "A bbappend layers your change on top, keeping upstream layers clean and updatable.",
          },
        },
        {
          teach:
            "A first Yocto build is slow: it fetches sources and compiles everything. Yocto caches results in a **shared state cache** (`sstate-cache`) and keeps downloaded sources in a downloads directory, so later builds reuse unchanged work and can finish far faster. Sharing those directories between builds or machines saves a lot of time.",
          question: {
            type: "truefalse",
            prompt: "Yocto's sstate cache lets later builds reuse work that has not changed.",
            answer: "true",
            explanation: "Cached task outputs are reused when their inputs are unchanged, which is why rebuilds are much quicker than the first build.",
          },
        },
        {
          teach:
            "Choosing between them is a trade-off. **Buildroot** is simple, fast to learn, and produces a small, monolithic image, but it has no on-device package management. **Yocto** has a learning curve but supports many machines, layers from vendors, package feeds and SDK generation, which suits product lines and larger teams.",
          question: {
            type: "mcq",
            prompt: "A small team ships one simple device and wants the fastest way to a working image. Which fits better?",
            options: ["Buildroot, for its simplicity", "Yocto, because it is always faster to learn", "Neither, you must hand-build everything", "Docker instead of an image"],
            answer: "Buildroot, for its simplicity",
            explanation: "Buildroot's low overhead suits small, single-purpose products. Yocto's strengths show at larger scale.",
          },
        },
        {
          teach:
            "When a Yocto build fails, BitBake names the **recipe and task** that failed, such as `do_compile`. Each task writes its own log in that recipe's work directory, and the log has the real compiler error. Open that log, not just the last lines of the console output. Rebuilding only the failing recipe with `bitbake <recipe>` saves time.",
          question: {
            type: "mcq",
            prompt: "A Yocto build fails in `do_compile` of one recipe. Where is the most useful error detail?",
            options: ["The task's log file in that recipe's work directory", "The device's /proc", "The Dockerfile", "dmesg on the host"],
            answer: "The task's log file in that recipe's work directory",
            explanation: "Each task logs its full output there. The console shows only a summary.",
          },
        },
      ],
    ],
  },
];
