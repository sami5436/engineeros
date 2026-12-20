import type { LessonSeed } from "../types";
import { aiprodLessons } from "./aiprod";
import { cppLessons } from "./cpp";
import { fdeLessons } from "./fde";
import { gpuLessons } from "./gpu";
import { linuxLessons } from "./linux";
import { proLessons } from "./pro";
import { roboticsLessons } from "./robotics";
import { rtosLessons } from "./rtos";

export const allLessons: LessonSeed[] = [
  ...cppLessons,
  ...rtosLessons,
  ...linuxLessons,
  ...aiprodLessons,
  ...gpuLessons,
  ...roboticsLessons,
  ...fdeLessons,
  ...proLessons,
];
