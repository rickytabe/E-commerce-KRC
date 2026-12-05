import type { Metadata } from "next";
import { AccountSoon } from "@/components/store/account-pages";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return <AccountSoon />;
}
