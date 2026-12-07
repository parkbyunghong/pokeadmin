import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock } from 'lucide-react';

interface DateTimePickerProps {
  id?: string;
  value: string; // 'YYYY.MM.DD HH:mm'
  onChange: (next: string) => void;
  placeholder?: string;
  compact?: boolean;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseDateTime(str: string): {
  year: number;
  month: number; // 0-indexed
  day: number;
  hour: number;
  minute: number;
} {
  const match = str.trim().match(/^(\d{4})\.(\d{2})\.(\d{2})\s+(\d{2}):(\d{2})$/);
  if (match) {
    return {
      year: Number(match[1]),
      month: Number(match[2]) - 1,
      day: Number(match[3]),
      hour: Number(match[4]),
      minute: Number(match[5]),
    };
  }
  return { year: 2026, month: 11, day: 3, hour: 14, minute: 0 };
}

function formatDateTime(parts: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}): string {
  return `${parts.year}.${pad2(parts.month + 1)}.${pad2(parts.day)} ${pad2(parts.hour)}:${pad2(parts.minute)}`;
}

export function DateTimePicker({
  id,
  value,
  onChange,
  placeholder = '날짜 및 시간 선택',
  compact = false,
}: DateTimePickerProps) {
  const [open, setOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number } | null>(
    null,
  );
  const parsed = useMemo(() => parseDateTime(value), [value]);

  const [viewYear, setViewYear] = useState(parsed.year);
  const [viewMonth, setViewMonth] = useState(parsed.month);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setViewYear(parsed.year);
    setViewMonth(parsed.month);

    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const popWidth = Math.min(368, window.innerWidth - 24);
      const popHeight = 296;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top =
        spaceBelow >= popHeight + 8
          ? rect.bottom + 6
          : Math.max(12, rect.top - popHeight - 6);
      const left = Math.min(
        Math.max(12, rect.left),
        window.innerWidth - popWidth - 12,
      );
      setPopoverPos({ top, left });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, parsed.year, parsed.month]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!popoverRef.current || !popoverRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const calendarDays = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectDate = (day: number) => {
    onChange(
      formatDateTime({
        year: viewYear,
        month: viewMonth,
        day,
        hour: parsed.hour,
        minute: parsed.minute,
      }),
    );
  };

  const selectHour = (hour: number) => {
    onChange(formatDateTime({ ...parsed, hour }));
  };

  const selectMinute = (minute: number) => {
    onChange(formatDateTime({ ...parsed, minute }));
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`flex w-full items-center justify-between rounded-lg border bg-white text-left font-medium tabular-nums outline-none transition-colors ${
          compact
            ? 'h-[38px] px-3 text-[13.5px]'
            : 'h-[42px] px-3.5 text-[14.5px]'
        } ${
          open
            ? 'border-[#1e7a68] ring-2 ring-[#1e7a68]/15'
            : 'border-[#cfd8e3] hover:border-[#b8c4d4]'
        } ${value ? 'text-[#0d1c3d]' : 'text-[#94a3b8]'}`}
      >
        <span className="truncate">{value || placeholder}</span>
        <Calendar className="h-4 w-4 shrink-0 text-[#64748b]" />
      </button>

      {open && popoverPos && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="날짜 및 시간 선택"
          style={{ top: popoverPos.top, left: popoverPos.left }}
          className="fixed z-[60] w-[min(368px,calc(100vw-24px))] overflow-hidden rounded-xl border border-[#d3dce6] bg-white shadow-2xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-[224px_1fr]">
            {/* Calendar Pane */}
            <div className="border-b border-[#e5ebf2] p-3.5 sm:border-r sm:border-b-0">
              <div className="mb-2.5 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="이전 달"
                  className="rounded-md p-1 text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0d1c3d]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-[13.5px] font-bold text-[#0d1c3d]">
                  {viewYear}년 {viewMonth + 1}월
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="다음 달"
                  className="rounded-md p-1 text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0d1c3d]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold text-[#64748b]">
                {WEEKDAYS.map((day, i) => (
                  <div
                    key={day}
                    className={`py-1 ${
                      i === 0 ? 'text-[#ef4444]' : i === 6 ? 'text-[#2563eb]' : ''
                    }`}
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-0.5 text-center text-[12.5px]">
                {calendarDays.map((day, idx) => {
                  if (day === null) {
                    return <div key={`empty-${idx}`} className="h-7" />;
                  }
                  const isSelected =
                    viewYear === parsed.year &&
                    viewMonth === parsed.month &&
                    day === parsed.day;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => selectDate(day)}
                      className={`flex h-7 w-7 mx-auto items-center justify-center rounded-full font-medium tabular-nums transition-colors ${
                        isSelected
                          ? 'bg-[#1e7a68] font-bold text-white'
                          : 'text-[#1e293b] hover:bg-[#e6f7ef] hover:text-[#166e5e]'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time Selection Pane */}
            <div className="flex flex-col p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[12px] font-bold text-[#0d1c3d]">
                <Clock className="h-3.5 w-3.5 text-[#1e7a68]" />
                <span>시간 선택</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {/* Hours */}
                <div>
                  <div className="mb-1 text-center text-[11px] font-semibold text-[#64748b]">
                    시
                  </div>
                  <div className="h-[172px] space-y-0.5 overflow-y-auto pr-0.5">
                    {HOURS.map((h) => {
                      const active = h === parsed.hour;
                      return (
                        <button
                          key={h}
                          type="button"
                          onClick={() => selectHour(h)}
                          className={`w-full rounded-md py-1 text-center text-[12.5px] tabular-nums transition-colors ${
                            active
                              ? 'bg-[#1e7a68] font-bold text-white'
                              : 'text-[#334155] hover:bg-[#e6f7ef]'
                          }`}
                        >
                          {pad2(h)}시
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Minutes */}
                <div>
                  <div className="mb-1 text-center text-[11px] font-semibold text-[#64748b]">
                    분
                  </div>
                  <div className="h-[172px] space-y-0.5 overflow-y-auto pr-0.5">
                    {MINUTES.map((m) => {
                      const active = m === parsed.minute;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => selectMinute(m)}
                          className={`w-full rounded-md py-1 text-center text-[12.5px] tabular-nums transition-colors ${
                            active
                              ? 'bg-[#1e7a68] font-bold text-white'
                              : 'text-[#334155] hover:bg-[#e6f7ef]'
                          }`}
                        >
                          {pad2(m)}분
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Popover Footer */}
          <div className="flex items-center justify-between border-t border-[#e5ebf2] bg-[#f8fafc] px-3.5 py-2.5">
            <span className="text-[12.5px] font-semibold text-[#1e7a68] tabular-nums">
              {value}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md bg-[#1e7a68] px-3.5 py-1 text-[12.5px] font-semibold text-white hover:bg-[#176455]"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
