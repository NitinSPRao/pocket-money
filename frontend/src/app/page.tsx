import Image from "next/image";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 p-8">
      <Image
        src="/logo.png"
        alt="Pocket Money"
        width={64}
        height={64}
        priority
        className="rounded-xl"
      />
      <div className="text-center">
        <h1 className="text-2xl font-black italic text-accent tracking-tight">
          POCKET MONEY
        </h1>
        <p className="mt-1 text-sm text-text-secondary">Coming soon.</p>
      </div>
    </main>
  );
}
