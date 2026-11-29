import { useState } from "react";
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { vi } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { addDays, formatDay } from "@/lib/time";
import { cn } from "@/lib/utils";

// The calendar works with Date objects in the viewer's local time zone. To avoid off-by-one
// errors, dates are always built from the YYYY-MM-DD string (local midnight) and read back
// with getFullYear/getMonth/getDate, never through UTC.
function toDate(day: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

function toDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

interface DatePickerProps {
  /** Selected day, YYYY-MM-DD (Vietnam time). */
  day: string;
  /** Today in Vietnam time, YYYY-MM-DD. */
  today: string;
  /** How many days before and after today can be picked. */
  range?: number;
  className?: string;
}

/** Mobile: large outline buttons matching the date button; from sm up: compact ghost icons. */
const ARROW_CLASS =
  "size-12 border bg-background shadow-xs dark:border-input dark:bg-input/30 [&_svg:not([class*=size-])]:size-5 sm:size-9 sm:border-0 sm:bg-transparent sm:shadow-none sm:dark:bg-transparent sm:[&_svg:not([class*=size-])]:size-4";

/** Day picker for the home page: previous/next buttons around a popover calendar. */
export default function DatePicker({ day, today, range = 7, className }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const minDay = addDays(today, -range);
  const maxDay = addDays(today, range);
  const goTo = (target: string) => {
    if (target < minDay || target > maxDay || target === day) return;
    setOpen(false);
    window.location.href = target === today ? "/" : `/?d=${target}`;
  };

  return (
    <div className={cn("flex items-center gap-2 sm:gap-1", className)}>
      <Button variant="ghost" size="icon" className={ARROW_CLASS} aria-label="Ngày trước" disabled={day <= minDay} onClick={() => goTo(addDays(day, -1))}>
        <ChevronLeft />
      </Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="h-12 min-w-52 flex-1 justify-center text-base font-medium sm:h-9 sm:flex-none sm:justify-start sm:text-sm sm:font-normal"
            aria-label="Chọn ngày"
          >
            <CalendarIcon className="text-muted-foreground size-5 sm:size-4" />
            {formatDay(day)}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar
            mode="single"
            locale={vi}
            weekStartsOn={1}
            selected={toDate(day)}
            defaultMonth={toDate(day)}
            startMonth={toDate(minDay)}
            endMonth={toDate(maxDay)}
            disabled={[{ before: toDate(minDay) }, { after: toDate(maxDay) }]}
            today={toDate(today)}
            onSelect={(date) => date && goTo(toDay(date))}
            required
          />
        </PopoverContent>
      </Popover>
      <Button variant="ghost" size="icon" className={ARROW_CLASS} aria-label="Ngày sau" disabled={day >= maxDay} onClick={() => goTo(addDays(day, 1))}>
        <ChevronRight />
      </Button>
    </div>
  );
}
