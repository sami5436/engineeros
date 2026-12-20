import type { TrackSeed } from "./types";

export const tracks: TrackSeed[] = [
  { id: "cpp", code: "A", name: "Advanced C++", description: "Modern C++ from object lifetime to lock-free code, with an embedded slant.", defaultWeight: 15, color: "var(--chart-1)" },
  { id: "rtos", code: "B", name: "RTOS & Embedded", description: "Scheduling, synchronization, drivers and fault handling on microcontrollers.", defaultWeight: 20, color: "var(--chart-2)" },
  { id: "linux", code: "C", name: "Linux & Systems", description: "Processes, memory, networking, tooling and embedded Linux.", defaultWeight: 15, color: "var(--chart-3)" },
  { id: "aiprod", code: "D", name: "AI-Powered Productivity", description: "Using an approved coding assistant across the whole development lifecycle, with verification.", defaultWeight: 15, color: "var(--chart-4)" },
  { id: "gpu", code: "E", name: "AI Infra & GPU", description: "Computer architecture, CUDA, inference and model optimization.", defaultWeight: 10, color: "var(--chart-5)" },
  { id: "robotics", code: "F", name: "Robotics & Physical AI", description: "ROS 2, control, estimation, perception and edge AI.", defaultWeight: 10, color: "var(--chart-6)" },
  { id: "fde", code: "G", name: "Applied AI & FDE", description: "LLM systems, RAG, agents, evals and customer-facing engineering.", defaultWeight: 10, color: "var(--chart-7)" },
  { id: "pro", code: "H", name: "Professional Skills", description: "Writing, reviewing, estimating, communicating and owning problems.", defaultWeight: 5, color: "var(--chart-8)" },
];
