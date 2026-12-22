import type { DrillUnitSeed } from "../types";
import { aiprodDrill } from "./aiprod";
import { cppDrill } from "./cpp";
import { fdeDrill } from "./fde";
import { gpuDrill } from "./gpu";
import { linuxDrill } from "./linux";
import { proDrill } from "./pro";
import { roboticsDrill } from "./robotics";
import { rtosDrill } from "./rtos";

// Skills without a unit yet fall back to their lesson quiz questions in the drill.
export const allDrillUnits: DrillUnitSeed[] = [...cppDrill, ...rtosDrill, ...linuxDrill, ...aiprodDrill, ...gpuDrill, ...roboticsDrill, ...fdeDrill, ...proDrill];
