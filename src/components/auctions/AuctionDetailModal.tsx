import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronRight,
  Gavel,
  Info,
  List,
  RefreshCw,
  X,
} from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import type { Auction, AuctionType } from '@/types/admin';
import { formatKRW } from '@/utils/format';
import { StatusBadge } from '@/components/ui/Badge';
import { DateTimePicker } from '@/components/ui/DateTimePicker';

interface AuctionDetailModalProps {
  open: boolean;
  auction: Auction | null;
  onClose: () => void;
  onReAuction?: (auction: Auction) => void;
}

function parseNumericInput(val: string): number {
  const digits = val.replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

function formatComma(num: number): string {
  return num.toLocaleString('ko-KR');
}

function parseDisplayDateTime(str: string): Date | null {
  const match = str.trim().match(/^(\d{4})\.(\d{2})\.(\d{2})\s+(\d{2}):(\d{2})$/);
  if (!match) return null;
  const [, y, m, d, hh, mm] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm));
  return Number.isNaN(date.getTime()) ? null : date;
}

function computeDurationMinutes(startAt: string, endAt: string): number {
  const s = parseDisplayDateTime(startAt);
  const e = parseDisplayDateTime(endAt);
  if (!s || !e) return 60;
  const diff = Math.round((e.getTime() - s.getTime()) / 60_000);
  return diff > 0 ? diff : 60;
}

function formatShortDateTime(str: string): string {
  // '2026.12.01 14:00' -> '12.01 14:00'
  const match = str.trim().match(/^\d{4}\.(\d{2}\.\d{2}\s+\d{2}:\d{2})$/);
  return match ? match[1] : str;
}

function formatBidTimeOnly(bidAt: string): string {
  // '2026.12.01 15:05' -> '15:05:00'
  const match = bidAt.trim().match(/(\d{2}:\d{2})(?::(\d{2}))?$/);
  if (!match) return bidAt;
  return `${match[1]}:${match[2] ?? '00'}`;
}

function parseRemainingSeconds(text: string): number {
  const parts = text.split(':').map(Number);
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 282; // default 00:04:42
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function computeExtendedEndTime(endAt: string): string {
  const parsed = parseDisplayDateTime(endAt);
  if (!parsed) return '15:03:30';
  const ext = new Date(parsed.getTime() + 210_000); // +3m 30s extended example
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(ext.getHours())}:${pad(ext.getMinutes())}:${pad(ext.getSeconds())}`;
}

function computeExtendedEndDateTime(endAt: string): string {
  const parsed = parseDisplayDateTime(endAt);
  if (!parsed) return '12.03 15:03:30';
  const ext = new Date(parsed.getTime() + 210_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(ext.getMonth() + 1)}.${pad(ext.getDate())} ${pad(ext.getHours())}:${pad(ext.getMinutes())}:${pad(ext.getSeconds())}`;
}

export function AuctionDetailModal({
  open,
  auction,
  onClose,
  onReAuction,
}: AuctionDetailModalProps) {
  const { products, orders, updateAuction, navigateWithFocus, showToast } =
    useAdmin();

  // Scheduled ('시작 예정') form state
  const [startPriceText, setStartPriceText] = useState('100,000');
  const [bidIncrementText, setBidIncrementText] = useState('10,000');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [feeRateText, setFeeRateText] = useState('5');
  const [isEvent, setIsEvent] = useState(false);

  // Live ('진행 중') state
  const [liveRemainingSec, setLiveRemainingSec] = useState(282);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!open || !auction) return;
    setStartPriceText(formatComma(auction.startPrice));
    setBidIncrementText(formatComma(auction.bidIncrement));
    setStartAt(auction.startAt);
    setEndAt(auction.endAt);
    setFeeRateText(String(auction.feeRate ?? 5));
    setIsEvent(auction.type === '이벤트');

    setLiveRemainingSec(parseRemainingSeconds(auction.remainingText));
    setRefreshing(false);
  }, [open, auction]);

  // Tick live countdown when viewing an ongoing auction
  useEffect(() => {
    if (!open || !auction || auction.status !== '진행 중') return;
    const timer = window.setInterval(() => {
      setLiveRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, auction]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const linkedProduct = useMemo(() => {
    if (!auction) return undefined;
    return products.find((p) => p.id === auction.productId);
  }, [products, auction]);

  const linkedOrder = useMemo(() => {
    if (!auction) return undefined;
    return (
      orders.find((o) => o.lotNumber === auction.lotNumber) ??
      orders.find((o) => o.buyerNickname === auction.topBidder)
    );
  }, [orders, auction]);

  if (!open || !auction) return null;

  const isScheduled = auction.status === '시작 예정';
  const isOngoing = auction.status === '진행 중';
  const isWon = auction.status === '낙찰';

  const handleRefreshLive = () => {
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
      showToast('실시간 입찰 현황을 새로고침했습니다.');
    }, 450);
  };

  const displayTitle = linkedProduct
    ? `${linkedProduct.title}${linkedProduct.ownershipType === '위탁 판매' ? ' 위탁' : ''}`
    : `풍란 ${auction.productTitle}`;
  const isConsignment = linkedProduct?.ownershipType === '위탁 판매';
  const consignorLabel = isConsignment
    ? linkedProduct?.consignor || '풍란당'
    : '자체 보유';

  const buildScheduledPatch = () => {
    const parsedStartPrice = parseNumericInput(startPriceText) || auction.startPrice;
    const parsedIncrement = parseNumericInput(bidIncrementText) || 10000;
    const parsedFeeRate = Number(feeRateText) || 5;
    const resolvedStartAt = startAt.trim() || auction.startAt;
    const resolvedEndAt = endAt.trim() || auction.endAt;
    return {
      startPrice: parsedStartPrice,
      currentPrice: auction.bidCount === 0 ? parsedStartPrice : auction.currentPrice,
      bidIncrement: parsedIncrement,
      startAt: resolvedStartAt,
      endAt: resolvedEndAt,
      durationMinutes: computeDurationMinutes(resolvedStartAt, resolvedEndAt),
      feeRate: parsedFeeRate,
      type: (isEvent ? '이벤트' : '일반') as AuctionType,
    };
  };

  const handleSaveScheduled = (e: React.FormEvent) => {
    e.preventDefault();
    updateAuction(auction.id, buildScheduledPatch());
    onClose();
  };

  const handleGoToProduct = () => {
    onClose();
    navigateWithFocus('products', {
      selectedId: auction.productId,
      openDetail: true,
    });
  };

  if (isScheduled) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d1c3d]/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auction-detail-modal-title"
      >
        <form
          onSubmit={handleSaveScheduled}
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[92vh] w-full max-w-[820px] flex-col overflow-hidden rounded-t-2xl border border-[#dce3ec] bg-white shadow-2xl sm:rounded-xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 pt-5 pb-3 sm:px-7 sm:pt-6">
            <div className="flex items-center gap-3">
              <h2
                id="auction-detail-modal-title"
                className="text-[21px] font-bold tracking-[-0.025em] text-[#0d1c3d] sm:text-[24px]"
              >
                경매 상세
              </h2>
              <StatusBadge label={auction.status} />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#64748b] transition-colors hover:bg-[#f1f5f9] hover:text-[#0d1c3d]"
              aria-label="닫기"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-4 sm:px-7 sm:py-5">
            {/* 1. Product Summary Banner Card */}
            <div className="flex flex-col gap-3 rounded-xl border border-[#dce3ec] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:p-4">
              <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-5">
                <img
                  src={auction.image}
                  alt={auction.productTitle}
                  className="h-[74px] w-[108px] shrink-0 rounded-lg border border-[#e2e8f0] object-cover sm:h-[86px] sm:w-[132px]"
                />
                <div className="min-w-0">
                  <div className="truncate text-[18px] font-bold tracking-[-0.02em] text-[#0d1c3d] sm:text-[20px]">
                    {displayTitle}
                  </div>
                  <div className="mt-2 flex items-center gap-2.5 text-[14px]">
                    <span className="rounded-md bg-[#eef2f7] px-2.5 py-0.5 text-[12.5px] font-semibold text-[#475569]">
                      위탁자
                    </span>
                    <span className="text-[#cbd5e1]">|</span>
                    <span className="font-bold text-[#0d1c3d]">
                      {consignorLabel}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleGoToProduct}
                className="inline-flex h-[38px] shrink-0 items-center justify-center gap-1 rounded-lg border border-[#1e7a68] bg-[#eefaf4] px-4 text-[13.5px] font-semibold whitespace-nowrap text-[#166e5e] transition-colors hover:bg-[#dcf5e6]"
              >
                <span>상품정보 보러가기</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* 2. 경매 정보 Form Section */}
            <div>
              <h3 className="border-b border-[#e5ebf2] pb-2.5 text-[16px] font-bold text-[#0d1c3d]">
                경매 정보
              </h3>

              <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
                {/* 시작가 */}
                <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[88px_1fr] sm:gap-3">
                  <label
                    htmlFor="sched-start-price"
                    className="text-[14px] font-bold text-[#0d1c3d]"
                  >
                    시작가 <span className="text-[#ef4444]">*</span>
                  </label>
                  <div className="flex h-[42px] overflow-hidden rounded-lg border border-[#cfd8e3] bg-white transition-colors focus-within:border-[#1e7a68]">
                    <input
                      id="sched-start-price"
                      type="text"
                      inputMode="numeric"
                      value={startPriceText}
                      onChange={(e) => {
                        const num = parseNumericInput(e.target.value);
                        setStartPriceText(num ? formatComma(num) : '');
                      }}
                      required
                      className="w-full min-w-0 bg-transparent px-3.5 text-[14.5px] font-medium text-[#0d1c3d] tabular-nums outline-none"
                    />
                    <span className="flex shrink-0 items-center border-l border-[#e2e8f0] bg-[#f4f6f9] px-3.5 text-[13.5px] font-semibold text-[#475569]">
                      원
                    </span>
                  </div>
                </div>

                {/* 입찰 단위 */}
                <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[88px_1fr] sm:gap-3">
                  <label
                    htmlFor="sched-bid-inc"
                    className="text-[14px] font-bold text-[#0d1c3d]"
                  >
                    입찰 단위 <span className="text-[#ef4444]">*</span>
                  </label>
                  <div className="flex h-[42px] overflow-hidden rounded-lg border border-[#cfd8e3] bg-white transition-colors focus-within:border-[#1e7a68]">
                    <input
                      id="sched-bid-inc"
                      type="text"
                      inputMode="numeric"
                      value={bidIncrementText}
                      onChange={(e) => {
                        const num = parseNumericInput(e.target.value);
                        setBidIncrementText(num ? formatComma(num) : '');
                      }}
                      required
                      className="w-full min-w-0 bg-transparent px-3.5 text-[14.5px] font-medium text-[#0d1c3d] tabular-nums outline-none"
                    />
                    <span className="flex shrink-0 items-center border-l border-[#e2e8f0] bg-[#f4f6f9] px-3.5 text-[13.5px] font-semibold text-[#475569]">
                      원
                    </span>
                  </div>
                </div>

                {/* 시작 일시 */}
                <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[88px_1fr] sm:gap-3">
                  <label
                    htmlFor="sched-start-at"
                    className="text-[14px] font-bold text-[#0d1c3d]"
                  >
                    시작 일시 <span className="text-[#ef4444]">*</span>
                  </label>
                  <DateTimePicker
                    id="sched-start-at"
                    value={startAt}
                    onChange={setStartAt}
                  />
                </div>

                {/* 종료 일시 (직접 입력) */}
                <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[88px_1fr] sm:gap-3">
                  <label
                    htmlFor="sched-end-at"
                    className="text-[14px] font-bold text-[#0d1c3d]"
                  >
                    종료 일시 <span className="text-[#ef4444]">*</span>
                  </label>
                  <DateTimePicker
                    id="sched-end-at"
                    value={endAt}
                    onChange={setEndAt}
                  />
                </div>

                {/* 수수료율 */}
                <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[88px_1fr] sm:gap-3">
                  <label
                    htmlFor="sched-fee-rate"
                    className="text-[14px] font-bold text-[#0d1c3d]"
                  >
                    수수료율 <span className="text-[#ef4444]">*</span>
                  </label>
                  <div className="flex h-[42px] overflow-hidden rounded-lg border border-[#cfd8e3] bg-white transition-colors focus-within:border-[#1e7a68]">
                    <input
                      id="sched-fee-rate"
                      type="text"
                      inputMode="decimal"
                      value={feeRateText}
                      onChange={(e) =>
                        setFeeRateText(e.target.value.replace(/[^\d.]/g, ''))
                      }
                      required
                      className="w-full min-w-0 bg-transparent px-3.5 text-[14.5px] font-medium text-[#0d1c3d] tabular-nums outline-none"
                    />
                    <span className="flex shrink-0 items-center border-l border-[#e2e8f0] bg-[#f4f6f9] px-3.5 text-[13.5px] font-semibold text-[#475569]">
                      %
                    </span>
                  </div>
                </div>

                {/* 이벤트 경매 체크박스 */}
                <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[88px_1fr] sm:gap-3">
                  <span className="text-[14px] font-bold text-[#0d1c3d]">
                    이벤트 경매
                  </span>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isEvent}
                    onClick={() => setIsEvent((prev) => !prev)}
                    className="inline-flex h-[42px] w-fit items-center gap-2.5 text-[14px] font-medium text-[#0d1c3d]"
                  >
                    <span
                      className={`flex h-[18px] w-[18px] items-center justify-center rounded-[4px] border transition-colors ${
                        isEvent
                          ? 'border-[#1e7a68] bg-[#1e7a68] text-white'
                          : 'border-[#94a3b8] bg-white'
                      }`}
                    >
                      {isEvent && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    <span>이벤트 경매로 진행</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 3. 경매 규칙 안내 배너 */}
            <div className="flex flex-col gap-1.5 rounded-xl border border-[#cdeae0] bg-[#edf9f4] px-4 py-3.5 sm:flex-row sm:items-center sm:gap-3">
              <div className="flex shrink-0 items-center gap-2 text-[14px] font-bold text-[#0d1c3d]">
                <Info className="h-[18px] w-[18px] text-[#1e7a68]" strokeWidth={2} />
                <span>경매 규칙</span>
              </div>
              <span className="hidden text-[#b6ded0] sm:inline">|</span>
              <p className="text-[13.5px] font-medium text-[#1e293b]">
                남은 시간이 5분 미만이면 유효 입찰 시점부터 다시 5분으로 연장됩니다.
              </p>
            </div>
          </div>

          {/* Bottom Footer: [목록으로] | [저장] */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e5ebf2] bg-white px-6 py-4 sm:px-7">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-[42px] min-w-[108px] items-center justify-center rounded-lg border border-[#cfd8e3] bg-white px-5 text-[14px] font-semibold text-[#1e293b] transition-colors hover:bg-[#f1f5f9]"
            >
              목록으로
            </button>

            <button
              type="submit"
              className="inline-flex h-[42px] min-w-[100px] items-center justify-center rounded-lg bg-[#1e7a68] px-6 text-[14.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#176455]"
            >
              저장
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (isOngoing) {
    const ongoingDisplayTitle = auction.productTitle.startsWith('풍란')
      ? auction.productTitle
      : `풍란 ${auction.productTitle}`;
    const extendedEndClock = computeExtendedEndTime(auction.endAt);

    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d1c3d]/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auction-ongoing-modal-title"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[92vh] w-full max-w-[820px] flex-col overflow-hidden rounded-t-2xl border border-[#dce3ec] bg-white shadow-2xl sm:rounded-xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 pt-5 pb-3 sm:px-7 sm:pt-6">
            <div className="flex items-center gap-3">
              <h2
                id="auction-ongoing-modal-title"
                className="text-[21px] font-bold tracking-[-0.025em] text-[#0d1c3d] sm:text-[24px]"
              >
                경매 상세
              </h2>
              <StatusBadge label="진행 중" />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#64748b] transition-colors hover:bg-[#f1f5f9] hover:text-[#0d1c3d]"
              aria-label="닫기"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-3 sm:px-7 sm:py-4">
            {/* 1. Product Summary Card */}
            <div className="flex flex-col gap-3 rounded-xl border border-[#dce3ec] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:p-4">
              <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-5">
                <img
                  src={auction.image}
                  alt={auction.productTitle}
                  className="h-[74px] w-[108px] shrink-0 rounded-lg border border-[#e2e8f0] object-cover sm:h-[84px] sm:w-[130px]"
                />
                <div className="min-w-0">
                  <div className="truncate text-[18px] font-bold tracking-[-0.02em] text-[#0d1c3d] sm:text-[20px]">
                    {ongoingDisplayTitle}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-[14px]">
                    <span className="font-medium text-[#64748b]">위탁자</span>
                    <span className="font-bold text-[#0d1c3d]">
                      {consignorLabel}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleGoToProduct}
                className="inline-flex h-[38px] shrink-0 items-center justify-center gap-1 rounded-lg border border-[#1e7a68] bg-[#eefaf4] px-4 text-[13.5px] font-semibold whitespace-nowrap text-[#166e5e] transition-colors hover:bg-[#dcf5e6]"
              >
                <span>상품정보 보러가기</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* 2. 4-Column Auction Spec Card */}
            <div className="rounded-xl border border-[#dce3ec] bg-white px-5 py-3.5">
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 sm:gap-x-0 sm:gap-y-0">
                <div className="sm:border-r sm:border-[#e5ebf2] sm:pr-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    시작가
                  </div>
                  <div className="mt-1 text-[16.5px] font-bold text-[#0d1c3d] tabular-nums">
                    {formatKRW(auction.startPrice)}
                  </div>
                </div>
                <div className="sm:border-r sm:border-[#e5ebf2] sm:px-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    입찰 단위
                  </div>
                  <div className="mt-1 text-[16.5px] font-bold text-[#0d1c3d] tabular-nums">
                    {formatKRW(auction.bidIncrement)}
                  </div>
                </div>
                <div className="sm:border-r sm:border-[#e5ebf2] sm:px-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    수수료율
                  </div>
                  <div className="mt-1 text-[16.5px] font-bold text-[#0d1c3d] tabular-nums">
                    {auction.feeRate ?? 5}%
                  </div>
                </div>
                <div className="sm:pl-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    위탁자
                  </div>
                  <div className="mt-1 truncate text-[16.5px] font-bold text-[#0d1c3d]">
                    {consignorLabel}
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Schedule Strip Bar */}
            <div className="flex flex-col gap-2 rounded-xl border border-[#dce3ec] bg-white px-5 py-3 text-[14px] sm:flex-row sm:items-center sm:gap-6">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 shrink-0 text-[#475569]" />
                <span className="font-medium text-[#475569]">시작 일시</span>
                <span className="font-bold text-[#0d1c3d] tabular-nums">
                  {formatShortDateTime(auction.startAt)}
                </span>
              </div>
              <span className="hidden h-4 w-px bg-[#dce3ec] sm:inline-block" />
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 shrink-0 text-[#475569]" />
                <span className="font-medium text-[#475569]">
                  최초 종료 예정
                </span>
                <span className="font-bold text-[#0d1c3d] tabular-nums">
                  {formatShortDateTime(auction.endAt)}
                </span>
              </div>
            </div>

            {/* 4. Highlighted Live Status Banner */}
            <div className="rounded-xl border border-[#bce9d5] bg-[#daf6ea] px-5 py-4">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 sm:gap-x-0 sm:gap-y-0">
                  <div className="sm:border-r sm:border-[#b3e4cf] sm:pr-4">
                    <div className="text-[12.5px] font-semibold text-[#1e4d40]">
                      현재가
                    </div>
                    <div className="mt-1 text-[21px] font-extrabold tracking-[-0.02em] text-[#14745c] tabular-nums sm:text-[23px]">
                      {formatKRW(auction.currentPrice)}
                    </div>
                  </div>
                  <div className="sm:border-r sm:border-[#b3e4cf] sm:px-4">
                    <div className="text-[12.5px] font-semibold text-[#1e4d40]">
                      최고 입찰자
                    </div>
                    <div className="mt-1 truncate text-[18px] font-bold text-[#0d1c3d] sm:text-[19px]">
                      {auction.topBidder ?? '없음'}
                    </div>
                  </div>
                  <div className="sm:border-r sm:border-[#b3e4cf] sm:px-4">
                    <div className="text-[12.5px] font-semibold text-[#1e4d40]">
                      남은 시간
                    </div>
                    <div className="mt-1 text-[19px] font-extrabold text-[#0d1c3d] tabular-nums sm:text-[20px]">
                      {formatClock(liveRemainingSec)}
                    </div>
                  </div>
                  <div className="sm:pl-4">
                    <div className="text-[12.5px] font-semibold text-[#1e4d40]">
                      변경된 종료 시각
                    </div>
                    <div className="mt-1 text-[19px] font-bold text-[#0d1c3d] tabular-nums sm:text-[20px]">
                      {extendedEndClock}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRefreshLive}
                  className="inline-flex h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1e7a68] px-4 text-[13.5px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#176455]"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                  />
                  <span>새로고침</span>
                </button>
              </div>

              <div className="mt-3.5 flex items-center gap-2 border-t border-[#b8e6d2] pt-2.5 text-[13px] font-medium text-[#1e293b]">
                <Info className="h-4 w-4 shrink-0 text-[#1e7a68]" />
                <span>마감 5분 미만에 유효 입찰 시 남은 시간은 다시 5분.</span>
              </div>
            </div>

            {/* 5. 입찰 기록 Table */}
            <div className="pt-1">
              <h3 className="mb-2.5 text-[16px] font-bold text-[#0d1c3d]">
                입찰 기록
              </h3>
              <div className="overflow-hidden rounded-xl border border-[#dce3ec] bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[14px]">
                    <thead>
                      <tr className="border-b border-[#e5ebf2] bg-[#eef2f7] text-[#334155]">
                        <th className="w-[34%] px-4 py-2.5 font-semibold whitespace-nowrap">
                          시간
                        </th>
                        <th className="w-[34%] px-4 py-2.5 font-semibold whitespace-nowrap">
                          회원
                        </th>
                        <th className="px-4 py-2.5 font-semibold whitespace-nowrap">
                          입찰가
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eef2f6]">
                      {auction.bids.length === 0 ? (
                        <tr>
                          <td
                            colSpan={3}
                            className="px-4 py-8 text-center text-[13.5px] text-[#64748b]"
                          >
                            아직 등록된 입찰 기록이 없습니다.
                          </td>
                        </tr>
                      ) : (
                        auction.bids.map((b) => (
                          <tr key={b.id} className="hover:bg-[#f8fafc]">
                            <td className="px-4 py-3 font-medium text-[#334155] tabular-nums whitespace-nowrap">
                              {formatBidTimeOnly(b.bidAt)}
                            </td>
                            <td className="px-4 py-3 font-medium text-[#0d1c3d] whitespace-nowrap">
                              {b.bidderNickname}
                            </td>
                            <td className="px-4 py-3 font-bold text-[#0d1c3d] tabular-nums whitespace-nowrap">
                              {formatKRW(b.amount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Footer: [← 목록으로] */}
          <div className="flex items-center justify-start border-t border-[#e5ebf2] bg-white px-6 py-4 sm:px-7">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-[40px] items-center justify-center gap-2 rounded-lg border border-[#cfd8e3] bg-white px-4 text-[14px] font-semibold text-[#1e293b] transition-colors hover:bg-[#f1f5f9]"
            >
              <ArrowLeft className="h-4 w-4 text-[#475569]" />
              <span>목록으로</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isWon) {
    const wonDisplayTitle = auction.productTitle.startsWith('풍란')
      ? auction.productTitle
      : `풍란 ${auction.productTitle}`;
    const finalEndDateTime = computeExtendedEndDateTime(auction.endAt);
    const displayOrderNo = linkedOrder ? linkedOrder.id : '100258';

    return (
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d1c3d]/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auction-won-modal-title"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[92vh] w-full max-w-[820px] flex-col overflow-hidden rounded-t-2xl border border-[#dce3ec] bg-white shadow-2xl sm:rounded-xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 pt-5 pb-3 sm:px-7 sm:pt-6">
            <div className="flex items-center gap-3">
              <h2
                id="auction-won-modal-title"
                className="text-[21px] font-bold tracking-[-0.025em] text-[#0d1c3d] sm:text-[24px]"
              >
                경매 상세
              </h2>
              <StatusBadge label="낙찰" />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#64748b] transition-colors hover:bg-[#f1f5f9] hover:text-[#0d1c3d]"
              aria-label="닫기"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-3 sm:px-7 sm:py-4">
            {/* 1. Product Summary Card */}
            <div className="flex flex-col gap-3 rounded-xl border border-[#dce3ec] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:p-4">
              <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-5">
                <img
                  src={auction.image}
                  alt={auction.productTitle}
                  className="h-[74px] w-[108px] shrink-0 rounded-lg border border-[#e2e8f0] object-cover sm:h-[84px] sm:w-[130px]"
                />
                <div className="min-w-0">
                  <div className="truncate text-[18px] font-bold tracking-[-0.02em] text-[#0d1c3d] sm:text-[20px]">
                    {wonDisplayTitle}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-[14px]">
                    <span className="font-medium text-[#64748b]">위탁자</span>
                    <span className="font-bold text-[#0d1c3d]">
                      {consignorLabel}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleGoToProduct}
                className="inline-flex h-[38px] shrink-0 items-center justify-center gap-1 rounded-lg border border-[#1e7a68] bg-[#eefaf4] px-4 text-[13.5px] font-semibold whitespace-nowrap text-[#166e5e] transition-colors hover:bg-[#dcf5e6]"
              >
                <span>상품정보 보러가기</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* 2. 4-Column Auction Spec Card */}
            <div className="rounded-xl border border-[#dce3ec] bg-white px-5 py-3.5">
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 sm:gap-x-0 sm:gap-y-0">
                <div className="sm:border-r sm:border-[#e5ebf2] sm:pr-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    시작가
                  </div>
                  <div className="mt-1 text-[16.5px] font-bold text-[#0d1c3d] tabular-nums">
                    {formatKRW(auction.startPrice)}
                  </div>
                </div>
                <div className="sm:border-r sm:border-[#e5ebf2] sm:px-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    입찰 단위
                  </div>
                  <div className="mt-1 text-[16.5px] font-bold text-[#0d1c3d] tabular-nums">
                    {formatKRW(auction.bidIncrement)}
                  </div>
                </div>
                <div className="sm:border-r sm:border-[#e5ebf2] sm:px-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    수수료율
                  </div>
                  <div className="mt-1 text-[16.5px] font-bold text-[#0d1c3d] tabular-nums">
                    {auction.feeRate ?? 5}%
                  </div>
                </div>
                <div className="sm:pl-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    위탁자
                  </div>
                  <div className="mt-1 truncate text-[16.5px] font-bold text-[#0d1c3d]">
                    {consignorLabel}
                  </div>
                </div>
              </div>
            </div>

            {/* 3. 3-Column Schedule Summary Card */}
            <div className="rounded-xl border border-[#dce3ec] bg-white px-5 py-3.5">
              <div className="grid grid-cols-1 gap-y-3 sm:grid-cols-3 sm:gap-y-0">
                <div className="sm:border-r sm:border-[#e5ebf2] sm:pr-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    시작 일시
                  </div>
                  <div className="mt-1 text-[16px] font-bold text-[#0d1c3d] tabular-nums">
                    {formatShortDateTime(auction.startAt)}
                  </div>
                </div>
                <div className="sm:border-r sm:border-[#e5ebf2] sm:px-5">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    최초 종료 예정
                  </div>
                  <div className="mt-1 text-[16px] font-bold text-[#0d1c3d] tabular-nums">
                    {formatShortDateTime(auction.endAt)}
                  </div>
                </div>
                <div className="sm:pl-5">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    최종 종료 시각
                  </div>
                  <div className="mt-1 text-[16px] font-bold text-[#0d1c3d] tabular-nums">
                    {finalEndDateTime}
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Highlighted Purple Winning Result Banner */}
            <div className="rounded-xl border border-[#dcc9ff] bg-[#f3ebff] px-5 py-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 sm:gap-x-0 sm:gap-y-0">
                  <div className="sm:border-r sm:border-[#dcc9ff] sm:pr-4">
                    <div className="text-[12.5px] font-semibold text-[#5b21b6]">
                      낙찰가
                    </div>
                    <div className="mt-1 text-[21px] font-extrabold tracking-[-0.02em] text-[#5b21b6] tabular-nums sm:text-[23px]">
                      {formatKRW(auction.currentPrice)}
                    </div>
                  </div>
                  <div className="sm:border-r sm:border-[#dcc9ff] sm:px-5">
                    <div className="text-[12.5px] font-semibold text-[#5b21b6]">
                      낙찰자
                    </div>
                    <div className="mt-1 truncate text-[18px] font-bold text-[#0d1c3d] sm:text-[19px]">
                      {auction.topBidder ?? '-'}
                    </div>
                  </div>
                  <div className="col-span-2 sm:col-span-1 sm:pl-5">
                    <div className="text-[12.5px] font-semibold text-[#5b21b6]">
                      주문번호
                    </div>
                    <div className="mt-1 truncate text-[17px] font-bold text-[#0d1c3d] tabular-nums sm:text-[18px]">
                      {displayOrderNo}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigateWithFocus('orders', {
                      selectedId: linkedOrder?.id,
                      query: linkedOrder ? undefined : auction.topBidder ?? undefined,
                    });
                  }}
                  className="inline-flex h-[40px] shrink-0 items-center justify-center rounded-lg bg-[#6d28d9] px-5 text-[14px] font-semibold whitespace-nowrap text-white shadow-2xs transition-colors hover:bg-[#5b21b6]"
                >
                  낙찰 주문 보기
                </button>
              </div>
            </div>

            {/* 5. 입찰 기록 Table */}
            <div className="pt-1">
              <h3 className="mb-2.5 text-[16px] font-bold text-[#0d1c3d]">
                입찰 기록
              </h3>
              <div className="overflow-hidden rounded-xl border border-[#dce3ec] bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[14px]">
                    <thead>
                      <tr className="border-b border-[#e5ebf2] bg-[#eef2f7] text-[#334155]">
                        <th className="w-[34%] px-4 py-2.5 font-semibold whitespace-nowrap">
                          시간
                        </th>
                        <th className="w-[36%] px-4 py-2.5 font-semibold whitespace-nowrap">
                          회원
                        </th>
                        <th className="px-4 py-2.5 text-right font-semibold whitespace-nowrap">
                          입찰가
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eef2f6]">
                      {auction.bids.length === 0 ? (
                        <tr>
                          <td
                            colSpan={3}
                            className="px-4 py-8 text-center text-[13.5px] text-[#64748b]"
                          >
                            등록된 입찰 기록이 없습니다.
                          </td>
                        </tr>
                      ) : (
                        auction.bids.map((b, idx) => (
                          <tr
                            key={b.id}
                            className={idx === 0 ? 'bg-[#faf7ff]' : 'hover:bg-[#f8fafc]'}
                          >
                            <td className="px-4 py-3 font-medium text-[#334155] tabular-nums whitespace-nowrap">
                              {formatBidTimeOnly(b.bidAt)}
                            </td>
                            <td className="px-4 py-3 font-medium text-[#0d1c3d] whitespace-nowrap">
                              {b.bidderNickname}
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-[#0d1c3d] tabular-nums whitespace-nowrap">
                              {formatKRW(b.amount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Footer: [≡ 목록으로] */}
          <div className="flex items-center justify-start border-t border-[#e5ebf2] bg-white px-6 py-4 sm:px-7">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-[40px] items-center justify-center gap-2 rounded-lg border border-[#cfd8e3] bg-white px-4 text-[14px] font-semibold text-[#1e293b] transition-colors hover:bg-[#f1f5f9]"
            >
              <List className="h-4 w-4 text-[#475569]" />
              <span>목록으로</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // '유찰' status popup
  const unsoldDisplayTitle = auction.productTitle.startsWith('풍란')
    ? auction.productTitle
    : `풍란 ${auction.productTitle}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d1c3d]/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auction-unsold-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[820px] flex-col overflow-hidden rounded-t-2xl border border-[#dce3ec] bg-white shadow-2xl sm:rounded-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3 sm:px-7 sm:pt-6">
          <div className="flex items-center gap-3">
            <h2
              id="auction-unsold-modal-title"
              className="text-[21px] font-bold tracking-[-0.025em] text-[#0d1c3d] sm:text-[24px]"
            >
              경매 상세
            </h2>
            <StatusBadge label="유찰" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748b] transition-colors hover:bg-[#f1f5f9] hover:text-[#0d1c3d]"
            aria-label="닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-3 sm:px-7 sm:py-4">
          {/* 1. Product Summary Card */}
          <div className="flex flex-col gap-3 rounded-xl border border-[#dce3ec] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:p-4">
            <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-5">
              <img
                src={auction.image}
                alt={auction.productTitle}
                className="h-[74px] w-[108px] shrink-0 rounded-lg border border-[#e2e8f0] object-cover sm:h-[84px] sm:w-[130px]"
              />
              <div className="min-w-0">
                <div className="truncate text-[18px] font-bold tracking-[-0.02em] text-[#0d1c3d] sm:text-[20px]">
                  {unsoldDisplayTitle}
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-[14px]">
                  <span className="font-medium text-[#64748b]">위탁자</span>
                  <span className="font-bold text-[#0d1c3d]">
                    {consignorLabel}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleGoToProduct}
              className="inline-flex h-[38px] shrink-0 items-center justify-center gap-1 rounded-lg border border-[#1e7a68] bg-[#eefaf4] px-4 text-[13.5px] font-semibold whitespace-nowrap text-[#166e5e] transition-colors hover:bg-[#dcf5e6]"
            >
              <span>상품정보 보러가기</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* 2. 4-Column Auction Spec Card */}
          <div className="rounded-xl border border-[#dce3ec] bg-white px-5 py-3.5">
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 sm:gap-x-0 sm:gap-y-0">
              <div className="sm:border-r sm:border-[#e5ebf2] sm:pr-4">
                <div className="text-[12.5px] font-medium text-[#64748b]">
                  시작가
                </div>
                <div className="mt-1 text-[16.5px] font-bold text-[#0d1c3d] tabular-nums">
                  {formatKRW(auction.startPrice)}
                </div>
              </div>
              <div className="sm:border-r sm:border-[#e5ebf2] sm:px-4">
                <div className="text-[12.5px] font-medium text-[#64748b]">
                  입찰 단위
                </div>
                <div className="mt-1 text-[16.5px] font-bold text-[#0d1c3d] tabular-nums">
                  {formatKRW(auction.bidIncrement)}
                </div>
              </div>
              <div className="sm:border-r sm:border-[#e5ebf2] sm:px-4">
                <div className="text-[12.5px] font-medium text-[#64748b]">
                  수수료율
                </div>
                <div className="mt-1 text-[16.5px] font-bold text-[#0d1c3d] tabular-nums">
                  {auction.feeRate ?? 5}%
                </div>
              </div>
              <div className="sm:pl-4">
                <div className="text-[12.5px] font-medium text-[#64748b]">
                  위탁자
                </div>
                <div className="mt-1 truncate text-[16.5px] font-bold text-[#0d1c3d]">
                  {consignorLabel}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Schedule Strip Bar */}
          <div className="flex flex-col gap-2 rounded-xl border border-[#dce3ec] bg-white px-5 py-3 text-[14px] sm:flex-row sm:items-center sm:gap-6">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-[#475569]" />
              <span className="font-medium text-[#475569]">시작 일시</span>
              <span className="font-bold text-[#0d1c3d] tabular-nums">
                {formatShortDateTime(auction.startAt)}
              </span>
            </div>
            <span className="hidden h-4 w-px bg-[#dce3ec] sm:inline-block" />
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-[#475569]" />
              <span className="font-medium text-[#475569]">
                최초 종료 예정
              </span>
              <span className="font-bold text-[#0d1c3d] tabular-nums">
                {formatShortDateTime(auction.endAt)}
              </span>
            </div>
          </div>

          {/* 4. Unsold Summary Banner */}
          <div className="rounded-xl border border-[#dce3ec] bg-[#f2f5f9] px-5 py-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 sm:gap-x-0 sm:gap-y-0">
                <div className="sm:border-r sm:border-[#d5dfec] sm:pr-4">
                  <div className="text-[12.5px] font-semibold text-[#526075]">
                    입찰
                  </div>
                  <div className="mt-1 text-[18px] font-bold text-[#0d1c3d] tabular-nums sm:text-[19px]">
                    {auction.bidCount}건
                  </div>
                </div>
                <div className="sm:border-r sm:border-[#d5dfec] sm:px-5">
                  <div className="text-[12.5px] font-semibold text-[#526075]">
                    유찰 사유
                  </div>
                  <div className="mt-1 text-[18px] font-bold text-[#0d1c3d] sm:text-[19px]">
                    입찰자 없음
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1 sm:pl-5">
                  <div className="text-[12.5px] font-semibold text-[#526075]">
                    주문
                  </div>
                  <div className="mt-1 text-[18px] font-bold text-[#0d1c3d] sm:text-[19px]">
                    주문 미생성
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReAuction?.(auction);
                }}
                className="inline-flex h-[40px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1e7a68] px-5 text-[14px] font-semibold whitespace-nowrap text-white shadow-2xs transition-colors hover:bg-[#176455]"
              >
                <Gavel className="h-4 w-4" />
                <span>이 상품으로 재경매 등록</span>
              </button>
            </div>
          </div>

          {/* 5. 입찰 기록 Table */}
          <div className="pt-1">
            <h3 className="mb-2.5 text-[16px] font-bold text-[#0d1c3d]">
              입찰 기록
            </h3>
            <div className="overflow-hidden rounded-xl border border-[#dce3ec] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-[#e5ebf2] bg-[#eef2f7] text-[#334155]">
                      <th className="w-[34%] px-4 py-2.5 font-semibold whitespace-nowrap">
                        시간
                      </th>
                      <th className="w-[36%] px-4 py-2.5 font-semibold whitespace-nowrap">
                        회원
                      </th>
                      <th className="px-4 py-2.5 text-right font-semibold whitespace-nowrap">
                        입찰가
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2f6]">
                    {auction.bids.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-4 py-9 text-center text-[14px] text-[#64748b]"
                        >
                          입찰 이력이 없습니다.
                        </td>
                      </tr>
                    ) : (
                      auction.bids.map((b) => (
                        <tr key={b.id} className="hover:bg-[#f8fafc]">
                          <td className="px-4 py-3 font-medium text-[#334155] tabular-nums whitespace-nowrap">
                            {formatBidTimeOnly(b.bidAt)}
                          </td>
                          <td className="px-4 py-3 font-medium text-[#0d1c3d] whitespace-nowrap">
                            {b.bidderNickname}
                          </td>
                          <td className="px-4 py-3 text-right font-bold text-[#0d1c3d] tabular-nums whitespace-nowrap">
                            {formatKRW(b.amount)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer: [← 목록으로] */}
        <div className="flex items-center justify-start border-t border-[#e5ebf2] bg-white px-6 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-[40px] items-center justify-center gap-2 rounded-lg border border-[#cfd8e3] bg-white px-4 text-[14px] font-semibold text-[#1e293b] transition-colors hover:bg-[#f1f5f9]"
          >
            <ArrowLeft className="h-4 w-4 text-[#475569]" />
            <span>목록으로</span>
          </button>
        </div>
      </div>
    </div>
  );
}
