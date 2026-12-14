import Link from "next/link";

interface WordmarkProps {
  href?: string;
  className?: string;
}

export function Wordmark({ href = "/", className = "" }: WordmarkProps) {
  return (
    <Link
      href={href}
      aria-label="EVERLETTER — Home"
      className={`group inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fcf8f3] rounded-md ${className}`}
    >
      <span
        aria-hidden="true"
        className="wax-seal-gradient relative flex h-8 w-8 items-center justify-center rounded-full text-[#fcf8f3] transition-transform duration-300 group-hover:scale-105"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 fill-none stroke-current"
          strokeWidth={1.6}
        >
          <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-9Z" />
          <path d="m5 7 7 5.2L19 7" />
        </svg>
      </span>
      <span className="font-display text-xl font-semibold tracking-[0.18em] text-[#2d1f24] sm:text-2xl">
        EVERLETTER
      </span>
    </Link>
  );
}
