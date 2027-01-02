import type { DrillUnitSeed } from "../types";

export const cppDrill: DrillUnitSeed[] = [
  {
    skillId: "cpp-modern-features",
    levels: [
      [
        {
          teach:
            "A function often returns two things, like an id and a name. Bundle them in a `std::pair`, then unpack them in one line with a **structured binding**, which gives each part its own name:\n\n```cpp\nstd::pair<int, std::string> p{7, \"ada\"};\nauto [id, name] = p;\n```\n\nNow `id` is 7 and `name` is `\"ada\"`. This is a C++17 feature and it works with pairs, tuples, arrays and simple structs.",
          question: {
            type: "output",
            prompt: "What does this print?",
            code: "std::pair<int, int> p{3, 4};\nauto [x, y] = p;\nstd::cout << x + y;",
            options: ["7", "34", "3", "4"],
            answer: "7",
            explanation: "The binding gives x the value 3 and y the value 4, so x + y is 7. Printing 34 would only happen if they were joined as text.",
          },
        },
        {
          teach:
            "Sometimes a function cannot always give an answer, such as \"find the first even number\" in a list with none. Old code returns a magic value like -1, which can be confused with real data. C++17 adds **`std::optional<T>`**: a box that either holds a value of type `T` or holds nothing. The type itself tells the caller the answer might be missing.",
          question: {
            type: "mcq",
            prompt: "Which return type best fits a function that looks up a user's age, where the user might not exist?",
            options: ["std::optional<int>", "int, returning -1 when missing", "std::pair<int, int>", "void"],
            answer: "std::optional<int>",
            explanation: "optional<int> makes \"no value\" part of the type. A -1 is a magic value the caller can forget to check, and it could also be a legitimate result.",
          },
        },
        {
          teach:
            "Passing text to a function as `const std::string&` is fine, but passing a string literal like `\"hello\"` first builds a whole `std::string`, which may allocate memory. C++17's **`std::string_view`** is a **non-owning view**: it stores just a pointer and a length pointing at characters that live somewhere else. Creating one copies no characters and allocates nothing.",
          question: {
            type: "mcq",
            prompt: "What does a `std::string_view` hold internally?",
            options: ["A pointer to characters and a length", "A private copy of the characters, made when it is created", "A heap buffer it frees later", "A reference count"],
            answer: "A pointer to characters and a length",
            explanation: "A view only points at text owned by something else, which is why it is cheap. It does not copy or free anything.",
          },
        },
        {
          teach:
            "A value that can be one of several different types uses **`std::variant`** (C++17). `std::variant<int, std::string>` holds an `int` **or** a `std::string`, never both at once, and it remembers which. It is a type-safe replacement for a C `union`, where you had to track the active member by hand.",
          question: {
            type: "fill",
            prompt: "How many values does a `std::variant<int, std::string>` hold at one time?",
            answer: "one|1|a single value|one value",
            explanation: "A variant stores exactly one of its alternatives at a time. Holding both would be a struct or tuple, not a variant.",
          },
        },
      ],
      [
        {
          teach:
            "Using an `optional` means checking it first. It converts to `bool`, `*opt` reads the value, and `value_or(x)` gives a fallback when empty.\n\n```cpp\nstd::optional<int> r = find_even(v);\nif (r) use(*r);\nint n = r.value_or(-1);\n```\n\nAn empty optional is made with `std::nullopt` or just by default constructing it.",
          question: {
            type: "output",
            prompt: "What does this print?",
            code: "std::optional<int> o;\nstd::cout << o.value_or(9);",
            options: ["9", "0", "It crashes", "Nothing is printed"],
            answer: "9",
            explanation: "o is empty, so value_or returns the fallback 9. It does not crash because value_or is the safe way to read an optional.",
          },
        },
        {
          teach:
            "To work with a `variant`, ask what it currently holds. `std::holds_alternative<int>(v)` returns true if it holds an `int`, and `std::get<int>(v)` reads it. For handling every case, `std::visit` calls a function you provide with whatever is stored:\n\n```cpp\nstd::variant<int, std::string> v = 5;\nif (std::holds_alternative<int>(v)) { /* it is an int */ }\n```",
          question: {
            type: "mcq",
            prompt: "Which call checks whether a variant `v` currently holds an `int`?",
            options: ["std::holds_alternative<int>(v)", "std::get<int>(v)", "v.is_int()", "std::get<int>(v) != std::nullopt"],
            answer: "std::holds_alternative<int>(v)",
            explanation: "holds_alternative answers the yes or no question. get<int> reads the value, and is_int does not exist.",
          },
        },
        {
          teach:
            "A function that reads a block of ints should not care whether they live in a `std::vector`, a `std::array` or a C array. C++20's **`std::span<T>`** is a non-owning pointer plus size over any contiguous block:\n\n```cpp\nint sum(std::span<const int> s) {\n  int t = 0;\n  for (int x : s) t += x;\n  return t;\n}\n```\n\nYou can call `sum(vec)` or `sum(arr)` and nothing is copied.",
          question: {
            type: "mcq",
            prompt: "You pass a `std::vector<int>` to a function taking `std::span<const int>`. How many elements are copied?",
            options: ["None", "All of them", "Only the first", "Half, to avoid sharing"],
            answer: "None",
            explanation: "A span only points at the vector's existing storage. Copying would defeat its purpose of being a cheap view.",
          },
        },
        {
          teach:
            "C++20 **ranges** let you describe a pipeline over a container. A **view** such as `std::views::filter` or `std::views::transform` is chained with `|`, and it does the work lazily as you loop:\n\n```cpp\nauto evens = [](int x) { return x % 2 == 0; };\nauto times10 = [](int x) { return x * 10; };\nfor (int x : v | std::views::filter(evens) | std::views::transform(times10)) { /* ... */ }\n```",
          question: {
            type: "output",
            prompt: "With `v = {1, 2, 3, 4}`, what is `sum` after the loop?",
            code: "int sum = 0;\nfor (int x : v | std::views::filter(evens)\n               | std::views::transform(times10))\n  sum += x;",
            options: ["60", "100", "6", "20"],
            answer: "60",
            explanation: "filter keeps 2 and 4, transform makes them 20 and 40, and 20 + 40 is 60. 100 would mean all four elements were multiplied.",
          },
        },
      ],
      [
        {
          teach:
            "Because `string_view` does not own its characters, it can **dangle**: point at memory that is gone.\n\n```cpp\nstd::string_view bad() {\n  std::string s = \"hello\";\n  return s;   // s dies here\n}\n```\n\nThe returned view points into `s`, which was destroyed when the function ended. Using it is undefined behavior. A view is only safe while the owner it points into is still alive.",
          question: {
            type: "mcq",
            prompt: "Why is the function `bad()` above a bug?",
            options: ["The view points into a string that was already destroyed", "string_view cannot be returned from functions", "The string is copied twice", "The view is too short to hold hello"],
            answer: "The view points into a string that was already destroyed",
            explanation: "Returning a view is legal, but this one refers to a local that no longer exists. Nothing is copied twice, which is the opposite of the real problem.",
          },
        },
        {
          teach:
            "`optional` has two ways to read. `*o` assumes a value is there, and if it is empty that is **undefined behavior**. `o.value()` checks first and throws `std::bad_optional_access` when empty. On embedded builds with exceptions turned off, `value()` is not an option, so the habit is to test `o.has_value()` (or `if (o)`) before using `*o`.",
          question: {
            type: "mcq",
            prompt: "An `optional<int> o` is empty. What does `o.value()` do?",
            options: ["Throws std::bad_optional_access", "Returns 0", "Is undefined behavior", "Returns an empty optional"],
            answer: "Throws std::bad_optional_access",
            explanation: "value() is the checked accessor and throws. It is `*o` on an empty optional that is undefined behavior, which is the tempting mix-up.",
          },
        },
        {
          teach:
            "`optional` says \"no value\" but not **why**. C++23 adds **`std::expected<T, E>`**: it holds either a value of type `T` or an error of type `E`. Check with `has_value()`, read the value with `*e`, read the failure with `e.error()`. It gives you error handling as plain return values, which suits code that avoids exceptions. It needs a C++23 standard library.",
          question: {
            type: "mcq",
            prompt: "What does `std::expected<int, Error>` give you that `std::optional<int>` does not?",
            options: ["A value describing why there is no int", "Faster access to the int", "Thread safety", "Automatic retries"],
            answer: "A value describing why there is no int",
            explanation: "expected carries an error object on failure, while optional just says empty. It is not about speed or threading.",
          },
        },
        {
          teach:
            "Views from `<ranges>`, like `span` and `string_view`, **do not own** their data and are **lazy**: `filter` and `transform` do nothing until you iterate. That is efficient, but if the source container is changed in a way that moves its elements, or is destroyed, the view is invalid. Treat a view like a pointer: keep the owner alive and unmodified while you use it.",
          question: {
            type: "truefalse",
            prompt: "A `std::views::filter` view makes its own copy of the matching elements.",
            answer: "false",
            explanation: "A view reads the original container on demand and copies nothing. That is also why it breaks if the original is destroyed.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-object-lifetime",
    levels: [
      [
        {
          teach:
            "Every C++ object has a **lifetime**: it is born when created and dies when destroyed. Two special functions mark these moments. The **constructor** runs when the object is created, to set it up. The **destructor** (named `~ClassName`) runs when it is destroyed, to clean up. You do not call the destructor yourself for normal objects, C++ calls it for you.",
          question: {
            type: "mcq",
            prompt: "When does a destructor run for an ordinary local object?",
            options: ["Automatically when the object is destroyed", "When the program exits, along with all other objects", "When the program starts", "Every time the object is read"],
            answer: "Automatically when the object is destroyed",
            explanation: "C++ calls the destructor for you at the end of the object's life. Needing to call it manually is the mistaken idea.",
          },
        },
        {
          teach:
            "A local variable lives until the end of the block (the closing `}`) it was declared in. This is its **scope**. When execution leaves the scope, the object is destroyed and its destructor runs.\n\n```cpp\nvoid f() {\n  Logger a;      // constructor runs\n  { Logger b; }  // b destroyed here\n}                // a destroyed here\n```",
          question: {
            type: "mcq",
            prompt: "In the code above, which object is destroyed first?",
            options: ["b", "a", "Both at the same time", "Neither, they are leaked"],
            answer: "b",
            explanation: "b's scope is the inner braces, so it ends first. a lives until the end of the function.",
          },
        },
        {
          teach:
            "When several objects are alive in the same scope, they are destroyed in the **reverse order of construction**. The last one built is the first one torn down. This makes sense: a later object may depend on an earlier one, so the earlier one must outlive it.",
          question: {
            type: "output",
            prompt: "Each constructor prints its letter on creation and the destructor prints it on destruction. What is printed?",
            code: "{\n  Obj a(\"A\");\n  Obj b(\"B\");\n}\n// Obj prints its name in the constructor\n// and in the destructor",
            options: ["AB then BA", "AB then AB", "BA then AB", "A then B only"],
            answer: "AB then BA",
            explanation: "Constructors run A then B, and destructors run in reverse, B then A. AB then AB would destroy in construction order.",
          },
        },
        {
          teach:
            "Put these together and you get **RAII** (Resource Acquisition Is Initialization): acquire a resource (memory, a file, a lock) in the constructor and release it in the destructor. Since the destructor always runs when the scope ends, the resource is released automatically, even if you return early. You cannot forget to clean up.",
          question: {
            type: "mcq",
            prompt: "In RAII, where is a resource normally released?",
            options: ["In the destructor", "In a function you must remember to call", "In main, at program exit", "Never, the OS handles it"],
            answer: "In the destructor",
            explanation: "Tying release to the destructor makes it automatic. Relying on a manual call is exactly the bug RAII avoids.",
          },
        },
      ],
      [
        {
          teach:
            "Members of a class are initialized in the order they are **declared in the class**, not the order you write them in the constructor's initializer list.\n\n```cpp\nstruct S {\n  int a;\n  int b;\n  S() : b(1), a(b + 1) {} // a is built first!\n};\n```\n\nHere `a` is initialized before `b`, so `a` reads an uninitialized `b`.",
          question: {
            type: "mcq",
            prompt: "In `struct S` above, which member is initialized first?",
            options: ["a, because it is declared first", "b, because it comes first in the initializer list", "They run in parallel", "The compiler picks randomly"],
            answer: "a, because it is declared first",
            explanation: "Declaration order in the class decides. The order in the initializer list is ignored, which is why the code reads an uninitialized b.",
          },
        },
        {
          teach:
            "The standard library is full of RAII types. `std::lock_guard` locks a mutex in its constructor and unlocks it in its destructor. `std::ifstream` closes its file in its destructor. `std::vector` frees its memory.\n\n```cpp\n{\n  std::lock_guard<std::mutex> g(m);\n  shared++;\n} // mutex unlocked here, even on early return\n```",
          question: {
            type: "mcq",
            prompt: "What unlocks the mutex in the code above?",
            options: ["The lock_guard destructor at the closing brace", "The compiler at program exit", "The shared++ statement", "Nothing yet, you must call unlock() before returning"],
            answer: "The lock_guard destructor at the closing brace",
            explanation: "The guard owns the lock and releases it when it goes out of scope. Needing a manual unlock is what the guard replaces.",
          },
        },
        {
          teach:
            "If an RAII class owns a resource, copying it is dangerous: two objects would both release the same thing, a **double free**. The simple fix is to forbid copying with `= delete`:\n\n```cpp\nclass Handle {\n public:\n  Handle(const Handle&) = delete;\n  Handle& operator=(const Handle&) = delete;\n};\n```\n\nAny attempt to copy a `Handle` is now a compile error.",
          question: {
            type: "truefalse",
            prompt: "Marking the copy constructor `= delete` turns an accidental copy into a compile error.",
            answer: "true",
            explanation: "A deleted function cannot be called, so the compiler rejects the copy before it can cause a double release.",
          },
        },
        {
          teach:
            "A **temporary** is an unnamed object, like the result of `make_name()` in an expression. It is destroyed at the end of the **full expression** (usually the `;`). So a pointer or reference taken to a temporary's contents is invalid on the next line. Binding a temporary directly to a `const&` is allowed and extends its life, but storing a raw pointer into it is not.",
          question: {
            type: "mcq",
            prompt: "`const char* p = make_name().c_str();` where `make_name()` returns a `std::string`. Is `p` safe to use on the next line?",
            options: ["No, the temporary string is already destroyed", "Yes, the string lives until main ends", "Yes, c_str() makes a copy that the pointer then owns", "Yes, but only in release builds"],
            answer: "No, the temporary string is already destroyed",
            explanation: "The temporary dies at the semicolon, leaving p dangling. c_str() returns a pointer into the string, it does not copy.",
          },
        },
      ],
      [
        {
          teach:
            "When an **exception** is thrown, C++ leaves each scope on the way to the handler and runs the destructors of fully built local objects. This is **stack unwinding**, and it is why RAII is exception safe. A destructor that itself throws during unwinding is a problem, so destructors are `noexcept` by default and an escaping exception calls `std::terminate`.",
          question: {
            type: "mcq",
            prompt: "Why are locals with RAII safe when an exception is thrown?",
            options: ["Their destructors run during stack unwinding", "Exceptions are caught before leaving scope", "The compiler copies them first", "Exceptions skip scoped objects"],
            answer: "Their destructors run during stack unwinding",
            explanation: "Unwinding destroys each local on the way out, releasing its resource. Nothing is skipped or copied.",
          },
        },
        {
          teach:
            "Returning a reference or pointer to a local variable is a classic lifetime bug.\n\n```cpp\nint& f() {\n  int x = 5;\n  return x;\n}\n```\n\n`x` is destroyed when `f` returns, so the returned reference **dangles**. Using it is undefined behavior, and it may even appear to work. Return by value instead, or return something that outlives the function.",
          question: {
            type: "mcq",
            prompt: "What is the safest fix for `int& f()` above?",
            options: ["Return int by value", "Return int* to x instead", "Make x const", "Call f() twice"],
            answer: "Return int by value",
            explanation: "A copy outlives the function. Returning a pointer to x has the same dangling problem as the reference.",
          },
        },
        {
          teach:
            "Global and `static` objects in **different source files** are constructed before `main`, but the order between files is **unspecified**. If a global in one file uses a global from another in its constructor, it may see it before it exists: the **static initialization order fiasco**. A common fix is a function-local static, which is built the first time the function is called:\n\n```cpp\nConfig& config() { static Config c; return c; }\n```",
          question: {
            type: "mcq",
            prompt: "Why does a function-local `static` avoid the initialization order problem?",
            options: ["It is built the first time the function is called", "It is built before every other global", "It is built at compile time only", "It is never destroyed"],
            answer: "It is built the first time the function is called",
            explanation: "Whoever calls the function triggers construction, so it exists when used. It is not guaranteed to be first of all globals.",
          },
        },
        {
          teach:
            "If you delete a derived object through a **base class pointer**, the base destructor must be **`virtual`**. Otherwise only the base destructor runs and the derived part is never cleaned up, which is undefined behavior.\n\n```cpp\nstruct Base { virtual ~Base() = default; };\nstruct Derived : Base { ~Derived() {} };\nBase* p = new Derived;\ndelete p; // runs ~Derived then ~Base\n```",
          question: {
            type: "truefalse",
            prompt: "Deleting a `Derived` through a `Base*` is safe even if `~Base` is not virtual.",
            answer: "false",
            explanation: "Without a virtual destructor the call is undefined behavior, and the derived destructor may be skipped, leaking its resources.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-stack-heap",
    levels: [
      [
        {
          teach:
            "Your program has different places to keep data. The **stack** holds local variables and function calls. Space is claimed when a function is entered and given back automatically when it returns, so you never manage it. An `int x = 5;` inside a function lives on the stack, and it vanishes when the function ends.",
          question: {
            type: "mcq",
            prompt: "What happens to a local `int` on the stack when its function returns?",
            options: ["Its space is reclaimed automatically", "It stays until you free it", "It moves to the heap", "It stays reserved until the program exits"],
            answer: "Its space is reclaimed automatically",
            explanation: "Stack space is released as the function returns. Only heap memory needs to be freed by you.",
          },
        },
        {
          teach:
            "The **heap** is for data that must outlive the function that made it, or whose size is only known while running. You ask for it with `new` and you must give it back with `delete`.\n\n```cpp\nint* p = new int(5);  // heap\ndelete p;             // you free it\n```\n\nIf you forget `delete`, the memory is never returned: a **memory leak**.",
          question: {
            type: "truefalse",
            prompt: "Memory obtained with `new` is freed automatically when the pointer variable goes out of scope.",
            answer: "false",
            explanation: "The pointer variable disappears, but the heap block it pointed to stays allocated until deleted, which is how leaks happen.",
          },
        },
        {
          teach:
            "The stack is **small and fixed in size**, often a few megabytes on a desktop and only kilobytes on a microcontroller. A huge local array or very deep recursion can use all of it, causing a **stack overflow** and usually a crash. Big or variable-sized data belongs on the heap, or in static storage.",
          question: {
            type: "mcq",
            prompt: "Which is the most likely cause of a stack overflow?",
            options: ["A function that recurses without a stopping condition", "Calling new again and again without ever calling delete", "Declaring a single int", "Printing a string"],
            answer: "A function that recurses without a stopping condition",
            explanation: "Every call uses stack space, so endless recursion consumes it all. A single int or a single new does not.",
          },
        },
        {
          teach:
            "Stack allocation is extremely cheap: the program just moves one pointer. Heap allocation is slower, because the **allocator** must search for a free block big enough, and update its bookkeeping. The time it takes can also vary from call to call. That is why performance-sensitive and real-time code avoids allocating in hot paths.",
          question: {
            type: "mcq",
            prompt: "Why is a stack allocation faster than a heap allocation?",
            options: ["It only moves a pointer, with no search for a free block", "The stack is made of faster chips", "The stack is kept in CPU registers, while the heap is in main memory", "new runs the destructor twice"],
            answer: "It only moves a pointer, with no search for a free block",
            explanation: "The cost difference is the allocator's search and bookkeeping. Both live in ordinary RAM, so it is not about different hardware.",
          },
        },
      ],
      [
        {
          teach:
            "`new` and `delete` come in matched pairs. A single object uses `new T` and `delete p`. An array uses `new T[n]` and `delete[] p`. Mixing them up is undefined behavior.\n\n```cpp\nint* a = new int[10];\ndelete[] a;   // brackets for arrays\n```\n\nDeleting the same pointer twice is also undefined behavior.",
          question: {
            type: "mcq",
            prompt: "How must memory from `new int[10]` be freed?",
            options: ["delete[] a", "delete a", "free(a) only", "It frees itself"],
            answer: "delete[] a",
            explanation: "Array new pairs with delete[]. Plain delete on an array is undefined behavior, even though it may seem to work.",
          },
        },
        {
          teach:
            "Not every object is on the stack or heap. C++ names four **storage durations**: **automatic** (locals, freed at scope end), **dynamic** (made with `new`), **static** (globals and `static` variables, alive for the whole program), and **thread** (one per thread). A `static int counter;` inside a function is built once and survives between calls.",
          question: {
            type: "output",
            prompt: "What does the third call print?",
            code: "void f() {\n  static int n = 0;\n  n++;\n  std::cout << n;\n}\n// called three times: f(); f(); f();",
            options: ["3 (output 123 overall)", "1 (output 111 overall)", "0", "It does not compile"],
            answer: "3 (output 123 overall)",
            explanation: "A function-local static is initialized once and keeps its value, so n counts 1, 2, 3. A normal local would restart at 0 each call.",
          },
        },
        {
          teach:
            "A container like `std::vector` has two parts. The small vector object itself (a pointer and a couple of numbers) lives wherever you declared it, such as the stack. The **elements** live in a buffer on the heap. A `std::array<int, 4>` is different: its elements are stored inside the object, so a local `std::array` is entirely on the stack.",
          question: {
            type: "mcq",
            prompt: "Where do the elements of a local `std::vector<int>` live?",
            options: ["In a heap buffer", "Directly on the stack", "In static storage", "In the CPU registers"],
            answer: "In a heap buffer",
            explanation: "Only the small control object is on the stack. A std::array is the one stored inline, which is the likely mix-up.",
          },
        },
        {
          teach:
            "Leaks happen when you lose the last pointer to heap memory without freeing it:\n\n```cpp\nvoid f() {\n  int* p = new int(1);\n  p = new int(2);  // first block is lost\n  delete p;\n}\n```\n\nThe first `int` can never be freed. On Linux, tools like AddressSanitizer or Valgrind report leaks. The better habit is to not use raw `new` at all.",
          question: {
            type: "mcq",
            prompt: "Which line causes the leak in the code above?",
            options: ["p = new int(2);", "delete p;", "int* p = new int(1);", "The function declaration"],
            answer: "p = new int(2);",
            explanation: "Overwriting p drops the only pointer to the first block. The delete frees only the second block.",
          },
        },
      ],
      [
        {
          teach:
            "**Fragmentation** happens when many allocations of different sizes are freed in a mixed order, leaving free memory split into small gaps. The total free space may be large, but no single gap fits a new request, so the allocation fails. Long-running devices with small heaps are most at risk, which is why embedded systems often avoid general heap use.",
          question: {
            type: "mcq",
            prompt: "A device has 10 KB free in total but a 4 KB allocation fails. What is the likely cause?",
            options: ["Fragmentation: no single gap is 4 KB", "The stack is full", "A memory leak in the stack", "The allocation was too fast"],
            answer: "Fragmentation: no single gap is 4 KB",
            explanation: "Total free space does not matter if it is split into small pieces. The stack is a separate region.",
          },
        },
        {
          teach:
            "Heap allocation time is hard to predict: it depends on what is free and how fragmented it is. In **real-time** code, you need a guaranteed worst case, so allocating in a time-critical path is a risk. The common fix is to allocate once at startup, or use fixed-size pools where every allocation takes the same short time.",
          question: {
            type: "truefalse",
            prompt: "A general-purpose heap allocation always takes the same amount of time.",
            answer: "false",
            explanation: "The time varies with free-list state and fragmentation. Pools of fixed-size blocks are used precisely to make it constant.",
          },
        },
        {
          teach:
            "Large local arrays are a stack danger, especially in firmware where each task or thread has a stack of only a few kilobytes.\n\n```cpp\nvoid process() {\n  char buf[8192];   // 8 KB on the stack\n  read_into(buf);\n}\n```\n\nOn a task with a 4 KB stack this overflows. Make the buffer `static`, or a member of a long-lived object, and check stack usage in testing.",
          question: {
            type: "mcq",
            prompt: "What is a safe way to fix the 8 KB local buffer in a small-stack task?",
            options: ["Make the buffer static or a long-lived member", "Make it const", "Add the register keyword", "Call the function less often"],
            answer: "Make the buffer static or a long-lived member",
            explanation: "That moves the 8 KB out of the stack. const or calling less often does not change how much stack one call needs.",
          },
        },
        {
          teach:
            "Never hand out a pointer to a stack variable beyond its scope.\n\n```cpp\nint* make() {\n  int x = 3;\n  return &x;\n}\n```\n\nWhen `make` returns, `x` is gone, and the pointer is **dangling**. Reading it is undefined behavior: it may print 3 today and garbage after a code change. Compilers often warn about this, so do not ignore warnings.",
          question: {
            type: "mcq",
            prompt: "Why can the pointer returned by `make()` print the expected 3 and still be a bug?",
            options: ["Undefined behavior can look like it works", "Stack memory is never reused", "The compiler converts x to heap", "Pointers always keep their value"],
            answer: "Undefined behavior can look like it works",
            explanation: "The old bytes may remain until something overwrites them, so the bug stays hidden. The stack space is reused by later calls.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-smart-pointers",
    levels: [
      [
        {
          teach:
            "With raw `new` and `delete`, someone has to remember to free the memory, on every path, including early returns and errors. Forgetting leaks it. Freeing twice crashes. **Smart pointers** are small classes that hold a pointer and free it automatically in their destructor, so ownership is managed for you. They live in `<memory>`.",
          question: {
            type: "mcq",
            prompt: "What is the main job of a smart pointer?",
            options: ["Free the memory it owns automatically", "Make memory access faster", "Prevent all null values", "Replace the stack"],
            answer: "Free the memory it owns automatically",
            explanation: "They tie deletion to a destructor. They do not speed up access or guarantee non-null values.",
          },
        },
        {
          teach:
            "**`std::unique_ptr<T>`** is the simplest: it is the **sole owner** of one object. When the `unique_ptr` is destroyed, it deletes the object.\n\n```cpp\n{\n  std::unique_ptr<int> p = std::make_unique<int>(5);\n  std::cout << *p;  // use like a pointer\n}  // int freed here\n```\n\nIt costs essentially nothing extra compared to a raw pointer.",
          question: {
            type: "mcq",
            prompt: "When is the int in the code above deleted?",
            options: ["When p goes out of scope", "When you call delete", "At program exit only", "Never"],
            answer: "When p goes out of scope",
            explanation: "p's destructor deletes what it owns at the closing brace. No manual delete is needed.",
          },
        },
        {
          teach:
            "Prefer **`std::make_unique<T>(args)`** over writing `new` yourself. It builds the object and wraps it in a `unique_ptr` in one step, so there is no naked `new` in your code and no chance of leaking between the allocation and the wrapping. `make_unique` is available from C++14.",
          question: {
            type: "mcq",
            prompt: "Which line creates a `unique_ptr` owning a new `int` with value 7?",
            options: ["auto p = std::make_unique<int>(7);", "auto p = std::unique_ptr<int>(7);", "int* p = std::make_unique(7);", "auto p = new unique_ptr<int>(7);"],
            answer: "auto p = std::make_unique<int>(7);",
            explanation: "make_unique<T>(args) forwards the arguments to T's constructor. The other forms are not valid syntax for this.",
          },
        },
        {
          teach:
            "Only one owner may exist, so a `unique_ptr` **cannot be copied**. Two copies would both delete the object. You can **move** it, which transfers ownership and leaves the old one empty (null).\n\n```cpp\nauto a = std::make_unique<int>(1);\nauto b = std::move(a);  // b owns it now\n```\n\nAfter the move, `a` holds nothing.",
          question: {
            type: "truefalse",
            prompt: "After `auto b = std::move(a);` in the code above, `a` still owns the int.",
            answer: "false",
            explanation: "Moving transfers ownership to b and leaves a null. Keeping two owners is exactly what unique_ptr forbids.",
          },
        },
      ],
      [
        {
          teach:
            "When several parts of a program need to share an object, use **`std::shared_ptr<T>`**. It keeps a **reference count**: the number of owners. Copying a `shared_ptr` adds one, destroying one removes one. When the count reaches zero, the object is deleted.\n\n```cpp\nauto a = std::make_shared<int>(1);\nauto b = a;                    // count is 2\nstd::cout << a.use_count();\n```",
          question: {
            type: "output",
            prompt: "What does this print?",
            code: "auto a = std::make_shared<int>(1);\nauto b = a;\nauto c = a;\nstd::cout << a.use_count();",
            options: ["3", "1", "2", "0"],
            answer: "3",
            explanation: "a, b and c all own the same object, so the count is 3. Copying a shared_ptr never copies the int.",
          },
        },
        {
          teach:
            "Use `std::make_shared<T>(args)` to create shared objects. It allocates the object and its reference count together, which is usually one allocation instead of two and cleaner code. As with `make_unique`, it avoids writing a naked `new`.\n\nA reminder of the choice: default to `unique_ptr`, and only use `shared_ptr` when ownership is truly shared.",
          question: {
            type: "mcq",
            prompt: "Which should be your default when one place owns an object?",
            options: ["unique_ptr", "shared_ptr", "A raw pointer with new", "A global variable"],
            answer: "unique_ptr",
            explanation: "unique_ptr is cheaper and states a single owner clearly. shared_ptr adds counting cost and blurs who owns what.",
          },
        },
        {
          teach:
            "A **`std::weak_ptr<T>`** observes an object owned by `shared_ptr`s without keeping it alive. It does not add to the count. To use it, call `lock()`, which returns a `shared_ptr` if the object still exists, or an empty one if it was already deleted.\n\n```cpp\nstd::weak_ptr<int> w = sp;\nif (auto s = w.lock()) { /* safe to use *s */ }\n```",
          question: {
            type: "mcq",
            prompt: "What does `w.lock()` return if the object has already been destroyed?",
            options: ["An empty shared_ptr", "A dangling pointer", "It throws always", "The last known value"],
            answer: "An empty shared_ptr",
            explanation: "lock() checks first and gives an empty shared_ptr when the object is gone, so the if test fails safely.",
          },
        },
        {
          teach:
            "How you pass smart pointers states ownership. If a function only **uses** the object, pass a reference or raw pointer (use `.get()` to get one from a smart pointer). If it **takes ownership**, take a `unique_ptr` by value and the caller must `std::move` into it.\n\n```cpp\nvoid use(const Widget& w);\nvoid adopt(std::unique_ptr<Widget> w);\nadopt(std::move(p));\n```",
          question: {
            type: "mcq",
            prompt: "A function only reads a Widget and does not keep it. What should it take?",
            options: ["const Widget&", "std::unique_ptr<Widget> by value", "std::shared_ptr<Widget> by value", "Widget** pointer to pointer"],
            answer: "const Widget&",
            explanation: "A plain reference says it only borrows. Taking a unique_ptr by value would force the caller to give up ownership for no reason.",
          },
        },
      ],
      [
        {
          teach:
            "`shared_ptr` has a trap: **reference cycles**. If object A holds a `shared_ptr` to B and B holds a `shared_ptr` to A, each keeps the other's count above zero, so neither is ever freed. A leak with no raw `new` in sight. The fix is to make one direction a `weak_ptr`, like a child pointing back to its parent.",
          question: {
            type: "mcq",
            prompt: "A and B hold `shared_ptr`s to each other, then both external owners go away. What happens?",
            options: ["Neither is freed, a leak", "Both are freed", "Only A is freed", "The program crashes immediately"],
            answer: "Neither is freed, a leak",
            explanation: "Each still has a count of 1 from the other, so neither reaches zero. A weak_ptr in one direction would break the cycle.",
          },
        },
        {
          teach:
            "Never create two independent `shared_ptr`s from the same raw pointer.\n\n```cpp\nint* raw = new int(1);\nstd::shared_ptr<int> a(raw);\nstd::shared_ptr<int> b(raw);  // BUG\n```\n\nEach has its own separate count, so both will delete the int: a **double free**. Make one `shared_ptr` and copy it. Another reason to prefer `make_shared`.",
          question: {
            type: "truefalse",
            prompt: "Two `shared_ptr`s built separately from the same raw pointer share one reference count.",
            answer: "false",
            explanation: "Each constructor creates its own count, so the object gets deleted twice. Only copies of an existing shared_ptr share the count.",
          },
        },
        {
          teach:
            "`shared_ptr` is not free. It needs a separate **control block** holding the count, and the count is updated with **atomic** operations so it is thread-safe, which is slower than plain arithmetic. A `unique_ptr` has no such overhead. Also, the count is safe across threads, but the **object** it points to is not automatically protected.",
          question: {
            type: "mcq",
            prompt: "Which statement about `shared_ptr` is correct?",
            options: ["Its count is thread-safe, but the pointed-to object is not", "It makes the pointed-to object thread-safe", "It has no overhead compared to unique_ptr", "It cannot be copied"],
            answer: "Its count is thread-safe, but the pointed-to object is not",
            explanation: "Atomic counting protects the bookkeeping only. Two threads writing the object still need a mutex, and the overhead is real.",
          },
        },
        {
          teach:
            "`unique_ptr` can manage things other than `new`ed memory by giving it a **custom deleter**, a function that runs instead of `delete`. A common use is a C file handle:\n\n```cpp\nstd::unique_ptr<FILE, decltype(&fclose)>\n    f(fopen(\"a.txt\", \"r\"), &fclose);\n```\n\nWhen `f` is destroyed, `fclose` is called. This is RAII for any C-style resource.",
          question: {
            type: "mcq",
            prompt: "What does the custom deleter `&fclose` do in the code above?",
            options: ["Runs when the unique_ptr is destroyed", "Runs immediately after fopen", "Prevents the file from opening", "Replaces the pointer value"],
            answer: "Runs when the unique_ptr is destroyed",
            explanation: "The deleter replaces delete as the cleanup step, executed at destruction. It is not called at creation.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-move-semantics",
    levels: [
      [
        {
          teach:
            "Copying a `std::vector` with a million elements copies a million elements. That is wasteful when the original is about to be thrown away anyway, such as a value returned from a function. C++11 added **move semantics**: instead of copying, the new object can **steal** the internal buffer from the old one, which is just a pointer swap.",
          question: {
            type: "mcq",
            prompt: "What does moving a `std::vector` typically do?",
            options: ["Transfers its internal buffer to the new vector", "Copies every element", "Deletes the elements", "Freezes the vector as read-only"],
            answer: "Transfers its internal buffer to the new vector",
            explanation: "A move takes over the existing buffer pointer, so it costs the same regardless of size. Copying every element is what a move avoids.",
          },
        },
        {
          teach:
            "After a move, the source object is **still valid** but its contents are **unspecified**: you may destroy it or assign a new value to it, but you should not rely on what it holds. For a moved-from `std::vector` it is usually empty, but the language guarantees only that it can be safely destroyed or reassigned.",
          question: {
            type: "truefalse",
            prompt: "After being moved from, an object can still be safely destroyed.",
            answer: "true",
            explanation: "A moved-from object stays valid, just with unspecified contents. Using its old value is the unsafe part, not destroying it.",
          },
        },
        {
          teach:
            "C++ distinguishes **lvalues** and **rvalues**. An lvalue has a name and an address you can reuse, like the variable `x`. An rvalue is a temporary with no name, like the result of `a + b` or a function's returned value. Moving is safe from rvalues because nobody else can use them afterward. An **rvalue reference** `T&&` binds to rvalues.",
          question: {
            type: "mcq",
            prompt: "Which of these is an rvalue?",
            options: ["The result of `a + b`", "The variable `a`", "A named parameter `v`", "A global named `g`"],
            answer: "The result of `a + b`",
            explanation: "The sum is a nameless temporary. Anything with a name, like a, v or g, is an lvalue.",
          },
        },
        {
          teach:
            "A named variable is an lvalue, so it is copied by default. To say \"I am done with this, you may steal from it\", use **`std::move(x)`**. Despite the name, it **moves nothing itself**: it is just a cast that turns `x` into an rvalue. The move happens in the constructor or function that then receives it.",
          question: {
            type: "mcq",
            prompt: "What does `std::move(x)` do by itself?",
            options: ["Casts x to an rvalue, nothing moves yet", "Copies x to a new location", "Deletes x", "Moves x to the heap"],
            answer: "Casts x to an rvalue, nothing moves yet",
            explanation: "It only changes how x is treated. The actual transfer happens in the move constructor or assignment that receives it.",
          },
        },
      ],
      [
        {
          teach:
            "A class opts in to moving by providing a **move constructor**, which takes an rvalue reference and steals from it.\n\n```cpp\nBuffer(Buffer&& o) noexcept\n    : data(o.data), size(o.size) {\n  o.data = nullptr;  // leave source safe\n  o.size = 0;\n}\n```\n\nIt copies the pointer, then nulls the source so its destructor does not free the buffer twice.",
          question: {
            type: "mcq",
            prompt: "Why does the move constructor set `o.data = nullptr`?",
            options: ["So the old object's destructor does not free the stolen buffer", "To make the copy faster", "To free the memory immediately", "Because nullptr is required by the compiler"],
            answer: "So the old object's destructor does not free the stolen buffer",
            explanation: "Both objects would otherwise hold the same pointer and both free it. Nulling the source makes its destructor harmless.",
          },
        },
        {
          teach:
            "When you return a local object **by value**, just write `return x;`. The compiler either builds it directly in the caller (copy elision) or treats it as an rvalue and moves it. Writing `return std::move(x);` is usually worse: it can block the elision and force a move.\n\n```cpp\nstd::vector<int> make() {\n  std::vector<int> v(100);\n  return v;   // good\n}\n```",
          question: {
            type: "mcq",
            prompt: "What is the best way to return a local `std::vector` by value?",
            options: ["return v;", "return std::move(v);", "return &v;", "return v.copy();"],
            answer: "return v;",
            explanation: "Plain return lets the compiler elide or move. std::move can prevent elision, and &v would return a dangling pointer.",
          },
        },
        {
          teach:
            "Standard containers use moves when given rvalues. `push_back(std::move(s))` moves the string into the vector instead of copying it, and `std::unique_ptr` can only be transferred by moving:\n\n```cpp\nstd::string s = \"hello world\";\nstd::vector<std::string> v;\nv.push_back(std::move(s));  // s is now unspecified\n```",
          question: {
            type: "output",
            prompt: "What does this print? (A moved-from unique_ptr is null.)",
            code: "auto a = std::make_unique<int>(4);\nauto b = std::move(a);\nstd::cout << (a == nullptr) << *b;",
            options: ["14", "04", "1", "44"],
            answer: "14",
            explanation: "a is null after the move so the comparison prints 1, and b holds 4. 04 would mean a still owned the int.",
          },
        },
        {
          teach:
            "A **move assignment operator** is the same idea for `b = std::move(a);` when `b` already exists. It must first release what `b` currently holds, then take over `a`'s resources, then leave `a` safe:\n\n```cpp\nBuffer& operator=(Buffer&& o) noexcept {\n  if (this != &o) { delete[] data; data = o.data; size = o.size; o.data = nullptr; o.size = 0; }\n  return *this;\n}\n```",
          question: {
            type: "mcq",
            prompt: "Why does move assignment call `delete[] data` before taking `o.data`?",
            options: ["The object already owns a buffer that would otherwise leak", "To make o empty", "Because delete[] is required for noexcept", "To check for self-assignment"],
            answer: "The object already owns a buffer that would otherwise leak",
            explanation: "Unlike a constructor, the target already has a resource. The self-assignment check is the separate if condition.",
          },
        },
      ],
      [
        {
          teach:
            "Reading a moved-from object is a classic bug. The standard says it is valid but **unspecified**. A moved-from `std::string` or `vector` is in practice often empty, but code that depends on that is fragile. The safe rules: after `std::move(x)`, only destroy `x` or assign a new value to it. For `unique_ptr`, the standard does guarantee null.",
          question: {
            type: "mcq",
            prompt: "After `v2 = std::move(v1);` for two vectors, which use of `v1` is safe?",
            options: ["Assigning it a new value", "Reading v1[0]", "Assuming v1.size() is exactly what it was", "Assuming it holds the old elements"],
            answer: "Assigning it a new value",
            explanation: "Assignment makes no assumption about the old contents. Reading old elements or sizes depends on unspecified state.",
          },
        },
        {
          teach:
            "`std::vector` grows by allocating a bigger buffer and relocating its elements. To keep its guarantee if something throws, it only **moves** elements if their move constructor is marked `noexcept`; otherwise it **copies** them. So a type with a move constructor that is not `noexcept` can silently make vector growth slow. Mark your move operations `noexcept` when they cannot throw.",
          question: {
            type: "mcq",
            prompt: "Your type has a move constructor that is not `noexcept`. What may `vector` do when it grows?",
            options: ["Copy the elements instead of moving them", "Refuse to compile", "Skip the elements", "Move them anyway"],
            answer: "Copy the elements instead of moving them",
            explanation: "Without noexcept, vector prefers the safe copy. It still compiles and works, only slower, which is why it is easy to miss.",
          },
        },
        {
          teach:
            "`std::move` on a `const` object does not move. A move constructor takes `T&&`, which is a non-const rvalue reference, and a `const T&&` cannot bind to it. So the overload falls back to the **copy** constructor, silently.\n\n```cpp\nconst std::string s = \"big\";\nstd::string t = std::move(s);  // copies\n```",
          question: {
            type: "truefalse",
            prompt: "`std::move` on a const `std::string` still moves its buffer into the new string.",
            answer: "false",
            explanation: "A const object cannot be stolen from, so the copy constructor is chosen. std::move only cast it, it never forced a move.",
          },
        },
        {
          teach:
            "In a template, `T&&` with a deduced `T` is a **forwarding reference**: it binds to both lvalues and rvalues. To pass an argument on while keeping its original category, use `std::forward<T>(x)`. This is **perfect forwarding**, how `make_unique` hands your arguments to a constructor.\n\n```cpp\ntemplate <class T>\nvoid wrapper(T&& x) { target(std::forward<T>(x)); }\n```",
          question: {
            type: "mcq",
            prompt: "What does `std::forward<T>(x)` preserve?",
            options: ["Whether the argument was an lvalue or an rvalue", "The size of x", "The const-ness only", "The address of the temporary"],
            answer: "Whether the argument was an lvalue or an rvalue",
            explanation: "forward passes lvalues as lvalues and rvalues as rvalues. Using std::move there would wrongly steal from lvalue arguments.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-rule-of-five",
    levels: [
      [
        {
          teach:
            "Every class has six **special member functions**: the default constructor, the destructor, the copy constructor, the copy assignment operator, the move constructor and the move assignment operator. If you do not write them, the compiler **generates** them for you, and the generated versions copy or move each member one by one.",
          question: {
            type: "truefalse",
            prompt: "If you define none of the six special member functions, the compiler generates default versions.",
            answer: "true",
            explanation: "The compiler fills in defaults that work member by member, so the class is fully usable. Not defining them does not make a class unusable.",
          },
        },
        {
          teach:
            "The generated copy is **memberwise**: it copies each member as is. For a class holding a raw pointer, that copies the pointer, not what it points to.\n\n```cpp\nclass Buf {\n  int* data = new int[10];\n public:\n  ~Buf() { delete[] data; }\n};\n```\n\nCopying a `Buf` gives two objects sharing one array, and both destructors free it: a double free.",
          question: {
            type: "mcq",
            prompt: "Copying a `Buf` with the compiler-generated copy leads to which problem?",
            options: ["Both objects delete the same array", "The array is copied twice", "The copy is refused", "The destructor never runs"],
            answer: "Both objects delete the same array",
            explanation: "Only the pointer value is copied, so both destructors free one block. The array itself is not duplicated.",
          },
        },
        {
          teach:
            "The **Rule of Three** says: if a class needs a custom **destructor**, it almost certainly also needs a custom **copy constructor** and **copy assignment operator**. A destructor that frees a resource means the class owns it, so copies must either duplicate the resource or be forbidden. Writing just one of the three is the red flag.",
          question: {
            type: "mcq",
            prompt: "Your class has a destructor that frees a buffer. What does the Rule of Three suggest?",
            options: ["Also write the copy constructor and copy assignment", "Nothing, the default copy is fine", "Delete the destructor", "Make the buffer public"],
            answer: "Also write the copy constructor and copy assignment",
            explanation: "A freeing destructor means ownership, so the default pointer copy is dangerous. Leaving defaults is the trap.",
          },
        },
        {
          teach:
            "The **Rule of Zero** is the best outcome: write **none** of the six. Hold resources in members that already manage themselves, like `std::vector`, `std::string` and `std::unique_ptr`. The compiler-generated functions then do the right thing, because each member knows how to copy, move and destroy itself. Less code, fewer bugs.",
          question: {
            type: "mcq",
            prompt: "Which class most likely follows the Rule of Zero?",
            options: ["A class whose members are a std::vector and a std::string", "A class with a raw new[] pointer and a destructor", "A class with three hand-written copy functions", "A class with only a move constructor"],
            answer: "A class whose members are a std::vector and a std::string",
            explanation: "Self-managing members need no hand-written special functions. The raw pointer class needs custom ones.",
          },
        },
      ],
      [
        {
          teach:
            "The **Rule of Five** extends the Rule of Three with the two move operations. A class that manages a resource by hand writes all five: destructor, copy constructor, copy assignment, move constructor and move assignment.\n\n```cpp\n~Buf();\nBuf(const Buf&);\nBuf& operator=(const Buf&);\nBuf(Buf&&) noexcept;\nBuf& operator=(Buf&&) noexcept;\n```",
          question: {
            type: "fill",
            prompt: "How many special member functions does the Rule of Five list (without the default constructor)?",
            answer: "5|five",
            explanation: "Destructor, copy ctor, copy assignment, move ctor and move assignment make five. The default constructor is not part of the rule.",
          },
        },
        {
          teach:
            "You can ask the compiler for a default with `= default`, or forbid a function with `= delete`.\n\n```cpp\nstruct Conn {\n  Conn() = default;\n  Conn(const Conn&) = delete;\n  Conn(Conn&&) = default;\n};\n```\n\nHere `Conn` is **move-only**: it can be moved but any copy is a compile error. This is how `unique_ptr` behaves.",
          question: {
            type: "mcq",
            prompt: "What can you do with the `Conn` type above?",
            options: ["Move it but not copy it", "Copy it but not move it", "Neither copy nor move it", "Copy and move it freely"],
            answer: "Move it but not copy it",
            explanation: "The copy constructor is deleted and the move constructor is defaulted. That combination makes a move-only type.",
          },
        },
        {
          teach:
            "Declaring one special function changes what the compiler generates for the others. If you declare a **move constructor or move assignment**, the compiler does **not** generate the copy operations: they are implicitly deleted. So a class with only a hand-written move constructor is move-only unless you add the copies back with `= default`.",
          question: {
            type: "truefalse",
            prompt: "A class that declares only a move constructor still gets a compiler-generated copy constructor.",
            answer: "false",
            explanation: "Declaring a move operation causes the copy operations to be implicitly deleted. You must default them yourself if you want copying.",
          },
        },
        {
          teach:
            "Here is Rule of Zero in practice. This class owns text and a list, and needs nothing hand-written:\n\n```cpp\nstruct Person {\n  std::string name;\n  std::vector<int> scores;\n};\n```\n\nCopying a `Person` deep copies both members, moving it moves both, and destruction frees both. If you add a raw pointer to it, you take the work (and the risk) back on yourself.",
          question: {
            type: "mcq",
            prompt: "Copying a `Person` above does what to its `scores` vector?",
            options: ["Makes an independent copy of the elements", "Shares the same elements", "Leaves it empty", "Moves it out of the source"],
            answer: "Makes an independent copy of the elements",
            explanation: "vector's own copy constructor copies the elements, and the generated Person copy uses it. Sharing would only happen with a raw pointer.",
          },
        },
      ],
      [
        {
          teach:
            "A subtle trap: if you declare a **destructor** (even `= default`), the compiler stops generating the **move** operations, but it still generates the copy ones. Your class still compiles, and `std::move` on it silently **copies**. If you add a destructor for logging or for `virtual`, restate the moves with `= default` if you want them.",
          question: {
            type: "mcq",
            prompt: "You add a destructor to a class and then call `std::move` on an object. What happens?",
            options: ["It is copied, because no move operation was generated", "It is moved as before", "The program fails to compile", "The destructor runs twice"],
            answer: "It is copied, because no move operation was generated",
            explanation: "A declared destructor suppresses implicit moves, and the copy is used as a fallback. No error appears, only lost performance.",
          },
        },
        {
          teach:
            "A hand-written copy assignment must survive **self-assignment**, `a = a`. If it frees the old buffer first and then copies from the source, the source is the freed buffer.\n\n```cpp\nBuf& operator=(const Buf& o) {\n  if (this == &o) return *this;\n  /* now free old, copy o */\n  return *this;\n}\n```",
          question: {
            type: "mcq",
            prompt: "Why check `this == &o` in copy assignment?",
            options: ["Freeing our own buffer would destroy the data we are about to copy", "To make the copy faster", "To avoid calling the destructor", "It is required by the compiler"],
            answer: "Freeing our own buffer would destroy the data we are about to copy",
            explanation: "On self-assignment the old buffer and the source are the same, so releasing it first loses the data. The compiler does not require the check.",
          },
        },
        {
          teach:
            "Mark your move operations **`noexcept`** when they cannot throw. Standard containers such as `vector` only use your move during growth if it is `noexcept`, and otherwise copy. Moves normally just swap pointers, so they can almost always be `noexcept`. Missing it is a quiet performance bug, found by profiling rather than by the compiler.",
          question: {
            type: "mcq",
            prompt: "What is the benefit of marking a move constructor `noexcept`?",
            options: ["vector will use it instead of copying on growth", "The move becomes thread-safe", "The object is no longer destroyed", "The compiler skips the destructor"],
            answer: "vector will use it instead of copying on growth",
            explanation: "vector needs the no-throw guarantee to move safely. It has nothing to do with thread safety or destruction.",
          },
        },
        {
          teach:
            "A class meant to be a **base** class needs a **virtual destructor**, and also invites **slicing**: copying a `Derived` into a `Base` by value keeps only the `Base` part and loses the rest. Polymorphic bases often delete or protect their copy operations and are passed by pointer or reference.\n\n```cpp\nstruct Base { virtual ~Base() = default; };\nBase b = Derived{};  // sliced\n```",
          question: {
            type: "truefalse",
            prompt: "Assigning a `Derived` object to a `Base` variable by value keeps all of the Derived data.",
            answer: "false",
            explanation: "Only the Base subobject is copied, so the extra Derived members are lost. That is slicing.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-templates-concepts",
    levels: [
      [
        {
          teach:
            "Suppose you need a `max` function for ints, then for doubles, then for strings. Writing three copies is tedious. A **template** is a blueprint where the type is a placeholder:\n\n```cpp\ntemplate <typename T>\nT biggest(T a, T b) {\n  return a > b ? a : b;\n}\n```\n\n`T` stands for any type. You write the function once and use it with many types.",
          question: {
            type: "mcq",
            prompt: "What does `T` in `template <typename T>` represent?",
            options: ["A placeholder for a type chosen when the template is used", "A fixed type called T", "A runtime variable", "The return value"],
            answer: "A placeholder for a type chosen when the template is used",
            explanation: "T is filled in per use. It is not a real type named T and not a value that changes while running.",
          },
        },
        {
          teach:
            "Templates are resolved at **compile time**. When you call `biggest(1, 2)`, the compiler generates a real function with `T` replaced by `int`. Calling it with doubles generates a second function. This is **instantiation**. The result runs as fast as hand-written code, but each type adds more compiled code.",
          question: {
            type: "truefalse",
            prompt: "The compiler generates a separate real function for each type a function template is used with.",
            answer: "true",
            explanation: "Each type used triggers an instantiation at compile time. A single shared version serving all types is not how templates work.",
          },
        },
        {
          teach:
            "Classes can be templates too. `std::vector<int>` and `std::vector<std::string>` come from one class template `std::vector<T>`. The part in angle brackets is the **template argument**. You make your own:\n\n```cpp\ntemplate <typename T>\nstruct Box {\n  T value;\n};\nBox<int> b{5};\n```",
          question: {
            type: "mcq",
            prompt: "In `Box<int> b{5};` what is `value`'s type?",
            options: ["int", "T", "Box", "auto"],
            answer: "int",
            explanation: "T is replaced by the template argument int. T itself is only the placeholder inside the definition.",
          },
        },
        {
          teach:
            "For function templates, the compiler usually **deduces** `T` from the arguments, so you do not write it. With `biggest(1, 2)` it sees two ints and picks `T = int`. But `biggest(1, 2.5)` fails to compile: one argument says `T` is `int`, the other says `double`, and they conflict. You can fix it by being explicit: `biggest<double>(1, 2.5)`.",
          question: {
            type: "mcq",
            prompt: "What happens with `biggest(1, 2.5)` for `template <typename T> T biggest(T, T)`?",
            options: ["Compile error: T deduced as int and double", "It returns 2.5", "T becomes the larger type automatically", "It converts at runtime"],
            answer: "Compile error: T deduced as int and double",
            explanation: "Both parameters share one T, so conflicting argument types cannot deduce it. Writing biggest<double> would resolve it.",
          },
        },
      ],
      [
        {
          teach:
            "The compiler needs the full template **definition** to instantiate it, so templates are normally written entirely in **header files**, not split into a header and a `.cpp` like ordinary functions. If the definition is hidden in a `.cpp`, other files cannot instantiate it and you get linker errors about undefined references.",
          question: {
            type: "mcq",
            prompt: "Where should a function template's definition normally go?",
            options: ["In a header, visible to every file that uses it", "Only in a .cpp file", "In a separate library at runtime", "Anywhere, it makes no difference"],
            answer: "In a header, visible to every file that uses it",
            explanation: "The compiler instantiates in each file that uses it, so it needs the body. Hiding it in a .cpp causes link errors.",
          },
        },
        {
          teach:
            "Templates can take **values** too, called non-type parameters. They must be known at compile time. That is how `std::array` works:\n\n```cpp\ntemplate <typename T, int N>\nstruct Stack {\n  T items[N];\n  int count = 0;\n};\nStack<int, 8> s;   // room for 8 ints\n```\n\nThe size is part of the type, with no heap needed.",
          question: {
            type: "truefalse",
            prompt: "`Stack<int, 8>` and `Stack<int, 16>` are the same type.",
            answer: "false",
            explanation: "Each distinct set of template arguments, including values like N, produces its own type.",
          },
        },
        {
          teach:
            "A **concept** (C++20) states what a template type must be able to do, in the template header. The standard library has many, like `std::integral`.\n\n```cpp\ntemplate <std::integral T>\nT twice(T x) { return x * 2; }\n```\n\nNow `twice(4)` works, and `twice(2.5)` is rejected right at the call with a clear message that `double` does not satisfy `integral`.",
          question: {
            type: "mcq",
            prompt: "What happens when you call `twice(2.5)` above?",
            options: ["Compile error: double is not integral", "It returns 5.0", "It truncates to 2", "It runs and crashes"],
            answer: "Compile error: double is not integral",
            explanation: "The constraint rejects doubles before the body is compiled, so nothing runs. It does not convert.",
          },
        },
        {
          teach:
            "You can write your own constraint with a **`requires`** clause, listing the operations the type must support:\n\n```cpp\ntemplate <typename T>\nconcept Addable = requires(T a, T b) { a + b; };\n\ntemplate <Addable T>\nT sum(T a, T b) { return a + b; }\n```\n\nA type that has no `+` fails the `Addable` concept, and you are told why.",
          question: {
            type: "mcq",
            prompt: "What does the `Addable` concept above require of `T`?",
            options: ["That two values of T can be added with +", "That T is an int", "That T is a class", "That T has a function named sum"],
            answer: "That two values of T can be added with +",
            explanation: "The requires expression only checks that a + b is valid. It does not restrict T to a particular type.",
          },
        },
      ],
      [
        {
          teach:
            "Before concepts, a template used with the wrong type failed deep inside its body, producing pages of error text about code you did not write. A concept makes the contract explicit at the **interface**: the error names the unmet requirement at your call site. They also document intent, since the signature itself says what `T` must support.",
          question: {
            type: "mcq",
            prompt: "What is a main benefit of constraining a template with a concept?",
            options: ["Clearer errors at the call site", "Faster runtime speed", "Smaller executables always", "No need to include headers"],
            answer: "Clearer errors at the call site",
            explanation: "Concepts check requirements up front, so the message points at the misuse. They do not change generated code speed.",
          },
        },
        {
          teach:
            "Every distinct instantiation produces its own machine code. A template used with 20 different types can generate 20 copies of the function, called **code bloat**. It can increase binary size, which matters on microcontrollers with small flash. Check sizes with your map file or `size`, and keep large template bodies out of types with many arguments.",
          question: {
            type: "mcq",
            prompt: "Why can heavy template use matter on a small microcontroller?",
            options: ["Each instantiation adds its own code to flash", "Templates run slower at runtime", "Templates need the heap", "Templates disable interrupts"],
            answer: "Each instantiation adds its own code to flash",
            explanation: "Separate instantiations are separate code. Speed is usually fine, and templates need no heap.",
          },
        },
        {
          teach:
            "Without concepts, a template body is only fully checked when it is **instantiated**. A template that uses `a.size()` compiles in the header, and the error only appears the first time someone passes a type with no `size()`. Test templates with several types, including awkward ones, rather than assuming one successful use means it is correct.",
          question: {
            type: "truefalse",
            prompt: "If a template compiles with one type, it will compile with every type.",
            answer: "false",
            explanation: "The body is checked per instantiation, so a type missing a required operation fails when it is first used.",
          },
        },
        {
          teach:
            "When a plain function and a template could both match a call, the compiler prefers the **non-template** function if it matches equally well.\n\n```cpp\ntemplate <typename T> void log(T) { /* generic */ }\nvoid log(int) { /* special */ }\nlog(5);  // calls the int version\n```\n\nThis lets you give a hand-tuned version for one type next to the generic one.",
          question: {
            type: "mcq",
            prompt: "Which version does `log(5)` call in the code above?",
            options: ["The non-template log(int)", "The template with T = int", "Neither, it is ambiguous", "Both of them"],
            answer: "The non-template log(int)",
            explanation: "With an equally good match, the ordinary function wins over the template. It is not ambiguous.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-stl-internals",
    levels: [
      [
        {
          teach:
            "A `std::vector` is a **dynamic array**: its elements sit next to each other in one block of memory. It tracks two numbers: its **size** (how many elements it holds) and its **capacity** (how many fit before it must get a bigger block). Size is always at most capacity. Adjacent storage makes vectors fast to scan.",
          question: {
            type: "fill",
            prompt: "A vector has size 5 and capacity 8. How many more elements fit without reallocating?",
            answer: "3|three",
            explanation: "Capacity minus size is 3 free slots. Size counts elements in use and capacity counts the room allocated.",
          },
        },
        {
          teach:
            "When `push_back` is called and the vector is full, it allocates a **bigger block** (commonly about double, the exact factor depends on the library), moves the elements over, and frees the old block. Because growth is geometric, the average cost per `push_back` stays small: **amortized constant time**. But the one growing call is expensive.",
          question: {
            type: "mcq",
            prompt: "What happens on a `push_back` when size equals capacity?",
            options: ["It allocates a larger block and moves the elements", "It overwrites the first element", "It throws an error always", "It splits into two vectors"],
            answer: "It allocates a larger block and moves the elements",
            explanation: "The vector grows by reallocating. It never overwrites or splits.",
          },
        },
        {
          teach:
            "An **iterator** is an object that points at one element of a container and can step to the next, like a pointer. Every container provides `begin()` (the first element) and `end()` (one position **past** the last). Loops and algorithms use them:\n\n```cpp\nfor (auto it = v.begin(); it != v.end(); ++it)\n  std::cout << *it;\n```",
          question: {
            type: "mcq",
            prompt: "What does `v.end()` point to?",
            options: ["One position past the last element", "The last element", "The first element", "A random element"],
            answer: "One position past the last element",
            explanation: "end() is a marker after the final element, so you never dereference it. The last element is reached by stepping back from it.",
          },
        },
        {
          teach:
            "Two common key-value containers differ inside. `std::map` keeps keys **sorted** in a balanced tree, so lookups take time proportional to log n and iteration is in key order. `std::unordered_map` uses a **hash table**: lookup is constant time on average, but the order is arbitrary. Choose by whether you need ordering.",
          question: {
            type: "mcq",
            prompt: "You need to print entries sorted by key. Which container gives that directly?",
            options: ["std::map", "std::unordered_map", "Both equally", "Neither"],
            answer: "std::map",
            explanation: "map keeps keys ordered. unordered_map iterates in an unspecified order even though its lookup can be faster.",
          },
        },
      ],
      [
        {
          teach:
            "If you know roughly how many elements you will add, call `reserve(n)` first. It allocates capacity for `n` elements up front, so later `push_back`s do not reallocate or move anything. `reserve` changes the capacity but **not the size**: the vector still has zero elements.\n\n```cpp\nstd::vector<int> v;\nv.reserve(1000);\n```",
          question: {
            type: "output",
            prompt: "What does this print?",
            code: "std::vector<int> v;\nv.reserve(100);\nstd::cout << v.size();",
            options: ["0", "100", "1", "It depends"],
            answer: "0",
            explanation: "reserve only sets aside room. Size is the number of elements, and none were added. 100 would be the capacity.",
          },
        },
        {
          teach:
            "Know the costs. `map` operations take O(log n) and `unordered_map` operations are O(1) on average (worst case worse with many collisions). Both allocate a node per element. Vector indexing is O(1), and inserting in the middle is O(n) because later elements shift. Use `find` to look up without side effects.",
          question: {
            type: "mcq",
            prompt: "Inserting at the front of a vector of n elements costs roughly what?",
            options: ["O(n), every element shifts", "O(1)", "O(log n)", "O(n squared)"],
            answer: "O(n), every element shifts",
            explanation: "A contiguous array must slide all later elements over. O(1) is true for push_back at the end, on average.",
          },
        },
        {
          teach:
            "`operator[]` on a map **inserts** a default value if the key is missing:\n\n```cpp\nstd::map<std::string, int> m;\nint x = m[\"a\"];   // adds \"a\" with value 0\n```\n\nThat changes the map even when you only wanted to read. To check without inserting, use `m.find(key)` or `m.contains(key)` (C++20). To read a key you know exists in a const context, use `at`.",
          question: {
            type: "output",
            prompt: "What does this print?",
            code: "std::map<std::string, int> m;\nint x = m[\"a\"];\nstd::cout << m.size();",
            options: ["1", "0", "It throws", "It does not compile"],
            answer: "1",
            explanation: "The read inserted \"a\" with a default 0, so the map now has one entry. 0 is the tempting answer if you assume reads never modify.",
          },
        },
        {
          teach:
            "Containers get memory through an **allocator**, a template parameter that defaults to `std::allocator`, which uses the heap. You can swap it to control where memory comes from, such as a fixed buffer. The standard also offers `std::pmr` containers, which take a memory resource at runtime instead of changing the type.",
          question: {
            type: "mcq",
            prompt: "What does the default allocator of a standard container use?",
            options: ["The heap", "The stack", "A fixed static buffer", "Flash memory"],
            answer: "The heap",
            explanation: "std::allocator calls the global allocation functions, which use the heap. Custom allocators are how you change that.",
          },
        },
      ],
      [
        {
          teach:
            "**Iterator invalidation**: some operations make existing iterators, pointers and references into a container invalid. For a vector, any `push_back` that causes a reallocation moves every element, so all old iterators dangle. Using one is undefined behavior.\n\n```cpp\nauto it = v.begin();\nv.push_back(1);   // may reallocate\n*it;              // possibly invalid\n```",
          question: {
            type: "mcq",
            prompt: "Why may `*it` be invalid after `v.push_back(1)`?",
            options: ["The vector may have moved to a new block", "push_back clears the vector", "Iterators expire after one second", "push_back sorts the vector"],
            answer: "The vector may have moved to a new block",
            explanation: "If capacity was exceeded, elements were relocated and `it` still points at the old freed block.",
          },
        },
        {
          teach:
            "Erasing in a loop is a common bug. `erase` invalidates the iterator you pass, and it returns the iterator to the next element, which you must use:\n\n```cpp\nfor (auto it = v.begin(); it != v.end();) {\n  if (*it == 0) it = v.erase(it);\n  else ++it;\n}\n```\n\nPlain `v.erase(it); ++it;` is undefined behavior.",
          question: {
            type: "mcq",
            prompt: "What must you do with the result of `v.erase(it)` inside a loop?",
            options: ["Assign it back to it", "Ignore it", "Delete it", "Compare it to begin()"],
            answer: "Assign it back to it",
            explanation: "The old iterator is invalid after erase. The returned iterator is the valid next position.",
          },
        },
        {
          teach:
            "Big-O is not the whole story. A `vector` stores elements contiguously, which the CPU cache loves, while `map` and `unordered_map` allocate separate nodes scattered in memory. For small or medium collections, a **sorted vector** or a plain linear search can beat a map despite worse theory. Measure before assuming the fancy container is faster.",
          question: {
            type: "truefalse",
            prompt: "A container with better Big-O is always faster in practice for small data sizes.",
            answer: "false",
            explanation: "Cache locality and allocation cost dominate at small sizes, so contiguous vectors often win. Real measurements decide.",
          },
        },
        {
          teach:
            "For embedded or real-time code, you can keep a standard container off the general heap with a **pmr** resource backed by your own buffer:\n\n```cpp\nchar buf[1024];\nstd::pmr::monotonic_buffer_resource pool(buf, sizeof buf);\nstd::pmr::vector<int> v(&pool);\n```\n\nThe vector now draws memory from `buf`. A monotonic resource never frees individual blocks, only all at once.",
          question: {
            type: "mcq",
            prompt: "Where does `v` in the code above get its memory?",
            options: ["From the buf array via the pool", "From the general heap", "From flash", "From the stack frame of main only"],
            answer: "From the buf array via the pool",
            explanation: "The vector uses the memory resource it was given. It only falls to the default resource if the buffer runs out and an upstream is used.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-compile-time",
    levels: [
      [
        {
          teach:
            "Most code runs when the program runs. But some answers are already known when you **compile**, like the size of an array or `60 * 60 * 24`. A **`constexpr`** variable is one the compiler must compute at compile time and store as a constant:\n\n```cpp\nconstexpr int seconds_per_day = 60 * 60 * 24;\n```\n\nThe work happens once, in the compiler, not on the device.",
          question: {
            type: "truefalse",
            prompt: "The value of a `constexpr` variable is computed by the compiler before the program runs.",
            answer: "true",
            explanation: "constexpr requires compile-time evaluation, so reading it later costs nothing. It is not recomputed on each read.",
          },
        },
        {
          teach:
            "A function marked `constexpr` **may** run at compile time if all its arguments are constants.\n\n```cpp\nconstexpr int square(int x) { return x * x; }\nconstexpr int nine = square(3);\nint arr[square(4)];   // array of 16\n```\n\nBecause `square(4)` is a compile-time constant, it can even be used as an array size.",
          question: {
            type: "mcq",
            prompt: "How many elements does `int arr[square(4)];` have?",
            options: ["16", "4", "8", "It does not compile"],
            answer: "16",
            explanation: "square(4) is 16 and is a constant expression, so it is a valid array size.",
          },
        },
        {
          teach:
            "Why compute at compile time? It costs **no runtime**, it can be placed straight into read-only memory, and mistakes are caught before the program ever runs. `static_assert` checks a condition at compile time and stops the build if it fails:\n\n```cpp\nstatic_assert(sizeof(int) >= 4, \"int too small\");\n```",
          question: {
            type: "mcq",
            prompt: "When does a failing `static_assert` report its error?",
            options: ["During compilation", "When the line is reached while running", "At program exit", "Only in debug builds"],
            answer: "During compilation",
            explanation: "static_assert is checked by the compiler, so a bad assumption stops the build instead of failing in the field.",
          },
        },
        {
          teach:
            "**Type traits**, from `<type_traits>`, ask questions about **types** at compile time. They produce constants such as `std::is_integral_v<T>`, true if `T` is an integer type.\n\n```cpp\nstatic_assert(std::is_integral_v<int>);\nstatic_assert(!std::is_integral_v<double>);\n```\n\nTemplates use them to behave differently for different types.",
          question: {
            type: "mcq",
            prompt: "What does `std::is_integral_v<double>` evaluate to?",
            options: ["false", "true", "0.0", "It does not compile"],
            answer: "false",
            explanation: "double is a floating point type, not an integer type, so the trait is false.",
          },
        },
      ],
      [
        {
          teach:
            "A real use: build a lookup table at compile time so it costs nothing at startup and lives in read-only memory.\n\n```cpp\nconstexpr std::array<int, 4> make() {\n  std::array<int, 4> a{};\n  for (int i = 0; i < 4; ++i) a[i] = i * i;\n  return a;\n}\nconstexpr auto table = make();\n```",
          question: {
            type: "mcq",
            prompt: "What is `table[3]` in the code above?",
            options: ["9", "3", "6", "12"],
            answer: "9",
            explanation: "Each entry is i squared, so index 3 holds 9. 6 would be i times 2.",
          },
        },
        {
          teach:
            "C++20 adds **`consteval`**: a function that **must** run at compile time. Calling it with a runtime value is a compile error, so you can guarantee zero runtime cost.\n\n```cpp\nconsteval int twice(int x) { return x * 2; }\nconstexpr int a = twice(21);  // ok\nint n = read();\n// twice(n);  // error: n is not constant\n```",
          question: {
            type: "mcq",
            prompt: "What happens if you call a `consteval` function with a runtime value?",
            options: ["Compile error", "It runs at runtime", "It returns 0", "It becomes constexpr"],
            answer: "Compile error",
            explanation: "consteval insists on compile-time evaluation. A constexpr function is the one that can fall back to runtime.",
          },
        },
        {
          teach:
            "**`if constexpr`** (C++17) picks a branch at compile time inside a template. The branch not taken is discarded, so it need not even compile for that type.\n\n```cpp\ntemplate <typename T>\nvoid show(T x) {\n  if constexpr (std::is_integral_v<T>) std::cout << \"int \" << x;\n  else std::cout << \"other\";\n}\n```",
          question: {
            type: "output",
            prompt: "What does `show(2.5)` print for the template above?",
            code: "show(2.5);",
            options: ["other", "int 2", "int 2.5", "It does not compile"],
            answer: "other",
            explanation: "double is not integral, so the else branch is kept. The integral branch is discarded at compile time.",
          },
        },
        {
          teach:
            "The standard type traits also **transform** types. `std::remove_reference_t<T>` strips a reference, `std::remove_const_t<T>` strips const, and `std::is_same_v<A, B>` asks if two types are identical. The `_t` and `_v` suffixes give you the resulting type or value directly.\n\n```cpp\nstatic_assert(std::is_same_v<std::remove_reference_t<int&>, int>);\n```",
          question: {
            type: "mcq",
            prompt: "What type is `std::remove_reference_t<int&>`?",
            options: ["int", "int&", "int*", "const int"],
            answer: "int",
            explanation: "The trait removes the reference, leaving int. The result is a type, which is why the assert can compare it.",
          },
        },
      ],
      [
        {
          teach:
            "A `constexpr` function is only **allowed** to run at compile time, not forced. Called with a runtime value, it runs at runtime like a normal function. If you must guarantee compile-time use, put the result in a `constexpr` variable or make the function `consteval`. Do not assume the compiler folded it just because of the keyword.",
          question: {
            type: "truefalse",
            prompt: "A `constexpr` function called with a value only known at runtime is a compile error.",
            answer: "false",
            explanation: "It simply runs at runtime. Only consteval, or initializing a constexpr variable, forces compile-time evaluation.",
          },
        },
        {
          teach:
            "Compile-time code has a cost: **build time**. Heavy template and constexpr computation can make compilation slow and can produce very long error messages. Reach for it when it removes runtime work or catches real bugs, not for everything. Readable runtime code that is fast enough is often the better choice.",
          question: {
            type: "mcq",
            prompt: "What is a real downside of overusing compile-time computation?",
            options: ["Longer builds and harder error messages", "Slower program execution", "Larger heap usage", "Loss of type safety"],
            answer: "Longer builds and harder error messages",
            explanation: "The cost moves to the compiler. The program itself usually runs faster, not slower.",
          },
        },
        {
          teach:
            "Inside `if constexpr`, the discarded branch is only skipped in a **template** whose condition depends on the template parameter. In a normal non-template function, the discarded statement must still be valid code. So `if constexpr` is a template tool, unlike a plain `if` which compiles both branches for every type.",
          question: {
            type: "mcq",
            prompt: "Why use `if constexpr` instead of `if` in a template?",
            options: ["The unused branch does not have to compile for that type", "It makes the branch run faster", "It checks the value at runtime", "It avoids using traits"],
            answer: "The unused branch does not have to compile for that type",
            explanation: "A plain if compiles both branches, so a call valid for only one type would fail. if constexpr discards the other.",
          },
        },
        {
          teach:
            "Compile-time evaluation is strict: code that would be **undefined behavior** at runtime, like division by zero, reading out of bounds, or signed overflow, is not allowed in a constant expression. Instead of silently misbehaving, the compiler reports an error. That makes `constexpr` a useful way to test logic for UB before it ships.",
          question: {
            type: "mcq",
            prompt: "What happens if a `constexpr` variable's initializer divides by zero?",
            options: ["The compiler reports an error", "It becomes 0", "It becomes infinity", "It is undefined at runtime only"],
            answer: "The compiler reports an error",
            explanation: "Constant evaluation cannot contain UB, so the initializer is rejected. It does not quietly produce a value.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-alignment-padding",
    levels: [
      [
        {
          teach:
            "Every type takes up some number of **bytes**, and `sizeof(T)` tells you how many. A `char` is always 1 byte. An `int` is commonly 4 bytes, but the exact size depends on the platform, so check with `sizeof` instead of assuming. A struct is stored as its members laid out one after another in memory.",
          question: {
            type: "mcq",
            prompt: "What does `sizeof(int)` give you?",
            options: ["The number of bytes an int takes on this platform", "The largest value an int can hold", "The number of bits in a char", "The address of an int"],
            answer: "The number of bytes an int takes on this platform",
            explanation: "sizeof reports bytes for the current compiler and target. It says nothing about the value range or addresses.",
          },
        },
        {
          teach:
            "CPUs read memory most efficiently when a value sits at an address that is a **multiple of its size**. This is **alignment**. A 4-byte `int` is usually aligned to 4, so it should start at address 0, 4, 8, and so on. `alignof(T)` tells you a type's alignment requirement. Misaligned access can be slower, and on some processors it causes a fault.",
          question: {
            type: "mcq",
            prompt: "A typical 4-byte `int` is aligned to 4. Which address is valid for it?",
            options: ["Address 8", "Address 6", "Address 10", "Address 13"],
            answer: "Address 8",
            explanation: "Only multiples of 4 are aligned for a 4-byte alignment, and 8 is one. 6, 10 and 13 are not.",
          },
        },
        {
          teach:
            "To keep each member aligned, the compiler inserts unused gap bytes called **padding**.\n\n```cpp\nstruct A {\n  char c;   // 1 byte\n  int  n;   // 4 bytes, wants alignment 4\n};\n```\n\nThree padding bytes sit between `c` and `n`, so on a typical platform `sizeof(A)` is 8, not 5.",
          question: {
            type: "fill",
            prompt: "On a typical platform, what is `sizeof(A)` for the struct above?",
            answer: "8|8 bytes",
            explanation: "1 byte for c, 3 bytes padding so n lands on a multiple of 4, then 4 bytes for n. The naive sum of 5 ignores padding.",
          },
        },
        {
          teach:
            "A struct's own alignment equals the **largest alignment among its members**, and its size is rounded up to a multiple of that, so arrays of the struct keep every element aligned. That is why a struct can have **trailing padding** at the end too, not only gaps between members.",
          question: {
            type: "truefalse",
            prompt: "A struct's size can include padding bytes at the very end.",
            answer: "true",
            explanation: "The size is rounded up to a multiple of the struct's alignment so array elements stay aligned. Padding is not only between members.",
          },
        },
      ],
      [
        {
          teach:
            "Member order changes how much padding you get. Putting larger members first usually removes gaps.\n\n```cpp\nstruct Bad  { char a; int b; char c; };  // 12\nstruct Good { int b; char a; char c; };  //  8\n```\n\nOn a typical platform with 4-byte ints, `Bad` is 12 bytes and `Good` is 8. Same data, 4 bytes saved per object.",
          question: {
            type: "mcq",
            prompt: "Which member order usually gives the smallest struct?",
            options: ["Largest alignment first, smallest last", "Smallest first, largest last", "Alphabetical order", "Order does not matter"],
            answer: "Largest alignment first, smallest last",
            explanation: "Big members first avoid gaps before them, and the small ones pack together at the end. Order clearly matters, as the 12 versus 8 shows.",
          },
        },
        {
          teach:
            "You can ask for stricter alignment with `alignas`, for example for a buffer used by DMA hardware that needs 4 or 32 byte alignment. And you can make the compiler verify your layout assumptions with `static_assert`:\n\n```cpp\nalignas(32) uint8_t dma_buf[256];\nstatic_assert(sizeof(Packet) == 8);\n```",
          question: {
            type: "mcq",
            prompt: "What does `alignas(32)` on a buffer do?",
            options: ["Places the buffer at an address that is a multiple of 32", "Makes the buffer 32 bytes long", "Aligns the buffer to the stack", "Marks it read-only"],
            answer: "Places the buffer at an address that is a multiple of 32",
            explanation: "alignas sets the starting address requirement, not the size. The 256 in the example is the size.",
          },
        },
        {
          teach:
            "Some compilers can remove padding entirely: GCC and Clang use `__attribute__((packed))`, and MSVC uses `#pragma pack`. These are **compiler specific**, not standard C++. A packed struct is smaller and matches exact byte layouts, but its members may be **misaligned**, which can be slower or unsafe on some CPUs.",
          question: {
            type: "truefalse",
            prompt: "`__attribute__((packed))` is part of standard C++ and works the same on every compiler.",
            answer: "false",
            explanation: "It is a compiler extension (GCC and Clang), with different spellings elsewhere. Packing also risks misaligned members.",
          },
        },
        {
          teach:
            "To check where a member really sits, use `offsetof(Type, member)` from `<cstddef>`, which gives its byte offset from the start of the struct. Combined with `static_assert`, you can lock a layout in place:\n\n```cpp\nstatic_assert(offsetof(Header, length) == 4);\n```\n\nIf someone reorders fields later, the build fails instead of the protocol breaking.",
          question: {
            type: "mcq",
            prompt: "What does `offsetof(Header, length)` return?",
            options: ["The byte distance from the struct start to length", "The size of length", "The alignment of length", "The address of length at runtime"],
            answer: "The byte distance from the struct start to length",
            explanation: "It is a byte offset within the type, not a size or a runtime address.",
          },
        },
      ],
      [
        {
          teach:
            "Misaligned access is not just slow. On some processors it traps. For instance, some small ARM Cortex-M cores fault on unaligned multi-byte loads, while others allow them with a speed cost. Whether it works depends on the CPU, so code that runs on a PC may fault on the target. Read data into properly aligned variables when unsure.",
          question: {
            type: "mcq",
            prompt: "Why can code with a misaligned read work on a laptop but fail on an MCU?",
            options: ["Some CPUs fault on unaligned access and others tolerate it", "MCUs have no memory", "Laptops ignore the compiler", "Misaligned reads are always legal in C++"],
            answer: "Some CPUs fault on unaligned access and others tolerate it",
            explanation: "Hardware support differs by architecture. It is not guaranteed legal by the language either.",
          },
        },
        {
          teach:
            "Packed structs have a trap: taking a **pointer or reference to a member** can give you a misaligned pointer, but the type of the pointer promises normal alignment. Using it can fault or be undefined behavior. The safer way to read a packed field is to `memcpy` it into a normal local variable, or access it directly by name so the compiler handles it.",
          question: {
            type: "mcq",
            prompt: "What is the safe way to read a member of a packed struct?",
            options: ["Copy it with memcpy into a normal variable", "Store its address in an int*", "Cast the struct to a bigger type", "Use a reference parameter"],
            answer: "Copy it with memcpy into a normal variable",
            explanation: "memcpy has no alignment requirement. A pointer or reference promises alignment the member may not have.",
          },
        },
        {
          teach:
            "Many CPUs move memory in **cache lines**, commonly 64 bytes. Data used together should sit in the same line. And if two threads write to **different variables** that share one line, they fight over it: **false sharing**, which slows both. Padding or `alignas(64)` can put each hot variable on its own line, at the cost of more memory.",
          question: {
            type: "mcq",
            prompt: "Two threads each update their own counter, but both counters share a cache line. What is likely?",
            options: ["Both slow down from false sharing", "A compile error", "The counters merge", "Nothing at all, it is free"],
            answer: "Both slow down from false sharing",
            explanation: "Each write forces the other core to reload the line even though the variables are different. The values stay correct, only slower.",
          },
        },
        {
          teach:
            "Do not send a struct over a wire or save it to a file by copying its raw bytes. Padding, member order, and **endianness** (byte order within a number) can differ between compilers and machines. The reliable way is to write each field explicitly into a byte buffer in a defined order, or to use a fixed layout you verify with `static_assert`.",
          question: {
            type: "truefalse",
            prompt: "Copying a struct's raw bytes is a portable way to send it between different machines.",
            answer: "false",
            explanation: "Padding and byte order can differ, so the receiver may read the fields wrongly. Serializing field by field avoids this.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-undefined-behavior",
    levels: [
      [
        {
          teach:
            "Most mistakes in a program have a defined outcome, like an error message. **Undefined behavior** (UB) is different: the C++ standard places **no requirements at all** on what happens. The program may crash, give wrong answers, seem fine, or behave differently after an unrelated change. The compiler is allowed to assume you never trigger it.",
          question: {
            type: "mcq",
            prompt: "What does \"undefined behavior\" mean in C++?",
            options: ["The standard puts no requirements on what happens", "The program always crashes", "The compiler prints a warning", "The result is always zero"],
            answer: "The standard puts no requirements on what happens",
            explanation: "Anything can happen, including appearing to work. It is not guaranteed to crash.",
          },
        },
        {
          teach:
            "Common ways to trigger UB: reading or writing **outside an array**, dereferencing a **null pointer**, using memory after it was freed (**use after free**), and reading an **uninitialized** variable. These are easy to write and often look harmless in testing.\n\n```cpp\nint a[3] = {1, 2, 3};\nint x = a[5];   // out of bounds: UB\n```",
          question: {
            type: "mcq",
            prompt: "Which of these is undefined behavior?",
            options: ["Reading a[5] from an array of 3 ints", "Reading a[2] from an array of 3 ints", "Reading a[0] from an array of 3 ints", "Declaring an array of 3 ints"],
            answer: "Reading a[5] from an array of 3 ints",
            explanation: "Valid indexes are 0 to 2. Index 5 is past the end, so the read is UB.",
          },
        },
        {
          teach:
            "Integer overflow rules differ. **Unsigned** arithmetic wraps around by definition: `0u - 1` becomes the largest unsigned value. **Signed** overflow, like `INT_MAX + 1`, is **undefined behavior**. The compiler may assume it never happens, so you cannot rely on it wrapping.",
          question: {
            type: "mcq",
            prompt: "Adding 1 to the largest `int` value is what?",
            options: ["Undefined behavior", "Guaranteed to wrap to the smallest int", "Guaranteed to saturate", "A compile error"],
            answer: "Undefined behavior",
            explanation: "Signed overflow is UB. Wrapping is guaranteed only for unsigned types.",
          },
        },
        {
          teach:
            "The hardest part of UB is that it can **appear to work**. A program with an out-of-bounds write may pass every test today and fail after a compiler upgrade, a different optimization level, or an unrelated edit. \"It works on my machine\" is not evidence that UB is absent. You need tools to find it, which Level 2 covers.",
          question: {
            type: "truefalse",
            prompt: "If a program runs correctly in testing, it contains no undefined behavior.",
            answer: "false",
            explanation: "UB can look fine until the compiler, flags or memory layout change. Passing tests does not prove its absence.",
          },
        },
      ],
      [
        {
          teach:
            "Reading an **uninitialized** local variable is UB, and a common one.\n\n```cpp\nint total;          // no value\ntotal += 5;         // UB: reads garbage\n```\n\nThe fix is cheap: always give variables a value, `int total = 0;`. Globals and statics are zero-initialized, but locals are not.",
          question: {
            type: "mcq",
            prompt: "What is the simplest fix for the code above?",
            options: ["Write int total = 0;", "Mark total volatile", "Use a bigger type", "Add a cast"],
            answer: "Write int total = 0;",
            explanation: "Initializing removes the read of an indeterminate value. volatile or a bigger type does not change that.",
          },
        },
        {
          teach:
            "Let the compiler help. Turn on warnings, such as `-Wall -Wextra` with GCC or Clang, and treat them seriously. They catch many cases, such as uninitialized variables and returning pointers to locals. For container access, `v.at(i)` checks the index and throws on bad input, while `v[i]` does not check at all.",
          question: {
            type: "mcq",
            prompt: "Which access checks the index and reports an error if it is out of range?",
            options: ["v.at(i)", "v[i]", "*(v.data() + i)", "All of them"],
            answer: "v.at(i)",
            explanation: "at() validates and throws std::out_of_range. operator[] trusts you, so a bad index is UB.",
          },
        },
        {
          teach:
            "**Sanitizers** instrument your program to catch UB while it runs. With GCC or Clang on Linux or macOS:\n\n```\n-fsanitize=address      # bad memory access, use after free\n-fsanitize=undefined    # overflow, bad shifts, null use\n```\n\nBuild your tests with them and run. A violation prints exactly where it happened.",
          question: {
            type: "mcq",
            prompt: "Which flag helps catch signed overflow and similar problems at runtime?",
            options: ["-fsanitize=undefined", "-fsanitize=address only", "-O3", "-Wno-all"],
            answer: "-fsanitize=undefined",
            explanation: "UBSan, enabled by undefined, targets those operations. Address mode is for memory errors, and -O3 only optimizes.",
          },
        },
        {
          teach:
            "A sanitizer only reports problems on code paths that actually **run**. If no test reaches the buggy line, nothing is reported. So pair sanitizers with good tests, and run them in your continuous integration, not once by hand. They also slow the program and use more memory, so they are for test builds, not shipping.",
          question: {
            type: "truefalse",
            prompt: "A clean sanitizer run proves the whole program has no undefined behavior.",
            answer: "false",
            explanation: "Only the executed paths are checked. Unexecuted code can still hide UB.",
          },
        },
      ],
      [
        {
          teach:
            "Compilers **assume UB never happens** and optimize on that. Take `if (x + 1 < x)` meant as an overflow check for a signed `x`. Since signed overflow is UB, the compiler may conclude the condition is always false and **remove the check entirely**. The code that looked defensive silently disappears at `-O2`. Check before the operation instead, for example `if (x == INT_MAX)`.",
          question: {
            type: "mcq",
            prompt: "Why might the compiler delete `if (x + 1 < x)` for a signed int?",
            options: ["Overflow is UB, so it assumes the condition is never true", "The comparison is invalid syntax", "x + 1 always equals x", "Signed ints cannot be compared"],
            answer: "Overflow is UB, so it assumes the condition is never true",
            explanation: "The optimizer reasons that valid programs never overflow. Your check relied on the overflow it assumes away.",
          },
        },
        {
          teach:
            "**Strict aliasing**: accessing an object through a pointer of an unrelated type is UB. Casting a `float*` to an `int*` to read its bits is a common violation. The correct ways are `std::memcpy` into an `int`, or C++20's `std::bit_cast`. Compilers turn these into the same single instruction, so there is no cost.",
          question: {
            type: "mcq",
            prompt: "What is a correct way to read a float's bit pattern as an integer?",
            options: ["std::memcpy into an int, or std::bit_cast", "Cast the float* to int* and dereference", "Use a reference_cast", "Add a volatile qualifier"],
            answer: "std::memcpy into an int, or std::bit_cast",
            explanation: "These copy the bytes with defined behavior. The pointer cast breaks the aliasing rules.",
          },
        },
        {
          teach:
            "Lifetime bugs are UB too: a **dangling** pointer, reference, or iterator that outlives its object, such as a vector iterator kept across a `push_back`, or a pointer to a destroyed local. They often work by luck because the old memory still holds the old value. Tools like AddressSanitizer catch use-after-free and use-after-return in tests.",
          question: {
            type: "mcq",
            prompt: "Which tool is best suited to catch use after free in a test run?",
            options: ["AddressSanitizer", "A code formatter", "Compiler optimization", "Static_assert"],
            answer: "AddressSanitizer",
            explanation: "ASan tracks freed memory and reports reads of it. A formatter or optimizer does not detect runtime memory errors.",
          },
        },
        {
          teach:
            "When you find a UB bug, fix the cause, do not just change the symptom. Adding a print statement or switching the optimization level can make the problem vanish while the bug stays. Make a small reproducible test, run it under the sanitizers, and fix the root cause. Remember that a crash far from the real mistake is typical of UB.",
          question: {
            type: "truefalse",
            prompt: "If a bug disappears when you lower the optimization level, the bug is fixed.",
            answer: "false",
            explanation: "That strongly suggests UB or a timing problem that is merely hidden. The root cause is still there.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-thread-safety",
    levels: [
      [
        {
          teach:
            "A **thread** is an independent path of execution inside a program. Several threads can run at once, and they all share the same memory. Sharing is powerful, since they can work on the same data, but it is the source of the bugs in this topic. Two threads can touch the same variable at nearly the same moment.",
          question: {
            type: "mcq",
            prompt: "What do the threads of one program share?",
            options: ["The same memory", "Separate private memories only", "Nothing", "Only the CPU registers"],
            answer: "The same memory",
            explanation: "Threads in one process see the same variables, which is what makes unsynchronized access dangerous.",
          },
        },
        {
          teach:
            "A **data race** happens when two threads access the **same variable** at the same time, **at least one writes**, and nothing coordinates them. In C++ a data race is **undefined behavior**, not just a wrong number. Two threads only reading is fine. The danger needs a write.",
          question: {
            type: "mcq",
            prompt: "Which situation is a data race?",
            options: ["Two threads write the same plain int with no synchronization", "Two threads only read the same int", "Two threads use different variables", "One thread uses a variable alone"],
            answer: "Two threads write the same plain int with no synchronization",
            explanation: "Concurrent unsynchronized access with a write is a race. Pure reads, separate variables, or a single thread are fine.",
          },
        },
        {
          teach:
            "Even `counter++` is not one step. It reads the value, adds one, then writes it back: a **read-modify-write**. If two threads interleave, both read 5, both write 6, and one increment is lost. The result depends on timing, so it differs from run to run, which makes these bugs hard to reproduce.",
          question: {
            type: "output",
            prompt: "Two threads each run `counter++` 1000 times on a shared plain int starting at 0. What can the final value be?",
            code: "int counter = 0;\n// thread A: 1000 times counter++\n// thread B: 1000 times counter++",
            options: ["Less than 2000, or anything, since it is a race", "Always exactly 2000", "Always exactly 1000", "Always 0"],
            answer: "Less than 2000, or anything, since it is a race",
            explanation: "Lost updates make the total unpredictable, and the race is UB. A guaranteed 2000 would need synchronization.",
          },
        },
        {
          teach:
            "A **mutex** (mutual exclusion lock) fixes this. Only one thread can hold it at a time. Code between `lock()` and `unlock()` is a **critical section**: other threads that call `lock()` wait until it is released. Protecting every access to shared data with the same mutex removes the race.",
          question: {
            type: "mcq",
            prompt: "While thread A holds a mutex, what happens when thread B calls `lock()` on it?",
            options: ["B waits until A unlocks", "B skips the lock and continues", "B crashes", "A is forced to unlock"],
            answer: "B waits until A unlocks",
            explanation: "A mutex lets only one holder in. The other thread blocks until the mutex is free.",
          },
        },
      ],
      [
        {
          teach:
            "Do not call `lock()` and `unlock()` by hand, because an early return or exception skips `unlock()`. Use the RAII wrapper `std::lock_guard`:\n\n```cpp\nstd::mutex m;\nint counter = 0;\nvoid inc() {\n  std::lock_guard<std::mutex> g(m);\n  ++counter;\n}   // unlocked here, always\n```",
          question: {
            type: "mcq",
            prompt: "When does the `lock_guard` above release the mutex?",
            options: ["When it goes out of scope", "After you call g.unlock()", "At program exit", "Never"],
            answer: "When it goes out of scope",
            explanation: "Its destructor unlocks, even on early return or exception. A manual unlock is what the guard replaces.",
          },
        },
        {
          teach:
            "To start a thread, give `std::thread` a function. You must **join** it, which waits for it to finish, before the `thread` object is destroyed, or the program terminates.\n\n```cpp\nstd::thread t(inc);\nt.join();\n```\n\nIn C++20, `std::jthread` joins automatically on destruction.",
          question: {
            type: "truefalse",
            prompt: "A joinable `std::thread` that is destroyed without `join()` or `detach()` makes the program call `std::terminate`.",
            answer: "true",
            explanation: "std::thread requires you to decide what happens to it. Only std::jthread (C++20) joins automatically.",
          },
        },
        {
          teach:
            "A **condition variable** lets a thread sleep until another thread signals that something changed, instead of polling in a loop. The waiter holds a `std::unique_lock`, and `wait` takes a **predicate** that must be true to proceed.\n\n```cpp\nstd::unique_lock<std::mutex> lk(m);\ncv.wait(lk, [] { return ready; });\n```\n\nThe other thread sets `ready` under the lock and calls `cv.notify_one()`.",
          question: {
            type: "mcq",
            prompt: "What does `cv.wait(lk, pred)` do while `pred` is false?",
            options: ["Unlocks the mutex and sleeps until notified", "Spins the CPU in a loop holding the lock", "Returns immediately", "Destroys the mutex"],
            answer: "Unlocks the mutex and sleeps until notified",
            explanation: "wait releases the lock while sleeping so others can make progress, then re-locks on wake. It does not busy loop with the lock held.",
          },
        },
        {
          teach:
            "When code needs **two mutexes**, lock them together with `std::scoped_lock` (C++17), which acquires all of them without deadlocking:\n\n```cpp\nstd::scoped_lock both(m1, m2);\n```\n\nLocking `m1` then `m2` in one thread and `m2` then `m1` in another can deadlock. scoped_lock avoids that by locking them in a safe way.",
          question: {
            type: "mcq",
            prompt: "Which tool locks two mutexes at once without a deadlock risk from lock order?",
            options: ["std::scoped_lock", "Two separate lock_guards in opposite order", "std::thread", "volatile"],
            answer: "std::scoped_lock",
            explanation: "It uses a deadlock-avoidance algorithm for multiple mutexes. Locking separately in opposite orders is the classic deadlock.",
          },
        },
      ],
      [
        {
          teach:
            "A waiting thread can sometimes wake up even though nobody signaled, a **spurious wakeup**. This is why you should always wait with a **predicate**, as in `cv.wait(lk, [] { return ready; })`, which re-checks the condition after every wake and goes back to sleep if it is still false. Waiting without a condition to re-check is a bug.",
          question: {
            type: "truefalse",
            prompt: "A thread waiting on a condition variable can wake up even when the condition is not true.",
            answer: "true",
            explanation: "Spurious wakeups are allowed, which is why you wait with a predicate that is re-checked after every wake.",
          },
        },
        {
          teach:
            "**Deadlock** is two threads each holding a lock the other needs, both waiting forever. The classic cause is inconsistent lock **order**: thread A locks `m1` then `m2`, thread B locks `m2` then `m1`. The prevention rule is a global order, always acquire locks in the same sequence, or take them together with `scoped_lock`.",
          question: {
            type: "mcq",
            prompt: "Thread A locks m1 then m2. Thread B locks m2 then m1. What can happen?",
            options: ["Deadlock, each waits for the other's lock", "Nothing, mutexes cannot conflict", "A compile error", "Thread B finishes first always"],
            answer: "Deadlock, each waits for the other's lock",
            explanation: "If each grabs its first lock before the other's second, neither can proceed. A fixed order removes it.",
          },
        },
        {
          teach:
            "Keep critical sections **short** and do not call unknown code while holding a lock. Calling a user callback, doing I/O, or sleeping with a mutex held blocks every other thread that needs it and can create hidden deadlocks if the callback takes another lock. Copy the data you need under the lock, release it, then do the slow work.",
          question: {
            type: "mcq",
            prompt: "What is the better pattern for a slow operation on shared data?",
            options: ["Copy under the lock, release, then do the slow work", "Hold the lock for the whole slow operation", "Skip the lock entirely", "Use a second lock inside the first"],
            answer: "Copy under the lock, release, then do the slow work",
            explanation: "That keeps the lock held only briefly. Holding it for the slow part blocks everyone else.",
          },
        },
        {
          teach:
            "Finding races by reading is hard, so use **ThreadSanitizer**. With GCC or Clang, build with `-fsanitize=thread` and run your tests. It reports data races with the two conflicting accesses and their stacks. Like other sanitizers, it only sees code that actually runs, and it slows execution a lot, so use it on test builds.",
          question: {
            type: "mcq",
            prompt: "Which flag enables the tool that detects data races?",
            options: ["-fsanitize=thread", "-fsanitize=address", "-Wall", "-O2"],
            answer: "-fsanitize=thread",
            explanation: "ThreadSanitizer is specifically for races. AddressSanitizer finds memory errors instead.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-atomics-ordering",
    levels: [
      [
        {
          teach:
            "A plain `counter++` shared between threads is a data race. An **atomic** variable is one whose operations happen as a single **indivisible** step: no other thread can see it half done. `std::atomic<int>` gives you that:\n\n```cpp\nstd::atomic<int> counter{0};\ncounter++;   // safe from many threads\n```",
          question: {
            type: "mcq",
            prompt: "What does it mean that `counter++` on a `std::atomic<int>` is atomic?",
            options: ["It happens as one indivisible step", "It is faster than a normal increment", "It can only run on one thread", "It never changes the value"],
            answer: "It happens as one indivisible step",
            explanation: "No other thread can observe it half done. It is usually not faster than a plain increment.",
          },
        },
        {
          teach:
            "A common mistake is using `volatile` for threads. In C++, **`volatile` does not make accesses atomic or ordered between threads**. It only tells the compiler not to optimize the accesses away, which suits hardware registers. For sharing data between threads, use `std::atomic` or a mutex.",
          question: {
            type: "truefalse",
            prompt: "Declaring a shared variable `volatile` makes it safe to use from several threads in C++.",
            answer: "false",
            explanation: "volatile gives no atomicity or ordering guarantees between threads. std::atomic does.",
          },
        },
        {
          teach:
            "Compilers and CPUs **reorder** operations to run faster, as long as a single thread cannot tell. Another thread can tell. If thread A writes some data and then sets a flag, thread B might see the flag set before the data is visible. Atomics let you control this order with a **memory order** setting.",
          question: {
            type: "mcq",
            prompt: "Why might thread B see a flag set but stale data?",
            options: ["Writes can be reordered or become visible out of order", "The CPU forgot the data", "Flags are processed first by design", "Threads cannot share data"],
            answer: "Writes can be reordered or become visible out of order",
            explanation: "Without ordering rules, another thread can observe operations in a different order. Atomics with memory orders prevent it.",
          },
        },
        {
          teach:
            "Every atomic operation takes an optional **memory order**. The default is `std::memory_order_seq_cst` (**sequentially consistent**), the strongest and easiest to reason about: all threads agree on one global order of such operations. Use it unless you have a measured reason to weaken it. Weaker orders can be faster but are much easier to get wrong.",
          question: {
            type: "mcq",
            prompt: "Which memory order is the default and the easiest to reason about?",
            options: ["seq_cst", "relaxed", "acquire", "release"],
            answer: "seq_cst",
            explanation: "seq_cst is the default and the strongest. The others trade guarantees for possible speed.",
          },
        },
      ],
      [
        {
          teach:
            "The core operations: `load()` reads, `store(v)` writes, `fetch_add(n)` adds and returns the old value, and `exchange(v)` sets a value and returns the old one. All are atomic.\n\n```cpp\nstd::atomic<int> a{5};\nint old = a.fetch_add(2);\n```\n\nAfter this, `old` is 5 and `a` holds 7.",
          question: {
            type: "output",
            prompt: "What does this print?",
            code: "std::atomic<int> a{10};\nint old = a.fetch_add(3);\nstd::cout << old << ' ' << a.load();",
            options: ["10 13", "13 13", "13 10", "10 10"],
            answer: "10 13",
            explanation: "fetch_add returns the value before adding, which is 10, and the atomic now holds 13. 13 13 would be the case if it returned the new value.",
          },
        },
        {
          teach:
            "A **compare-and-swap** is `compare_exchange_strong(expected, desired)`. It atomically checks whether the atomic equals `expected`. If so it stores `desired` and returns true. If not, it copies the current value into `expected` and returns false. It is the building block for custom atomic updates.",
          question: {
            type: "mcq",
            prompt: "If the atomic does not equal `expected`, what does `compare_exchange_strong` do?",
            options: ["Returns false and loads the current value into expected", "Stores desired anyway", "Throws an exception", "Waits until they match"],
            answer: "Returns false and loads the current value into expected",
            explanation: "It only writes when the comparison matches. On a mismatch it reports the actual value so you can retry.",
          },
        },
        {
          teach:
            "The most useful weaker pair is **release** and **acquire**. A thread publishes data and then does a `release` store of a flag. Another thread does an `acquire` load of that flag. If it sees the new value, it is guaranteed to also see everything written before the release.\n\n```cpp\ndata = 42;\nready.store(true, std::memory_order_release);\n// other thread:\nwhile (!ready.load(std::memory_order_acquire)) {}\n// data is 42 here\n```",
          question: {
            type: "mcq",
            prompt: "When the reader's acquire load sees `ready == true`, what is guaranteed?",
            options: ["It sees data = 42 written before the release", "Nothing about data", "data is still the old value", "The reader owns the mutex"],
            answer: "It sees data = 42 written before the release",
            explanation: "Release publishes earlier writes and acquire makes them visible. That pairing is the whole point.",
          },
        },
        {
          teach:
            "`std::memory_order_relaxed` gives atomicity only, with **no ordering** relative to other memory operations. It is fine for something like a statistics counter that nobody uses to decide when other data is ready. It is **not** fine for a flag that announces data, because then readers may not see the data.",
          question: {
            type: "mcq",
            prompt: "Which use is appropriate for `memory_order_relaxed`?",
            options: ["An event counter read only for reporting", "A flag that publishes a buffer", "Protecting a critical section", "Signaling that init finished"],
            answer: "An event counter read only for reporting",
            explanation: "A plain counter needs only atomicity. Flags that signal other data need release and acquire.",
          },
        },
      ],
      [
        {
          teach:
            "The formal idea is **happens-before**: if operation A happens-before B, then everything A did is visible to B. Within one thread, program order gives this. Across threads it comes from synchronization: a release store that is read by an acquire load makes the writes before the store happen-before the code after the load. Without such a link, you get no visibility guarantee.",
          question: {
            type: "mcq",
            prompt: "What creates a happens-before relationship between two threads?",
            options: ["A release store read by an acquire load of the same atomic", "Both threads running at the same time", "Using plain variables", "Both threads using relaxed loads"],
            answer: "A release store read by an acquire load of the same atomic",
            explanation: "That pairing synchronizes the threads. Running concurrently or using relaxed operations gives no such guarantee.",
          },
        },
        {
          teach:
            "A classic bug: publishing with a **relaxed** store.\n\n```cpp\ndata = 42;\nready.store(true, std::memory_order_relaxed);  // BUG\n```\n\nThe reader may see `ready` as true and still read the old `data`, because relaxed adds no ordering. It may work on one CPU (x86 is forgiving) and fail on another (ARM), which makes it dangerous. Use release for the store.",
          question: {
            type: "truefalse",
            prompt: "Because it works on a PC, a relaxed flag store publishing data is safe on every CPU.",
            answer: "false",
            explanation: "Stronger hardware like x86 hides the problem, but weaker ones like ARM can reorder. The language gives no guarantee with relaxed.",
          },
        },
        {
          teach:
            "Start with the default `seq_cst`. Use release/acquire only after you understand exactly which data each flag publishes and have measured that it matters. Mutexes are also fine and much simpler for anything more than a flag or counter. Correct and readable beats clever, since memory order bugs are rarely reproducible.",
          question: {
            type: "mcq",
            prompt: "What is the best default choice for memory order?",
            options: ["seq_cst, loosened only with a measured reason", "relaxed everywhere for speed", "Always acquire", "Always release"],
            answer: "seq_cst, loosened only with a measured reason",
            explanation: "The strongest order is simplest to get right. Weakening is an optimization to justify with measurements.",
          },
        },
        {
          teach:
            "Not every `std::atomic<T>` is truly lock-free. Small types like `int` and pointers usually are, but a large struct in an atomic may be implemented with a hidden **lock**. `is_lock_free()` tells you at runtime, and `std::atomic<T>::is_always_lock_free` tells you at compile time. In an interrupt handler or real-time code, a hidden lock is a serious problem.",
          question: {
            type: "mcq",
            prompt: "Why check `is_lock_free()` for a large `std::atomic<Struct>`?",
            options: ["It may use a hidden lock internally", "It may be slower to compile", "It may not be copyable", "It may lose its value"],
            answer: "It may use a hidden lock internally",
            explanation: "Big types cannot always use hardware atomic instructions, so the library falls back to a lock. That breaks assumptions in ISRs.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-lock-free",
    levels: [
      [
        {
          teach:
            "A mutex makes threads **wait**. If the thread holding it is slow or paused, everyone else is stuck. **Lock-free** code uses atomic operations instead of locks, with the guarantee that **at least one thread always makes progress**, even if others are delayed. It is harder to write, and is used where waiting is not acceptable.",
          question: {
            type: "mcq",
            prompt: "What does lock-free guarantee?",
            options: ["Some thread always makes progress", "Every thread finishes instantly", "No atomics are used", "The code has no bugs"],
            answer: "Some thread always makes progress",
            explanation: "Lock-free is a progress guarantee about the system as a whole. It does not mean fast or correct, and it uses atomics heavily.",
          },
        },
        {
          teach:
            "Why bother? An **interrupt service routine** (ISR) cannot safely wait on a mutex: if the interrupted code holds it, the ISR would wait for code that cannot run until the ISR finishes. Real-time audio and trading code also avoid locks because a blocked thread causes unpredictable delays. Lock-free structures let them share data safely.",
          question: {
            type: "mcq",
            prompt: "Why can an ISR not wait on a mutex held by the code it interrupted?",
            options: ["That code cannot run again until the ISR returns", "Mutexes only work in main", "ISRs have no memory", "Mutexes are too slow to lock"],
            answer: "That code cannot run again until the ISR returns",
            explanation: "The ISR would wait forever for a holder it is preventing from running. It is a deadlock, not a speed problem.",
          },
        },
        {
          teach:
            "The key tool is **compare-and-swap** (CAS): \"set this to NEW only if it still equals OLD, as one atomic step.\" A thread reads a value, computes a new one, then tries the CAS. If another thread changed it meanwhile, the CAS fails and the thread **retries**. No lock is needed, and nobody is ever blocked.",
          question: {
            type: "truefalse",
            prompt: "When a compare-and-swap fails because another thread changed the value, the thread simply retries.",
            answer: "true",
            explanation: "A failed CAS means someone else made progress, so you recompute and try again. It does not block or force a write.",
          },
        },
        {
          teach:
            "The most practical lock-free structure is a **ring buffer** with a **single producer and a single consumer** (SPSC). It is a fixed array used in a circle. The producer writes at the **head** and advances it. The consumer reads at the **tail** and advances it. Because each index has exactly one writer, no CAS is needed at all. It is how an ISR hands bytes to a task.",
          question: {
            type: "mcq",
            prompt: "In an SPSC ring buffer, who advances the head?",
            options: ["The producer only", "The consumer only", "Both, using CAS", "A mutex holder"],
            answer: "The producer only",
            explanation: "The producer owns head and the consumer owns tail. That single-writer split is why it needs no CAS or lock.",
          },
        },
      ],
      [
        {
          teach:
            "A **CAS loop** keeps trying until it succeeds. This one atomically doubles a value:\n\n```cpp\nstd::atomic<int> v{3};\nint old = v.load();\nwhile (!v.compare_exchange_weak(old, old * 2)) {\n  // failed: old now has the current value, try again\n}\n```\n\nOn failure, `compare_exchange_weak` loads the latest value into `old`, so the next try uses fresh data.",
          question: {
            type: "mcq",
            prompt: "Why does the loop body in the CAS loop above need no extra code to refresh `old`?",
            options: ["A failed compare_exchange stores the current value into old", "old is volatile", "The loop reloads it with sleep", "The mutex does it"],
            answer: "A failed compare_exchange stores the current value into old",
            explanation: "On failure the expected variable is updated to the observed value, ready for the retry.",
          },
        },
        {
          teach:
            "SPSC rule of ownership: only the producer writes `head`, only the consumer writes `tail`. Each side reads the other's index. The producer writes the element **first**, then publishes it with a **release** store to `head`. The consumer does an **acquire** load of `head`, so it is guaranteed to see the element contents before it reads them.",
          question: {
            type: "mcq",
            prompt: "Why does the producer store `head` with release ordering after writing the element?",
            options: ["So the consumer sees the element data once it sees the new head", "To make head larger", "To lock the buffer", "To avoid using tail"],
            answer: "So the consumer sees the element data once it sees the new head",
            explanation: "Release publishes the earlier element write together with the index update. Without it the consumer could read stale data.",
          },
        },
        {
          teach:
            "Wrapping the index around a fixed array is easy if the capacity is a **power of two**: instead of `% N`, use a bitmask `i & (N - 1)`. If you keep `head` and `tail` as ever-growing counters, then `head - tail` is the number of items. Empty means they are equal, and full means the difference equals the capacity.\n\n```cpp\nsize_t slot = head & (N - 1);\n```",
          question: {
            type: "mcq",
            prompt: "With counters that only grow, how do you detect an empty buffer?",
            options: ["head equals tail", "head is zero", "tail is zero", "head minus tail equals capacity"],
            answer: "head equals tail",
            explanation: "No items are waiting when both counters match. head minus tail equals capacity means full.",
          },
        },
        {
          teach:
            "Real code also **pads** the two indices so `head` and `tail` sit on different **cache lines**. Otherwise the producer and consumer, running on different cores, keep invalidating each other's cache line (false sharing) even though they write different variables. Aligning them to the cache line size, often 64 bytes, is a cheap fix.",
          question: {
            type: "truefalse",
            prompt: "Placing `head` and `tail` on separate cache lines can improve SPSC buffer throughput.",
            answer: "true",
            explanation: "It avoids false sharing between the two cores, which otherwise fight over one cache line.",
          },
        },
      ],
      [
        {
          teach:
            "The **ABA problem**: a thread reads a value `A`, gets paused, and meanwhile other threads change it to `B` and then back to `A`. The first thread's CAS sees `A` and **succeeds**, though the world has changed underneath. In a lock-free stack this can corrupt the structure, since the node `A` may now point somewhere different. A common fix is to pair the pointer with a version counter.",
          question: {
            type: "mcq",
            prompt: "What is the ABA problem?",
            options: ["A CAS succeeds because the value returned to A, though it changed in between", "A CAS always fails", "Two threads share one lock", "A value overflows"],
            answer: "A CAS succeeds because the value returned to A, though it changed in between",
            explanation: "CAS only compares the value, not its history. A version counter makes the repeated A distinguishable.",
          },
        },
        {
          teach:
            "`compare_exchange_weak` is allowed to fail **spuriously**, even when the values matched, because on some CPUs it maps to a cheaper instruction pair. That is fine **inside a retry loop**, where a failure just causes another try. Use `compare_exchange_strong` when you are not looping and need a failure to mean the values truly differed.",
          question: {
            type: "mcq",
            prompt: "Where is `compare_exchange_weak` appropriate?",
            options: ["Inside a retry loop", "As a single one-shot check", "Only for pointers", "Only outside threads"],
            answer: "Inside a retry loop",
            explanation: "A spurious failure is harmless when you retry anyway. For a one-shot test, use strong.",
          },
        },
        {
          teach:
            "General lock-free structures with many writers raise another problem: **memory reclamation**. If a thread removes a node, another thread may still be reading it, so you cannot simply `delete` it. Solutions exist (hazard pointers, epochs) but are subtle. This is why most teams use well-tested libraries, or stick to SPSC buffers, where this problem does not arise.",
          question: {
            type: "mcq",
            prompt: "Why is deleting a removed node in a lock-free list tricky?",
            options: ["Another thread may still be reading it", "delete is not atomic", "Nodes cannot be freed in C++", "The compiler forbids it"],
            answer: "Another thread may still be reading it",
            explanation: "With no lock, you cannot know who still holds a pointer. Freeing too early causes a use after free.",
          },
        },
        {
          teach:
            "Lock-free does not mean **faster**. Under heavy contention, CAS loops can spin and waste work, and a plain mutex is often just as quick and far simpler. Lock-free is for when you must avoid blocking, such as in an ISR or a hard real-time path. Measure on real hardware, and test with ThreadSanitizer and stress tests.",
          question: {
            type: "truefalse",
            prompt: "A lock-free queue is always faster than a mutex-protected one.",
            answer: "false",
            explanation: "It avoids blocking, but CAS retries under contention cost time and the code is harder to get right. Measuring decides.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-profiling",
    levels: [
      [
        {
          teach:
            "Programmers are famously bad at guessing which part of a program is slow. The advice is: **measure before optimizing**. Spending a day speeding up code that takes 1% of the run time gains almost nothing, while the real bottleneck sits untouched. First find where the time goes, then fix that, then measure again to confirm it helped.",
          question: {
            type: "mcq",
            prompt: "What should you do before optimizing a slow program?",
            options: ["Measure where the time is actually spent", "Rewrite the longest function", "Switch to assembly", "Add more threads"],
            answer: "Measure where the time is actually spent",
            explanation: "Guessing often targets the wrong code. Measurement shows the real bottleneck first.",
          },
        },
        {
          teach:
            "The simplest measurement is a **timer** around the code. Use `std::chrono::steady_clock`, a clock that never jumps backward, unlike the wall clock the user can change.\n\n```cpp\nauto t0 = std::chrono::steady_clock::now();\nwork();\nauto t1 = std::chrono::steady_clock::now();\nauto us = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0);\n```",
          question: {
            type: "mcq",
            prompt: "Why prefer `steady_clock` for timing code?",
            options: ["It never goes backward", "It is more precise than any other clock", "It measures CPU temperature", "It stops at breakpoints"],
            answer: "It never goes backward",
            explanation: "steady_clock is monotonic, so differences are reliable. The system clock can be adjusted mid-measurement.",
          },
        },
        {
          teach:
            "A **profiler** finds the slow parts for you. A **sampling profiler** interrupts the running program many times per second, records which function it is in, and reports the totals. Functions that appear in many samples are **hot spots**. It tells you where to look, without you editing the code to add timers.",
          question: {
            type: "mcq",
            prompt: "What does a sampling profiler tell you?",
            options: ["Which functions the program spends the most time in", "Whether the code is correct", "How much memory is free", "Which line has a typo"],
            answer: "Which functions the program spends the most time in",
            explanation: "It estimates time per function from repeated snapshots. It does not judge correctness.",
          },
        },
        {
          teach:
            "One run is rarely trustworthy. Other programs, CPU frequency changes and cache state make times **vary**. So run the code many times and look at the spread, such as the median and the slowest runs, not a single number. If a change only moves the time inside the noise, you have not shown an improvement.",
          question: {
            type: "truefalse",
            prompt: "A single timing run is enough to prove an optimization worked.",
            answer: "false",
            explanation: "Run-to-run noise can be larger than the change. Repeat the measurement and compare distributions.",
          },
        },
      ],
      [
        {
          teach:
            "Always measure **optimized** builds. A debug build (`-O0`) has different hot spots than the release build users run, so tuning it wastes time. Build with optimization, such as `-O2`, but keep debug symbols with `-g` so the profiler can show function names and lines. That combination is what profilers want.",
          question: {
            type: "mcq",
            prompt: "Which build is right for profiling?",
            options: ["Optimized (-O2) with symbols (-g)", "-O0 for accuracy", "No symbols and no optimization", "Whatever compiles fastest"],
            answer: "Optimized (-O2) with symbols (-g)",
            explanation: "You want to measure the code that ships, with names to read. A -O0 profile points at problems that vanish when optimized.",
          },
        },
        {
          teach:
            "On Linux, `perf` is the standard profiler. Record, then read the report:\n\n```\nperf record ./myprog\nperf report\n```\n\n`perf report` lists functions sorted by the share of samples. On macOS, Instruments plays a similar role. The name of the tool differs by platform, the idea of sampling is the same.",
          question: {
            type: "mcq",
            prompt: "After `perf record ./myprog`, which command shows the results?",
            options: ["perf report", "perf stop", "perf print", "perf compile"],
            answer: "perf report",
            explanation: "record collects samples and report displays them sorted by cost. The other subcommands do not exist for this purpose.",
          },
        },
        {
          teach:
            "To compare two small pieces of code, use a **microbenchmark** library such as Google Benchmark. It runs your code many times, picks the iteration count, and reports the time per iteration. A key helper is `benchmark::DoNotOptimize(x)`, which stops the compiler from deleting a computation just because its result is unused.",
          question: {
            type: "truefalse",
            prompt: "`benchmark::DoNotOptimize(x)` stops the compiler from deleting work whose result is unused.",
            answer: "true",
            explanation: "Without it the optimizer may remove the code under test and report a meaninglessly tiny time. It does not make the code faster.",
          },
        },
        {
          teach:
            "Hardware **performance counters** count events such as CPU cycles, instructions retired, cache misses and branch mispredictions. On Linux, `perf stat ./myprog` prints them. If cycles are high but instructions are normal, the CPU is **waiting**, often for memory. Counters help you tell *why* something is slow, not just where.",
          question: {
            type: "mcq",
            prompt: "What do performance counters add beyond a timer?",
            options: ["They show why the CPU is slow, such as cache misses", "They make code run faster", "They fix bugs", "They measure only wall time"],
            answer: "They show why the CPU is slow, such as cache misses",
            explanation: "They count hardware events. A timer says how long, counters hint at the reason.",
          },
        },
      ],
      [
        {
          teach:
            "A classic benchmark mistake: the compiler removes your test code. If a loop's result is never used, an optimizing compiler may delete the whole loop, and you measure nothing: a time near zero looks like a miracle. Use the result (store it in a volatile or `DoNotOptimize`) and inspect the assembly or the numbers for suspicious speed.",
          question: {
            type: "mcq",
            prompt: "A benchmark reports 0.3 nanoseconds for a heavy loop. What is the likely cause?",
            options: ["The compiler optimized the loop away", "The CPU is extremely fast", "The timer is accurate", "The loop used the heap"],
            answer: "The compiler optimized the loop away",
            explanation: "No real loop of heavy work takes that little time. The unused result let the compiler delete the work.",
          },
        },
        {
          teach:
            "Benchmarks must be **warmed up** and repeated. The first run is slower because of cold caches, page faults and CPU frequency scaling. Report the **median** and a high percentile like the 99th, not just the average, because one slow outlier can drag an average and tail latency matters for real-time work. Change one thing at a time between runs.",
          question: {
            type: "mcq",
            prompt: "Why report the median or a high percentile, not just the mean?",
            options: ["Outliers distort the mean, and tail latency matters", "The mean cannot be computed", "Percentiles are always smaller", "It is required by the compiler"],
            answer: "Outliers distort the mean, and tail latency matters",
            explanation: "A few slow runs skew the average. Median shows the typical case and a high percentile shows the worst ones.",
          },
        },
        {
          teach:
            "**Amdahl's law** limits what speeding up one part can do. If a function is 10% of total time and you make it twice as fast, the program gets only about 5% faster overall. Focus on the part that dominates. That is the reason profiling comes first: it shows whether a part is large enough to be worth changing.",
          question: {
            type: "output",
            prompt: "A function is 10% of runtime and becomes 2x faster. Roughly how much total time is saved?",
            code: "total = 100 units\nfunc  = 10 units -> 5 units",
            options: ["About 5%", "About 50%", "About 10%", "About 20%"],
            answer: "About 5%",
            explanation: "The function drops from 10 to 5 units, saving 5 of 100. 50% would only apply if the function were the whole program.",
          },
        },
        {
          teach:
            "On a microcontroller you may have no `perf`. Some Cortex-M cores include a **DWT cycle counter**, a hardware register counting CPU cycles that you can read before and after code. Others do not, so check your chip. Alternatives are toggling a GPIO pin around the code and measuring it with a logic analyzer or oscilloscope.",
          question: {
            type: "mcq",
            prompt: "Without `perf` on an MCU, what is one way to time a code section?",
            options: ["Toggle a GPIO pin and measure it with a logic analyzer", "Use std::chrono::system_clock only", "Call sleep and watch the console", "Count compiler warnings"],
            answer: "Toggle a GPIO pin and measure it with a logic analyzer",
            explanation: "The pin edges show the real execution time on hardware. Cycle counters like DWT exist on some cores only.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-design-patterns",
    levels: [
      [
        {
          teach:
            "A **design pattern** is a named, reusable solution to a problem that shows up again and again. It is not a library you include but a way of arranging classes. Names matter: saying \"use a strategy here\" tells a teammate the whole shape in two words. C++ also has its own idioms that grew out of its features.",
          question: {
            type: "mcq",
            prompt: "What is a design pattern?",
            options: ["A named, reusable way to structure code for a common problem", "A library you must install", "A compiler setting", "A kind of template error"],
            answer: "A named, reusable way to structure code for a common problem",
            explanation: "Patterns are arrangements of code, not downloadable pieces. Their value is the shared vocabulary.",
          },
        },
        {
          teach:
            "The most important C++ pattern is the **RAII wrapper**: a small class that acquires a resource in its constructor and releases it in its destructor. You met it with `lock_guard`. You can wrap anything, such as a C handle, so that cleanup is automatic and cannot be forgotten, even when you return early.",
          question: {
            type: "mcq",
            prompt: "What makes an RAII wrapper safe against forgetting cleanup?",
            options: ["The destructor releases the resource automatically", "The user calls close() each time", "The compiler warns you", "It uses a global flag"],
            answer: "The destructor releases the resource automatically",
            explanation: "Destructors run at scope exit on every path. Relying on a manual close() is the pitfall RAII removes.",
          },
        },
        {
          teach:
            "The **strategy** pattern lets you swap a behavior without changing the code that uses it. A `Sorter` might take a comparison rule, a `Logger` might take an output target. The user class holds \"some algorithm\" and calls it, and you plug in different ones. The benefit is you add new behaviors without editing the user class.",
          question: {
            type: "mcq",
            prompt: "What does the strategy pattern let you change?",
            options: ["The algorithm used, without editing the class that uses it", "The class name", "The compiler", "The memory layout"],
            answer: "The algorithm used, without editing the class that uses it",
            explanation: "The behavior is passed in, so new ones are added without modifying the user class.",
          },
        },
        {
          teach:
            "The **observer** pattern lets one object, the **subject**, notify many others, the **observers**, when something happens. A button notifies listeners when clicked, a sensor module notifies subscribers of a new reading. The subject does not need to know what the observers do, only how to call them. That keeps the parts loosely connected.",
          question: {
            type: "truefalse",
            prompt: "In the observer pattern, the subject notifies its observers when something happens.",
            answer: "true",
            explanation: "The subject calls its registered observers on a change, so they do not have to poll.",
          },
        },
      ],
      [
        {
          teach:
            "In modern C++ a strategy can be a callable, such as a lambda stored in a `std::function`, instead of a class hierarchy.\n\n```cpp\nvoid sort_by(std::vector<int>& v,\n             std::function<bool(int, int)> less) {\n  std::sort(v.begin(), v.end(), less);\n}\nsort_by(v, [](int a, int b) { return a > b; });\n```",
          question: {
            type: "output",
            prompt: "With `v = {1, 3, 2}`, what order results from the call above?",
            code: "sort_by(v, [](int a, int b) { return a > b; });\n// v is printed in order",
            options: ["3 2 1", "1 2 3", "1 3 2", "2 3 1"],
            answer: "3 2 1",
            explanation: "The strategy says a goes before b when a is larger, so the sort is descending. 1 2 3 would use a < b.",
          },
        },
        {
          teach:
            "A simple observer needs very little code. The subject keeps a list of callbacks. Code that wants to be told about events calls `subscribe` with a function. When something happens, the subject loops over the list and calls each callback with the new value.\n\n```cpp\nclass Sensor {\n  std::vector<std::function<void(int)>> subs;\n public:\n  void subscribe(std::function<void(int)> f) { subs.push_back(f); }\n  void publish(int v) { for (auto& f : subs) f(v); }\n};\n```",
          question: {
            type: "mcq",
            prompt: "What does `publish(7)` do in the code above?",
            options: ["Calls every subscribed function with 7", "Adds 7 to the list", "Calls only the first subscriber", "Removes all subscribers"],
            answer: "Calls every subscribed function with 7",
            explanation: "It loops over all subscribers and invokes each. Subscribing is what adds to the list.",
          },
        },
        {
          teach:
            "**Pimpl** (pointer to implementation) hides a class's private details behind a pointer. The header declares an `Impl` struct and holds `std::unique_ptr<Impl>`. The real members live in the `.cpp`.\n\n```cpp\nclass Widget {\n  struct Impl;\n  std::unique_ptr<Impl> p;\n public:\n  Widget();\n  ~Widget();\n};\n```\n\nChanging private members no longer forces every including file to recompile.",
          question: {
            type: "mcq",
            prompt: "What is the main benefit of pimpl?",
            options: ["Changes to private details do not recompile every user of the header", "It makes the class faster", "It removes the need for a constructor", "It avoids the heap"],
            answer: "Changes to private details do not recompile every user of the header",
            explanation: "The header no longer exposes the members. It adds a heap allocation and an indirection, so it is not about speed.",
          },
        },
        {
          teach:
            "**CRTP** (curiously recurring template pattern) is static polymorphism: a class derives from a template that takes the derived class as its argument.\n\n```cpp\ntemplate <typename D>\nstruct Shape {\n  double area() { return static_cast<D*>(this)->area_impl(); }\n};\nstruct Sq : Shape<Sq> { double area_impl() { return 4; } };\n```\n\nThe call is resolved at compile time, with no virtual table.",
          question: {
            type: "mcq",
            prompt: "When is the call to `area_impl` resolved in the CRTP code above?",
            options: ["At compile time", "At runtime through a vtable", "On the first call only", "Never"],
            answer: "At compile time",
            explanation: "The base knows the derived type as a template argument, so no virtual dispatch is needed.",
          },
        },
      ],
      [
        {
          teach:
            "A **virtual** call goes through a vtable pointer at runtime and generally cannot be inlined, which costs a little and blocks optimizations. CRTP and templates resolve the call at compile time, so the compiler can inline it. The trade-off: virtual allows different types in one container at runtime, while CRTP fixes the type at compile time and can cause code bloat.",
          question: {
            type: "mcq",
            prompt: "What can virtual functions do that CRTP cannot?",
            options: ["Hold different derived types behind one base pointer chosen at runtime", "Run faster always", "Avoid inheritance", "Work without classes"],
            answer: "Hold different derived types behind one base pointer chosen at runtime",
            explanation: "Runtime polymorphism lets one container hold mixed types. CRTP fixes types at compile time but is cheaper per call.",
          },
        },
        {
          teach:
            "Pimpl has costs: an extra heap allocation, one more pointer hop, and a rule to remember. With `unique_ptr<Impl>`, the destructor must be **defined in the .cpp** where `Impl` is complete, because `unique_ptr` needs the full type to delete it. Declaring it in the header and defining it in the source file is the usual fix for confusing compile errors.",
          question: {
            type: "mcq",
            prompt: "Why define the destructor of a pimpl class in the .cpp file?",
            options: ["unique_ptr needs the complete Impl type to delete it", "Destructors must be in .cpp files", "To make it virtual", "To avoid the heap"],
            answer: "unique_ptr needs the complete Impl type to delete it",
            explanation: "In the header, Impl is only declared. The deleter needs its full definition, available in the source file.",
          },
        },
        {
          teach:
            "Observers have a **lifetime** problem: if a subscriber is destroyed but the subject still holds its callback, publishing calls a dead object. Solutions: let observers unsubscribe in their destructor, return a subscription handle (RAII) that unsubscribes when destroyed, or store `weak_ptr` and skip expired ones.",
          question: {
            type: "mcq",
            prompt: "What bug occurs if a destroyed observer stays subscribed?",
            options: ["The subject calls a dangling object, which is undefined behavior", "The subject slows down only", "The compiler errors", "The callback runs twice"],
            answer: "The subject calls a dangling object, which is undefined behavior",
            explanation: "The stored callback refers to an object that no longer exists. Unsubscribing or weak_ptr prevents it.",
          },
        },
        {
          teach:
            "`std::function` is flexible, but it **type-erases** its callable, and for larger callables the standard library may allocate on the **heap**. The exact threshold depends on the implementation. In embedded or real-time code, prefer a template parameter for the callable, or a plain function pointer, so nothing is allocated and the call can be inlined.",
          question: {
            type: "truefalse",
            prompt: "A `std::function` never allocates memory, whatever it stores.",
            answer: "false",
            explanation: "Larger callables may be stored on the heap, depending on the implementation. A template parameter or function pointer avoids that.",
          },
        },
      ],
    ],
  },
  {
    skillId: "cpp-embedded-practices",
    levels: [
      [
        {
          teach:
            "A microcontroller may have only tens or hundreds of kilobytes of RAM and no operating system to rescue you. A crash can mean a device in the field that must be physically reset. So embedded C++ is written more **conservatively**: predictable memory use, no surprises at runtime. You still use classes and templates, but you avoid features whose cost is hidden or unbounded.",
          question: {
            type: "mcq",
            prompt: "Why is embedded C++ written conservatively?",
            options: ["Small memory and the need for predictable behavior", "C++ does not work on MCUs", "Templates are banned by law", "Compilers are too slow"],
            answer: "Small memory and the need for predictable behavior",
            explanation: "The limits are about resources and predictability. C++ runs fine on MCUs when used carefully.",
          },
        },
        {
          teach:
            "A common rule: **no heap allocation after initialization**. Allocating at startup is fine, but calling `new` or growing a `std::vector` during normal operation risks **fragmentation** (free space split into unusable gaps) and unpredictable timing. A device that runs for months must not run out of memory on day 40.",
          question: {
            type: "mcq",
            prompt: "Why avoid the heap during normal operation on a long-running device?",
            options: ["Fragmentation and unpredictable allocation time", "The heap is read-only", "The heap uses flash", "new is a syntax error"],
            answer: "Fragmentation and unpredictable allocation time",
            explanation: "Over time, a general heap can fragment and allocation times vary. Both are unacceptable for long-lived real-time code.",
          },
        },
        {
          teach:
            "The alternative is **static allocation**: decide sizes at compile time and reserve the memory up front, as global or `static` objects or members. The linker then knows total RAM use before the program ever runs, so you find out at build time if it does not fit. Memory use becomes a number you can check, not a surprise.",
          question: {
            type: "mcq",
            prompt: "What is a key advantage of static allocation?",
            options: ["Total RAM use is known at build time", "It is always faster to write", "It removes the need for variables", "It uses unlimited memory"],
            answer: "Total RAM use is known at build time",
            explanation: "Sizes are fixed in advance, so the linker reports usage. It does not give unlimited memory.",
          },
        },
        {
          teach:
            "Two C++ features are often turned off in embedded builds: **exceptions** and **RTTI** (runtime type information). Their support code adds size and exceptions have hard-to-bound timing. With GCC or Clang the flags are `-fno-exceptions` and `-fno-rtti`. Errors are then handled with return values instead of `throw`.",
          question: {
            type: "truefalse",
            prompt: "The flag `-fno-exceptions` disables C++ exception support in the build.",
            answer: "true",
            explanation: "It tells the compiler not to support throw and catch. Other features such as templates and the stack remain.",
          },
        },
      ],
      [
        {
          teach:
            "You still want container convenience without the heap. `std::array<T, N>` is a fixed-size array with a vector-like interface and no allocation. Libraries such as the **Embedded Template Library (ETL)** add fixed-capacity versions of `vector`, `queue` and `map` whose storage is inside the object:\n\n```cpp\netl::vector<int, 16> v;   // capacity 16, no heap\nv.push_back(1);\n```",
          question: {
            type: "mcq",
            prompt: "What is special about `etl::vector<int, 16>`?",
            options: ["Its storage is fixed inside the object, with no heap", "It grows without limit", "It is read-only", "It is a pointer to the heap"],
            answer: "Its storage is fixed inside the object, with no heap",
            explanation: "The capacity is a template argument, so the memory is part of the object. It cannot grow past 16.",
          },
        },
        {
          teach:
            "Without exceptions, report failures through the **return value**. Return a status code or an optional/result type, and check it every time:\n\n```cpp\nenum class Status { Ok, Timeout, BadArg };\nStatus read_sensor(int& out);\nif (read_sensor(x) != Status::Ok) { /* handle */ }\n```\n\n`enum class` keeps the names scoped and avoids accidental conversion to int.",
          question: {
            type: "mcq",
            prompt: "How are errors reported in the exception-free style above?",
            options: ["Through returned status values that callers check", "By throwing Status objects", "By crashing the device", "By ignoring them"],
            answer: "Through returned status values that callers check",
            explanation: "The status is a normal return value. Callers must check it, since nothing unwinds automatically.",
          },
        },
        {
          teach:
            "Data that never changes should be `const` or `constexpr`. On typical microcontrollers, constant data stays in **flash**, which is plentiful, instead of being copied into scarce RAM.\n\n```cpp\nconstexpr uint16_t kTable[4] = {0, 10, 20, 30};\n```\n\nNon-const arrays are usually copied to RAM at startup. Whether this happens depends on your linker script and platform, so check the map file.",
          question: {
            type: "truefalse",
            prompt: "On a typical MCU, a `constexpr` lookup table can stay in flash and save RAM.",
            answer: "true",
            explanation: "Const data needs no writable copy, so it normally lives in flash. The linker map confirms what your toolchain does.",
          },
        },
        {
          teach:
            "When you need dynamic-feeling objects without the heap, use a **memory pool**: a block of fixed-size slots you reserve at startup. Allocating takes a free slot, freeing returns it. Because every slot is the same size, there is **no fragmentation** and the time is constant, which suits real-time code. Placement `new` constructs an object inside a slot.",
          question: {
            type: "mcq",
            prompt: "Why does a fixed-size memory pool avoid fragmentation?",
            options: ["Every slot is the same size, so any free slot fits any request", "It never frees memory", "It uses the stack", "It compresses memory"],
            answer: "Every slot is the same size, so any free slot fits any request",
            explanation: "Uniform slots mean a freed slot is always reusable. Mixed sizes are what create unusable gaps.",
          },
        },
      ],
      [
        {
          teach:
            "Global objects with constructors run **before `main`**, in an order that is not specified across files. In embedded code, that can mean running before your clocks or hardware are ready, or depending on another global that does not exist yet. Prefer constructing objects explicitly in an `init()` function, or keep constructors trivial and do hardware work in a separate `begin()` call.",
          question: {
            type: "mcq",
            prompt: "Why avoid hardware access in global constructors?",
            options: ["They run before main in an unspecified cross-file order", "Globals cannot have constructors", "They run twice", "They always crash"],
            answer: "They run before main in an unspecified cross-file order",
            explanation: "Hardware may not be set up yet, and other globals may not exist. An explicit init() runs at a known time.",
          },
        },
        {
          teach:
            "Stack size is a fixed budget per task or thread. Avoid **large local arrays** and **recursion** whose depth you cannot bound, since either can silently overflow a small stack. Overflows corrupt neighboring memory and show up as strange crashes far from the cause. Measure the **high-water mark** of stack use in testing and keep a margin.",
          question: {
            type: "mcq",
            prompt: "What is a good way to keep stack use under control in firmware?",
            options: ["Measure the maximum stack depth used and keep a margin", "Use recursion freely", "Make all locals large", "Ignore it until a crash"],
            answer: "Measure the maximum stack depth used and keep a margin",
            explanation: "Stack overflows are silent corruption, so you want measured evidence and headroom. Unbounded recursion is a risk.",
          },
        },
        {
          teach:
            "Many standard library types allocate behind your back: `std::string`, `std::vector`, `std::map`, `std::shared_ptr` with `make_shared`, and large `std::function` objects. iostream also pulls in significant code size. Know which ones touch the heap, and avoid them after initialization, or use fixed-capacity or `pmr` versions instead.",
          question: {
            type: "mcq",
            prompt: "Which of these normally allocates from the heap?",
            options: ["std::string holding long text", "A plain int", "std::array<int, 4>", "A constexpr table"],
            answer: "std::string holding long text",
            explanation: "A string stores its characters on the heap once they exceed small-string storage. int, std::array and constexpr data need no allocation.",
          },
        },
        {
          teach:
            "To enforce \"no heap after init\", override the global allocation function so it **fails loudly** once initialization is over.\n\n```cpp\nvoid* operator new(std::size_t n) {\n  if (g_init_done) fatal_error();\n  return pool_alloc(n);\n}\n```\n\nNow a stray `std::string` in a hot path is caught in testing instead of becoming a rare field failure. This turns a convention into a check.",
          question: {
            type: "truefalse",
            prompt: "An overridden `operator new` that fails after init turns the no-heap convention into a check that triggers in testing.",
            answer: "true",
            explanation: "Any allocation after init hits the fatal error, so violations show up immediately instead of staying hidden until the field.",
          },
        },
      ],
    ],
  },
];
