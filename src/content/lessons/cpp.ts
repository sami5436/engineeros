import type { LessonSeed } from "../types";

// In strings below, the section sign stands in for a backtick so code fences need no escaping.
const md = (s: string): string => s.replace(/§/g, "\x60");

export const cppLessons: LessonSeed[] = [
  {
    skillId: "cpp-modern-features",
    title: "Modern C++ Vocabulary Types",
    objective: "Use structured bindings, optional, variant, string_view, span and expected to make interfaces say what they mean.",
    explanation: md(`Modern C++ gives you **vocabulary types**: small standard types that encode intent in a signature so the caller cannot misuse them silently.

- §std::optional<T>§ (C++17): a value or nothing. It stores the T inline, with no heap allocation. Use it instead of sentinel values like -1.
- §std::variant<A, B>§ (C++17): a type-safe tagged union. Handle it with §std::visit§ or §std::get_if§.
- §std::string_view§ and §std::span<T>§ (C++17 / C++20): non-owning views of a character range or a contiguous array. They are a pointer plus a length and own nothing, so the viewed data must outlive the view.
- §std::expected<T, E>§ (C++23): a value or an error, a typed alternative to error codes or exceptions.
- **Structured bindings** (C++17): unpack pairs, tuples, arrays and simple structs.

§§§cpp
std::optional<int> parse(std::string_view s);

if (auto v = parse("42")) {
    use(*v);
}

std::map<std::string, int> counts{{"a", 1}};
for (const auto& [key, n] : counts) {
    std::cout << key << n;
}

void send(std::span<const std::uint8_t> bytes);   // accepts array, vector, std::array
§§§

The mental model: **views borrow, optionals and variants own**. The classic bug is returning a §string_view§ into a temporary §std::string§, which leaves it dangling.`),
    whyItMatters: "Firmware APIs full of raw pointer plus length pairs and magic return values are a top source of review comments and bugs. Span, optional and expected make a driver or protocol parser interface self-documenting and bounds-aware without heap cost.",
    estimatedMinutes: 30,
    exercise: md(`Write a small command parser:

1. §std::optional<int> parse_int(std::string_view s)§ that returns nothing on bad input (use §std::from_chars§ from <charconv>).
2. §std::variant<Ping, SetSpeed, Stop>§ command structs and a §std::visit§ dispatcher with an overloaded lambda set.
3. §uint8_t checksum(std::span<const std::uint8_t>)§ called with a C array, a §std::array§ and a §std::vector§.

Compile with §g++ -std=c++20 -Wall -Wextra§ (or clang++).

**Done when:** all three call styles compile, and a test input of "12x" yields an empty optional.`),
    advancedChallenge: md(`Compile with §-std=c++23§ (check that your compiler supports §<expected>§) and rewrite the parser to return §std::expected<Command, ParseError>§ with an error enum. Add a function that chains two fallible steps without nested ifs. Then deliberately create a dangling §string_view§ and catch it with §-fsanitize=address§.`),
    resourceIds: ["cppreference", "learncpp", "cpp-core-guidelines"],
    questions: [
      {
        type: "mcq",
        prompt: "What does std::string_view own?",
        options: [
          "A private copy of the characters",
          "Nothing: it is a pointer and length into someone else's characters",
          "A shared reference count to the buffer",
          "A null-terminated heap copy",
        ],
        answer: "Nothing: it is a pointer and length into someone else's characters",
        explanation: "A string_view is a non-owning view, so the underlying characters must outlive it. Returning one that points into a temporary string leaves it dangling.",
      },
      {
        type: "truefalse",
        prompt: "std::optional<T> allocates its T on the heap.",
        answer: "false",
        explanation: "optional stores the T inline inside the optional object, so there is no dynamic allocation.",
      },
      {
        type: "fill",
        prompt: "The C++23 type std::___<T, E> holds either a value of type T or an error of type E.",
        answer: "expected",
        explanation: "std::expected (C++23) is the standard value-or-error type, an alternative to error codes and exceptions.",
      },
      {
        type: "output",
        prompt: "What does this program print?",
        code: "std::map<int, int> m{{1, 10}, {2, 20}};\nint sum = 0;\nfor (auto& [k, v] : m) sum += k * v;\nstd::cout << sum;",
        options: ["30", "50", "70", "10"],
        answer: "50",
        explanation: "The structured binding gives k and v per entry: 1*10 + 2*20 = 50.",
      },
    ],
    flashcards: [
      { front: "What is the main danger of std::string_view and std::span?", back: "They do not own the data, so they dangle if the underlying storage is destroyed or reallocated while the view is still in use." },
      { front: "Why prefer std::optional over returning -1 for 'not found'?", back: "The type forces the caller to handle the empty case and avoids a sentinel that can collide with a valid value." },
      { front: "What does std::visit do with a std::variant?", back: "It calls the right overload of a callable for whichever alternative the variant currently holds, and the compiler checks that every alternative is handled." },
    ],
  },
  {
    skillId: "cpp-object-lifetime",
    title: "Object Lifetime and RAII",
    objective: "Explain construction and destruction order and bind resource ownership to scope with RAII.",
    explanation: md(`An object's **lifetime** begins when its constructor finishes and ends when its destructor starts. C++ makes destruction deterministic, and that is the core of **RAII** (Resource Acquisition Is Initialization): acquire a resource in a constructor, release it in the destructor, and let scope exit do the cleanup.

Ordering rules worth memorizing:
- Locals are destroyed in **reverse order of construction**.
- Members are constructed in **declaration order** (not the order in the initializer list) and destroyed in reverse.
- Base classes are constructed before derived members; destruction runs the other way.
- During stack unwinding after a thrown exception, destructors of fully constructed locals still run.
- A temporary lives until the end of the full expression, unless bound to a const reference (lifetime extended to that reference).

§§§cpp
class MutexGuard {
    Mutex& m_;
public:
    explicit MutexGuard(Mutex& m) : m_(m) { m_.lock(); }
    ~MutexGuard() { m_.unlock(); }
    MutexGuard(const MutexGuard&) = delete;
    MutexGuard& operator=(const MutexGuard&) = delete;
};
§§§

Every early return, error path and exception now releases the lock. A destructor that throws during unwinding calls §std::terminate§, so destructors are implicitly §noexcept§. Using an object after its lifetime ended (a dangling reference) is undefined behavior.`),
    whyItMatters: "Leaked locks, unclosed peripherals and half-initialized drivers are classic field failures. RAII removes whole classes of cleanup bugs from error paths, which reviewers will ask for in any C++ firmware code.",
    estimatedMinutes: 30,
    exercise: md(`Write a tracing struct §T§ whose constructor, copy constructor, move constructor and destructor each print a line with the object's name. Then:

1. Create three locals in a function and predict the order of output before running.
2. Make a class with three §T§ members and a mix of initializer list orders, and observe actual construction order.
3. Write a RAII wrapper for §FILE*§ (fopen/fclose) with deleted copy.
4. Throw an exception after creating the locals and observe unwinding.

**Done when:** your written prediction for steps 1 and 2 matches the program output, and the file wrapper closes the file on an early return and on a throw.`),
    advancedChallenge: md(`Add move support to your §FILE*§ wrapper (leaving the source empty and safe to destroy). Then write a scope guard §template <class F> class ScopeExit§ that runs a lambda in its destructor, and use it to roll back a partially applied configuration on failure.`),
    resourceIds: ["cpp-core-guidelines", "learncpp", "cppreference"],
    questions: [
      {
        type: "mcq",
        prompt: "A class declares members x, y, z in that order. In what order are they destroyed?",
        options: ["x, y, z", "z, y, x", "In the order of the constructor initializer list", "Unspecified"],
        answer: "z, y, x",
        explanation: "Members are destroyed in reverse order of their declaration, regardless of the initializer list order.",
      },
      {
        type: "truefalse",
        prompt: "When an exception propagates out of a scope, destructors of fully constructed local objects in that scope still run.",
        answer: "true",
        explanation: "This is stack unwinding, and it is what makes RAII safe in the presence of exceptions.",
      },
      {
        type: "fill",
        prompt: "RAII stands for Resource ___ Is Initialization.",
        answer: "Acquisition",
        explanation: "Resource Acquisition Is Initialization: acquiring the resource is the constructor's job, releasing it is the destructor's.",
      },
      {
        type: "output",
        prompt: "What does this print?",
        code: "struct T {\n  const char* n;\n  T(const char* n) : n(n) { std::cout << \"+\" << n; }\n  ~T() { std::cout << \"-\" << n; }\n};\nint main() { T a(\"A\"); T b(\"B\"); }",
        options: ["+A+B-A-B", "+A+B-B-A", "+B+A-A-B", "+A-A+B-B"],
        answer: "+A+B-B-A",
        explanation: "Locals are constructed in order and destroyed in reverse: A then B created, B then A destroyed.",
      },
    ],
    flashcards: [
      { front: "What is RAII in one sentence?", back: "Tie a resource's lifetime to an object's lifetime: acquire in the constructor, release in the destructor, so scope exit always cleans up." },
      { front: "In what order are members constructed?", back: "In the order they are declared in the class, not the order in the constructor's initializer list. Destruction is the reverse." },
      { front: "Why must destructors not throw?", back: "If a destructor throws while another exception is unwinding the stack, std::terminate is called. Destructors are implicitly noexcept for this reason." },
    ],
  },
  {
    skillId: "cpp-stack-heap",
    title: "Stack vs Heap",
    objective: "Choose between automatic, static and dynamic storage and explain the cost and failure modes of each.",
    explanation: md(`C++ objects have a **storage duration** that decides where and how long they live.

- **Automatic** (locals): usually on the stack. Allocation is a stack pointer adjustment, and cleanup is automatic at scope exit. The stack is small and fixed in size per thread (on an MCU, often a few hundred bytes to a few KB per task).
- **Static** (globals, §static§ locals): live for the whole program, placed in .data/.bss by the linker. Their addresses and total size are known at link time.
- **Dynamic** (§new§, §malloc§, containers): allocated from a heap at runtime, freed explicitly or by an owner such as §unique_ptr§.

Heap allocation costs more than a pointer bump: the allocator searches free lists, may take a lock, and its time is generally not bounded. Repeated allocate and free of mixed sizes causes **fragmentation**: enough total free memory but no contiguous block large enough, so a later allocation fails.

§§§cpp
void f() {
    std::array<int, 256> a{};        // stack, size known at compile time
    std::vector<int> v(256);         // control block on stack, 256 ints on the heap
    static int counter = 0;          // static storage
    auto p = std::make_unique<int>(7); // heap
}
§§§

Big arrays as locals risk **stack overflow**, which corrupts neighboring memory on small targets. The mental model: stack for small, short-lived, fixed-size data; static for fixed lifetime; heap only when size or lifetime is truly dynamic.`),
    whyItMatters: "On an RTOS product, a heap allocation inside a periodic task can introduce jitter, and fragmentation can cause a failure only after weeks of uptime. Stack sizing mistakes are a leading cause of hard-to-reproduce crashes.",
    estimatedMinutes: 30,
    exercise: md(`On your laptop:

1. Write a program that prints the addresses of a local int, a static int, a §new§ int and a §std::vector§'s §data()§. Group them and note the pattern.
2. Write a recursive function with a 1 KB local array and find the depth where it crashes (check §ulimit -s§ on Linux/macOS).
3. Time 1,000,000 iterations of allocating and freeing a 64-byte block with §new§/§delete§ versus a local §std::array<char,64>§ using §std::chrono::steady_clock§, built with §-O2§. Print the result so the compiler cannot discard it.

**Done when:** you have a written one-paragraph conclusion with your measured numbers and the crash depth.`),
    advancedChallenge: md(`Build a fixed-size object pool (a static array of slots plus a free list) with O(1) allocate and release and no heap use. Benchmark it against §new§/§delete§ and verify with §valgrind --tool=massif§ or an allocation-counting §operator new§ override that it never touches the heap.`),
    resourceIds: ["learncpp", "embedded-artistry", "cppreference"],
    questions: [
      {
        type: "mcq",
        prompt: "Why is heap allocation a concern in hard real-time code?",
        options: [
          "It uses more energy than stack allocation",
          "Its execution time is not guaranteed bounded and it can fragment memory",
          "It is not allowed by the C++ standard on embedded targets",
          "It always requires an operating system",
        ],
        answer: "Its execution time is not guaranteed bounded and it can fragment memory",
        explanation: "General-purpose allocators have variable latency and can fragment, both of which break determinism and long-run reliability.",
      },
      {
        type: "truefalse",
        prompt: "A local std::vector<int> v(1000) places its 1000 ints on the stack.",
        answer: "false",
        explanation: "The vector object is on the stack, but its elements are allocated on the heap (with the default allocator).",
      },
      {
        type: "fill",
        prompt: "Declaring a very large array as a local variable risks stack ___.",
        answer: "overflow",
        explanation: "Stacks are small and fixed in size, so large locals can overflow into other memory.",
      },
      {
        type: "mcq",
        prompt: "Which of these does NOT allocate from the heap?",
        options: ["new int[8]", "std::make_unique<int>()", "std::array<int, 8> a; (as a local)", "malloc(32)"],
        answer: "std::array<int, 8> a; (as a local)",
        explanation: "std::array stores its elements inline, so a local one lives on the stack. The others are all dynamic allocations.",
      },
    ],
    flashcards: [
      { front: "What is heap fragmentation?", back: "Free memory split into pieces too small to satisfy a larger request, so allocation can fail even though total free bytes would be enough." },
      { front: "Name the three C++ storage durations covered here.", back: "Automatic (locals, stack), static (globals and static locals, fixed for the program), and dynamic (new/malloc, heap)." },
      { front: "Why is stack allocation fast?", back: "It is just a stack pointer adjustment with no search, no lock, and deallocation is automatic at scope exit." },
    ],
  },
  {
    skillId: "cpp-smart-pointers",
    title: "Smart Pointers and Ownership",
    objective: "Pick unique_ptr, shared_ptr or weak_ptr based on the ownership relationship.",
    explanation: md(`A smart pointer is RAII applied to heap ownership. The question to ask is always **who owns this object?**

- §std::unique_ptr<T>§: sole ownership. It is not copyable, only movable, and has no overhead compared with a raw pointer for the default deleter. This is your default.
- §std::shared_ptr<T>§: shared ownership through a reference count held in a **control block**. The count updates are atomic, and the control block is an extra allocation unless you use §std::make_shared§.
- §std::weak_ptr<T>§: a non-owning observer of a shared_ptr's object. Call §lock()§ to get a shared_ptr if the object is still alive. It breaks **reference cycles**, where two objects holding shared_ptr to each other never reach count zero.

§§§cpp
auto a = std::make_unique<Sensor>();      // preferred over new
auto b = std::move(a);                     // ownership transfers; a is now null
void take(std::unique_ptr<Sensor> s);      // sink: callee takes ownership
void use(const Sensor& s);                 // just using it: pass a reference
§§§

Guidelines: functions that merely use an object take §T&§ or §T*§, not a smart pointer. Prefer §make_unique§ and §make_shared§. Raw pointers are fine as **non-owning** observers. Do not create two shared_ptr from the same raw pointer, since each makes its own control block and both will delete the object.`),
    whyItMatters: "Ownership mistakes (leaks, double frees, use-after-free) dominate real C++ defects. Clear ownership in types also makes code reviewable: a reader sees who frees what without tracing every path.",
    estimatedMinutes: 30,
    exercise: md(`1. Write a §Node§ struct with a §std::shared_ptr<Node> next§ and another with a §weak_ptr§ back-link. Build a two-node doubly linked pair and show with a destructor print that the all-shared_ptr version leaks while the weak_ptr version frees both.
2. Write a factory §std::unique_ptr<Base> make(Kind)§ returning derived types, and store them in a §std::vector<std::unique_ptr<Base>>§ with a virtual destructor.
3. Print §use_count()§ at each step of copying and resetting a shared_ptr.

**Done when:** the leaking version is confirmed by LeakSanitizer (§-fsanitize=address§) and the fixed version reports no leaks.`),
    advancedChallenge: md(`Implement a minimal §unique_ptr§-like class (move-only, custom deleter template parameter) and a function that adopts a C handle (for example a file descriptor) with a deleter calling §close§. Compare §sizeof§ for default and function-pointer deleters and explain the difference.`),
    resourceIds: ["cpp-core-guidelines", "cppreference", "cppinsights"],
    questions: [
      {
        type: "mcq",
        prompt: "Which smart pointer is used to break a reference cycle between shared_ptr owners?",
        options: ["unique_ptr", "weak_ptr", "auto_ptr", "A second shared_ptr"],
        answer: "weak_ptr",
        explanation: "weak_ptr observes without owning, so it does not increase the reference count and the cycle can be destroyed.",
      },
      {
        type: "truefalse",
        prompt: "std::unique_ptr can be copied.",
        answer: "false",
        explanation: "unique_ptr models sole ownership, so its copy operations are deleted. Ownership moves with std::move.",
      },
      {
        type: "fill",
        prompt: "To transfer a unique_ptr into another variable you must use std::___.",
        answer: "move",
        explanation: "std::move casts to an rvalue so the move constructor or assignment transfers ownership.",
      },
      {
        type: "output",
        prompt: "What does this print?",
        code: "auto a = std::make_shared<int>(5);\nauto b = a;\nstd::cout << a.use_count();\nb.reset();\nstd::cout << a.use_count();",
        options: ["11", "21", "22", "12"],
        answer: "21",
        explanation: "After copying there are two owners (2). After b.reset() only a remains (1).",
      },
    ],
    flashcards: [
      { front: "What should be your default smart pointer and why?", back: "std::unique_ptr: it expresses sole ownership with no refcount and no overhead over a raw pointer (with the default deleter)." },
      { front: "What is the control block of a shared_ptr?", back: "A separate allocation holding the reference counts and deleter. make_shared allocates it together with the object in one allocation." },
      { front: "When should a function take T& instead of a smart pointer?", back: "When it only uses the object and does not take or share ownership. Pass smart pointers only to express ownership transfer or sharing." },
    ],
  },
  {
    skillId: "cpp-move-semantics",
    title: "Move Semantics",
    objective: "Explain what std::move really does and write correct move constructors.",
    explanation: md(`Copying a resource-owning object is expensive (a deep copy of a buffer), but often the source is a temporary that is about to be destroyed anyway. **Move semantics** let a new object steal the resources of such a source.

Key facts:
- An **lvalue** has a name and address. An **rvalue** is a temporary or an expression you declare disposable. §T&&§ binds to rvalues.
- §std::move(x)§ does **not move anything**. It is just a cast to §T&&§ saying "treat x as disposable". The move happens in the constructor or assignment that receives it.
- A moved-from object must remain **valid but unspecified**: you can destroy it or assign to it, but should not assume its value.
- Mark move operations §noexcept§. §std::vector§ reallocation uses a move only if it cannot throw (otherwise it copies to keep its strong guarantee).

§§§cpp
class Buffer {
    std::uint8_t* data_;
    std::size_t size_;
public:
    Buffer(Buffer&& o) noexcept : data_(o.data_), size_(o.size_) {
        o.data_ = nullptr;
        o.size_ = 0;
    }
    ~Buffer() { delete[] data_; }
};

Buffer b = std::move(a);  // a is valid but unspecified afterwards
return local;             // returning a local already moves or elides, do not write std::move
§§§

Writing §return std::move(local);§ is usually a pessimization because it blocks copy elision.`),
    whyItMatters: "Moves make it cheap to pass buffers and messages between components without copying kilobytes. Missing noexcept silently turns container growth into copies, a performance bug that reviewers should catch.",
    estimatedMinutes: 30,
    exercise: md(`1. Write a tracing struct with printing copy and move constructors and assignment operators (all §noexcept§ for the move ones).
2. Push it into a §std::vector§ with and without §reserve§ and watch which operations occur on reallocation.
3. Remove §noexcept§ from the move constructor and repeat. Record the difference.
4. Write §Buffer§ (above) with proper move assignment that releases the old buffer first, and handle self-move-assignment.

**Done when:** you can explain from your printed output why the noexcept version moves and the other copies during growth.`),
    advancedChallenge: md(`Implement a perfect-forwarding §emplace_back§ style function using §template <class... Args> void emplace(Args&&... args)§ with §std::forward§. Show using a tracing type how many copies and moves it saves versus §push_back(T(...))§ in your measured output.`),
    resourceIds: ["cppreference", "learncpp", "cppinsights"],
    questions: [
      {
        type: "mcq",
        prompt: "What does std::move(x) do?",
        options: [
          "Copies x into a new location",
          "Casts x to an rvalue reference so it can be moved from",
          "Transfers x's resources immediately",
          "Deletes x",
        ],
        answer: "Casts x to an rvalue reference so it can be moved from",
        explanation: "std::move is only a cast. The actual transfer happens in the move constructor or move assignment that receives the rvalue.",
      },
      {
        type: "truefalse",
        prompt: "After std::string t = std::move(s);, s is guaranteed to be an empty string.",
        answer: "false",
        explanation: "A moved-from standard library object is in a valid but unspecified state, so you should not rely on its value.",
      },
      {
        type: "fill",
        prompt: "Move constructors that cannot throw should be marked ___ so containers like vector will use them.",
        answer: "noexcept",
        explanation: "vector reallocation uses move_if_noexcept semantics: without noexcept it falls back to copying if a copy is available.",
      },
      {
        type: "output",
        prompt: "What does this print?",
        code: "struct S {\n  S() { std::cout << \"D\"; }\n  S(const S&) { std::cout << \"C\"; }\n  S(S&&) noexcept { std::cout << \"M\"; }\n};\nint main() {\n  S a;\n  S b = std::move(a);\n  S c = a;\n}",
        options: ["DMC", "DCM", "DMM", "DCC"],
        answer: "DMC",
        explanation: "a is default constructed (D), b is move constructed from the cast a (M), and c copies a (C) since a is an lvalue.",
      },
    ],
    flashcards: [
      { front: "What state is a moved-from object in?", back: "Valid but unspecified: it can be destroyed or assigned to safely, but its value should not be relied on." },
      { front: "Why write 'return local;' instead of 'return std::move(local);'?", back: "Returning a local already allows copy elision or an implicit move. Adding std::move can prevent elision and make the code slower." },
      { front: "Why does missing noexcept on a move constructor hurt vector?", back: "On reallocation vector keeps its strong exception guarantee by copying if the move might throw, so you lose the move optimization." },
    ],
  },
  {
    skillId: "cpp-rule-of-five",
    title: "Rule of Zero, Three and Five",
    objective: "Decide which special member functions a class needs and prefer designs that need none.",
    explanation: md(`The compiler can generate six **special member functions**: default constructor, destructor, copy constructor, copy assignment, move constructor, move assignment.

- **Rule of Three**: if you need a custom destructor, copy constructor or copy assignment, you almost certainly need all three. The reason is that a class managing a raw resource must define what copying means.
- **Rule of Five**: since C++11, add the move constructor and move assignment to that set.
- **Rule of Zero**: best of all. Give your class members that manage themselves (§std::vector§, §std::unique_ptr§, §std::string§) and declare **none** of the five. The generated ones do the right thing.

Pitfalls:
- Declaring a destructor suppresses implicit **move** operations. Rvalues then get copied, silently.
- A class with a raw owning pointer and compiler-generated copy gets a shallow copy, so two objects free the same memory (double free).
- Use §= default§ to state you want the generated version and §= delete§ to forbid an operation.

§§§cpp
class Packet {                    // Rule of Zero
    std::vector<std::uint8_t> payload_;
    std::string name_;
};                                // copy, move and destroy all just work

class Uart {                      // owns a unique resource: move-only
public:
    Uart(const Uart&) = delete;
    Uart& operator=(const Uart&) = delete;
    Uart(Uart&&) noexcept = default;
    Uart& operator=(Uart&&) noexcept = default;
};
§§§`),
    whyItMatters: "Hardware handles, DMA buffers and locks are non-copyable resources. Getting special members wrong gives double frees or silent copies of big buffers, and reviewers expect you to justify any hand-written one.",
    estimatedMinutes: 45,
    exercise: md(`1. Write a class §RawBuf§ with a §new[]§ pointer and no custom special members. Copy it and run under §-fsanitize=address§ to see the double free.
2. Fix it first with the Rule of Five (deep copy, move, destructor), then rewrite it as Rule of Zero using §std::vector§ or §std::unique_ptr<T[]>§.
3. Add a user-declared destructor to a class with a §std::vector§ member and use a tracing type to show that moving it now copies.

**Done when:** ASan is clean for both fixed versions and you can show the silent-copy effect from step 3 in your output.`),
    advancedChallenge: md(`Implement a move-only RAII handle for a POSIX file descriptor with the copy-and-swap idiom for assignment where applicable, plus a §swap§ friend function. Add static_asserts using §std::is_nothrow_move_constructible_v§ and §std::is_copy_constructible_v§ to lock in the intended properties.`),
    resourceIds: ["cpp-core-guidelines", "cppreference", "learncpp"],
    questions: [
      {
        type: "mcq",
        prompt: "A class declares only a destructor. What happens when you move an object of it (C++11 and later)?",
        options: [
          "The compiler still generates a move constructor",
          "No implicit move is generated, so rvalues are copied",
          "It fails to compile",
          "The move operations are implicitly deleted",
        ],
        answer: "No implicit move is generated, so rvalues are copied",
        explanation: "A user-declared destructor suppresses the implicit move operations, and overload resolution then falls back to the copy constructor.",
      },
      {
        type: "truefalse",
        prompt: "The Rule of Zero says to prefer classes whose members manage themselves so you declare none of the special member functions.",
        answer: "true",
        explanation: "Using standard RAII members lets the compiler-generated operations be correct, which is the least error-prone design.",
      },
      {
        type: "fill",
        prompt: "Writing '= ___' after a function declaration forbids that operation, such as copying.",
        answer: "delete",
        explanation: "Defining a special member as = delete makes any use ill-formed at compile time.",
      },
      {
        type: "mcq",
        prompt: "A class owns a raw pointer from new[] and relies on the generated copy constructor. What goes wrong when it is copied?",
        options: [
          "Nothing, the array is deep copied",
          "Both objects point to the same memory and both delete it (double free)",
          "The copy is a compile error",
          "The pointer is set to null in both",
        ],
        answer: "Both objects point to the same memory and both delete it (double free)",
        explanation: "The generated copy is a memberwise shallow copy of the pointer, so both destructors free the same block.",
      },
    ],
    flashcards: [
      { front: "State the Rule of Zero.", back: "Design classes so they need no custom destructor, copy or move operations, by holding members that manage their own resources." },
      { front: "Why can adding a destructor hurt performance?", back: "It suppresses implicit move operations, so moves silently become copies." },
      { front: "What is = default used for?", back: "To explicitly request the compiler-generated version of a special member, for example to restore a move constructor after declaring another special member." },
    ],
  },
  {
    skillId: "cpp-templates-concepts",
    title: "Templates and Concepts",
    objective: "Write constrained function and class templates and read concept-related compiler errors.",
    explanation: md(`A **template** is a recipe the compiler instantiates for each set of type arguments, producing separate generated code for each. That gives zero-overhead generic code (no virtual call, inlinable), at the cost of compile time and code size.

Because the compiler needs the full definition at the point of instantiation, template definitions normally live in headers.

Before C++20, constraints were enforced by SFINAE tricks with awful errors. **Concepts** (C++20) name requirements directly:

§§§cpp
#include <concepts>

template <typename T>
concept Numeric = std::is_arithmetic_v<T>;

template <Numeric T>
T twice(T x) { return x * 2; }

template <typename T>
    requires std::integral<T>
T mask(T v, unsigned bits) { return v & ((T{1} << bits) - 1); }

// terse form
auto sum(std::ranges::range auto const& r);
§§§

Calling §twice("hi")§ now fails with a message saying the constraint §Numeric§ was not satisfied rather than 40 lines of instantiation backtrace.

Mental model: a template is **compile-time duck typing**, and a concept is the written contract for the duck. Class templates (§template <typename T, std::size_t N> class RingBuffer§) take non-type parameters such as sizes, which is how fixed-capacity embedded containers are built.`),
    whyItMatters: "Fixed-capacity containers, register accessors and type-safe units in firmware are built from templates. Concepts turn their misuse into a readable compile error instead of a code-review argument.",
    estimatedMinutes: 45,
    exercise: md(`1. Write §template <typename T, std::size_t N> class RingBuffer§ with §push§, §pop§ and §size§ on a §std::array<T,N>§ (no heap).
2. Constrain §T§ with a concept requiring it to be trivially copyable (§std::is_trivially_copyable_v§).
3. Try instantiating with §std::string§ and read the error.
4. Add a §requires§ clause so §N§ must be greater than zero (§static_assert§ is also fine to compare).

**Done when:** §RingBuffer<int, 8>§ works, §RingBuffer<std::string, 8>§ is rejected with a concept error, and you can paste the key error line in your notes.`),
    advancedChallenge: md(`Write a concept §Sensor§ requiring a type to have §double read()§ and a §static constexpr const char* name§. Write a generic §poll(Sensor auto&...)§ using a fold expression to read all sensors. Use Compiler Explorer to compare the generated assembly with a hand-written version at §-O2§.`),
    resourceIds: ["cppreference", "compiler-explorer", "cpp-core-guidelines"],
    questions: [
      {
        type: "mcq",
        prompt: "What is the main benefit of a C++20 concept on a function template?",
        options: [
          "It makes the function run faster at runtime",
          "It states the requirements on type arguments and gives clear errors when they are not met",
          "It forces the function to be virtual",
          "It allows templates to be defined in .cpp files only",
        ],
        answer: "It states the requirements on type arguments and gives clear errors when they are not met",
        explanation: "Concepts are named, checked constraints. They do not change generated code but they dramatically improve diagnostics and documentation.",
      },
      {
        type: "truefalse",
        prompt: "The compiler generates separate code for each distinct set of template arguments that is instantiated.",
        answer: "true",
        explanation: "Each instantiation is a distinct function or class, which is why templates can be inlined but can increase code size.",
      },
      {
        type: "fill",
        prompt: "The C++20 keyword used to define a named constraint on template arguments is ___.",
        answer: "concept",
        explanation: "You write 'template <typename T> concept Name = ...;' and then use Name in place of typename.",
      },
      {
        type: "mcq",
        prompt: "Why are template definitions usually placed in header files?",
        options: [
          "Headers compile faster",
          "The compiler needs the full definition where it instantiates the template",
          "The linker cannot handle templates",
          "The standard forbids templates in .cpp files",
        ],
        answer: "The compiler needs the full definition where it instantiates the template",
        explanation: "Instantiation happens in each translation unit that uses the template, which therefore needs to see the definition.",
      },
    ],
    flashcards: [
      { front: "What is a non-type template parameter and why is it useful in embedded code?", back: "A compile-time value such as std::size_t N used as a template argument. It lets you build fixed-capacity containers with the size baked into the type." },
      { front: "What did concepts replace?", back: "SFINAE and enable_if tricks for constraining templates, which produced hard-to-read errors." },
      { front: "What is the cost of templates?", back: "Longer compile times and potentially larger binaries because each instantiation generates its own code." },
    ],
  },
  {
    skillId: "cpp-stl-internals",
    title: "STL Container Internals",
    objective: "Predict the performance and invalidation behavior of vector, map and unordered_map.",
    explanation: md(`Choosing a container is mostly about memory layout and invalidation rules.

**std::vector**: one contiguous array with size and capacity. When §push_back§ exceeds capacity it allocates a larger block (growth is geometric, so push_back is amortized O(1)), moves or copies the elements, and frees the old block. That reallocation **invalidates all iterators, pointers and references** to elements. Call §reserve(n)§ up front when you know the size. Contiguous memory is cache friendly, so vector is the default choice even when theory says a list is better.

**std::map**: a sorted associative container. The standard requires O(log n) operations and stable iterators, and implementations use a balanced tree (typically red-black) with one node allocation per element.

**std::unordered_map**: a hash table with buckets. Average O(1) lookup, worst case O(n). Rehashing invalidates iterators but not references to elements. Iteration order is unspecified.

§§§cpp
std::vector<int> v;
v.reserve(100);               // one allocation
int* p = &v[0];
v.push_back(1);               // fine, within capacity: p stays valid
// without reserve, push_back may reallocate and leave p dangling

std::unordered_map<std::string, int> m;
m.reserve(64);                // avoid rehash during the hot path
§§§

**Allocators** customize where container memory comes from, for example §std::pmr§ polymorphic resources backed by a static buffer, which is one way to keep containers off the general heap.`),
    whyItMatters: "Iterator invalidation bugs and surprise allocations in loops are common review findings. In embedded or latency-sensitive code, knowing exactly when a container touches the allocator is the difference between predictable and unpredictable timing.",
    estimatedMinutes: 45,
    exercise: md(`1. Write a program that appends 1,000,000 ints to a §std::vector§ and prints §capacity()§ each time it changes. Compute the growth factor on your standard library.
2. Repeat with §reserve§ and count reallocations.
3. Hold a pointer to §v[0]§, push until capacity changes, and show with §-fsanitize=address§ that using the old pointer is detected.
4. Benchmark inserting and looking up 100,000 integer keys in §std::map§ versus §std::unordered_map§ with §-O2§.

**Done when:** you have the observed growth factor, the ASan heap-use-after-free report, and a table of your two benchmark times.`),
    advancedChallenge: md(`Use §std::pmr::monotonic_buffer_resource§ over a static §std::array<std::byte, 4096>§ with §std::pmr::vector<int>§. Add an allocation counter via a custom §std::pmr::memory_resource§ that logs each request and show that no call reaches the global heap.`),
    resourceIds: ["cppreference", "cpp-core-guidelines", "compiler-explorer"],
    questions: [
      {
        type: "mcq",
        prompt: "When a std::vector reallocates during push_back, what is invalidated?",
        options: [
          "Nothing",
          "Only the end iterator",
          "All iterators, pointers and references to its elements",
          "Only iterators, references stay valid",
        ],
        answer: "All iterators, pointers and references to its elements",
        explanation: "Reallocation moves the elements to a new block, so every old address is stale.",
      },
      {
        type: "truefalse",
        prompt: "std::map keeps its keys in sorted order.",
        answer: "true",
        explanation: "map is an ordered associative container. unordered_map is the one with unspecified order.",
      },
      {
        type: "fill",
        prompt: "Call v.___(n) up front to avoid reallocation when the final element count is known.",
        answer: "reserve",
        explanation: "reserve allocates capacity for at least n elements without changing size.",
      },
      {
        type: "output",
        prompt: "What does this print?",
        code: "std::vector<int> v;\nv.reserve(10);\nv.push_back(1);\nv.push_back(2);\nstd::cout << v.size() << \" \" << (v.capacity() >= 10);",
        options: ["2 10", "2 1", "10 1", "2 0"],
        answer: "2 1",
        explanation: "size() is the number of elements (2), and reserve guarantees capacity of at least 10, so the comparison prints 1.",
      },
    ],
    flashcards: [
      { front: "Why is vector usually faster than list in practice?", back: "Contiguous memory is cache friendly and avoids a per-node allocation and pointer chasing, which often outweighs list's better asymptotics for insertion." },
      { front: "What is the complexity guarantee of std::map operations?", back: "Logarithmic time for lookup, insert and erase, usually implemented with a balanced tree." },
      { front: "What does a custom or pmr allocator let you do?", back: "Control where a container gets its memory, for example from a static buffer or an arena, instead of the global heap." },
    ],
  },
  {
    skillId: "cpp-compile-time",
    title: "Compile-Time Programming",
    objective: "Use constexpr, consteval and if constexpr to move computation and checks to compile time.",
    explanation: md(`Work done at compile time costs nothing at runtime and can turn bugs into build failures.

- §constexpr§ **function or variable**: *can* be evaluated at compile time if its inputs are constants. It may still run at runtime with runtime arguments.
- §consteval§ (C++20): an **immediate function**. Every call must produce a compile-time constant or the program does not compile.
- §constinit§ (C++20): guarantees static initialization (no dynamic init order problems) but the variable stays mutable.
- §static_assert(cond, "msg")§: compile-time check.
- §if constexpr§ (C++17): inside a template, the branch not taken is **discarded and not instantiated**, so code that would not compile for some types is fine.
- **Type traits** in <type_traits> (§std::is_integral_v§, §std::is_same_v§) query types at compile time.

§§§cpp
constexpr int fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }
static_assert(fact(5) == 120);

consteval int square(int x) { return x * x; }
constexpr int a = square(12);

template <typename T>
auto to_u32(T v) {
    if constexpr (std::is_floating_point_v<T>) return static_cast<std::uint32_t>(v + 0.5);
    else return static_cast<std::uint32_t>(v);
}
§§§

A classic embedded use is a **constexpr lookup table** (CRC or sine) computed during compilation and placed in flash, with no startup code.`),
    whyItMatters: "Firmware wants lookup tables in flash, validated configuration, and no runtime cost for generic code. Compile-time checks catch wrong register layouts or buffer sizes before the image is ever flashed.",
    estimatedMinutes: 45,
    exercise: md(`1. Write a §constexpr§ function that builds a 256-entry CRC-32 table into a §std::array<std::uint32_t, 256>§ (use C++17 or later with a constexpr loop).
2. Verify the first entries against a known CRC-32 table with §static_assert§ (for CRC-32 polynomial 0xEDB88320, entry 1 is 0x77073096).
3. Write an §if constexpr§ function that behaves differently for integral and floating types.
4. Paste the code in Compiler Explorer at §-O2§ and confirm the table appears as data, not as code that computes it.

**Done when:** the static_asserts pass and you can point at the table in the assembly output.`),
    advancedChallenge: md(`Write a §consteval§ function that parses a string literal such as "A=1,B=2" into a fixed-size array of pairs, and use it to define a configuration that fails to compile when the literal is malformed (a throw in a consteval path is a compile error).`),
    resourceIds: ["cppreference", "compiler-explorer", "cpp-core-guidelines"],
    questions: [
      {
        type: "mcq",
        prompt: "What is guaranteed about a consteval function?",
        options: [
          "It is always inlined",
          "Every call to it must be evaluated at compile time",
          "It can only be called with literals",
          "It cannot take parameters",
        ],
        answer: "Every call to it must be evaluated at compile time",
        explanation: "consteval declares an immediate function: a call that cannot produce a constant expression is a compile error.",
      },
      {
        type: "truefalse",
        prompt: "A constexpr function can only ever be called at compile time.",
        answer: "false",
        explanation: "constexpr functions can also run at runtime with non-constant arguments. consteval is the one that forces compile time.",
      },
      {
        type: "fill",
        prompt: "static_assert checks its condition at ___ time.",
        answer: "compile",
        explanation: "A failing static_assert is a compile error, so the program never builds.",
      },
      {
        type: "mcq",
        prompt: "What does the discarded branch of 'if constexpr' inside a template do?",
        options: [
          "It is still instantiated but never run",
          "It is not instantiated, so it need not compile for that type",
          "It is run at compile time",
          "It causes a warning only",
        ],
        answer: "It is not instantiated, so it need not compile for that type",
        explanation: "Discarded statements in a template are not instantiated, which lets one function body handle types with different operations.",
      },
    ],
    flashcards: [
      { front: "constexpr vs consteval?", back: "constexpr functions may run at compile time or runtime. consteval functions must run at compile time." },
      { front: "What is a typical embedded use of constexpr?", back: "Generating lookup tables (CRC, sine, calibration) at compile time so they sit in flash with no startup computation." },
      { front: "What does constinit do?", back: "It guarantees the variable is constant-initialized (no dynamic initialization order issues) while the variable itself stays modifiable." },
    ],
  },
  {
    skillId: "cpp-alignment-padding",
    title: "Memory Alignment and Padding",
    objective: "Predict struct size and layout and reduce padding without breaking alignment rules.",
    explanation: md(`Every type has an **alignment** requirement: its address must be a multiple of §alignof(T)§. For fundamental types it is commonly the type's size (a 4-byte int usually needs a 4-byte aligned address). Some CPUs fault on misaligned access, others handle it slowly.

To keep each member aligned, the compiler inserts **padding** between members, and also at the end so that arrays of the struct stay aligned. The struct's alignment is the largest member alignment, and §sizeof§ is a multiple of it.

§§§cpp
struct A { char c; int i; char d; };   // c, 3 pad, i, d, 3 pad -> typically 12
struct B { int i; char c; char d; };   // i, c, d, 2 pad        -> typically 8

static_assert(alignof(B) == alignof(int));
§§§

Ordering members from largest alignment to smallest usually minimizes padding. Check with §sizeof§, §alignof§ and §offsetof§.

**Packing** (§#pragma pack§ or §__attribute__((packed))§, both compiler extensions) removes padding but creates misaligned members. Taking a pointer to one and dereferencing it can fault or be slow, and formally violates alignment rules. For wire formats, a safer pattern is §std::memcpy§ between a byte buffer and a normal struct, or explicit byte shifts.

**Cache lines**: on many CPUs a cache line is 64 bytes. Data touched by different threads that shares a line causes **false sharing**; §alignas(64)§ separates them (check your target's line size).`),
    whyItMatters: "Struct layout decides RAM use on a small MCU and whether a binary protocol or register map matches the hardware. Misaligned access is a classic cause of a HardFault on Cortex-M cores that disallow it for some instructions.",
    estimatedMinutes: 30,
    exercise: md(`1. Write structs with mixed §char§, §short§, §int§, §double§ members in several orders. Print §sizeof§, §alignof§ and §offsetof§ for each member.
2. Reorder to minimize size and record savings.
3. Build a packed version of one struct and run with §-fsanitize=undefined§ taking a pointer to a misaligned member to see what UBSan reports.
4. Write a parser that reads a 4-byte little-endian integer from a §uint8_t*§ at an odd offset using §memcpy§, with no misaligned deref.

**Done when:** you have a table of sizes before and after reordering, and the memcpy parser produces correct values at all offsets 0..3.`),
    advancedChallenge: md(`Write two threads incrementing adjacent counters in a struct, then the same with §alignas(64)§ separating them. Benchmark both at §-O2§ and explain the gap from false sharing. Add §static_assert§ checks on §sizeof§ and §offsetof§ to lock the layout in.`),
    resourceIds: ["cppreference", "embedded-artistry", "compiler-explorer"],
    questions: [
      {
        type: "mcq",
        prompt: "What is padding in a struct?",
        options: [
          "Bytes the compiler inserts so members and arrays of the struct stay aligned",
          "Extra bytes the linker adds for safety",
          "A debugging canary",
          "Unused bits in each member",
        ],
        answer: "Bytes the compiler inserts so members and arrays of the struct stay aligned",
        explanation: "Padding bytes between and after members satisfy each member's alignment requirement.",
      },
      {
        type: "truefalse",
        prompt: "Ordering members from largest alignment to smallest can reduce sizeof(struct).",
        answer: "true",
        explanation: "Grouping similarly aligned members together minimizes the gaps the compiler must insert.",
      },
      {
        type: "fill",
        prompt: "The compiler inserts ___ bytes between struct members to satisfy alignment.",
        answer: "padding",
        explanation: "These unused filler bytes are called padding.",
      },
      {
        type: "output",
        prompt: "Assume int is 4 bytes with 4-byte alignment, char is 1 byte. What does this print?",
        code: "struct A { char c; int i; char d; };\nstruct B { int i; char c; char d; };\nstd::cout << sizeof(A) << sizeof(B);",
        options: ["128", "88", "1212", "812"],
        answer: "128",
        explanation: "A is 1 + 3 padding + 4 + 1 + 3 padding = 12. B is 4 + 1 + 1 + 2 padding = 8, so the output is 12 then 8.",
      },
    ],
    flashcards: [
      { front: "Why does sizeof(struct) end with trailing padding?", back: "So that in an array of the struct, every element's members are still properly aligned." },
      { front: "What is the safe way to read an integer from a byte buffer at an arbitrary offset?", back: "Use memcpy into an integer variable (or shift and OR the bytes), instead of casting the pointer and dereferencing it." },
      { front: "What is false sharing?", back: "Independent variables written by different cores that sit on the same cache line, causing the line to bounce between caches and slowing both." },
    ],
  },
  {
    skillId: "cpp-undefined-behavior",
    title: "Undefined Behavior",
    objective: "Recognize common sources of UB and use sanitizers to catch them.",
    explanation: md(`**Undefined behavior (UB)** means the standard places no requirements on the program. The compiler is allowed to assume UB never happens and optimize on that assumption, so the result can be a crash, wrong output, or a check that is silently deleted. Code that works in a debug build can break at §-O2§.

Common sources:
- **Signed integer overflow** (§INT_MAX + 1§). Unsigned overflow is well defined and wraps.
- **Out-of-bounds access**, including one past the end of an array.
- **Null or dangling pointer dereference**, use after free, use after scope.
- **Reading an uninitialized** local variable.
- **Data races** between threads.
- Violating **strict aliasing** (reading an object through an unrelated pointer type) and misaligned access.
- Shifting by a negative or too-large amount.
- Falling off the end of a non-void function.

§§§cpp
bool will_overflow(int x) {
    return x + 1 < x;   // UB for INT_MAX; compiler may fold this to false
}
§§§

The compiler may legally reduce that function to §return false;§. A defined version is §x == INT_MAX§.

**Detection**: build with §-fsanitize=address,undefined§ (ASan finds memory errors, UBSan finds overflow, bad shifts, misalignment, and more), use §-Wall -Wextra§, and run tests under sanitizers in CI. Sanitizers only catch what your tests execute, so they complement code review, not replace it.`),
    whyItMatters: "UB is behind many intermittent field bugs and security issues. Sanitizer runs on host-compiled firmware logic are cheap and routinely find defects that a debugger on the target never would.",
    estimatedMinutes: 45,
    exercise: md(`Write six tiny programs, one per UB: signed overflow, out-of-bounds read of a stack array, use after free, use of uninitialized int, left shift by 40 on an int, and misaligned pointer deref.

For each, build with §clang++ -O1 -g -fsanitize=address,undefined§ (or g++), run and save the report line. Then build with §-O2§ and no sanitizer and note whether behavior changes.

**Done when:** you have a table with six rows: UB type, sanitizer message (or "not detected"), and the behavior without sanitizers.`),
    advancedChallenge: md(`Take the §will_overflow§ example and inspect the assembly on Compiler Explorer at §-O0§ and §-O2§ to see the check removed. Then fix it with defined arithmetic, and add §-ftrapv§ or §-fwrapv§ (GCC/Clang flags) experiments to see how they change behavior. Document which you would never ship by default and why.`),
    resourceIds: ["clang-sanitizers", "cppreference", "compiler-explorer"],
    questions: [
      {
        type: "mcq",
        prompt: "Which of these is well defined in C++?",
        options: [
          "INT_MAX + 1 with a signed int",
          "Incrementing an unsigned int that holds UINT_MAX (wraps to 0)",
          "Dereferencing a null pointer",
          "Reading one element past the end of an array",
        ],
        answer: "Incrementing an unsigned int that holds UINT_MAX (wraps to 0)",
        explanation: "Unsigned arithmetic wraps modulo 2^N by definition. The other three are undefined behavior.",
      },
      {
        type: "truefalse",
        prompt: "If code containing undefined behavior works in a debug build, it is safe to ship.",
        answer: "false",
        explanation: "The compiler may exploit UB differently at higher optimization levels or in later versions, so passing tests in one build proves nothing.",
      },
      {
        type: "fill",
        prompt: "The Clang/GCC flag -fsanitize=___ enables UBSan, which detects signed overflow, bad shifts and misaligned access.",
        answer: "undefined",
        explanation: "-fsanitize=undefined turns on UndefinedBehaviorSanitizer.",
      },
      {
        type: "mcq",
        prompt: "What does reading an uninitialized local variable of type int do?",
        options: [
          "Reads zero",
          "Always reads the previous stack contents safely",
          "Is undefined behavior",
          "Is a compile error",
        ],
        answer: "Is undefined behavior",
        explanation: "The value is indeterminate and using it is undefined behavior, so the compiler may assume it does not happen.",
      },
    ],
    flashcards: [
      { front: "Why is UB dangerous even if it 'works'?", back: "The compiler may assume UB never occurs and optimize accordingly, so behavior can change with optimization level, compiler version or unrelated edits." },
      { front: "Which sanitizer catches use-after-free and buffer overflows?", back: "AddressSanitizer (-fsanitize=address)." },
      { front: "Is unsigned overflow UB?", back: "No. Unsigned arithmetic wraps modulo 2^N. Signed overflow is undefined." },
    ],
  },
  {
    skillId: "cpp-thread-safety",
    title: "Thread Safety",
    objective: "Identify data races and protect shared state with mutexes and condition variables correctly.",
    explanation: md(`A **data race** occurs when two threads access the same memory location concurrently, at least one access is a write, and there is no synchronization between them. It is undefined behavior, not just a stale value. Note that §volatile§ does **not** provide thread safety in C++.

The tools:
- §std::mutex§ with §std::lock_guard§ or §std::scoped_lock§ (RAII, unlocks on any exit path).
- §std::condition_variable§ to wait for a condition without spinning.
- §std::atomic§ for single variables (next lessons).

§§§cpp
std::mutex m;
std::condition_variable cv;
std::queue<int> q;

void producer(int v) {
    { std::lock_guard<std::mutex> lk(m); q.push(v); }
    cv.notify_one();
}

int consumer() {
    std::unique_lock<std::mutex> lk(m);
    cv.wait(lk, [] { return !q.empty(); });   // predicate guards against spurious wakeups
    int v = q.front(); q.pop();
    return v;
}
§§§

Rules of thumb:
- Always wait with a **predicate**. Wakeups can be spurious, and a notification can come before you wait.
- Hold locks for as short as possible and never call unknown callbacks while holding one.
- To take several mutexes, use §std::scoped_lock lk(m1, m2);§ (C++17), which avoids lock-order deadlock.
- Make the lock and the data it protects live together, for example in one class.`),
    whyItMatters: "Concurrency bugs are timing dependent and may appear only in the field. Disciplined locking patterns and ThreadSanitizer runs catch most of them early, and the same reasoning transfers directly to RTOS tasks sharing state.",
    estimatedMinutes: 45,
    exercise: md(`1. Write a program where four threads each increment a shared §int§ one million times. Run it and observe the wrong total.
2. Build with §-fsanitize=thread§ and read the race report.
3. Fix with §std::mutex§ + §lock_guard§, then compare timing against a version with §std::atomic<int>§.
4. Implement a bounded producer/consumer queue using §condition_variable§ with a predicate on both the empty and full conditions.

**Done when:** TSan is clean on the fixed versions, the total is exactly 4,000,000, and the queue passes a 100,000 item transfer test.`),
    advancedChallenge: md(`Create a deadlock with two mutexes taken in opposite orders in two threads and capture it with GDB (§thread apply all bt§). Fix it in two ways: a global lock ordering, and §std::scoped_lock§. Explain why each works.`),
    resourceIds: ["cppreference", "clang-sanitizers", "cpp-core-guidelines"],
    questions: [
      {
        type: "mcq",
        prompt: "Which best defines a data race?",
        options: [
          "Two threads running at the same time",
          "Concurrent unsynchronized access to the same memory where at least one access is a write",
          "A thread that waits forever on a mutex",
          "Two threads using different mutexes",
        ],
        answer: "Concurrent unsynchronized access to the same memory where at least one access is a write",
        explanation: "A data race is defined by conflicting accesses without synchronization, and it is undefined behavior.",
      },
      {
        type: "truefalse",
        prompt: "std::lock_guard releases its mutex when it goes out of scope, even if an exception is thrown.",
        answer: "true",
        explanation: "It is an RAII wrapper: the destructor unlocks during normal exit and stack unwinding alike.",
      },
      {
        type: "fill",
        prompt: "A condition_variable wait must re-check its predicate because of ___ wakeups.",
        answer: "spurious",
        explanation: "A waiting thread can wake without a matching notification, so the condition must be rechecked in a loop or via a predicate overload.",
      },
      {
        type: "mcq",
        prompt: "What is the safest standard way to lock two mutexes together in C++17?",
        options: [
          "Lock them one after another in whatever order is convenient",
          "std::scoped_lock lk(m1, m2);",
          "Mark both volatile",
          "Use a spin loop on try_lock",
        ],
        answer: "std::scoped_lock lk(m1, m2);",
        explanation: "scoped_lock locks multiple mutexes using a deadlock-avoidance algorithm and unlocks them in its destructor.",
      },
    ],
    flashcards: [
      { front: "Does volatile make a variable thread safe in C++?", back: "No. volatile does not provide atomicity or ordering between threads. Use std::atomic or a mutex." },
      { front: "Why wait on a condition variable with a predicate?", back: "To guard against spurious wakeups and notifications that arrive before the wait starts." },
      { front: "What tool detects data races at runtime?", back: "ThreadSanitizer (-fsanitize=thread), which reports conflicting unsynchronized accesses that occurred in the run." },
    ],
  },
  {
    skillId: "cpp-atomics-ordering",
    title: "Atomics and Memory Ordering",
    objective: "Use std::atomic with acquire/release ordering to publish data between threads correctly.",
    explanation: md(`§std::atomic<T>§ makes individual operations on a variable indivisible and race-free. Beyond atomicity, atomics also control **ordering**: whether other memory operations become visible to other threads before or after the atomic one. Compilers and CPUs reorder ordinary reads and writes, so ordering must be requested explicitly.

Memory orders, weakest to strongest in practice:
- §memory_order_relaxed§: atomicity only, no ordering. Good for counters and statistics.
- §memory_order_release§ (on stores) and §memory_order_acquire§ (on loads): if a reader's acquire load sees the value written by a writer's release store, everything the writer did **before** the store is visible to the reader **after** the load. This builds a **happens-before** edge.
- §memory_order_seq_cst§: the **default**; a single global order for all seq_cst operations. Simplest and often slightly more costly.

§§§cpp
int payload;                     // plain data
std::atomic<bool> ready{false};

void writer() {
    payload = 42;                                    // 1
    ready.store(true, std::memory_order_release);    // 2: publishes 1
}

void reader() {
    while (!ready.load(std::memory_order_acquire)) {}  // 3
    assert(payload == 42);                              // 4: guaranteed
}
§§§

If you are not sure which order you need, use the default. Use weaker orders only with a clear argument written in a comment, and test on a weakly ordered CPU (Arm) in addition to x86, which hides many ordering bugs.`),
    whyItMatters: "ISR to task flags, lock-free statistics and status words rely on correct publication. Ordering bugs pass on a developer's x86 laptop and fail on the Arm target, which makes them some of the nastiest defects to track down.",
    estimatedMinutes: 60,
    exercise: md(`1. Implement the writer/reader publish pattern above with two threads, looping it many times in a test with a fresh flag each round.
2. Replace the atomic with a plain §bool§ and build with §-fsanitize=thread§ to see the reported race.
3. Implement a counter with §fetch_add§ using §relaxed§ and verify the final total from four threads.
4. Write a short comment above each atomic operation explaining why that memory order is sufficient.

**Done when:** TSan is clean on the atomic version, the counter total is exact, and each ordering choice has a written justification.`),
    advancedChallenge: md(`Implement a spinlock with §std::atomic_flag§ (acquire on lock, release on unlock) and test with TSan. Then write the litmus test where two threads store then load two atomics with §relaxed§, and run it many iterations to observe whether the "both read 0" outcome ever occurs on your machine. Explain what it demonstrates.`),
    resourceIds: ["cppreference", "clang-sanitizers", "cpp-core-guidelines"],
    questions: [
      {
        type: "mcq",
        prompt: "What is the default memory order for std::atomic operations?",
        options: ["memory_order_relaxed", "memory_order_acquire", "memory_order_seq_cst", "memory_order_release"],
        answer: "memory_order_seq_cst",
        explanation: "Atomic operations default to sequentially consistent ordering, the strongest and simplest to reason about.",
      },
      {
        type: "truefalse",
        prompt: "Declaring a variable volatile makes it safe to share between threads.",
        answer: "false",
        explanation: "volatile gives neither atomicity nor inter-thread ordering in C++. std::atomic or a mutex is required.",
      },
      {
        type: "fill",
        prompt: "To publish data with a flag, the writer stores the flag with memory_order____ and the reader loads it with acquire.",
        answer: "release",
        explanation: "A release store paired with an acquire load that observes it makes the writer's earlier writes visible to the reader.",
      },
      {
        type: "output",
        prompt: "What does this print?",
        code: "std::atomic<int> n{0};\nn.fetch_add(5);\nint old = n.exchange(9);\nstd::cout << old << n.load();",
        options: ["59", "09", "95", "50"],
        answer: "59",
        explanation: "After fetch_add n is 5. exchange returns the old value 5 and stores 9, so it prints 5 then 9.",
      },
    ],
    flashcards: [
      { front: "What does an acquire/release pair guarantee?", back: "If the acquire load sees the value from the release store, all writes before the store are visible after the load (a happens-before relationship)." },
      { front: "When is memory_order_relaxed appropriate?", back: "When only atomicity is needed and no other data depends on the operation, such as a statistics counter." },
      { front: "Why test atomics on Arm as well as x86?", back: "x86 has a strong memory model that hides many ordering bugs, while Arm can reorder more, so a bug may appear only there." },
    ],
  },
  {
    skillId: "cpp-lock-free",
    title: "Lock-Free Fundamentals",
    objective: "Build a single-producer single-consumer ring buffer and explain CAS and the ABA problem.",
    explanation: md(`A data structure is **lock-free** if some thread always makes progress regardless of what other threads do (no thread can block the others by holding a lock). It avoids priority inversion and blocking in contexts where you cannot take a mutex, such as an ISR.

The simplest practical case is a **single-producer single-consumer (SPSC) ring buffer**. Each index has exactly one writer, so no CAS is needed, only acquire/release:

§§§cpp
template <typename T, std::size_t N>   // N must be a power of two
class Spsc {
    T buf_[N];
    std::atomic<std::size_t> head_{0};  // written by consumer
    std::atomic<std::size_t> tail_{0};  // written by producer
public:
    bool push(const T& v) {
        auto t = tail_.load(std::memory_order_relaxed);
        if (t - head_.load(std::memory_order_acquire) == N) return false;  // full
        buf_[t & (N - 1)] = v;
        tail_.store(t + 1, std::memory_order_release);
        return true;
    }
    bool pop(T& out) {
        auto h = head_.load(std::memory_order_relaxed);
        if (h == tail_.load(std::memory_order_acquire)) return false;      // empty
        out = buf_[h & (N - 1)];
        head_.store(h + 1, std::memory_order_release);
        return true;
    }
};
§§§

With power-of-two N, §& (N - 1)§ replaces a modulo, and free-running counters wrap correctly.

For multiple writers you need **compare-and-swap**: §compare_exchange_weak(expected, desired)§ writes desired only if the value still equals expected. It may fail spuriously, so it goes in a loop. The **ABA problem**: a value changes A to B and back to A, so a CAS succeeds although the structure changed underneath. Fixes include version tags or hazard pointers.`),
    whyItMatters: "Moving data from an ISR or a high-priority task to a lower-priority one without blocking is a standard firmware need. A correct SPSC buffer is also a fine interview and design review topic.",
    estimatedMinutes: 60,
    exercise: md(`1. Implement the SPSC queue above in a header.
2. Write a test: one producer pushes 1..1,000,000 in order (retrying when full), one consumer pops and checks the sequence.
3. Build with §-fsanitize=thread§ and run it.
4. Intentionally weaken the orders to §relaxed§ everywhere and see whether TSan reports a race.

**Done when:** the ordered-sequence test passes repeatedly under TSan with the acquire/release version, and TSan flags the relaxed version.`),
    advancedChallenge: md(`Implement a lock-free stack with a CAS push and pop using §compare_exchange_weak§. Construct a test that exhibits (or reason through, writing the interleaving out step by step) the ABA problem on pop, then add a version counter packed with the pointer to defend against it, and check §std::atomic<T>::is_lock_free()§ on your platform.`),
    resourceIds: ["cppreference", "embedded-artistry", "clang-sanitizers"],
    questions: [
      {
        type: "mcq",
        prompt: "What does the ABA problem describe?",
        options: [
          "A value changes from A to B and back to A, so a CAS succeeds even though state changed in between",
          "Two threads acquiring locks A and B in opposite order",
          "A buffer overflow in an array named A",
          "A memory leak caused by two atomic variables",
        ],
        answer: "A value changes from A to B and back to A, so a CAS succeeds even though state changed in between",
        explanation: "CAS only compares values, so it cannot tell that other threads modified and restored the value in the meantime.",
      },
      {
        type: "truefalse",
        prompt: "A single-producer single-consumer ring buffer needs a CAS loop on both indices.",
        answer: "false",
        explanation: "Each index has exactly one writer, so acquire/release loads and stores are enough.",
      },
      {
        type: "fill",
        prompt: "compare_exchange_weak may fail ___ even when the current value equals the expected value, so it is used in a loop.",
        answer: "spuriously",
        explanation: "The weak form is allowed to fail without the values differing, which can be cheaper on some architectures.",
      },
      {
        type: "mcq",
        prompt: "Why choose a power-of-two capacity for a ring buffer?",
        options: [
          "It is required by std::atomic",
          "Index & (N - 1) can replace the slower modulo operation",
          "It makes the buffer aligned to cache lines automatically",
          "It avoids the ABA problem",
        ],
        answer: "Index & (N - 1) can replace the slower modulo operation",
        explanation: "For a power-of-two N, masking with N - 1 gives the wrapped index cheaply, and free-running unsigned counters stay consistent across wraparound.",
      },
    ],
    flashcards: [
      { front: "What is the difference between lock-free and wait-free?", back: "Lock-free: some thread always makes progress. Wait-free: every thread finishes its operation in a bounded number of steps." },
      { front: "Why is SPSC the easiest lock-free structure?", back: "Each shared index is written by only one thread, so plain atomic loads and stores with acquire/release ordering suffice." },
      { front: "Name two ways to mitigate the ABA problem.", back: "Pair the pointer with a version counter (tagged pointer), or use hazard pointers or similar safe memory reclamation." },
    ],
  },
  {
    skillId: "cpp-profiling",
    title: "Performance Profiling",
    objective: "Measure code performance with a repeatable method before and after an optimization.",
    explanation: md(`The rule is **measure, then change, then measure again**. Intuition about hot spots is often wrong, and an optimization with no measurement is just added complexity.

A sound workflow:
1. Define the metric (latency per call, throughput, cycles, memory) and a representative workload.
2. Build **optimized**: benchmarks at §-O0§ say nothing about release behavior. Use §-O2§ and keep debug symbols (§-g§) so profiles show function names.
3. **Profile first** to find where time goes: a sampling profiler (§perf record§ on Linux, Instruments on macOS) interrupts the program periodically and records the call stack. Flame graphs summarize the result.
4. **Microbenchmark** the suspect with repetitions and report the median or minimum, not a single run.
5. Change one thing, re-measure, keep or revert.

Benchmark pitfalls: the compiler can delete computation whose result is unused, so consume results (for example write to a §volatile§ sink or use a benchmarking library's do-not-optimize helper). Warm up caches, watch for frequency scaling and noisy neighbors, and use a monotonic clock:

§§§cpp
auto t0 = std::chrono::steady_clock::now();
run_workload();
auto t1 = std::chrono::steady_clock::now();
auto us = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count();
§§§

Hardware counters (cache misses, branch mispredictions) explain *why* code is slow, available through §perf stat§ on Linux. On an MCU, the DWT cycle counter on Cortex-M cores that implement it is a cheap way to time sections.`),
    whyItMatters: "Real-time firmware has timing budgets and tight memory, so optimizing without data wastes effort and risks bugs. Being able to show a before and after measurement is also what makes a performance change reviewable.",
    estimatedMinutes: 45,
    exercise: md(`1. Write a function summing a large §std::vector<int>§ using an index loop, and another summing a §std::list<int>§ of the same size. Time both with §steady_clock§ at §-O2§, taking the median of 20 runs.
2. Profile the slower one with §perf record -g§ and §perf report§ (Linux) or the Time Profiler in Instruments (macOS).
3. Deliberately write a benchmark whose result is unused and check whether the compiler removed the work (compare timing and assembly).

**Done when:** you have a table of median timings, a screenshot or text of the profile's top function, and a note on whether the unused-result loop was eliminated.`),
    advancedChallenge: md(`Use §perf stat -e cache-misses,instructions,cycles§ (Linux) to explain the vector versus list result in terms of cache misses and instructions per cycle. Then try a data layout change (array of structs to struct of arrays) on a loop touching one field, measure it, and report the effect with numbers.`),
    resourceIds: ["brendan-gregg-perf", "compiler-explorer", "cppreference"],
    questions: [
      {
        type: "mcq",
        prompt: "What should you do before optimizing code?",
        options: [
          "Rewrite the hot loop in assembly",
          "Measure with a representative workload to find where time actually goes",
          "Remove all abstractions",
          "Add inline everywhere",
        ],
        answer: "Measure with a representative workload to find where time actually goes",
        explanation: "Profiling identifies the real bottleneck, so effort goes to code that matters and the effect can be verified.",
      },
      {
        type: "truefalse",
        prompt: "A benchmark that never uses its computed result may have that computation removed by the optimizer.",
        answer: "true",
        explanation: "If the result has no observable effect, the compiler is free to eliminate the work, giving misleadingly fast numbers.",
      },
      {
        type: "fill",
        prompt: "Benchmarks should be run on an ___ build (for example -O2), not -O0.",
        answer: "optimized|release",
        explanation: "Unoptimized builds have very different performance characteristics from the code you will ship.",
      },
      {
        type: "mcq",
        prompt: "How does a sampling profiler like perf record find hot spots?",
        options: [
          "It instruments every function call",
          "It periodically interrupts the program and records where it is (and its call stack)",
          "It reads the source code for loops",
          "It counts lines of code",
        ],
        answer: "It periodically interrupts the program and records where it is (and its call stack)",
        explanation: "Sampling gives a statistical picture with low overhead: functions seen in more samples consumed more time.",
      },
    ],
    flashcards: [
      { front: "Which clock should you use to time code in C++?", back: "std::chrono::steady_clock, because it is monotonic and not affected by system time adjustments." },
      { front: "Why report median or minimum rather than one run?", back: "Single runs are noisy because of caches, scheduling and frequency scaling, so repeated runs and a robust statistic give a reliable number." },
      { front: "What is a flame graph?", back: "A visualization of sampled call stacks where the width of a box shows how much of the samples include that function." },
    ],
  },
  {
    skillId: "cpp-design-patterns",
    title: "Design Patterns in C++",
    objective: "Apply RAII wrappers, strategy, observer, CRTP and pimpl and choose static or dynamic polymorphism deliberately.",
    explanation: md(`Patterns are named solutions to recurring design problems. In C++ the interesting choice is **dynamic** polymorphism (virtual functions, runtime dispatch, one vtable pointer per object) versus **static** polymorphism (templates, resolved at compile time, inlinable, no vtable).

- **RAII wrapper**: encapsulate acquire/release (locks, handles, peripherals).
- **Strategy**: swap an algorithm behind an interface. Virtual interface for runtime choice, or a template parameter / callable for compile-time choice.
- **Observer**: publishers notify subscribers. In embedded code prefer fixed-size subscriber arrays over dynamic lists, and be explicit about which context (ISR or task) invokes callbacks.
- **CRTP** (Curiously Recurring Template Pattern): a base class templated on its derived class gives static polymorphism.
- **Pimpl**: hide private members behind a pointer to an implementation class defined in the .cpp. This cuts compile dependencies and helps keep a library's binary interface stable.

§§§cpp
template <class Derived>
struct Sensor {
    double read() { return static_cast<Derived*>(this)->read_impl(); }
};

struct Adc : Sensor<Adc> {
    double read_impl() { return 3.3; }   // no virtual call, can be inlined
};

template <class S>
double sample(Sensor<S>& s) { return s.read(); }
§§§

Prefer composition over inheritance, depend on small interfaces, and treat a pattern as a tool, not a goal: if a plain function does the job, use the function.`),
    whyItMatters: "Firmware needs both testability (interfaces that can be mocked on a host) and zero overhead (templates). Knowing the trade-off between virtual and static dispatch lets you justify a design choice in review.",
    estimatedMinutes: 45,
    exercise: md(`1. Define a §Sensor§ interface with a virtual §read()§, implement §FakeSensor§ and §RealSensor§, and write a function that takes a §Sensor&§.
2. Implement the same with CRTP and a template function.
3. Compile both at §-O2§ on Compiler Explorer and compare the assembly for the call (indirect call vs inlined).
4. Wrap a class with pimpl using §std::unique_ptr<Impl>§ (note the destructor must be defined in the .cpp where §Impl§ is complete).

**Done when:** you can state from the assembly which version inlines and which does an indirect call, and the pimpl header includes no implementation headers.`),
    advancedChallenge: md(`Build a small fixed-capacity observer system: a §Subject<Event, MaxObservers>§ using a §std::array§ of function-pointer or §std::function§-free callable references with no heap. Add a unit test with a mock observer and show registration beyond capacity fails gracefully.`),
    resourceIds: ["cpp-core-guidelines", "compiler-explorer", "embedded-artistry"],
    questions: [
      {
        type: "mcq",
        prompt: "What is the main benefit of CRTP compared with virtual functions?",
        options: [
          "Dispatch is resolved at compile time, with no vtable lookup and possible inlining",
          "It allows changing the type at runtime",
          "It removes the need for templates",
          "It makes the class thread safe",
        ],
        answer: "Dispatch is resolved at compile time, with no vtable lookup and possible inlining",
        explanation: "CRTP is static polymorphism. The trade-off is that the type must be known at compile time.",
      },
      {
        type: "truefalse",
        prompt: "The pimpl idiom helps reduce compile-time dependencies by hiding private members in the .cpp file.",
        answer: "true",
        explanation: "Clients include only the small header, so changes to the implementation do not force them to recompile.",
      },
      {
        type: "fill",
        prompt: "CRTP stands for Curiously Recurring Template ___.",
        answer: "Pattern",
        explanation: "A class derives from a template base instantiated with the derived class itself.",
      },
      {
        type: "mcq",
        prompt: "std::lock_guard is an example of which idiom?",
        options: ["Observer", "RAII", "Singleton", "Pimpl"],
        answer: "RAII",
        explanation: "It locks in its constructor and unlocks in its destructor, tying the lock to scope.",
      },
    ],
    flashcards: [
      { front: "Dynamic vs static polymorphism trade-off?", back: "Virtual functions allow runtime selection at the cost of an indirect call and a vtable pointer. Templates and CRTP resolve at compile time with inlining but fix the type at build time." },
      { front: "Why must a pimpl class with unique_ptr<Impl> define its destructor in the .cpp?", back: "unique_ptr's deleter needs the complete Impl type where the destructor is instantiated, and Impl is only complete in the .cpp." },
      { front: "What is the Strategy pattern?", back: "Encapsulate interchangeable algorithms behind a common interface (or template parameter) so the client can swap them without changing its own code." },
    ],
  },
  {
    skillId: "cpp-embedded-practices",
    title: "Modern Embedded C++",
    objective: "Apply the common embedded C++ subset: static allocation, no heap after init, and compile-time configuration.",
    explanation: md(`C++ is well suited to firmware when you use the right subset. Most projects follow a few rules:

- **No heap after initialization.** Allocate everything statically or during startup, so there is no fragmentation and timing is predictable. Containers are fixed-capacity (§std::array§, or fixed-capacity libraries such as ETL, the Embedded Template Library).
- **Often no exceptions and no RTTI** to save flash and avoid unpredictable unwinding time: §-fno-exceptions -fno-rtti§ on GCC/Clang. Error handling then uses return types such as expected-like or status enums.
- **Static and constexpr configuration**: pin maps, tables and register addresses computed at compile time.
- **Control initialization order**: global constructors run before main, and order across translation units is unspecified. Prefer explicit §init()§ calls, or function-local statics.
- **Memory pools and placement new** when you need object-like dynamic lifetimes without a general heap.

§§§cpp
template <typename T, std::size_t N>
class Pool {
    alignas(T) std::byte storage_[N][sizeof(T)];
    std::bitset<N> used_;
public:
    template <class... A> T* create(A&&... a) {
        for (std::size_t i = 0; i < N; ++i)
            if (!used_[i]) { used_[i] = true; return ::new (storage_[i]) T(std::forward<A>(a)...); }
        return nullptr;   // exhausted: handled explicitly, never throws
    }
    void destroy(T* p) {
        p->~T();
        used_[(reinterpret_cast<std::byte*>(p) - &storage_[0][0]) / sizeof(T)] = false;
    }
};
§§§

Use §volatile§ only for memory-mapped hardware registers, never for thread synchronization.`),
    whyItMatters: "This is the day-to-day style of C++ on an RTOS product. Following these practices keeps timing deterministic, flash small and failures explicit, and it matches what safety-minded reviewers expect.",
    estimatedMinutes: 60,
    exercise: md(`1. Implement the §Pool<T, N>§ above (add a count of free slots) and a test creating and destroying objects with a tracing type.
2. Compile the test with §-fno-exceptions -fno-rtti§ and fix whatever breaks.
3. Count heap use with an overridden global §operator new§ that increments a counter, and assert it stays at zero while using the pool.
4. Replace a §std::vector§-based buffer with §std::array§ plus a size field, and compare the code with Compiler Explorer.

**Done when:** the heap counter is zero after the pool test, the build uses both flags, and pool exhaustion returns nullptr instead of crashing.`),
    advancedChallenge: md(`Make the pool thread-safe for a task and an ISR producer without a mutex (hint: think about a lock-free free list or disabling interrupts briefly on a real target). Write down the guarantees and the failure modes. Then add a §static_assert§ that §N * sizeof(T)§ fits a budget constant.`),
    resourceIds: ["embedded-artistry", "cpp-core-guidelines", "compiler-explorer"],
    questions: [
      {
        type: "mcq",
        prompt: "Why do many embedded projects avoid the heap after initialization?",
        options: [
          "The linker cannot place heap objects",
          "Allocation time is unpredictable and fragmentation can cause late failures",
          "Heap memory is always slower to read",
          "C++ forbids it on microcontrollers",
        ],
        answer: "Allocation time is unpredictable and fragmentation can cause late failures",
        explanation: "Predictable timing and long uptime require allocation behavior that is bounded and cannot fragment.",
      },
      {
        type: "truefalse",
        prompt: "std::array has a fixed size known at compile time and does not allocate from the heap.",
        answer: "true",
        explanation: "The elements are stored inline in the object, so no dynamic allocation occurs.",
      },
      {
        type: "fill",
        prompt: "The GCC/Clang flag to disable run-time type information is -fno-___.",
        answer: "rtti",
        explanation: "-fno-rtti removes typeid and dynamic_cast support data to save space.",
      },
      {
        type: "mcq",
        prompt: "Which technique gives object-like creation and destruction without using the general heap?",
        options: [
          "A fixed-size object pool with placement new",
          "Calling malloc in an ISR",
          "Using shared_ptr for everything",
          "Allocating on the stack with unbounded recursion",
        ],
        answer: "A fixed-size object pool with placement new",
        explanation: "A pool preallocates static storage and constructs objects into it, giving bounded, fragmentation-free allocation.",
      },
    ],
    flashcards: [
      { front: "What compiler flags are typical for an embedded C++ subset?", back: "-fno-exceptions and -fno-rtti (GCC/Clang), often with -ffunction-sections and linker garbage collection to trim unused code." },
      { front: "Why is global initialization order a risk?", back: "Static constructors across translation units run in an unspecified order, so one global using another can see it uninitialized. Prefer explicit init functions or function-local statics." },
      { front: "When is volatile appropriate in C++?", back: "For memory-mapped hardware registers, where each access must actually happen. It is not a substitute for atomics or locks." },
    ],
  },
];
