import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const PUZZLE_TYPES = ["Riddles", "Math", "Logic", "Word Play", "Patterns"];

export default function LandingPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-16 px-6 py-16">
      <section className="flex flex-col items-center gap-6 text-center">
        <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs uppercase tracking-widest text-cyan-300">
          7 escape-room scenes, Medium-Easy to Hard
        </span>
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">EscapeVerse</h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Clear obstacles across a haunted mansion, a pirate ship, a space station and more.
          Solve a task, watch it clear, and move deeper into the scene.
        </p>
        <Button size="lg" nativeButton={false} render={<Link href="/levels" />}>
          Play now
        </Button>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">35 Tasks, 7 Scenes</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Clear 5 tasks and the scene opens up into the next.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pick Your Difficulty</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Jump straight into Medium-Easy, Medium, or Hard.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Auto-Save</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Your progress is saved in your browser.
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col items-center gap-4 text-center">
        <h2 className="text-sm uppercase tracking-widest text-muted-foreground">Puzzle types</h2>
        <div className="flex flex-wrap justify-center gap-2">
          {PUZZLE_TYPES.map((type) => (
            <span
              key={type}
              className="rounded-md border border-border bg-card px-3 py-1 text-sm text-foreground/80"
            >
              {type}
            </span>
          ))}
        </div>
      </section>
    </main>
  );
}
