import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({ n, className }: { n: number; className?: string }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${n} of 3 stars`}>
      {[1, 2, 3].map((i) => <Star key={i} className={cn("size-3.5", i <= n ? "fill-primary text-primary" : "text-muted-foreground/40", className)} />)}
    </span>
  );
}
