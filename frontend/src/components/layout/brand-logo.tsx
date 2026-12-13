import Image from "next/image";

/**
 * Shared PaperTalk brand mark + wordmark rendered in navigation and auth headers.
 */
export function BrandLogo() {
  return (
    <>
      <Image
        src="/icon.svg"
        alt=""
        width={32}
        height={32}
        unoptimized
        className="h-8 w-8 shrink-0 rounded-[10px]"
      />
      <span className="font-[family-name:var(--font-heading)] text-[18px] font-semibold tracking-tight text-[var(--app-foreground)]">
        PaperTalk
      </span>
    </>
  );
}
