import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import type { Auction, AuctionStatus, AuctionType, Product } from '@/types/admin';
import { formatKRW } from '@/utils/format';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { DateTimePicker } from '@/components/ui/DateTimePicker';

interface AuctionCreateModalProps {
  open: boolean;
  initialProductId?: string;
  initialStartPrice?: number;
  initialBidIncrement?: number;
  initialType?: AuctionType;
  onClose: () => void;
  onCreated?: (auction: Auction) => void;
}

function ProductThumbnailSelect({
  products,
  selectedId,
  onSelect,
}: {
  products: Product[];
  selectedId: string;
  onSelect: (product: Product) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const selected = products.find((p) => p.id === selectedId) ?? products[0];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }, [products, query]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-3 rounded-lg border bg-white px-3 py-2 text-left transition-colors outline-none ${
          open
            ? 'border-[#1e7a68] ring-2 ring-[#1e7a68]/15'
            : 'border-[#d6dee8] hover:border-[#b8c4d4]'
        }`}
      >
        {selected ? (
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <img
              src={selected.image}
              alt={selected.title}
              className="h-10 w-10 shrink-0 rounded-md border border-[#e2e8f0] object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[14px] font-bold text-[#0d1c3d]">
                  {selected.title}
                </span>
                <span className="shrink-0 text-[11.5px] font-medium text-[#64748b] tabular-nums">
                  {selected.id}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-[12px] text-[#475569]">
                <span className="font-semibold text-[#1e7a68] tabular-nums">
                  희망가 {formatKRW(selected.startPrice)}
                </span>
                <span className="text-[#cbd5e1]">·</span>
                <span>
                  {selected.ownershipType === '위탁 판매' && selected.consignor
                    ? selected.consignor
                    : '자체 보유'}
                </span>
              </div>
            </div>
            <StatusBadge label={selected.status} />
          </div>
        ) : (
          <span className="text-[13.5px] text-[#94a3b8]">
            {products.length === 0
              ? '출품 가능한 대기중 상품이 없습니다'
              : '상품을 선택하세요'}
          </span>
        )}
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#64748b] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute right-0 left-0 z-40 mt-1.5 overflow-hidden rounded-xl border border-[#d3dce6] bg-white shadow-xl"
        >
          <div className="border-b border-[#eef2f6] bg-[#f8fafc] p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#94a3b8]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="상품명 또는 코드 검색"
                className="h-[32px] w-full rounded-md border border-[#d6dee8] bg-white pr-2.5 pl-8 text-[12.5px] text-[#0f1d3d] placeholder:text-[#94a3b8] outline-none focus:border-[#1e7a68]"
              />
            </div>
          </div>

          <div className="max-h-[228px] divide-y divide-[#f1f5f9] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-[#64748b]">
                {products.length === 0
                  ? '출품 가능한 대기중 상품이 없습니다.'
                  : '일치하는 대기중 상품이 없습니다.'}
              </div>
            ) : (
              filtered.map((p) => {
                const active = p.id === selected?.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onSelect(p);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                      active ? 'bg-[#e6f7ef]' : 'hover:bg-[#f8fafc]'
                    }`}
                  >
                    <img
                      src={p.image}
                      alt={p.title}
                      className="h-11 w-11 shrink-0 rounded-md border border-[#e2e8f0] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[13.5px] font-bold text-[#0d1c3d]">
                          {p.title}
                        </span>
                        <span className="shrink-0 text-[11.5px] text-[#64748b] tabular-nums">
                          {p.id}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[12px] text-[#475569]">
                        <span className="font-semibold text-[#1e7a68] tabular-nums">
                          희망가 {formatKRW(p.startPrice)}
                        </span>
                        <span className="text-[#cbd5e1]">·</span>
                        <span>
                          {p.ownershipType === '위탁 판매' && p.consignor
                            ? p.consignor
                            : '자체 보유'}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge label={p.status} />
                      {active && <Check className="h-4 w-4 text-[#1e7a68]" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function AuctionCreateModal({
  open,
  initialProductId,
  initialStartPrice,
  initialBidIncrement,
  initialType,
  onClose,
  onCreated,
}: AuctionCreateModalProps) {
  const { auctions, products, addAuction } = useAdmin();

  const waitingProducts = useMemo(
    () => products.filter((p) => p.status === '대기중'),
    [products],
  );

  const [formProductId, setFormProductId] = useState(
    waitingProducts[0]?.id ?? '',
  );
  const [formType, setFormType] = useState<AuctionType>('일반');
  const [formStartPrice, setFormStartPrice] = useState(
    waitingProducts[0]?.startPrice
      ? waitingProducts[0].startPrice.toLocaleString('ko-KR')
      : '100,000',
  );
  const [formIncrement, setFormIncrement] = useState('10,000');
  const [formStatus, setFormStatus] = useState<AuctionStatus>('시작 예정');
  const [formStartAt, setFormStartAt] = useState('2026.12.04 14:00');
  const [formEndAt, setFormEndAt] = useState('2026.12.04 16:00');

  useEffect(() => {
    if (!open) return;
    const targetProduct =
      (initialProductId &&
        waitingProducts.find((p) => p.id === initialProductId)) ||
      waitingProducts[0];
    setFormProductId(targetProduct?.id ?? '');
    setFormType(initialType ?? '일반');
    const resolvedPrice =
      targetProduct?.startPrice ?? initialStartPrice ?? 100000;
    const resolvedIncrement =
      initialBidIncrement ?? targetProduct?.bidIncrement ?? 10000;
    setFormStartPrice(resolvedPrice.toLocaleString('ko-KR'));
    setFormIncrement(resolvedIncrement.toLocaleString('ko-KR'));
    setFormStatus('시작 예정');
    setFormStartAt('2026.12.04 14:00');
    setFormEndAt('2026.12.04 16:00');
  }, [
    open,
    initialProductId,
    initialStartPrice,
    initialBidIncrement,
    initialType,
    waitingProducts,
  ]);

  const formatNumericComma = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, '');
    return digits ? Number(digits).toLocaleString('ko-KR') : '';
  };

  const handleSubmit = () => {
    if (!formProductId) return;
    const parsedStartPrice =
      Number(formStartPrice.replace(/[^\d]/g, '')) || 100000;
    const parsedIncrement =
      Number(formIncrement.replace(/[^\d]/g, '')) || 10000;
    const lotNumber = `출품 ${108 + Math.max(0, auctions.length - 6)}`;
    const created = addAuction({
      productId: formProductId,
      lotNumber,
      type: formType,
      startPrice: parsedStartPrice,
      bidIncrement: parsedIncrement,
      status: formStatus,
      startAt: formStartAt,
      endAt: formEndAt,
      remainingText: formStatus === '진행 중' ? '02:00:00' : formStatus,
    });
    if (created) {
      onCreated?.(created);
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      title="경매 등록"
      subtitle="등록된 풍란 상품을 선택하여 새 경매를 개설합니다."
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-[36px] rounded-md border border-[#d6dee8] bg-white px-4 text-[13.5px] font-medium text-[#334155] hover:bg-[#f1f5f9]"
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!formProductId}
            className="h-[36px] rounded-md bg-[#1e7a68] px-5 text-[13.5px] font-semibold text-white hover:bg-[#176455] disabled:opacity-45"
          >
            등록하기
          </button>
        </>
      }
    >
      <div className="space-y-4 text-[13.5px]">
        <div>
          <label className="mb-1.5 block font-semibold text-[#1e293b]">
            출품 상품 선택
          </label>
          <ProductThumbnailSelect
            products={waitingProducts}
            selectedId={formProductId}
            onSelect={(prod) => {
              setFormProductId(prod.id);
              setFormStartPrice(prod.startPrice.toLocaleString('ko-KR'));
              setFormIncrement(prod.bidIncrement.toLocaleString('ko-KR'));
            }}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block font-semibold text-[#1e293b]">
              경매 구분
            </label>
            <select
              value={formType}
              onChange={(e) => setFormType(e.target.value as AuctionType)}
              className="h-[38px] w-full rounded-md border border-[#d6dee8] bg-white px-3 outline-none focus:border-[#1e7a68]"
            >
              <option value="일반">일반</option>
              <option value="이벤트">이벤트</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block font-semibold text-[#1e293b]">
              초기 상태
            </label>
            <select
              value={formStatus}
              onChange={(e) => setFormStatus(e.target.value as AuctionStatus)}
              className="h-[38px] w-full rounded-md border border-[#d6dee8] bg-white px-3 outline-none focus:border-[#1e7a68]"
            >
              <option value="시작 예정">시작 예정</option>
              <option value="진행 중">진행 중</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block font-semibold text-[#1e293b]">
              시작 일시
            </label>
            <DateTimePicker
              value={formStartAt}
              onChange={setFormStartAt}
              compact
            />
          </div>
          <div>
            <label className="mb-1.5 block font-semibold text-[#1e293b]">
              종료 일시
            </label>
            <DateTimePicker
              value={formEndAt}
              onChange={setFormEndAt}
              compact
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="font-semibold text-[#1e293b]">
                시작가 (원)
              </label>
              <span className="rounded bg-[#e6f7ef] px-1.5 py-0.5 text-[11px] font-semibold text-[#166e5e]">
                상품 희망가 자동 반영
              </span>
            </div>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={formStartPrice}
                onChange={(e) =>
                  setFormStartPrice(formatNumericComma(e.target.value))
                }
                className="h-[38px] w-full rounded-md border border-[#d6dee8] pr-8 pl-3 font-semibold text-[#0d1c3d] tabular-nums outline-none focus:border-[#1e7a68]"
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[12.5px] font-semibold text-[#64748b]">
                원
              </span>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block font-semibold text-[#1e293b]">
              입찰 단위 (원)
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={formIncrement}
                onChange={(e) =>
                  setFormIncrement(formatNumericComma(e.target.value))
                }
                className="h-[38px] w-full rounded-md border border-[#d6dee8] pr-8 pl-3 font-medium text-[#0d1c3d] tabular-nums outline-none focus:border-[#1e7a68]"
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[12.5px] font-semibold text-[#64748b]">
                원
              </span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
