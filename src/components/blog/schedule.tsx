"use client";
import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

const pad = (n: number) => String(n).padStart(2, "0");
const key = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const weekdays = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export function Schedule({ name, initial }: { name: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const picked = value ? new Date(value) : new Date();
  const [month, setMonth] = useState(
    () => new Date(picked.getFullYear(), picked.getMonth(), 1),
  );
  const today = new Date();
  const date = value.slice(0, 10);
  const [hour, minute] = (value ? value.slice(11, 16) : "09:00").split(":");
  const minutes = ["00", "15", "30", "45"];
  const first = new Date(month);
  // Monday-first grid: shift by the weekday index, not the locale's.
  const start = new Date(first);
  start.setDate(1 - ((first.getDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    return day;
  });
  const shift = (months: number) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + months, 1));
  const set = (day: string, time = `${hour}:${minute}`) =>
    setValue(`${day}T${time}`);
  return (
    <div
      className="schedule"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <input type="hidden" name={name} value={value} />
      <button
        type="button"
        className="schedule-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => {
          if (!open)
            e.currentTarget.scrollIntoView({
              block: "end",
              behavior: "instant",
            });
          setOpen(!open);
        }}
      >
        <CalendarDays size={17} aria-hidden="true" />
        <span>
          {value
            ? new Date(value).toLocaleString("en-GB", {
                weekday: "short",
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "No date chosen"}
        </span>
        <ChevronRight size={16} aria-hidden="true" />
      </button>
      {open && (
        <>
          <div
            className="schedule-scrim"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />
          <div
            className="schedule-panel"
            role="dialog"
            aria-label="Publish date and time"
          >
            <div className="schedule-head">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => shift(-1)}
              >
                <ChevronLeft size={16} />
              </button>
              <strong>
                {month.toLocaleString("en-GB", {
                  month: "long",
                  year: "numeric",
                })}
              </strong>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => shift(1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <div className="schedule-week" aria-hidden="true">
              {weekdays.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="schedule-grid">
              {days.map((day) => {
                const dayKey = key(day);
                return (
                  <button
                    key={dayKey}
                    type="button"
                    disabled={dayKey < key(today)}
                    data-today={dayKey === key(today) || undefined}
                    data-outside={
                      day.getMonth() !== month.getMonth() || undefined
                    }
                    aria-pressed={date === dayKey}
                    aria-label={day.toDateString()}
                    onClick={() => set(dayKey)}
                  >
                    {day.getDate()}
                  </button>
                );
              })}
            </div>
            <div className="schedule-time">
              <select
                aria-label="Hour"
                value={hour}
                onChange={(e) =>
                  set(date || key(today), `${e.target.value}:${minute}`)
                }
              >
                {Array.from({ length: 24 }, (_, i) => pad(i)).map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <span aria-hidden="true">:</span>
              <select
                aria-label="Minute"
                value={minute}
                onChange={(e) =>
                  set(date || key(today), `${hour}:${e.target.value}`)
                }
              >
                {(minutes.includes(minute)
                  ? minutes
                  : [...minutes, minute].sort()
                ).map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="button small"
                onClick={() => setOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
