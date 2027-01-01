import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Admin Console",
    template: "%s | SB Ultra Admin",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-[calc(100vh-4rem)] bg-[#f8fafc]">{children}</div>;
}
