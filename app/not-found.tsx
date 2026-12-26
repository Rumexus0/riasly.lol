import Link from "next/link";
import PageShell from "@/components/PageShell";

export default function NotFound() {
  return (
    <PageShell className="mx-auto flex max-w-lg flex-col items-center justify-center text-center">
      <div className="rounded-card border border-edge bg-panel p-10 sm:p-12">
        <span className="inline-block rounded-micro bg-plum px-3 py-1 text-xs font-bold uppercase tracking-widest text-softwhite">
          404
        </span>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-softwhite sm:text-4xl">
          Page not found
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-mutedtext">
          The page or profile you are looking for doesn&apos;t exist, was renamed, or is no longer available.
        </p>
        <div className="mt-8">
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-pill border border-plumborder bg-plum px-6 text-sm font-medium text-softwhite transition-colors hover:bg-aubergine"
          >
            Back to home
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
