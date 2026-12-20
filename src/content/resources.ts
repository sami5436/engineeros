import type { ResourceSeed } from "./types";

// Curated, free, authoritative sources. URLs point at stable top-level pages on purpose.
// Lessons may reference these ids only; nothing else gets invented.
export const resources: ResourceSeed[] = [
  // C++
  { id: "cppreference", title: "cppreference.com", url: "https://en.cppreference.com/w/cpp", publisher: "cppreference.com", description: "Community-maintained reference for the C++ language and standard library.", kind: "reference", trackIds: ["cpp"] },
  { id: "learncpp", title: "LearnCpp.com", url: "https://www.learncpp.com/", publisher: "LearnCpp.com", description: "Free, structured tutorial covering C++ from basics through modern features.", kind: "course", trackIds: ["cpp"] },
  { id: "cpp-core-guidelines", title: "C++ Core Guidelines", url: "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines", publisher: "Standard C++ Foundation", description: "Guidelines edited by Bjarne Stroustrup and Herb Sutter for writing modern, safe C++.", kind: "guide", trackIds: ["cpp"] },
  { id: "isocpp", title: "isocpp.org", url: "https://isocpp.org/", publisher: "Standard C++ Foundation", description: "Home of the Standard C++ Foundation: news, FAQ and links to the standard.", kind: "reference", trackIds: ["cpp"] },
  { id: "compiler-explorer", title: "Compiler Explorer (godbolt.org)", url: "https://godbolt.org/", publisher: "Matt Godbolt", description: "Run and inspect compiler output for many languages, compilers and targets in the browser.", kind: "tool", trackIds: ["cpp", "rtos", "gpu"] },
  { id: "cppinsights", title: "C++ Insights", url: "https://cppinsights.io/", publisher: "Andreas Fertig", description: "Shows what the compiler generates behind the scenes for your C++ code.", kind: "tool", trackIds: ["cpp"] },
  // Embedded / RTOS
  { id: "freertos-docs", title: "FreeRTOS Documentation", url: "https://www.freertos.org/Documentation/00-Overview", publisher: "FreeRTOS", description: "Official kernel documentation, API reference and books for FreeRTOS.", kind: "docs", trackIds: ["rtos"] },
  { id: "zephyr-docs", title: "Zephyr Project Documentation", url: "https://docs.zephyrproject.org/latest/", publisher: "Zephyr Project", description: "Official docs for the Zephyr RTOS: kernel services, devicetree, drivers and samples.", kind: "docs", trackIds: ["rtos"] },
  { id: "arm-developer", title: "Arm Developer Documentation", url: "https://developer.arm.com/documentation", publisher: "Arm", description: "Architecture reference manuals and technical reference manuals for Arm cores including Cortex-M.", kind: "reference", trackIds: ["rtos", "gpu"] },
  { id: "embedded-artistry", title: "Embedded Artistry", url: "https://embeddedartistry.com/", publisher: "Embedded Artistry", description: "Articles and resources on embedded software architecture and practices.", kind: "guide", trackIds: ["rtos", "cpp"] },
  { id: "memfault-interrupt", title: "Interrupt by Memfault", url: "https://interrupt.memfault.com/", publisher: "Memfault", description: "In-depth blog on firmware topics such as fault handling, debugging and testing.", kind: "guide", trackIds: ["rtos"] },
  { id: "misra", title: "MISRA", url: "https://misra.org.uk/", publisher: "MISRA", description: "Publisher of the MISRA C and C++ coding guidelines for safety-related systems.", kind: "reference", trackIds: ["rtos"] },
  // Linux / systems
  { id: "kernel-docs", title: "The Linux Kernel Documentation", url: "https://docs.kernel.org/", publisher: "Linux kernel community", description: "Official documentation for Linux kernel subsystems, driver APIs and development process.", kind: "docs", trackIds: ["linux"] },
  { id: "man7", title: "Linux man-pages (man7.org)", url: "https://man7.org/linux/man-pages/", publisher: "Michael Kerrisk", description: "Online Linux manual pages for system calls and library functions.", kind: "reference", trackIds: ["linux"] },
  { id: "bootlin-docs", title: "Bootlin Training Materials", url: "https://bootlin.com/docs/", publisher: "Bootlin", description: "Free slides and labs on embedded Linux, kernel drivers, Yocto and Buildroot.", kind: "course", trackIds: ["linux"] },
  { id: "beej-network", title: "Beej's Guide to Network Programming", url: "https://beej.us/guide/bgnet/", publisher: "Brian Hall", description: "Free guide to sockets programming in C.", kind: "book", trackIds: ["linux"] },
  { id: "cmake-docs", title: "CMake Documentation", url: "https://cmake.org/cmake/help/latest/", publisher: "Kitware", description: "Official CMake reference and tutorial.", kind: "docs", trackIds: ["linux", "cpp"] },
  { id: "gdb-docs", title: "Debugging with GDB", url: "https://sourceware.org/gdb/documentation/", publisher: "GNU Project", description: "Official GDB manual.", kind: "docs", trackIds: ["linux", "cpp"] },
  { id: "valgrind-docs", title: "Valgrind Documentation", url: "https://valgrind.org/docs/manual/manual.html", publisher: "Valgrind", description: "User manual for Memcheck, Helgrind and other Valgrind tools.", kind: "docs", trackIds: ["linux", "cpp"] },
  { id: "clang-sanitizers", title: "Clang AddressSanitizer", url: "https://clang.llvm.org/docs/AddressSanitizer.html", publisher: "LLVM Project", description: "Documentation for ASan; sibling pages cover UBSan, TSan and MSan.", kind: "docs", trackIds: ["linux", "cpp"] },
  { id: "brendan-gregg-perf", title: "Linux perf Examples", url: "https://www.brendangregg.com/perf.html", publisher: "Brendan Gregg", description: "Practical perf usage examples and flame graph guidance.", kind: "guide", trackIds: ["linux", "cpp"] },
  { id: "docker-docs", title: "Docker Docs", url: "https://docs.docker.com/", publisher: "Docker", description: "Official Docker documentation and getting-started guides.", kind: "docs", trackIds: ["linux", "gpu"] },
  { id: "buildroot-manual", title: "The Buildroot User Manual", url: "https://buildroot.org/downloads/manual/manual.html", publisher: "Buildroot", description: "Official Buildroot manual.", kind: "docs", trackIds: ["linux"] },
  { id: "yocto-docs", title: "Yocto Project Documentation", url: "https://docs.yoctoproject.org/", publisher: "Yocto Project", description: "Official Yocto Project and BitBake documentation.", kind: "docs", trackIds: ["linux"] },
  { id: "devicetree-spec", title: "Devicetree Specification", url: "https://www.devicetree.org/specifications/", publisher: "devicetree.org", description: "The Devicetree specification and related resources.", kind: "reference", trackIds: ["linux", "rtos"] },
  // GPU / AI infra
  { id: "cuda-docs", title: "CUDA Toolkit Documentation", url: "https://docs.nvidia.com/cuda/", publisher: "NVIDIA", description: "CUDA C++ Programming Guide, Best Practices Guide and toolkit references.", kind: "docs", trackIds: ["gpu"] },
  { id: "tensorrt-docs", title: "NVIDIA TensorRT Documentation", url: "https://docs.nvidia.com/deeplearning/tensorrt/", publisher: "NVIDIA", description: "Developer guide and API reference for TensorRT.", kind: "docs", trackIds: ["gpu"] },
  { id: "nsight", title: "NVIDIA Nsight Developer Tools", url: "https://developer.nvidia.com/nsight-systems", publisher: "NVIDIA", description: "System-wide performance analysis tool for GPU applications.", kind: "tool", trackIds: ["gpu"] },
  { id: "onnx", title: "ONNX", url: "https://onnx.ai/", publisher: "Linux Foundation AI & Data", description: "Open format for machine learning models, with operator specs and tooling.", kind: "reference", trackIds: ["gpu"] },
  { id: "onnxruntime", title: "ONNX Runtime Documentation", url: "https://onnxruntime.ai/docs/", publisher: "Microsoft", description: "Docs for running and optimizing ONNX models across hardware.", kind: "docs", trackIds: ["gpu", "robotics"] },
  { id: "pytorch-docs", title: "PyTorch Documentation", url: "https://pytorch.org/docs/stable/index.html", publisher: "PyTorch Foundation", description: "Official PyTorch docs including export and quantization guides.", kind: "docs", trackIds: ["gpu", "fde"] },
  // Robotics
  { id: "ros2-docs", title: "ROS 2 Documentation", url: "https://docs.ros.org/en/rolling/", publisher: "Open Robotics", description: "Official ROS 2 tutorials, concepts and how-to guides.", kind: "docs", trackIds: ["robotics"] },
  { id: "nav2-docs", title: "Nav2 Documentation", url: "https://docs.nav2.org/", publisher: "Open Navigation", description: "Docs for the ROS 2 navigation stack.", kind: "docs", trackIds: ["robotics"] },
  { id: "gazebo-docs", title: "Gazebo Documentation", url: "https://gazebosim.org/docs", publisher: "Open Robotics", description: "Docs and tutorials for the Gazebo robot simulator.", kind: "docs", trackIds: ["robotics"] },
  { id: "opencv-docs", title: "OpenCV Documentation", url: "https://docs.opencv.org/", publisher: "OpenCV", description: "Official OpenCV tutorials and API reference.", kind: "docs", trackIds: ["robotics"] },
  { id: "mit-ocw", title: "MIT OpenCourseWare", url: "https://ocw.mit.edu/", publisher: "MIT", description: "Free MIT course materials, including EECS, controls and robotics courses.", kind: "course", trackIds: ["robotics", "gpu", "linux"] },
  { id: "stanford-see", title: "Stanford Engineering Everywhere", url: "https://see.stanford.edu/", publisher: "Stanford University", description: "Free Stanford engineering courses, including robotics and machine learning.", kind: "course", trackIds: ["robotics", "fde"] },
  { id: "tflite-micro", title: "LiteRT for Microcontrollers", url: "https://ai.google.dev/edge/litert/microcontrollers/overview", publisher: "Google", description: "Running ML models on microcontrollers (formerly TensorFlow Lite Micro).", kind: "docs", trackIds: ["robotics"] },
  // Applied AI / FDE
  { id: "python-docs", title: "Python Documentation", url: "https://docs.python.org/3/", publisher: "Python Software Foundation", description: "Official Python tutorial, library reference and language reference.", kind: "docs", trackIds: ["fde"] },
  { id: "claude-docs", title: "Claude Developer Platform Docs", url: "https://platform.claude.com/docs", publisher: "Anthropic", description: "Docs for the Claude API: messages, tool use, structured outputs and prompting.", kind: "docs", trackIds: ["fde", "aiprod"] },
  { id: "mcp-docs", title: "Model Context Protocol", url: "https://modelcontextprotocol.io/", publisher: "Model Context Protocol", description: "Specification and guides for building MCP servers and clients.", kind: "docs", trackIds: ["fde"] },
  { id: "pgvector", title: "pgvector", url: "https://github.com/pgvector/pgvector", publisher: "pgvector", description: "Open-source vector similarity search for Postgres.", kind: "reference", trackIds: ["fde"] },
  { id: "poolside-docs", title: "Poolside Documentation", url: "https://docs.poolside.ai/", publisher: "Poolside", description: "Official docs for Poolside's coding assistant. Use your employer's approved setup.", kind: "docs", trackIds: ["aiprod"] },
  // Professional
  { id: "git-book", title: "Pro Git", url: "https://git-scm.com/book/en/v2", publisher: "Scott Chacon and Ben Straub", description: "Free book on Git, including a chapter on Git internals.", kind: "book", trackIds: ["pro"] },
  { id: "google-eng-practices", title: "Google Engineering Practices", url: "https://google.github.io/eng-practices/", publisher: "Google", description: "Google's guide to code review for authors and reviewers.", kind: "guide", trackIds: ["pro"] },
  { id: "google-tech-writing", title: "Google Technical Writing Courses", url: "https://developers.google.com/tech-writing", publisher: "Google", description: "Free courses on technical writing for engineers.", kind: "course", trackIds: ["pro"] },
  { id: "staffeng", title: "StaffEng", url: "https://staffeng.com/", publisher: "Will Larson", description: "Stories and guides about staff-plus engineering roles.", kind: "guide", trackIds: ["pro"] },
];
