import * as React from "react"
import { format } from "date-fns"
import { CalendarDays, Clock } from "lucide-react"

import { cn } from "@/lib/utils"
import { Calendar } from "@/components2/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components2/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components2/ui/select"

/**
 * Date (and optional time) picker built from shadcn Calendar + Popover + Select.
 * `value` is a local string: "YYYY-MM-DD" or, with `withTime`, "YYYY-MM-DDTHH:mm"
 * (the same format <input type="datetime-local"> used). `onChange` receives an
 * event-like { target: { name, value } } so existing form handlers keep working.
 */
const pad = (n) => String(n).padStart(2, "0")
// 12-hour clock in the picker; the stored value is still 24-hour "HH:mm".
const hours = Array.from({ length: 12 }, (_, i) => pad(i + 1))
const minutes = Array.from({ length: 12 }, (_, i) => pad(i * 5))

/** ISO timestamp -> local "YYYY-MM-DDTHH:mm" (what the picker stores). */
export const toLocalInput = (iso) => {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function parse(value) {
  if (!value) return null
  const [date, time = "00:00"] = value.split("T")
  const [y, m, d] = date.split("-").map(Number)
  const [hh, mm] = time.split(":").map(Number)
  const out = new Date(y, m - 1, d, hh || 0, mm || 0)
  return Number.isNaN(out.getTime()) ? null : out
}

export function DateTimePicker({ id, name, value, onChange, withTime = false, placeholder, className, required, fallback, minDate }) {
  const [open, setOpen] = React.useState(false)
  const current = parse(value)
  // With no value yet, new picks start at `fallback` (e.g. the start time for an end field), else 09:00.
  const base = current ?? parse(fallback)
  const h24 = base ? base.getHours() : 9
  const hh = pad(h24 % 12 || 12)
  const ampm = h24 >= 12 ? "PM" : "AM"
  const mm = base ? pad(Math.floor(base.getMinutes() / 5) * 5) : "00"

  // h is the 12-hour value "01".."12"; ap is "AM" or "PM".
  // Days before `minDate` ("YYYY-MM-DD..." string) cannot be picked, for example an end before the start.
  const minDay = parse(minDate)
  if (minDay) minDay.setHours(0, 0, 0, 0)
  const emit = (date, h, m, ap = ampm) => {
    const h24Out = pad((Number(h) % 12) + (ap === "PM" ? 12 : 0))
    const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    onChange?.({ target: { name, value: withTime ? `${day}T${h24Out}:${m}` : day } })
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          aria-required={required}
          className={cn(
            "flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-ink/15 bg-paper/40 px-3 text-left text-sm transition-colors focus:border-moss focus:outline-none focus:ring-2 focus:ring-moss/15",
            !current && "text-ink-mute",
            className
          )}
        >
          <span className="truncate">
            {current ? format(current, withTime ? "EEE, d MMM yyyy · h:mm a" : "EEE, d MMM yyyy") : placeholder || (withTime ? "Pick date and time" : "Pick a date")}
          </span>
          <CalendarDays className="h-4 w-4 shrink-0 text-ink-mute" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto">
        <Calendar
          mode="single"
          selected={current ?? undefined}
          defaultMonth={current ?? minDay ?? undefined}
          disabled={minDay ? { before: minDay } : undefined}
          onSelect={(d) => {
            if (!d) return
            emit(d, hh, mm)
            if (!withTime) setOpen(false)
          }}
          initialFocus
        />
        {withTime && (
          <div className="flex items-center gap-2 border-t border-ink/10 p-3">
            <Clock className="h-4 w-4 text-ink-mute" aria-hidden />
            <Select value={hh} onValueChange={(h) => emit(current ?? new Date(), h, mm)}>
              <SelectTrigger className="h-9 w-[72px]" aria-label="Hour"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-56">{hours.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
            </Select>
            <span className="text-ink-mute">:</span>
            <Select value={mm} onValueChange={(m) => emit(current ?? new Date(), hh, m)}>
              <SelectTrigger className="h-9 w-[72px]" aria-label="Minute"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-56">{minutes.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={ampm} onValueChange={(a) => emit(current ?? new Date(), hh, mm, a)}>
              <SelectTrigger className="h-9 w-[76px]" aria-label="AM or PM"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="AM">AM</SelectItem><SelectItem value="PM">PM</SelectItem></SelectContent>
            </Select>
            <button type="button" onClick={() => setOpen(false)} className="btn btn-moss ml-auto h-9 px-4">Done</button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
