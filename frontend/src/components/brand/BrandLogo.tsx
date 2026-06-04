import { Link } from "react-router-dom";

type BrandLogoProps = {
  to?: string;
  showWordmark?: boolean;
  size?: number; // pixel size of the square mark
  className?: string;
};

export function BrandLogo({ to = "/", showWordmark = true, size = 40, className }: BrandLogoProps) {
  const Mark = (
    <div
      className="grid place-items-center rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-fuchsia-500 text-white shadow-sm shadow-black/10 transition-transform group-active:scale-95"
      style={{ width: size, height: size }}
    >
      <span className="text-sm font-bold tracking-tight">FL</span>
    </div>
  );

  return (
    <Link
      to={to}
      aria-label="Go to homepage"
      className={`group inline-flex items-center gap-3 select-none no-underline outline-none focus:outline-none focus-visible:outline-none active:opacity-90 cursor-pointer ${className || ""}`}
      style={{ WebkitTapHighlightColor: "transparent" as any }}
    >
      {Mark}
      {showWordmark && <span className="text-lg font-semibold">FundLancer</span>}
    </Link>
  );
}

export default BrandLogo;
