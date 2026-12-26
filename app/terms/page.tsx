import type { Metadata } from "next";
import PageShell from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Terms of Service — riasly",
};

export default function TermsPage() {
  return (
    <PageShell className="mx-auto w-full max-w-3xl">
      <article className="space-y-6 rounded-card border border-edge bg-panel p-8 text-[15px] leading-relaxed text-mutedtext">
        <h1 className="text-3xl font-black tracking-tight text-softwhite">
          Terms of Service
        </h1>
        <p>
          By creating an account or using <strong className="text-softwhite">riasly</strong>,
          you agree to follow these terms and all applicable laws.
        </p>
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-softwhite">1. Accounts &amp; Handles</h2>
          <p>
            You are responsible for keeping your credentials and 2FA codes secure. Handles are
            assigned first-come, first-served; impersonation and abuse may result in removal.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-softwhite">2. User Content &amp; Files</h2>
          <p>
            You keep ownership of the links, text, and files you upload. Do not upload malware,
            illegal material, or content that violates someone else&apos;s rights.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-softwhite">3. Service Availability</h2>
          <p>
            The service is provided &ldquo;as is&rdquo; without warranty. Features and limits
            may change as the platform evolves.
          </p>
        </section>
      </article>
    </PageShell>
  );
}
