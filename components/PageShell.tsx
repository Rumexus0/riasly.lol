import Navbar from "./Navbar";
import Footer from "./Footer";
import Container from "./ui/Container";
import { getVerifiedSessionUserId } from "@/lib/auth-session";

export default async function PageShell({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const userId = await getVerifiedSessionUserId();
  const isLoggedIn = !!userId;

  return (
    <>
      <Navbar isLoggedIn={isLoggedIn} />
      <main className="flex min-h-[70vh] flex-col py-14">
        <Container className={className}>{children}</Container>
      </main>
      <Footer />
    </>
  );
}
