import { redirect } from "next/navigation";

// Payments and redeem codes are disabled; keep the route reserved and redirect.
export default function RedeemPage() {
  redirect("/dashboard");
}
