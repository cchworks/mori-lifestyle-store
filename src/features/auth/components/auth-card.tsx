import { Moko, type MokoMood } from "@/components/illustrations/moko";
import { Container } from "@/components/layout/section";

interface AuthCardProps {
  eyebrow: { jp: string; label: string };
  title: string;
  body?: string;
  mood?: MokoMood;
  children: React.ReactNode;
  /** Links under the card, e.g. "還沒有帳號？立即註冊" */
  footer?: React.ReactNode;
}

/** Centred card shared by login / register / password pages. Static: safe for the prerendered shell. */
export function AuthCard({ eyebrow, title, body, mood = "wave", children, footer }: AuthCardProps) {
  return (
    <Container className="flex justify-center py-10 md:py-16">
      <div className="flex w-full max-w-md flex-col gap-5">
        <div className="relative rounded-xl bg-surface p-6 shadow-soft sm:p-8">
          <Moko mood={mood} className="absolute -top-9 right-6 w-16" />
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-sakura-100 px-3 py-1 font-display text-caption font-extrabold tracking-[0.08em] text-sakura-800">
            <span lang="ja" aria-hidden className="tracking-normal">
              {eyebrow.jp}
            </span>
            <span aria-hidden className="size-1 rounded-full bg-current opacity-60" />
            {eyebrow.label}
          </p>
          <h1 className="mt-3 text-h2 font-extrabold">{title}</h1>
          {body && <p className="mt-2 text-body text-fg-muted">{body}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="text-center text-body-sm text-fg-muted">{footer}</div>}
      </div>
    </Container>
  );
}

export function AuthFormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div role="status" className="flex flex-col gap-5" aria-busy>
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <div className="h-4 w-20 animate-pulse rounded-sm bg-surface-sunken motion-reduce:animate-none" />
          <div className="h-12 animate-pulse rounded-md bg-surface-sunken motion-reduce:animate-none" />
        </div>
      ))}
      <div className="h-14 animate-pulse rounded-full bg-surface-sunken motion-reduce:animate-none" />
    </div>
  );
}
