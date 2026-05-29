import brandLogo from "@/assets/000.png";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  markOnly?: boolean;
}

export const BrandLogo = ({ className, markOnly = false }: BrandLogoProps) => (
  <span
    aria-label="AstroVotes"
    className={cn(
      "block shrink-0 bg-center bg-no-repeat",
      markOnly ? "h-10 w-10" : "h-10 w-36",
      className
    )}
    style={{
      backgroundImage: `url(${brandLogo})`,
      backgroundSize: markOnly ? "600% auto" : "150% auto",
      backgroundPosition: markOnly ? "27% 51%" : "center",
    }}
  />
);
