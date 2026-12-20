export const JOURNAL_CATEGORIES = [
  "problem solved",
  "concept learned",
  "automation created",
  "bug investigated",
  "code quality",
  "time saved",
  "positive feedback",
  "technical ownership",
  "challenge overcome",
  "measurable impact",
] as const;

export const COMPETENCIES = ["technical depth", "execution", "ownership", "communication", "collaboration", "debugging", "quality", "impact", "learning", "mentoring"] as const;

export const selectClass =
  "h-8 w-full rounded-lg border border-input bg-background px-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

export const JOURNAL_NOTICE = "Write in sanitized, non-confidential language. No project codenames, customer names, or internal details.";
