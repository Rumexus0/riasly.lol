export default function Loading() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="relative flex items-center justify-center">
        <div className="h-12 w-12 rounded-full border-2 border-edge border-t-plumborder animate-spin" />
        <div
          aria-hidden
          className="pointer-events-none absolute h-16 w-16 rounded-full bg-plum/20 blur-xl animate-pulse"
        />
      </div>
    </div>
  );
}
