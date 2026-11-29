import { useState } from "react";
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { vi } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { addDays, formatDay } from "@/lib/time";
import { cn } from "@/lib/utils";

// Lịch làm việc với Date theo giờ máy người xem, nên luôn dựng Date từ chuỗi YYYY-MM-DD
// (nửa đêm giờ địa phương) và đọc lại bằng getFullYear/getMonth/getDate, không qua UTC.
const toDate = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

interface Props { day: string; today: string; range?: number; className?: string }

export default function DatePicker({ day, today, range = 7, className }: Props) {
  const [open, setOpen] = useState(false);
  const minDay = addDays(today, -range);
  const maxDay = addDays(today, range);
  const go = (d: string) => {
    if (d < minDay || d > maxDay || d === day) return;
    setOpen(false);
    window.location.href = d === today ? "/" : `/?d=${d}`;
  };

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Button variant="ghost" size="icon" aria-label="Ngày trước" disabled={day <= minDay} onClick={() => go(addDays(day, -1))}>
        <ChevronLeft />
      </Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="min-w-52 flex-1 justify-start font-normal sm:flex-none" aria-label="Chọn ngày">
            <CalendarIcon className="text-muted-foreground" />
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
            onSelect={(date) => date && go(toDay(date))}
            required
          />
        </PopoverContent>
      </Popover>
      <Button variant="ghost" size="icon" aria-label="Ngày sau" disabled={day >= maxDay} onClick={() => go(addDays(day, 1))}>
        <ChevronRight />
      </Button>
    </div>
  );
}
