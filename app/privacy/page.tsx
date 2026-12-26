import type { Metadata } from "next";
import PageShell from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Privacy Policy — riasly",
};

export default function PrivacyPage() {
  return (
    <PageShell className="mx-auto w-full max-w-3xl">
      <article className="space-y-6 rounded-card border border-edge bg-panel p-8 text-[15px] leading-relaxed text-mutedtext">
        <h1 className="text-3xl font-black tracking-tight text-softwhite">
          Privacy Policy
        </h1>
        <p>
          <strong className="text-softwhite">riasly</strong> collects only the minimum data
          needed to run your profile, authentication, and file hosting.
        </p>
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-softwhite">1. Data We Store</h2>
          <p>
            Account details (email, hashed password, handle), profile settings, uploaded file
            metadata, and active session records (hashed session token, user agent, IP) for
            security and revocation.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-softwhite">2. Third-Party Integrations</h2>
          <p>
            If you connect Google, GitHub, or Discord, we store only the provider link and
            tokens required for sign-in or your public Discord profile card. Public profile
            pages never expose your email or OAuth tokens.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-softwhite">3. Cookies &amp; Security</h2>
          <p>
            Essential HTTP-only cookies keep you signed in and remember your language choice.
            Private files are served only to their owner through authenticated API routes.
          </p>
        </section>
      </article>
    </PageShell>
  );
}
