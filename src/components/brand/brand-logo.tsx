import Image from "next/image";

type BrandLogoProps = {
  size?: number;
  className?: string;
};

export function BrandLogo({ size = 40, className = "" }: BrandLogoProps) {
  return (
    <Image
      src="/amnext-logo.png"
      alt="AMNEXT ACADEMY — BY AMERICAN NEXUS T."
      width={size}
      height={size}
      className={`shrink-0 object-contain ${className}`.trim()}
      unoptimized
      priority={size >= 36}
    />
  );
}
