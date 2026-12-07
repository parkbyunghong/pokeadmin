import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';

export function PageHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
      <h1 className="text-[21px] font-bold tracking-[-0.025em] text-[#0d1c3d] sm:text-[26px]">
        {title}
      </h1>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex h-[36px] shrink-0 items-center justify-center rounded-lg bg-[#1e7a68] px-3.5 text-[13px] font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-[#176455] active:bg-[#135347] sm:h-[42px] sm:px-5 sm:text-[14px]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/**
 * Responsive Filter Bar Container:
 * - Desktop (md+): Renders the exact 2-row filter card (filters row + search row).
 * - Mobile (< md): Shows search row immediately with a compact "상세 필터" toggle for date & dropdowns.
 */
export function FilterCard({
  filters,
  searchRow,
  activeFilterCount = 0,
}: {
  filters: ReactNode;
  searchRow: ReactNode;
  activeFilterCount?: number;
}) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  return (
    <section className="rounded-xl border border-[#e3e9f0] bg-[#f9fbfd] p-3.5 sm:px-5 sm:py-4">
      {/* Desktop: Always show filter row on top */}
      <div className="hidden flex-wrap items-center gap-x-5 gap-y-3 md:flex">
        {filters}
      </div>

      {/* Search Row */}
      <div className="md:mt-3.5">{searchRow}</div>

      {/* Mobile: Collapsible Detailed Filters Toggle */}
      <div className="mt-2.5 md:hidden">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((prev) => !prev)}
          className="flex w-full items-center justify-between rounded-lg border border-[#dce3ec] bg-white px-3 py-2 text-[13px] font-medium text-[#334155]"
        >
          <span className="flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#1e7a68]" />
            <span>기간 · 상태 상세 필터</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#e3f8ee] px-1.5 py-0.5 text-[11px] font-bold text-[#166e5e]">
                {activeFilterCount}
              </span>
            )}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[#64748b] transition-transform ${
              mobileFiltersOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {mobileFiltersOpen && (
          <div className="mt-3 flex flex-col gap-3 border-t border-[#e5ebf2] pt-3">
            {filters}
          </div>
        )}
      </div>
    </section>
  );
}

export function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div
      className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5"
      ref={containerRef}
    >
      <span className="text-[13px] font-semibold whitespace-nowrap text-[#1e293b] sm:text-[13.5px]">
        {label}
      </span>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={open}
          className="flex h-[36px] w-full items-center justify-between gap-3 rounded-md border border-[#d6dee8] bg-white px-3 text-[13.5px] text-[#0f1d3d] outline-none transition-colors hover:border-[#b8c4d4] focus:border-[#1e7a68] sm:min-w-[134px]"
        >
          <span className="truncate">{value}</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#64748b] transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {open && (
          <div
            role="listbox"
            className="absolute left-0 z-30 mt-1 min-w-full overflow-hidden rounded-lg border border-[#d6dee8] bg-white py-1 shadow-lg"
          >
            {options.map((opt) => {
              const active = opt === value;
              return (
                <button
                  key={opt}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[13.5px] whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#e6f7ef] font-semibold text-[#166e5e]'
                      : 'text-[#1e293b] hover:bg-[#f8fafc]'
                  }`}
                >
                  <span>{opt}</span>
                  {active && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#1e7a68]" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function DateRangeInput({
  label,
  startDate,
  endDate,
  onStartChange,
  onEndChange,
}: {
  label: string;
  startDate: string;
  endDate: string;
  onStartChange: (v: string) => void;
  onEndChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
      <span className="text-[13px] font-semibold whitespace-nowrap text-[#1e293b] sm:text-[13.5px]">
        {label}
      </span>
      <div className="flex items-center gap-2">
        <div className="relative flex-1 sm:flex-none">
          <input
            type="date"
            value={startDate}
            onChange={(e) => onStartChange(e.target.value)}
            className="admin-date-input h-[36px] w-full rounded-md border border-[#d6dee8] bg-white pr-8 pl-2.5 text-[12.5px] text-[#0f1d3d] outline-none transition-colors focus:border-[#1e7a68] sm:w-[144px] sm:text-[13px]"
          />
          <Calendar className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
        </div>
        <span className="shrink-0 text-[13px] text-[#64748b]">~</span>
        <div className="relative flex-1 sm:flex-none">
          <input
            type="date"
            value={endDate}
            onChange={(e) => onEndChange(e.target.value)}
            className="admin-date-input h-[36px] w-full rounded-md border border-[#d6dee8] bg-white pr-8 pl-2.5 text-[12.5px] text-[#0f1d3d] outline-none transition-colors focus:border-[#1e7a68] sm:w-[144px] sm:text-[13px]"
          />
          <Calendar className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
        </div>
      </div>
    </div>
  );
}

export function FilterSearchRow({
  label,
  placeholder,
  value,
  onChange,
  onSearch,
  onReset,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  onSearch: () => void;
  onReset: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
      <span className="hidden text-[13.5px] font-semibold whitespace-nowrap text-[#1e293b] md:inline">
        {label}
      </span>
      <div className="relative w-full min-w-0 flex-1 sm:max-w-[330px]">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSearch();
          }}
          placeholder={placeholder}
          className="h-[36px] w-full rounded-md border border-[#d6dee8] bg-white pr-3 pl-9 text-[13.5px] text-[#0f1d3d] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68]"
        />
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onSearch}
          className="inline-flex h-[36px] flex-1 items-center justify-center rounded-md bg-[#1e7a68] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#176455] sm:flex-none"
        >
          검색
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-[36px] flex-1 items-center justify-center rounded-md border border-[#d6dee8] bg-white px-4 text-[13.5px] font-medium text-[#334155] transition-colors hover:bg-[#f1f5f9] sm:flex-none"
        >
          초기화
        </button>
      </div>
    </div>
  );
}

export function FilterDivider() {
  return <div className="hidden h-5 w-px bg-[#dce3ec] xl:block" />;
}

export function DetailLinkCard({
  label,
  count,
  onClick,
}: {
  label: string;
  count?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[14px] font-medium text-[#0f1d3d] transition-colors hover:bg-[#f8fafc]"
    >
      <span className="flex items-center gap-2">
        <span>{label}</span>
        {typeof count === 'number' && (
          <span className="rounded-full bg-[#eef2f7] px-2 py-0.5 text-[11.5px] font-semibold text-[#475569]">
            {count}
          </span>
        )}
      </span>
      <ChevronRight className="h-4 w-4 text-[#64748b]" />
    </button>
  );
}

export function DetailInfoRow({
  label,
  value,
  emphasize = false,
}: {
  label: string;
  value: ReactNode;
  emphasize?: boolean;
}) {
  return (
    <div className="grid grid-cols-[84px_1fr] items-center gap-2 py-2 text-[13.5px]">
      <span className="text-[#64748b]">{label}</span>
      <div
        className={
          emphasize
            ? 'text-[17px] font-bold tracking-[-0.02em] text-[#0d1c3d]'
            : 'min-w-0 font-medium break-words text-[#0f1d3d]'
        }
      >
        {value}
      </div>
    </div>
  );
}

/**
 * Responsive Master-Detail Layout:
 * - Desktop (lg+): Side-by-side table (left) + sticky-feel detail panel (right).
 * - Mobile/Tablet (< lg): Full-width list + slide-up bottom sheet when an item is tapped!
 */
export function MasterDetailLayout({
  left,
  right,
  mobileDetailTitle,
  mobileDetailOpen,
  onCloseMobileDetail,
}: {
  left: ReactNode;
  right: ReactNode;
  mobileDetailTitle: string;
  mobileDetailOpen: boolean;
  onCloseMobileDetail: () => void;
}) {
  useEffect(() => {
    if (!mobileDetailOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobileDetail();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileDetailOpen, onCloseMobileDetail]);

  return (
    <>
      <div className="mt-5 flex flex-col lg:mt-6 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 lg:pr-6">{left}</div>

        {/* Desktop Right Detail Column */}
        <div className="hidden w-[295px] shrink-0 border-l border-[#e5ebf2] pl-6 lg:block xl:w-[318px]">
          {right}
        </div>
      </div>

      {/* Mobile Bottom Sheet Detail Drawer (< lg) */}
      {mobileDetailOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#0d1c3d]/45 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobileDetail}
        >
          <div
            className="flex max-h-[86vh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag Handle + Header */}
            <div className="flex flex-col items-center border-b border-[#e5ebf2] px-5 pt-2.5 pb-3">
              <div className="mb-2 h-1 w-10 rounded-full bg-[#cbd5e1]" />
              <div className="flex w-full items-center justify-between">
                <h2 className="text-[17px] font-bold text-[#0d1c3d]">
                  {mobileDetailTitle}
                </h2>
                <button
                  type="button"
                  onClick={onCloseMobileDetail}
                  className="rounded-lg p-1.5 text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0d1c3d]"
                  aria-label="상세 닫기"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Detail Content */}
            <div className="flex-1 overflow-y-auto px-5 py-4 pb-8 [&>div>h2:first-child]:hidden">
              {right}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
