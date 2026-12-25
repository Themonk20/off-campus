import Image from "next/image";
import type { AiProvider } from "@/shared/ai";

export function AiLogo({ provider, size = 22 }: { provider: AiProvider; size?: number }) {
  return <Image src={`/ai/${provider}.svg`} alt="" width={size} height={size} unoptimized className="shrink-0 object-contain" />;
}
