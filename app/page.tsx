import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Features from "@/components/Features";
import Stats from "@/components/Stats";
import ClaimProfile from "@/components/ClaimProfile";
import Pricing from "@/components/Pricing";
import FAQ from "@/components/FAQ";
import Footer from "@/components/Footer";
import { getVerifiedSessionUserId } from "@/lib/auth-session";

export default async function Home() {
  const userId = await getVerifiedSessionUserId();
  const isLoggedIn = !!userId;

  return (
    <>
      <Navbar isLoggedIn={isLoggedIn} />
      <main>
        <Hero isLoggedIn={isLoggedIn} />
        <Features />
        <Stats />
        <ClaimProfile />
        <Pricing />
        <FAQ />
      </main>
      <Footer />
    </>
  );
}
