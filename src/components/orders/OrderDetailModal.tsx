import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clock,
  Coins,
  ExternalLink,
  FileText,
  Info,
  List,
  MapPin,
  Package,
  Truck,
  X,
} from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import type {
  CourierName,
  Order,
  OrderHistoryItem,
  OrderStatus,
} from '@/types/admin';
import { formatKRW } from '@/utils/format';

interface OrderDetailModalProps {
  open: boolean;
  order: Order | null;
  onClose: () => void;
}

const COURIER_OPTIONS: CourierName[] = [
  'CJ대한통운',
  '우체국택배',
  '한진택배',
  '로젠택배',
];

const ORDER_STEPS: { status: OrderStatus; label: string }[] = [
  { status: '입금대기', label: '입금 대기' },
  { status: '입금 확인 중', label: '입금 확인 중' },
  { status: '상품 준비중', label: '상품 준비 중' },
  { status: '배송중', label: '배송 중' },
  { status: '배송완료', label: '배송 완료' },
  { status: '구매확정', label: '구매확정' },
];

const STATUS_DISPLAY: Record<
  OrderStatus,
  { label: string; pillClass: string }
> = {
  입금대기: {
    label: '입금 대기',
    pillClass: 'bg-[#d4f2ea] text-[#117a5f]',
  },
  '입금 확인 중': {
    label: '입금 확인 중',
    pillClass: 'bg-[#d4f2ea] text-[#117a5f]',
  },
  '상품 준비중': {
    label: '상품 준비 중',
    pillClass: 'bg-[#d4f2ea] text-[#117a5f]',
  },
  배송중: {
    label: '배송 중',
    pillClass: 'bg-[#d4f2ea] text-[#117a5f]',
  },
  배송완료: {
    label: '배송 완료',
    pillClass: 'bg-[#d4f2ea] text-[#117a5f]',
  },
  구매확정: {
    label: '구매확정',
    pillClass: 'bg-[#d4f2ea] text-[#117a5f]',
  },
};

function CourierDropdown({
  value,
  onChange,
}: {
  value: CourierName;
  onChange: (next: CourierName) => void;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 180 });

  useEffect(() => {
    if (!open) return;

    const updatePos = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const menuHeight = COURIER_OPTIONS.length * 38 + 12;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top =
        spaceBelow < menuHeight && rect.top > menuHeight
          ? rect.top - menuHeight - 6
          : rect.bottom + 6;
      setCoords({
        top,
        left: rect.left,
        width: rect.width,
      });
    };

    updatePos();

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-[40px] w-full items-center justify-between rounded-lg border border-[#cbd5e1] bg-white px-3.5 text-[14px] font-medium text-[#0d1c3d] transition-colors hover:border-[#94a3b8] focus:border-[#168466] focus:outline-none sm:w-[200px]"
      >
        <span className="truncate">{value}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#475569] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            top: coords.top,
            left: coords.left,
            width: coords.width,
          }}
          className="z-[90] overflow-hidden rounded-lg border border-[#dce3ec] bg-white py-1 shadow-lg"
        >
          {COURIER_OPTIONS.map((option) => {
            const active = option === value;
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-[13.5px] transition-colors ${
                  active
                    ? 'bg-[#e6f7ef] font-semibold text-[#117a5f]'
                    : 'text-[#1e293b] hover:bg-[#f8fafc]'
                }`}
              >
                <span>{option}</span>
                {active && <Check className="h-3.5 w-3.5 text-[#117a5f]" />}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

function buildDefaultHistory(order: Order): OrderHistoryItem[] {
  if (order.history && order.history.length > 0) {
    return order.history;
  }

  const mmdd = order.orderedAt.slice(5).replace('-', '.');
  const items: OrderHistoryItem[] = [
    {
      id: `${order.id}-created`,
      at: `${mmdd} 10:15`,
      action: '낙찰 주문 생성',
      actor: '시스템',
    },
  ];

  const stepIndex = ORDER_STEPS.findIndex((s) => s.status === order.status);
  if (stepIndex >= 1) {
    items.unshift({
      id: `${order.id}-deposit-reported`,
      at: order.depositReportedAt ?? `${mmdd} 10:24`,
      action: `구매자 입금 신고 (입금자: ${order.depositorName}, 금액: ${formatKRW(order.winningPrice)})`,
      actor: '시스템',
    });
  }
  if (stepIndex >= 2) {
    items.unshift({
      id: `${order.id}-deposit-confirmed`,
      at: order.depositConfirmedAt ?? `${mmdd} 10:30`,
      action: `입금 확인 완료 (입금자: ${order.depositorName}, 금액: ${formatKRW(order.winningPrice)})`,
      actor: '운영자',
    });
  }
  if (stepIndex >= 3) {
    items.unshift({
      id: `${order.id}-shipped`,
      at: `${mmdd} 16:40`,
      action:
        order.courier && order.trackingNumber
          ? `출고 완료 (${order.courier} ${order.trackingNumber})`
          : '상품 발송 처리',
      actor: '운영자',
    });
  }
  if (stepIndex >= 4) {
    items.unshift({
      id: `${order.id}-delivered`,
      at: `${mmdd} 18:10`,
      action: '배송 완료 처리',
      actor: '시스템',
    });
  }
  if (stepIndex >= 5) {
    items.unshift({
      id: `${order.id}-confirmed`,
      at: `${mmdd} 20:00`,
      action: '구매확정 완료',
      actor: order.buyerNickname,
    });
  }

  return items;
}

export function OrderDetailModal({
  open,
  order,
  onClose,
}: OrderDetailModalProps) {
  const {
    products,
    advanceOrderPayment,
    shipOrder,
    forceConfirmOrder,
    showToast,
    navigateWithFocus,
  } = useAdmin();

  const [courier, setCourier] = useState<CourierName>('CJ대한통운');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [forceConfirmOpen, setForceConfirmOpen] = useState(false);

  useEffect(() => {
    if (!order) return;
    setCourier(order.courier ?? 'CJ대한통운');
    setTrackingNumber(order.trackingNumber ?? '');
    setForceConfirmOpen(false);
  }, [order?.id, order?.courier, order?.trackingNumber]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (forceConfirmOpen) {
          setForceConfirmOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, forceConfirmOpen]);

  if (!open || !order) return null;

  const currentStepIndex = Math.max(
    0,
    ORDER_STEPS.findIndex((s) => s.status === order.status),
  );
  const statusMeta = STATUS_DISPLAY[order.status];
  const historyRows = buildDefaultHistory(order);
  const mmdd = order.orderedAt.slice(5).replace('-', '.');
  const depositReportedAt = order.depositReportedAt ?? `${mmdd} 10:24`;
  const depositConfirmedAt = order.depositConfirmedAt ?? `${mmdd} 10:30`;
  const shippedAt = order.shippedAt ?? `${mmdd} 09:00`;
  const deliveredAt = order.deliveredAt ?? `${mmdd} 14:00`;
  const autoConfirmAt = order.autoConfirmAt ?? (() => {
    const base = new Date(`${order.orderedAt}T14:00:00`);
    if (Number.isNaN(base.getTime())) return `${mmdd} 14:00`;
    base.setDate(base.getDate() + 7);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(base.getMonth() + 1)}.${pad(base.getDate())} 14:00`;
  })();
  const confirmedAt = order.confirmedAt ?? autoConfirmAt;
  const confirmMethod = order.confirmMethod ?? '자동 구매확정';
  const [orderYear, orderMonth] = order.orderedAt.split('-');
  const settlementMonth =
    orderYear && orderMonth
      ? `${orderYear}년 ${Number(orderMonth)}월`
      : '2025년 1월';
  const linkedProduct = products.find((p) => p.title === order.productTitle);
  const consignor =
    order.consignor ??
    (linkedProduct &&
    linkedProduct.ownershipType === '위탁 판매' &&
    linkedProduct.consignor
      ? linkedProduct.consignor
      : '자체 보유');
  const feeAmount = Math.round(order.winningPrice * 0.05);
  const payoutAmount = order.winningPrice - feeAmount;
  const payoutDate = order.payoutDate ?? '2025.02.05 (예시)';
  const showHistoryActor = order.status !== '배송중';

  const handleCompleteShipment = () => {
    if (!trackingNumber.trim()) {
      showToast('송장번호를 입력해주세요.');
      return;
    }
    shipOrder(order.id, courier, trackingNumber);
  };

  return (
    <>
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d1c3d]/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-detail-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[920px] flex-col overflow-hidden rounded-t-2xl border border-[#dce3ec] bg-[#f8fafc] shadow-2xl sm:rounded-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e5ebf2] bg-white px-6 py-4 sm:px-7">
          <h2
            id="order-detail-modal-title"
            className="text-[21px] font-bold tracking-[-0.025em] text-[#0d1c3d] sm:text-[23px]"
          >
            주문 상세
          </h2>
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
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-7">
          {/* 1. Product & Order Status Summary Card */}
          <div className="flex flex-col gap-4 rounded-xl border border-[#dce3ec] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <img
                src={order.image}
                alt={order.productTitle}
                className="h-[78px] w-[118px] shrink-0 rounded-lg border border-[#e2e8f0] bg-[#0f172a] object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[#475569]">
                  <span className="tabular-nums">
                    주문번호{' '}
                    <span className="font-bold text-[#0d1c3d]">{order.id}</span>
                  </span>
                  <span className="text-[#cbd5e1]">|</span>
                  <span>
                    위탁자{' '}
                    <span className="font-bold text-[#0d1c3d]">
                      {consignor}
                    </span>
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[18px] font-bold text-[#0d1c3d]">
                  {order.productTitle}
                </div>
                <div className="mt-0.5 text-[18px] font-bold text-[#0d1c3d] tabular-nums">
                  {formatKRW(order.winningPrice)}
                </div>
              </div>
            </div>

            <div className="flex flex-row items-center justify-between gap-2 border-t border-[#e5ebf2] pt-3 sm:min-w-[190px] sm:flex-col sm:items-start sm:justify-center sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
              <span className="text-[12.5px] font-medium text-[#475569]">
                주문 상태
              </span>
              <span
                className={`inline-flex min-w-[136px] items-center justify-center rounded-lg px-5 py-2 text-[16px] font-bold leading-none whitespace-nowrap ${statusMeta.pillClass}`}
              >
                {statusMeta.label}
              </span>
            </div>
          </div>

          {/* 2. 6-Stage Order Progress Stepper */}
          <div className="px-1 py-2 sm:px-4">
            <div className="relative grid grid-cols-6">
              {/* Background Track Line */}
              <div
                className="pointer-events-none absolute top-[11px] right-[8.33%] left-[8.33%] h-[2px] bg-[#cbd5e1]"
                aria-hidden="true"
              />
              {/* Completed Track Line */}
              <div
                className="pointer-events-none absolute top-[11px] left-[8.33%] h-[2px] bg-[#168466] transition-all"
                style={{
                  width: `${(currentStepIndex / (ORDER_STEPS.length - 1)) * 83.34}%`,
                }}
                aria-hidden="true"
              />

              {ORDER_STEPS.map((step, idx) => {
                const isCompleted = idx < currentStepIndex;
                const isCurrent = idx === currentStepIndex;
                return (
                  <div
                    key={step.status}
                    className="relative z-10 flex flex-col items-center text-center"
                  >
                    {isCurrent ? (
                      <div className="flex h-[24px] w-[24px] items-center justify-center rounded-full border-2 border-[#168466] bg-white shadow-xs">
                        <span className="h-[11px] w-[11px] rounded-full bg-[#168466]" />
                      </div>
                    ) : isCompleted ? (
                      <div className="flex h-[24px] w-[24px] items-center justify-center rounded-full bg-[#168466] text-white">
                        <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                      </div>
                    ) : (
                      <div className="mt-[3px] mb-[3px] h-[18px] w-[18px] rounded-full border-2 border-[#cbd5e1] bg-white" />
                    )}
                    <span
                      className={`mt-2 text-[11px] leading-tight break-keep sm:text-[13px] ${
                        isCurrent
                          ? 'font-bold text-[#168466]'
                          : isCompleted
                            ? 'font-semibold text-[#1e293b]'
                            : 'font-medium text-[#475569]'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Status-Specific Main Section */}
          {order.status === '입금대기' ? (
            <>
              {/* 입금 안내 Card */}
              <div className="overflow-hidden rounded-xl border border-[#4ca98a] bg-white">
                <div className="flex items-center gap-2 border-b border-[#bfe6d7] bg-[#daf4eb] px-5 py-3">
                  <Coins className="h-[18px] w-[18px] text-[#147a5f]" />
                  <h3 className="text-[15.5px] font-bold text-[#0d1c3d]">
                    입금 안내
                  </h3>
                </div>
                <div className="grid grid-cols-1 divide-y divide-[#e2e8f0] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <div className="px-5 py-4">
                    <div className="text-[12.5px] font-medium text-[#64748b]">
                      구매자
                    </div>
                    <div className="mt-1 text-[16px] font-bold text-[#0d1c3d]">
                      {order.buyerNickname}
                    </div>
                  </div>
                  <div className="px-5 py-4">
                    <div className="text-[12.5px] font-medium text-[#64748b]">
                      입금 예정액
                    </div>
                    <div className="mt-1 text-[16px] font-bold text-[#0d1c3d] tabular-nums">
                      {formatKRW(order.winningPrice)}
                    </div>
                  </div>
                  <div className="px-5 py-4">
                    <div className="text-[12.5px] font-medium text-[#64748b]">
                      입금 상태
                    </div>
                    <div className="mt-1 text-[16px] font-bold text-[#0d1c3d]">
                      입금 신고 전
                    </div>
                  </div>
                </div>
              </div>

              {/* Notice Banner */}
              <div className="flex items-center gap-2.5 rounded-lg bg-[#e9eef4] px-4 py-3 text-[13.5px] font-medium text-[#1e293b]">
                <Info className="h-[18px] w-[18px] shrink-0 text-[#334155]" />
                <span>구매자의 입금 신고를 기다리고 있습니다.</span>
              </div>
            </>
          ) : order.status === '입금 확인 중' ? (
            /* 입금 대조 Card */
            <div className="overflow-hidden rounded-xl border border-[#4ca98a] bg-white">
              <div className="flex items-center gap-2 border-b border-[#bfe6d7] bg-[#daf4eb] px-5 py-3">
                <Coins className="h-[18px] w-[18px] text-[#147a5f]" />
                <h3 className="text-[15.5px] font-bold text-[#0d1c3d]">
                  입금 대조
                </h3>
              </div>

              <div className="grid grid-cols-2 divide-y divide-[#e2e8f0] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                <div className="px-5 py-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    구매자
                  </div>
                  <div className="mt-1 text-[16px] font-bold text-[#0d1c3d]">
                    {order.buyerNickname}
                  </div>
                </div>
                <div className="px-5 py-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    신고 입금자
                  </div>
                  <div className="mt-1 text-[16px] font-bold text-[#0d1c3d]">
                    {order.depositorName}
                  </div>
                </div>
                <div className="px-5 py-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    입금 예정액
                  </div>
                  <div className="mt-1 text-[16px] font-bold text-[#0d1c3d] tabular-nums">
                    {formatKRW(order.winningPrice)}
                  </div>
                </div>
                <div className="px-5 py-4">
                  <div className="text-[12.5px] font-medium text-[#64748b]">
                    신고 시각
                  </div>
                  <div className="mt-1 text-[15.5px] font-semibold text-[#0d1c3d] tabular-nums">
                    {depositReportedAt}
                  </div>
                </div>
              </div>

              {/* Inline Guidance & Confirm Deposit Action */}
              <div className="flex flex-col items-stretch gap-3 px-4 pb-4 pt-1 sm:flex-row sm:items-center sm:px-5">
                <div className="flex flex-1 items-center gap-2 rounded-lg bg-[#eef2f6] px-3.5 py-2.5 text-[13px] font-medium text-[#1e293b]">
                  <Info className="h-[17px] w-[17px] shrink-0 text-[#334155]" />
                  <span>
                    실제 입금 내역(은행의 입금자명, 금액, 시각)이 신고 정보와
                    일치하는지 확인하세요.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => advanceOrderPayment(order.id)}
                  className="h-[42px] shrink-0 rounded-lg bg-[#0d8a68] px-7 text-[14.5px] font-bold text-white transition-colors hover:bg-[#0a7356]"
                >
                  입금 확인
                </button>
              </div>
            </div>
          ) : order.status === '상품 준비중' ? (
            <>
              {/* 입금 확인 완료 Card */}
              <div className="overflow-hidden rounded-xl border border-[#4ca98a] bg-white">
                <div className="flex items-center gap-2 border-b border-[#bfe6d7] bg-[#daf4eb] px-5 py-3">
                  <Coins className="h-[18px] w-[18px] text-[#147a5f]" />
                  <h3 className="text-[15.5px] font-bold text-[#0d1c3d]">
                    입금 확인 완료
                  </h3>
                </div>
                <div className="grid grid-cols-2 divide-y divide-[#e2e8f0] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                  <div className="px-5 py-4">
                    <div className="text-[12.5px] font-medium text-[#64748b]">
                      입금자
                    </div>
                    <div className="mt-1 text-[16px] font-bold text-[#0d1c3d]">
                      {order.depositorName}
                    </div>
                  </div>
                  <div className="px-5 py-4">
                    <div className="text-[12.5px] font-medium text-[#64748b]">
                      입금액
                    </div>
                    <div className="mt-1 text-[16px] font-bold text-[#0d1c3d] tabular-nums">
                      {formatKRW(order.winningPrice)}
                    </div>
                  </div>
                  <div className="px-5 py-4">
                    <div className="text-[12.5px] font-medium text-[#64748b]">
                      입금 확인 시각
                    </div>
                    <div className="mt-1 text-[15.5px] font-semibold text-[#0d1c3d] tabular-nums">
                      {depositConfirmedAt}
                    </div>
                  </div>
                  <div className="px-5 py-4">
                    <div className="text-[12.5px] font-medium text-[#64748b]">
                      확인자
                    </div>
                    <div className="mt-1 text-[16px] font-bold text-[#0d1c3d]">
                      운영자
                    </div>
                  </div>
                </div>
              </div>

              {/* 출고 등록 Card */}
              <div className="overflow-hidden rounded-xl border border-[#4ca98a] bg-white">
                <div className="flex items-center gap-2 border-b border-[#bfe6d7] bg-[#daf4eb] px-5 py-3">
                  <Truck className="h-[18px] w-[18px] text-[#147a5f]" />
                  <h3 className="text-[15.5px] font-bold text-[#0d1c3d]">
                    출고 등록
                  </h3>
                </div>
                <div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:gap-4">
                  <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
                    <label className="shrink-0 text-[13.5px] font-semibold text-[#1e293b]">
                      택배사 <span className="text-[#dc2626]">*</span>
                    </label>
                    <CourierDropdown value={courier} onChange={setCourier} />
                  </div>

                  <div className="hidden h-6 w-px shrink-0 bg-[#e2e8f0] lg:block" />

                  <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
                    <label
                      htmlFor="order-tracking-input"
                      className="shrink-0 text-[13.5px] font-semibold text-[#1e293b]"
                    >
                      송장번호 <span className="text-[#dc2626]">*</span>
                    </label>
                    <input
                      id="order-tracking-input"
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="1234-5678-9012"
                      className="h-[40px] w-full flex-1 rounded-lg border border-[#94a3b8] bg-white px-3.5 text-[14.5px] font-medium text-[#0d1c3d] tabular-nums placeholder:text-[#94a3b8] focus:border-[#168466] focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleCompleteShipment}
                    className="h-[40px] shrink-0 rounded-lg bg-[#0d8a68] px-7 text-[14.5px] font-bold text-white transition-colors hover:bg-[#0a7356]"
                  >
                    출고 완료
                  </button>
                </div>
              </div>
            </>
          ) : order.status === '배송중' ? (
            /* 배송 현황 Card */
            <div className="overflow-hidden rounded-xl border border-[#4ca98a] bg-white">
              <div className="flex items-center gap-2 border-b border-[#bfe6d7] bg-[#daf4eb] px-5 py-3">
                <Truck className="h-[18px] w-[18px] text-[#147a5f]" />
                <h3 className="text-[15.5px] font-bold text-[#0d1c3d]">
                  배송 현황
                </h3>
              </div>

              <div className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="grid flex-1 grid-cols-1 divide-y divide-[#e2e8f0] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <div className="pb-3 sm:pr-5 sm:pb-0">
                    <div className="text-[12.5px] font-medium text-[#64748b]">
                      출고 일시
                    </div>
                    <div className="mt-1 text-[16px] font-bold text-[#0d1c3d] tabular-nums">
                      {shippedAt}
                    </div>
                  </div>
                  <div className="py-3 sm:px-5 sm:py-0">
                    <div className="text-[12.5px] font-medium text-[#64748b]">
                      택배사
                    </div>
                    <div className="mt-1 text-[16px] font-bold text-[#0d1c3d]">
                      {order.courier ?? 'CJ대한통운'}
                    </div>
                  </div>
                  <div className="pt-3 sm:px-5 sm:pt-0">
                    <div className="text-[12.5px] font-medium text-[#64748b]">
                      송장번호
                    </div>
                    <div className="mt-1 text-[16px] font-bold text-[#0d1c3d] tabular-nums">
                      {order.trackingNumber ?? '미등록'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    showToast(
                      `${order.courier ?? '택배사'} 송장(${order.trackingNumber ?? '-'}) 배송 조회 화면을 열었습니다. (시안)`,
                    )
                  }
                  className="inline-flex h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0d8a68] px-6 text-[14.5px] font-bold text-white transition-colors hover:bg-[#0a7356] lg:min-w-[144px]"
                >
                  <span>배송 조회</span>
                  <ExternalLink className="h-4 w-4" />
                </button>
              </div>

              {/* Delivery In-Transit Banner */}
              <div className="mx-4 mb-4 flex flex-col gap-2 rounded-lg bg-[#e2f5ee] px-4 py-3 sm:mx-5 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex shrink-0 items-center gap-2 text-[15px] font-bold text-[#117a5f]">
                  <Truck className="h-[19px] w-[19px]" />
                  <span>택배 이동 중</span>
                </div>
                <div className="hidden h-4 w-px bg-[#a7dcc9] sm:block" />
                <span className="text-[13.5px] font-medium text-[#1e293b]">
                  고객님께서 주문하신 상품이 현재 배송 중입니다.
                </span>
              </div>
            </div>
          ) : order.status === '배송완료' ? (
            <>
              {/* 배송 완료 Summary Card */}
              <div className="overflow-hidden rounded-xl border border-[#4ca98a] bg-white">
                <div className="flex items-center gap-2 border-b border-[#bfe6d7] bg-[#daf4eb] px-5 py-3">
                  <Package className="h-[18px] w-[18px] text-[#147a5f]" />
                  <h3 className="text-[15.5px] font-bold text-[#0d1c3d]">
                    배송 완료
                  </h3>
                </div>
                <div className="grid grid-cols-2 divide-y divide-[#e2e8f0] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
                  <div className="px-4 py-4 sm:px-5">
                    <div className="text-[12px] font-medium text-[#64748b]">
                      구매자
                    </div>
                    <div className="mt-1 text-[15.5px] font-bold text-[#0d1c3d]">
                      {order.buyerNickname}
                    </div>
                  </div>
                  <div className="px-4 py-4 sm:px-5">
                    <div className="text-[12px] font-medium text-[#64748b]">
                      수령인
                    </div>
                    <div className="mt-1 text-[15.5px] font-bold text-[#0d1c3d]">
                      {order.depositorName}
                    </div>
                  </div>
                  <div className="px-4 py-4 sm:px-5">
                    <div className="text-[12px] font-medium text-[#64748b]">
                      주문금액
                    </div>
                    <div className="mt-1 text-[15.5px] font-bold text-[#0d1c3d] tabular-nums">
                      {formatKRW(order.winningPrice)}
                    </div>
                  </div>
                  <div className="px-4 py-4 sm:px-5">
                    <div className="text-[12px] font-medium text-[#64748b]">
                      배송 완료 시각
                    </div>
                    <div className="mt-1 text-[15px] font-bold text-[#0d1c3d] tabular-nums">
                      {deliveredAt}
                    </div>
                  </div>
                  <div className="col-span-2 px-4 py-4 sm:col-span-1 sm:px-5">
                    <div className="text-[12px] font-medium text-[#64748b]">
                      자동 구매확정 예정
                    </div>
                    <div className="mt-1 text-[15px] font-bold text-[#0d1c3d] tabular-nums">
                      {autoConfirmAt}
                    </div>
                  </div>
                </div>
              </div>

              {/* Waiting for Purchase Confirmation Banner + Force Confirm Action */}
              <div className="flex flex-col items-stretch justify-between gap-3 rounded-xl border border-[#8fd2bb] bg-[#e6f7f1] px-4 py-3.5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <Info className="mt-0.5 h-[19px] w-[19px] shrink-0 text-[#147a5f]" />
                  <div>
                    <div className="text-[14.5px] font-bold text-[#0f6b53]">
                      구매자의 구매확정을 기다리고 있습니다.
                    </div>
                    <div className="mt-0.5 text-[13px] font-medium text-[#1e293b]">
                      배송 완료 후 7일이 지나면 자동 구매확정됩니다.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setForceConfirmOpen(true)}
                  className="inline-flex h-[40px] shrink-0 items-center justify-center rounded-lg bg-[#0d8a68] px-5 text-[14px] font-bold whitespace-nowrap text-white transition-colors hover:bg-[#0a7356]"
                >
                  구매확정 (강제)
                </button>
              </div>

              {/* 배송 정보 (조회 전용) Card + 배송 조회 Button */}
              <div className="overflow-hidden rounded-xl border border-[#dce3ec] bg-white">
                <div className="flex items-center justify-between gap-2 border-b border-[#edf2f7] bg-[#f8fafc] px-5 py-3">
                  <div className="flex items-center gap-2">
                    <Truck className="h-[18px] w-[18px] text-[#1e293b]" />
                    <h3 className="text-[15.5px] font-bold text-[#0d1c3d]">
                      배송 정보 (조회 전용)
                    </h3>
                  </div>
                </div>
                <div className="flex flex-col gap-3 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="grid flex-1 grid-cols-2 divide-y divide-[#e2e8f0] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                    <div className="pb-2.5 sm:pr-4 sm:pb-0">
                      <div className="text-[12px] font-medium text-[#64748b]">
                        택배사
                      </div>
                      <div className="mt-1 text-[15px] font-bold text-[#0d1c3d]">
                        {order.courier ?? 'CJ대한통운'}
                      </div>
                    </div>
                    <div className="pb-2.5 sm:px-4 sm:pb-0">
                      <div className="text-[12px] font-medium text-[#64748b]">
                        송장번호
                      </div>
                      <div className="mt-1 text-[15px] font-bold text-[#0d1c3d] tabular-nums">
                        {order.trackingNumber ?? '-'}
                      </div>
                    </div>
                    <div className="pt-2.5 sm:px-4 sm:pt-0">
                      <div className="text-[12px] font-medium text-[#64748b]">
                        배송 진행 상태
                      </div>
                      <div className="mt-1 text-[15px] font-bold text-[#0d1c3d]">
                        배송 완료
                      </div>
                    </div>
                    <div className="pt-2.5 sm:px-4 sm:pt-0">
                      <div className="text-[12px] font-medium text-[#64748b]">
                        배송 완료 시각
                      </div>
                      <div className="mt-1 text-[15px] font-bold text-[#0d1c3d] tabular-nums">
                        {deliveredAt}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      showToast(
                        `${order.courier ?? '택배사'} 송장(${order.trackingNumber ?? '-'}) 배송 조회 화면을 열었습니다. (시안)`,
                      )
                    }
                    className="inline-flex h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0d8a68] px-5 text-[14px] font-bold whitespace-nowrap text-white transition-colors hover:bg-[#0a7356]"
                  >
                    <span>배송 조회</span>
                    <ExternalLink className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* 구매확정 View */
            <>
              {/* 거래 완료 Card */}
              <div className="overflow-hidden rounded-xl border border-[#4ca98a] bg-white">
                <div className="flex items-center gap-2 border-b border-[#bfe6d7] bg-[#daf4eb] px-5 py-3">
                  <Coins className="h-[18px] w-[18px] text-[#147a5f]" />
                  <h3 className="text-[15.5px] font-bold text-[#0d1c3d]">
                    거래 완료
                  </h3>
                </div>
                <div className="grid grid-cols-2 divide-y divide-[#e2e8f0] sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
                  <div className="px-4 py-4">
                    <div className="text-[12px] font-medium text-[#64748b]">
                      구매자
                    </div>
                    <div className="mt-1 text-[15px] font-bold text-[#0d1c3d] whitespace-nowrap">
                      {order.buyerNickname}
                    </div>
                  </div>
                  <div className="px-4 py-4">
                    <div className="text-[12px] font-medium text-[#64748b]">
                      수령자
                    </div>
                    <div className="mt-1 text-[15px] font-bold text-[#0d1c3d] whitespace-nowrap">
                      {order.depositorName}
                    </div>
                  </div>
                  <div className="px-4 py-4">
                    <div className="text-[12px] font-medium text-[#64748b]">
                      거래 상태
                    </div>
                    <div className="mt-1 text-[15px] font-bold text-[#0d1c3d] whitespace-nowrap">
                      거래 완료
                    </div>
                  </div>
                  <div className="px-4 py-4">
                    <div className="text-[12px] font-medium text-[#64748b]">
                      구매확정 일시
                    </div>
                    <div className="mt-1 text-[14.5px] font-bold text-[#0d1c3d] tabular-nums whitespace-nowrap">
                      {confirmedAt}
                    </div>
                  </div>
                  <div className="px-4 py-4">
                    <div className="text-[12px] font-medium text-[#64748b]">
                      확정 방식
                    </div>
                    <div className="mt-1 text-[14.5px] font-bold text-[#0d1c3d] whitespace-nowrap">
                      {confirmMethod}
                    </div>
                  </div>
                  <div className="px-4 py-4">
                    <div className="text-[12px] font-medium text-[#64748b]">
                      배송 완료
                    </div>
                    <div className="mt-1 text-[14.5px] font-bold text-[#0d1c3d] tabular-nums whitespace-nowrap">
                      {deliveredAt}
                    </div>
                  </div>
                </div>
              </div>

              {/* 정산 정보 Card */}
              <div className="overflow-hidden rounded-xl border border-[#dce3ec] bg-white">
                <div className="flex items-center gap-2 border-b border-[#edf2f7] bg-[#f8fafc] px-5 py-3">
                  <Package className="h-[18px] w-[18px] text-[#1e293b]" />
                  <h3 className="text-[15.5px] font-bold text-[#0d1c3d]">
                    정산 정보
                  </h3>
                </div>
                <div className="flex flex-col gap-3 px-4 py-4 lg:flex-row lg:items-center lg:justify-between lg:px-5">
                  <div className="grid flex-1 grid-cols-2 gap-y-3 sm:grid-cols-3 lg:grid-cols-[1.05fr_0.8fr_0.95fr_1.15fr_1fr_1.25fr] lg:divide-x lg:divide-[#e2e8f0]">
                    <div className="pr-3">
                      <div className="text-[12px] font-medium text-[#64748b] whitespace-nowrap">
                        구매확정 귀속월
                      </div>
                      <div className="mt-1 text-[14.5px] font-bold text-[#0d1c3d] whitespace-nowrap">
                        {settlementMonth}
                      </div>
                    </div>
                    <div className="lg:px-3">
                      <div className="text-[12px] font-medium text-[#64748b]">
                        위탁자
                      </div>
                      <div className="mt-1 text-[14.5px] font-bold text-[#0d1c3d] whitespace-nowrap">
                        {consignor}
                      </div>
                    </div>
                    <div className="pr-3 lg:px-3">
                      <div className="text-[12px] font-medium text-[#64748b]">
                        낙찰가
                      </div>
                      <div className="mt-1 text-[14.5px] font-bold text-[#0d1c3d] tabular-nums whitespace-nowrap">
                        {formatKRW(order.winningPrice)}
                      </div>
                    </div>
                    <div className="lg:px-3">
                      <div className="text-[12px] font-medium text-[#64748b]">
                        수수료
                      </div>
                      <div className="mt-1 text-[14px] font-medium text-[#1e293b] tabular-nums whitespace-nowrap">
                        5% ({formatKRW(feeAmount)})
                      </div>
                    </div>
                    <div className="pr-3 lg:px-3">
                      <div className="text-[12px] font-medium text-[#64748b]">
                        지급 예정액
                      </div>
                      <div className="mt-1 text-[14.5px] font-bold text-[#0d1c3d] tabular-nums whitespace-nowrap">
                        {formatKRW(payoutAmount)}
                      </div>
                    </div>
                    <div className="lg:px-3">
                      <div className="text-[12px] font-medium text-[#64748b]">
                        지급 예정일
                      </div>
                      <div className="mt-1 text-[13.5px] font-medium text-[#1e293b] tabular-nums whitespace-nowrap">
                        {payoutDate}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigateWithFocus('settlements', { query: order.id });
                    }}
                    className="inline-flex h-[38px] shrink-0 items-center justify-center rounded-lg bg-[#d4f2ea] px-4 text-[14px] font-bold text-[#117a5f] transition-colors hover:bg-[#bfe8dd] whitespace-nowrap"
                    title="정산 내역 보기"
                  >
                    정산 예정
                  </button>
                </div>
              </div>
            </>
          )}

          {/* 4. 배송지 Card (입금대기 상태에서는 미표시) */}
          {order.status !== '입금대기' && (
            <div className="overflow-hidden rounded-xl border border-[#dce3ec] bg-white">
              <div className="flex items-center gap-2 border-b border-[#edf2f7] px-5 py-3">
                {order.status === '배송완료' ? (
                  <Package className="h-[18px] w-[18px] text-[#1e293b]" />
                ) : order.status === '배송중' ? (
                  <MapPin className="h-[18px] w-[18px] text-[#1e293b]" />
                ) : (
                  <Truck className="h-[18px] w-[18px] text-[#1e293b]" />
                )}
                <h3 className="text-[15.5px] font-bold text-[#0d1c3d]">
                  배송지
                </h3>
              </div>
              <div className="grid grid-cols-1 divide-y divide-[#e2e8f0] sm:grid-cols-[1fr_2.4fr_1.15fr] sm:divide-x sm:divide-y-0">
                <div className="px-5 py-3.5">
                  <div className="text-[12px] font-medium text-[#64748b]">
                    수령인
                  </div>
                  <div className="mt-1 text-[15px] font-bold text-[#0d1c3d]">
                    {order.status === '상품 준비중'
                      ? order.buyerNickname
                      : order.depositorName}
                  </div>
                </div>
                <div className="px-5 py-3.5">
                  <div className="text-[12px] font-medium text-[#64748b]">
                    주소
                  </div>
                  <div className="mt-1 text-[14.5px] font-medium text-[#1e293b]">
                    {order.shippingAddress}
                  </div>
                </div>
                <div className="px-5 py-3.5">
                  <div className="text-[12px] font-medium text-[#64748b]">
                    연락처
                  </div>
                  <div className="mt-1 text-[15px] font-semibold text-[#0d1c3d] tabular-nums">
                    {order.phone}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4.5. 신고 접수 Card (입금 확인 중 전용) */}
          {order.status === '입금 확인 중' && (
            <div className="overflow-hidden rounded-xl border border-[#dce3ec] bg-white">
              <div className="flex items-center gap-2 border-b border-[#edf2f7] px-5 py-3">
                <FileText className="h-[18px] w-[18px] text-[#1e293b]" />
                <h3 className="text-[15.5px] font-bold text-[#0d1c3d]">
                  신고 접수
                </h3>
              </div>
              <div className="grid grid-cols-1 divide-y divide-[#e2e8f0] sm:grid-cols-[0.85fr_0.85fr_1fr_2.5fr] sm:divide-x sm:divide-y-0">
                <div className="px-5 py-3.5">
                  <div className="text-[12px] font-medium text-[#64748b]">
                    유형
                  </div>
                  <div className="mt-1 text-[14.5px] font-bold text-[#0d1c3d]">
                    입금 신고
                  </div>
                </div>
                <div className="px-5 py-3.5">
                  <div className="text-[12px] font-medium text-[#64748b]">
                    신고자
                  </div>
                  <div className="mt-1 text-[14.5px] font-bold text-[#0d1c3d]">
                    {order.buyerNickname}
                  </div>
                </div>
                <div className="px-5 py-3.5">
                  <div className="text-[12px] font-medium text-[#64748b]">
                    신고 시각
                  </div>
                  <div className="mt-1 text-[14.5px] font-semibold text-[#0d1c3d] tabular-nums">
                    {depositReportedAt}
                  </div>
                </div>
                <div className="px-5 py-3.5">
                  <div className="text-[12px] font-medium text-[#64748b]">
                    신고 내용
                  </div>
                  <div className="mt-1 text-[14px] font-medium text-[#1e293b]">
                    구매자 입금 신고 (입금자: {order.depositorName}, 금액:{' '}
                    {formatKRW(order.winningPrice)})
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 5. 처리 이력 Card */}
          <div className="overflow-hidden rounded-xl border border-[#dce3ec] bg-white">
            <div className="flex items-center gap-2 px-5 py-3">
              <Clock className="h-[18px] w-[18px] text-[#1e293b]" />
              <h3 className="text-[15.5px] font-bold text-[#0d1c3d]">
                처리 이력
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13.5px]">
                <thead>
                  <tr className="bg-[#e9eef4] text-[#1e293b]">
                    <th className="w-[150px] px-5 py-2.5 font-semibold whitespace-nowrap">
                      일시
                    </th>
                    <th className="px-5 py-2.5 font-semibold whitespace-nowrap">
                      처리 내용
                    </th>
                    {showHistoryActor && (
                      <th className="w-[140px] px-5 py-2.5 font-semibold whitespace-nowrap">
                        처리자
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf2f7] text-[#1e293b]">
                  {historyRows.map((row) => (
                    <tr key={row.id}>
                      <td className="px-5 py-3 font-medium text-[#334155] tabular-nums whitespace-nowrap">
                        {row.at}
                      </td>
                      <td className="px-5 py-3 font-medium text-[#0d1c3d]">
                        {row.action}
                      </td>
                      {showHistoryActor && (
                        <td className="px-5 py-3 font-medium text-[#334155] whitespace-nowrap">
                          {row.actor}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#e5ebf2] bg-white px-5 py-3.5 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-[40px] items-center justify-center gap-2 rounded-lg border border-[#334155] bg-white px-4 text-[14px] font-semibold text-[#0d1c3d] transition-colors hover:bg-[#f1f5f9]"
          >
            <List className="h-4 w-4 text-[#1e293b]" />
            <span>목록으로</span>
          </button>
        </div>
      </div>
    </div>

    {/* Nested Force Purchase Confirmation Dialog */}
    {forceConfirmOpen && (
      <div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0f1d3d]/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
        onClick={() => setForceConfirmOpen(false)}
        role="dialog"
        aria-modal="true"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[430px] overflow-hidden rounded-t-2xl border border-[#dce3ec] bg-white shadow-2xl sm:rounded-xl"
        >
          <div className="flex items-start justify-between border-b border-[#e6ebf2] px-5 py-4 sm:px-6">
            <div>
              <h3 className="text-[16px] font-bold text-[#0f1d3d] sm:text-[17px]">
                강제 구매확정
              </h3>
              <p className="mt-0.5 text-[12.5px] text-[#64748b]">
                관리자 권한으로 주문을 구매확정 상태로 전환합니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setForceConfirmOpen(false)}
              className="rounded-lg p-1.5 text-[#64748b] transition-colors hover:bg-[#f1f5f9] hover:text-[#0f1d3d]"
              aria-label="닫기"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-5 py-4 sm:px-6 sm:py-5">
            <p className="text-[14px] leading-relaxed text-[#334155]">
              <span className="font-bold text-[#0d1c3d]">
                {order.productTitle} ({order.id})
              </span>{' '}
              주문을 강제 구매확정 처리하시겠습니까?
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#e6ebf2] bg-[#f8fafc] px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={() => setForceConfirmOpen(false)}
              className="h-[36px] rounded-md border border-[#d6dee8] bg-white px-4 text-[13.5px] font-medium text-[#334155] hover:bg-[#f1f5f9]"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                setForceConfirmOpen(false);
                forceConfirmOrder(order.id);
              }}
              className="h-[36px] rounded-md bg-[#0d8a68] px-5 text-[13.5px] font-semibold text-white hover:bg-[#0a7356]"
            >
              구매확정 처리
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
