import { LoginForm } from "./login-form";
import { Logo, ContactBar, Bokeh } from "@/components/brand";

export const metadata = { title: "כניסה" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <div className="relative flex-1 overflow-hidden bg-hero px-8 pt-16 pb-24 text-white rounded-br-[120px]">
        <Bokeh />
        <h1 className="relative font-display text-5xl font-extrabold leading-[1.05] drop-shadow">ככה<br />עושים<br />שמח!</h1>
        <p className="relative mt-4 text-lg text-white/90">מערכת הניהול של זלדי – לקוחות, אירועים וגבייה במקום אחד.</p>
      </div>
      <div className="mx-auto w-full max-w-sm px-6 py-8">
        <div className="mb-6 flex justify-center"><Logo size={120} /></div>
        <LoginForm next={next} />
      </div>
      <ContactBar />
    </div>
  );
}
