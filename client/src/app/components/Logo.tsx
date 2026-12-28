import Link from "next/link";
import Image from "next/image";

export default function Logo() {
  return (
    <Link href="/" aria-label="McDoris Fashion & Fabrics, home" className="inline-block">
      <Image
        src="/logos.png.png"
        alt="McDoris Fashion & Fabrics"
        width={1002}
        height={380}
        priority
        className="h-12 w-auto md:h-14"
      />
    </Link>
  );
}