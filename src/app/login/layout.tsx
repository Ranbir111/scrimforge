import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Account & Arena",
  robots: { index: false, follow: false },
};

export default function PrivateNoIndexLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
