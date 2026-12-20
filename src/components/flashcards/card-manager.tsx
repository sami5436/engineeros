"use client";

import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { addSkillCards, createFlashcard, deleteFlashcard } from "@/app/actions/learning";
import { Panel } from "@/components/common/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface Card {
  id: number;
  front: string;
  back: string;
  own: boolean;
  skill: string | null;
  dueInDays: number;
  intervalDays: number;
}

export function CardManager({ skills, cards }: { skills: { id: string; name: string; track: string }[]; cards: Card[] }) {
  const [q, setQ] = useState("");
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [skillId, setSkillId] = useState("");
  const [deckSkill, setDeckSkill] = useState("");
  const [pending, start] = useTransition();
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? cards.filter((c) => `${c.front} ${c.back} ${c.skill ?? ""}`.toLowerCase().includes(t)) : cards;
  }, [q, cards]);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Write a card">
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                try {
                  await createFlashcard({ front, back, skillId: skillId || null });
                  setFront("");
                  setBack("");
                  toast.success("Card added and due now.");
                } catch {
                  toast.error("Front needs 3+ characters and back can't be empty.");
                }
              });
            }}
          >
            <Input value={front} onChange={(e) => setFront(e.target.value)} placeholder="Question" aria-label="Card front" maxLength={1000} />
            <Textarea value={back} onChange={(e) => setBack(e.target.value)} placeholder="Answer (markdown ok)" aria-label="Card back" className="min-h-16 text-sm" maxLength={3000} />
            <div className="flex gap-2">
              <select value={skillId} onChange={(e) => setSkillId(e.target.value)} aria-label="Skill" className="h-8 min-w-0 flex-1 rounded-lg border bg-background px-2 text-xs">
                <option value="">No skill</option>
                {skills.map((k) => <option key={k.id} value={k.id}>{k.track}: {k.name}</option>)}
              </select>
              <Button type="submit" size="sm" disabled={pending || !front.trim() || !back.trim()}><Plus /> Add</Button>
            </div>
          </form>
        </Panel>
        <Panel title="Add a skill's cards">
          <p className="mb-2 text-xs text-muted-foreground">Pull in a skill&apos;s seeded cards without finishing its lesson first (e.g. for topics you already know).</p>
          <div className="flex gap-2">
            <select value={deckSkill} onChange={(e) => setDeckSkill(e.target.value)} aria-label="Skill deck" className="h-8 min-w-0 flex-1 rounded-lg border bg-background px-2 text-xs">
              <option value="">Choose a skill</option>
              {skills.map((k) => <option key={k.id} value={k.id}>{k.track}: {k.name}</option>)}
            </select>
            <Button
              size="sm"
              variant="outline"
              disabled={!deckSkill || pending}
              onClick={() => start(async () => { const n = await addSkillCards(deckSkill); toast.success(`Added ${n} cards.`); })}
            >
              Add
            </Button>
          </div>
        </Panel>
      </div>
      {cards.length > 0 && (
        <Panel title={`Cards (${filtered.length})`} action={<Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="h-7 w-44 text-xs" aria-label="Search cards" />} bodyClassName="p-0">
          <ul className="max-h-[480px] divide-y overflow-y-auto">
            {filtered.slice(0, 200).map((c) => (
              <li key={c.id} className="group flex items-start gap-3 px-3.5 py-2">
                <div className="min-w-0 flex-1">
                  <div className="text-sm">{c.front}</div>
                  <div className="line-clamp-1 text-xs text-muted-foreground">{c.back}</div>
                </div>
                <div className="shrink-0 text-right text-[11px] text-muted-foreground">
                  <div>{c.skill ?? "Your card"}</div>
                  <div className="tabular">{c.dueInDays <= 0 ? "Due" : `in ${c.dueInDays}d`}</div>
                </div>
                <button
                  onClick={() => start(async () => { await deleteFlashcard(c.id); })}
                  aria-label={c.own ? "Delete card" : "Remove from deck"}
                  title={c.own ? "Delete card" : "Remove from deck"}
                  className="rounded p-1 text-muted-foreground opacity-0 hover:bg-muted group-hover:opacity-100 focus:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
