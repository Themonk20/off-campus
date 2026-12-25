import Image from "next/image";
import Link from "next/link";

export function AuthUtilityPage({ title, description, children }: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-surface px-gutter-lg py-gutter-xl text-on-surface">
      <div className="mx-auto max-w-md">
        <Link href="/" aria-label="Off Campus home" className="inline-flex">
          <Image src="/landing/wordmark.webp" alt="" width={320} height={94} className="h-8 w-auto" />
        </Link>
        <section className="mt-section-sm flex flex-col gap-gutter-lg">
          <div>
            <h1 className="font-display text-headline-lg-mobile md:text-headline-lg">{title}</h1>
            {description && <p className="mt-2 text-body-md text-on-surface-muted">{description}</p>}
          </div>
          {children}
          <Link href="/login" className="w-fit text-label-lg underline underline-offset-4">Back to log in</Link>
        </section>
      </div>
    </main>
  );
}
