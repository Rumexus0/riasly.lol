import Navbar from "./Navbar";
import Footer from "./Footer";
import { getVerifiedSessionUserId } from "@/lib/auth-session";

export default async function AppShell({ children }: { children: React.ReactNode }) {
  const userId = await getVerifiedSessionUserId();
  const isLoggedIn = !!userId;

  return (
    <>
      <Navbar isLoggedIn={isLoggedIn} />
      <main className="relative flex min-h-[70vh] items-center justify-center overflow-hidden py-16">
        <div
          className="pointer-events-none absolute inset-0 -z-10 bg-plumradial"
          aria-hidden
        />
        {children}
      </main>
      <Footer />
    </>
  );
}
