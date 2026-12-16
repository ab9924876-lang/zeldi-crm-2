import { BottomNav, SideNav } from "@/components/nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:pr-64">
      <SideNav />
      <main className="pb-safe">{children}</main>
      <BottomNav />
    </div>
  );
}
