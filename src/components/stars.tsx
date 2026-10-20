import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({ value, onChange, size = 16 }: { value: number; onChange?: (n: number) => void; size?: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(n === value ? 0 : n)}
          className={cn(!onChange && "cursor-default")}
          aria-label={`${n} stars`}
        >
          <Star size={size} className={n <= value ? "fill-star text-star" : "text-border"} />
        </button>
      ))}
    </div>
  );
}
