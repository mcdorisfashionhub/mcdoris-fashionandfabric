import Image from "next/image";

export default function Emblem({ className = "" }: { className?: string }) {
  return (
    <Image
      src="/emblem.png.png"
      alt="McDoris Fashion & Fabrics, since 2001"
      width={640}
      height={640}
      className={className}
    />
  );
}