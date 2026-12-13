import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type StatAccent = "blue" | "emerald" | "violet" | "amber";

const ACCENT_STYLES: Record<
  StatAccent,
  { iconBg: string; stroke: string; fill: string }
> = {
  blue: {
    iconBg: "bg-blue-100 text-blue-600",
    stroke: "#3b82f6",
    fill: "#dbeafe",
  },
  emerald: {
    iconBg: "bg-emerald-100 text-emerald-600",
    stroke: "#10b981",
    fill: "#d1fae5",
  },
  violet: {
    iconBg: "bg-violet-100 text-violet-600",
    stroke: "#8b5cf6",
    fill: "#ede9fe",
  },
  amber: {
    iconBg: "bg-amber-100 text-amber-600",
    stroke: "#f59e0b",
    fill: "#fef3c7",
  },
};

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: StatAccent;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "blue",
}: StatCardProps) {
  const styles = ACCENT_STYLES[accent];

  return (
    <Card className="relative overflow-hidden border-slate-200/80">
      <CardContent className="flex items-start gap-4 p-5">
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
            styles.iconBg
          )}
        >
          <Icon className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            {title}
          </p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
