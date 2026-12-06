import type { Metadata } from "next";
import { TrackView } from "@/components/store/my-orders";

export const metadata: Metadata = { title: "Track your order", robots: { index: false } };

export default function TrackPage() {
  return <TrackView />;
}
