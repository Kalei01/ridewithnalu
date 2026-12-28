/** What the home page shows before the app has started; search engines read this. */
export function HomeFirstPaint() {
  return (
    <main className="min-h-dvh bg-background px-5 pt-[9.25rem] text-foreground">
      <div className="mx-auto max-w-[680px]">
        <p className="text-2xl font-black tracking-tight">Nalu</p>
        <h1 className="mt-4 text-xl font-bold leading-7">
          Drive, TheBus or Skyline? See the fastest way right now.
        </h1>
        <p className="mt-2 text-base text-muted-foreground">
          Your Oʻahu commute: live traffic and accidents, the fastest way there, and when to leave.
        </p>
        <p className="mt-6 text-sm text-muted-foreground">Getting things ready…</p>
      </div>
    </main>
  );
}
