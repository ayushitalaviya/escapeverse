import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Starfield } from "@/components/game/starfield";

const PUZZLE_TYPES = ["Riddles", "Math", "Logic", "Word Play", "Patterns"];

export default function LandingPage() {
  return (
    <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col gap-16 px-6 py-16">
      <Starfield />

      <section className="flex flex-col items-center gap-6 text-center">
        <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs uppercase tracking-widest text-cyan-300 backdrop-blur-md">
          7 escape-room scenes, Medium-Easy to Hard
        </span>
        <h1 className="text-5xl font-bold tracking-tight text-white drop-shadow-md sm:text-6xl">EscapeVerse</h1>
        <p className="max-w-xl text-lg text-white/85 drop-shadow-sm">
          Clear obstacles across a haunted mansion, a pirate ship, a space station and more.
          Solve a task, watch it clear, and move deeper into the scene.
        </p>
        <Button size="lg" nativeButton={false} render={<Link href="/levels" />}>
          Play now
        </Button>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Card className="border-white/10 bg-black/35 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-base text-white">35 Tasks, 7 Scenes</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-white/70">
            Clear 5 tasks and the scene opens up into the next.
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-black/35 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-base text-white">Pick Your Difficulty</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-white/70">
            Jump straight into Medium-Easy, Medium, or Hard.
          </CardContent>
        </Card>
        <Card className="border-white/10 bg-black/35 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="text-base text-white">Auto-Save</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-white/70">
            Your progress is saved in your browser.
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col items-center gap-4 text-center">
        <h2 className="text-sm uppercase tracking-widest text-white/60">Puzzle types</h2>
        <div className="flex flex-wrap justify-center gap-2">
          {PUZZLE_TYPES.map((type) => (
            <span
              key={type}
              className="rounded-md border border-white/10 bg-black/30 px-3 py-1 text-sm text-white/80 backdrop-blur-md"
            >
              {type}
            </span>
          ))}
        </div>
      </section>
    </main>
  );
}
