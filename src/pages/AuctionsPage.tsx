import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import type { Auction, AuctionStatus, AuctionType } from '@/types/admin';
import { formatKRW } from '@/utils/format';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { AuctionCreateModal } from '@/components/auctions/AuctionCreateModal';
import { AuctionDetailModal } from '@/components/auctions/AuctionDetailModal';
import {
  DetailInfoRow,
  DetailLinkCard,
  MasterDetailLayout,
  PageHeader,
} from '@/components/ui/FilterControls';

type AuctionTabKey = '전체' | '시작 예정' | '진행 중' | '낙찰' | '유찰';

const AUCTION_TABS: { key: AuctionTabKey; matchStatus?: AuctionStatus }[] = [
  { key: '전체' },
  { key: '시작 예정', matchStatus: '시작 예정' },
  { key: '진행 중', matchStatus: '진행 중' },
  { key: '낙찰', matchStatus: '낙찰' },
  { key: '유찰', matchStatus: '유찰' },
];

const PAGE_SIZE = 10;

type DateBasis = '시작 일시' | '종료 일시';

function InlineDropdown<T extends string>({
  value,
  options,
  onChange,
  widthClass = 'w-[104px]',
}: {
  value: T;
  options: T[];
  onChange: (next: T) => void;
  widthClass?: string;
}) {
  const [open, setOpen] = useState(false);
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

  return (
    <div className={`relative ${widthClass}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-[36px] w-full items-center justify-between gap-1.5 rounded-md border border-[#d6dee8] bg-white px-2.5 text-[13px] font-medium text-[#0f1d3d] outline-none transition-colors hover:border-[#b8c4d4] focus:border-[#1e7a68]"
      >
        <span className="truncate">{value}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#64748b] transition-transform ${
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
                className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[13px] whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#e6f7ef] font-semibold text-[#166e5e]'
                    : 'text-[#1e293b] hover:bg-[#f8fafc]'
                }`}
              >
                <span>{opt}</span>
                {active && <Check className="h-3.5 w-3.5 text-[#1e7a68]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function extractDateISO(displayDateTime: string): string {
  // '2026.12.03 14:00' -> '2026-12-03'
  return displayDateTime.slice(0, 10).replace(/\./g, '-');
}

export function AuctionsPage() {
  const {
    auctions,
    products,
    updateAuction,
    toggleCheerHidden,
    crossLink,
    clearCrossLink,
    showToast,
  } = useAdmin();

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  const getConsignorInfo = (productId: string) => {
    const prod = productById.get(productId);
    if (prod && prod.ownershipType === '위탁 판매' && prod.consignor) {
      return { label: prod.consignor, isConsignment: true };
    }
    return { label: '자체 보유', isConsignment: false };
  };

  const [activeTab, setActiveTab] = useState<AuctionTabKey>('전체');
  const [dateBasis, setDateBasis] = useState<DateBasis>('시작 일시');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedDateBasis, setAppliedDateBasis] = useState<DateBasis>('시작 일시');
  const [appliedStartDate, setAppliedStartDate] = useState('');
  const [appliedEndDate, setAppliedEndDate] = useState('');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [selectedId, setSelectedId] = useState<string>(auctions[0]?.id ?? '');
  const [checkedIds, setCheckedIds] = useState<string[]>(
    auctions[0] ? [auctions[0].id] : [],
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [createPreset, setCreatePreset] = useState<{
    productId?: string;
    startPrice?: number;
    bidIncrement?: number;
    type?: AuctionType;
  }>({});
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [bidsOpen, setBidsOpen] = useState(false);
  const [cheersOpen, setCheersOpen] = useState(false);

  useEffect(() => {
    if (crossLink && crossLink.section === 'auctions') {
      if (crossLink.query) {
        setSearchInput(crossLink.query);
        setAppliedSearch(crossLink.query);
      }
      if (crossLink.selectedId) {
        setSelectedId(crossLink.selectedId);
        setCheckedIds([crossLink.selectedId]);
      }
      setActiveTab('전체');
      clearCrossLink();
    }
  }, [crossLink, clearCrossLink]);

  const searchFiltered = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase();
    return auctions.filter((a) => {
      const targetDate = extractDateISO(
        appliedDateBasis === '시작 일시' ? a.startAt : a.endAt,
      );
      if (appliedStartDate && targetDate < appliedStartDate) return false;
      if (appliedEndDate && targetDate > appliedEndDate) return false;
      if (q) {
        const matchLot = a.lotNumber.toLowerCase().includes(q);
        const matchTitle = a.productTitle.toLowerCase().includes(q);
        const matchBidder = (a.topBidder ?? '').toLowerCase().includes(q);
        if (!matchLot && !matchTitle && !matchBidder) return false;
      }
      return true;
    });
  }, [auctions, appliedSearch, appliedDateBasis, appliedStartDate, appliedEndDate]);

  const handleApplySearch = () => {
    setAppliedSearch(searchInput);
    setAppliedDateBasis(dateBasis);
    setAppliedStartDate(startDate);
    setAppliedEndDate(endDate);
    setCurrentPage(1);
  };

  const activeMobileFilterCount =
    (activeTab !== '전체' ? 1 : 0) + (startDate || endDate ? 1 : 0);

  const tabCounts = useMemo(() => {
    const counts: Record<AuctionTabKey, number> = {
      전체: searchFiltered.length,
      '시작 예정': 0,
      '진행 중': 0,
      낙찰: 0,
      유찰: 0,
    };
    for (const a of searchFiltered) {
      if (a.status === '시작 예정') counts['시작 예정'] += 1;
      else if (a.status === '진행 중') counts['진행 중'] += 1;
      else if (a.status === '낙찰') counts.낙찰 += 1;
      else if (a.status === '유찰') counts.유찰 += 1;
    }
    return counts;
  }, [searchFiltered]);

  const filteredAuctions = useMemo(() => {
    const tabMeta = AUCTION_TABS.find((t) => t.key === activeTab);
    if (!tabMeta?.matchStatus) return searchFiltered;
    return searchFiltered.filter((a) => a.status === tabMeta.matchStatus);
  }, [searchFiltered, activeTab]);

  const totalPages = Math.max(1, Math.ceil(filteredAuctions.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedAuctions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredAuctions.slice(start, start + PAGE_SIZE);
  }, [filteredAuctions, safePage]);

  const selectedAuction: Auction | undefined = useMemo(
    () =>
      filteredAuctions.find((a) => a.id === selectedId) ?? filteredAuctions[0],
    [filteredAuctions, selectedId],
  );

  const allVisibleChecked =
    paginatedAuctions.length > 0 &&
    paginatedAuctions.every((a) => checkedIds.includes(a.id));

  const toggleAllVisible = () => {
    if (allVisibleChecked) {
      const visibleSet = new Set(paginatedAuctions.map((a) => a.id));
      setCheckedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([
        ...checkedIds,
        ...paginatedAuctions.map((a) => a.id),
      ]);
      setCheckedIds(Array.from(merged));
    }
  };

  const toggleRowCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSelectRow = (id: string, openMobileSheet = false) => {
    setSelectedId(id);
    if (openMobileSheet) setMobileDetailOpen(true);
  };

  const openCreateModal = () => {
    setCreatePreset({});
    setCreateOpen(true);
  };

  const openReAuctionModal = (source: Auction) => {
    setCreatePreset({
      productId: source.productId,
      startPrice: source.startPrice,
      bidIncrement: source.bidIncrement,
      type: source.type,
    });
    setCreateOpen(true);
  };

  const openDetailModal = () => {
    if (!selectedAuction) return;
    setMobileDetailOpen(false);
    setDetailModalOpen(true);
  };

  const handleBatchStatusChange = (nextStatus: AuctionStatus) => {
    if (checkedIds.length === 0) return;
    for (const id of checkedIds) {
      updateAuction(id, {
        status: nextStatus,
        remainingText: nextStatus === '진행 중' ? '02:00:00' : nextStatus,
      });
    }
    showToast(
      `선택한 경매 ${checkedIds.length}건이 '${nextStatus}' 상태로 변경되었습니다.`,
    );
  };

  return (
    <div>
      <PageHeader
        title="경매 관리"
        actionLabel="경매 등록"
        onAction={openCreateModal}
      />

      {/* Search Navigation Bar matching Screenshot */}
      <section className="rounded-xl border border-[#dce3ec] bg-white p-3.5 sm:px-4 sm:py-3.5">
        {/* Desktop Single-Row Navigation (md+) */}
        <div className="hidden flex-wrap items-center gap-x-3 gap-y-2.5 md:flex">
          {/* 상태 */}
          <div className="flex items-center gap-2">
            <span className="text-[13.5px] font-bold whitespace-nowrap text-[#0d1c3d]">
              상태
            </span>
            <InlineDropdown<AuctionTabKey>
              value={activeTab}
              options={['전체', '시작 예정', '진행 중', '낙찰', '유찰']}
              onChange={(next) => {
                setActiveTab(next);
                setCurrentPage(1);
              }}
              widthClass="w-[104px]"
            />
          </div>

          {/* 기간 */}
          <div className="flex items-center gap-2">
            <span className="text-[13.5px] font-bold whitespace-nowrap text-[#0d1c3d]">
              기간
            </span>
            <InlineDropdown<DateBasis>
              value={dateBasis}
              options={['시작 일시', '종료 일시']}
              onChange={setDateBasis}
              widthClass="w-[104px]"
            />
            <div className="relative">
              <Calendar className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="시작일"
                className={`admin-date-input-left h-[36px] w-[132px] rounded-md border border-[#d6dee8] bg-white pr-2 pl-8 text-[12.5px] outline-none transition-colors focus:border-[#1e7a68] ${
                  startDate ? 'text-[#0f1d3d]' : 'text-[#94a3b8]'
                }`}
              />
            </div>
            <span className="text-[13px] text-[#64748b]">~</span>
            <div className="relative">
              <Calendar className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="종료일"
                className={`admin-date-input-left h-[36px] w-[132px] rounded-md border border-[#d6dee8] bg-white pr-2 pl-8 text-[12.5px] outline-none transition-colors focus:border-[#1e7a68] ${
                  endDate ? 'text-[#0f1d3d]' : 'text-[#94a3b8]'
                }`}
              />
            </div>
          </div>

          {/* 상품명 + 검색 버튼 */}
          <div className="flex min-w-[230px] flex-1 items-center gap-2">
            <span className="text-[13.5px] font-bold whitespace-nowrap text-[#0d1c3d]">
              상품명
            </span>
            <div className="relative min-w-[140px] flex-1">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleApplySearch();
                }}
                placeholder="상품명 검색"
                className="h-[36px] w-full rounded-md border border-[#d6dee8] bg-white pr-8 pl-3 text-[13px] text-[#0f1d3d] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68]"
              />
              <Search className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
            </div>
            <button
              type="button"
              onClick={handleApplySearch}
              className="inline-flex h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#1e7a68] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#176455]"
            >
              <Search className="h-3.5 w-3.5" />
              <span>검색</span>
            </button>
          </div>
        </div>

        {/* Mobile Compact Search + Collapsible Filter (< md) */}
        <div className="space-y-2.5 md:hidden">
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleApplySearch();
                }}
                placeholder="상품명 검색"
                className="h-[36px] w-full rounded-md border border-[#d6dee8] bg-white pr-8 pl-3 text-[13.5px] text-[#0f1d3d] placeholder:text-[#94a3b8] outline-none focus:border-[#1e7a68]"
              />
              <Search className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
            </div>
            <button
              type="button"
              onClick={handleApplySearch}
              className="inline-flex h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#1e7a68] px-4 text-[13.5px] font-semibold text-white hover:bg-[#176455]"
            >
              <Search className="h-3.5 w-3.5" />
              <span>검색</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileFilterOpen((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-lg border border-[#dce3ec] bg-[#f8fafc] px-3 py-2 text-[13px] font-medium text-[#334155]"
          >
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#1e7a68]" />
              <span>상태 · 기간 상세 필터</span>
              {activeMobileFilterCount > 0 && (
                <span className="rounded-full bg-[#e3f8ee] px-1.5 py-0.5 text-[11px] font-bold text-[#166e5e]">
                  {activeMobileFilterCount}
                </span>
              )}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#64748b] transition-transform ${
                mobileFilterOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {mobileFilterOpen && (
            <div className="space-y-3 border-t border-[#e5ebf2] pt-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <span className="text-[12.5px] font-semibold text-[#1e293b]">
                    상태
                  </span>
                  <InlineDropdown<AuctionTabKey>
                    value={activeTab}
                    options={['전체', '시작 예정', '진행 중', '낙찰', '유찰']}
                    onChange={(next) => {
                      setActiveTab(next);
                      setCurrentPage(1);
                    }}
                    widthClass="w-full"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[12.5px] font-semibold text-[#1e293b]">
                    기간 기준
                  </span>
                  <InlineDropdown<DateBasis>
                    value={dateBasis}
                    options={['시작 일시', '종료 일시']}
                    onChange={setDateBasis}
                    widthClass="w-full"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Calendar className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="admin-date-input-left h-[36px] w-full rounded-md border border-[#d6dee8] bg-white pr-2 pl-8 text-[12.5px] text-[#0f1d3d] outline-none focus:border-[#1e7a68]"
                  />
                </div>
                <span className="text-[13px] text-[#64748b]">~</span>
                <div className="relative flex-1">
                  <Calendar className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="admin-date-input-left h-[36px] w-full rounded-md border border-[#d6dee8] bg-white pr-2 pl-8 text-[12.5px] text-[#0f1d3d] outline-none focus:border-[#1e7a68]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Master-Detail Split Workspace */}
      <MasterDetailLayout
        mobileDetailTitle="경매 상세"
        mobileDetailOpen={mobileDetailOpen && Boolean(selectedAuction)}
        onCloseMobileDetail={() => setMobileDetailOpen(false)}
        left={
          <div>
            {/* Status Tabs Bar: 전체 / 시작 예정 / 진행 중 / 낙찰 / 유찰 */}
            <div className="mb-3.5 flex flex-col justify-between gap-2.5 border-b border-[#e5ebf2] sm:flex-row sm:items-end">
              <div
                className="-mb-px flex items-center gap-0.5 overflow-x-auto"
                role="tablist"
                aria-label="경매 상태 탭"
              >
                {AUCTION_TABS.map((tab) => {
                  const isActive = activeTab === tab.key;
                  const count = tabCounts[tab.key];
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setActiveTab(tab.key);
                        setCurrentPage(1);
                      }}
                      className={`relative flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-[13.5px] whitespace-nowrap transition-colors xl:px-3.5 xl:text-[14px] ${
                        isActive
                          ? 'border-[#1e7a68] font-bold text-[#1e7a68]'
                          : 'border-transparent font-medium text-[#64748b] hover:text-[#0d1c3d]'
                      }`}
                    >
                      <span>{tab.key}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums ${
                          isActive
                            ? 'bg-[#e3f8ee] text-[#166e5e]'
                            : 'bg-[#f1f5f9] text-[#64748b]'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {checkedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pb-1.5">
                  <span className="text-[12px] font-semibold text-[#1e7a68]">
                    {checkedIds.length}건 선택
                  </span>
                  <button
                    type="button"
                    onClick={() => handleBatchStatusChange('진행 중')}
                    className="h-[26px] rounded border border-[#cfd8e3] bg-white px-2 text-[11.5px] font-semibold text-[#1e293b] hover:border-[#1e7a68] hover:text-[#1e7a68]"
                  >
                    시작
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBatchStatusChange('낙찰')}
                    className="h-[26px] rounded border border-[#cfd8e3] bg-white px-2 text-[11.5px] font-semibold text-[#1e293b] hover:border-[#1e7a68] hover:text-[#1e7a68]"
                  >
                    낙찰
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Card List (< md) */}
            <div className="space-y-2.5 md:hidden">
              {paginatedAuctions.length === 0 ? (
                <div className="rounded-xl border border-[#e3e9f0] bg-white px-4 py-10 text-center text-[13.5px] text-[#64748b]">
                  해당 상태의 경매가 없습니다.
                </div>
              ) : (
                paginatedAuctions.map((auction) => {
                  const isSelected = selectedAuction?.id === auction.id;
                  const isChecked = checkedIds.includes(auction.id);
                  return (
                    <div
                      key={auction.id}
                      onClick={() => handleSelectRow(auction.id, true)}
                      className={`cursor-pointer rounded-xl border p-3.5 transition-colors ${
                        isSelected || isChecked
                          ? 'border-[#1e7a68]/40 bg-[#e6f7ef]/70'
                          : 'border-[#e3e9f0] bg-white active:bg-[#f8fafc]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleRowCheck(auction.id);
                            }}
                            aria-label={`${auction.productTitle} 선택`}
                            className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                              isChecked
                                ? 'border-[#1e7a68] bg-[#1e7a68] text-white'
                                : 'border-[#cbd5e1] bg-white'
                            }`}
                          >
                            {isChecked && (
                              <Check className="h-3 w-3" strokeWidth={3} />
                            )}
                          </button>
                          <span className="truncate text-[15px] font-bold text-[#0d1c3d]">
                            {auction.productTitle}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <StatusBadge label={auction.status} />
                          <ChevronRight className="h-4 w-4 text-[#94a3b8]" />
                        </div>
                      </div>

                      <div className="mt-2 grid grid-cols-2 gap-1.5 text-[12px] text-[#64748b] tabular-nums">
                        <div>시작 {auction.startAt}</div>
                        <div>종료 {auction.endAt}</div>
                      </div>

                      <div className="mt-1.5 text-[12px] text-[#475569]">
                        위탁자{' '}
                        <span
                          className={
                            getConsignorInfo(auction.productId).isConsignment
                              ? 'font-semibold text-[#0d1c3d]'
                              : 'text-[#64748b]'
                          }
                        >
                          {getConsignorInfo(auction.productId).label}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-[#eef2f6] pt-2 text-[13px]">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[#64748b] tabular-nums">
                            {formatKRW(auction.startPrice)}
                          </span>
                          <span className="text-[#cbd5e1]">→</span>
                          <span className="font-bold text-[#0d1c3d] tabular-nums">
                            {formatKRW(auction.currentPrice)}
                          </span>
                        </div>
                        <span className="font-semibold text-[#1e7a68] tabular-nums">
                          입찰 {auction.bidCount}회
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table matching Screenshot (md+) */}
            <div className="hidden overflow-hidden rounded-xl border border-[#e3e9f0] bg-white md:block">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12.5px] xl:text-[13.5px]">
                  <thead>
                    <tr className="border-b border-[#e5ebf2] bg-[#eef2f7] text-[#0d1c3d]">
                      <th className="w-[34px] py-3 pl-2.5 text-center">
                        <button
                          type="button"
                          onClick={toggleAllVisible}
                          aria-label="전체 선택"
                          className={`inline-flex h-[17px] w-[17px] items-center justify-center rounded-[4px] border align-middle transition-colors ${
                            allVisibleChecked
                              ? 'border-[#1e7a68] bg-[#1e7a68] text-white'
                              : 'border-[#94a3b8] bg-white'
                          }`}
                        >
                          {allVisibleChecked && (
                            <Check className="h-3 w-3" strokeWidth={3} />
                          )}
                        </button>
                      </th>
                      <th className="px-2 py-3 font-bold whitespace-nowrap xl:px-3">
                        상품명
                      </th>
                      <th className="px-1.5 py-3 font-bold whitespace-nowrap xl:px-2.5">
                        위탁자
                      </th>
                      <th className="px-1.5 py-3 font-bold whitespace-nowrap xl:px-2.5">
                        시작 일시
                      </th>
                      <th className="px-1.5 py-3 font-bold whitespace-nowrap xl:px-2.5">
                        종료 일시
                      </th>
                      <th className="px-1.5 py-3 text-right font-bold whitespace-nowrap xl:px-2.5">
                        시작가
                      </th>
                      <th className="px-1.5 py-3 text-right font-bold whitespace-nowrap xl:px-2.5">
                        현재가
                      </th>
                      <th className="px-1.5 py-3 text-center font-bold whitespace-nowrap xl:px-2.5">
                        입찰 수
                      </th>
                      <th className="px-2 py-3 text-center font-bold whitespace-nowrap xl:px-3">
                        상태
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2f6]">
                    {paginatedAuctions.length === 0 ? (
                      <tr>
                        <td
                          colSpan={9}
                          className="px-4 py-12 text-center text-[14px] text-[#64748b]"
                        >
                          해당 상태의 경매가 없습니다.
                        </td>
                      </tr>
                    ) : (
                      paginatedAuctions.map((auction) => {
                        const isSelected = selectedAuction?.id === auction.id;
                        const isChecked = checkedIds.includes(auction.id);
                        const consignorInfo = getConsignorInfo(
                          auction.productId,
                        );
                        return (
                          <tr
                            key={auction.id}
                            onClick={() => handleSelectRow(auction.id, true)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#e6f7ef]'
                                : isChecked
                                  ? 'bg-[#f1fbf6]'
                                  : 'hover:bg-[#f8fafc]'
                            }`}
                          >
                            <td
                              className="py-3.5 pl-2.5 text-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => toggleRowCheck(auction.id)}
                                aria-label={`${auction.productTitle} 선택`}
                                className={`inline-flex h-[17px] w-[17px] items-center justify-center rounded-[4px] border align-middle transition-colors ${
                                  isChecked
                                    ? 'border-[#1e7a68] bg-[#1e7a68] text-white'
                                    : 'border-[#cbd5e1] bg-white hover:border-[#94a3b8]'
                                }`}
                              >
                                {isChecked && (
                                  <Check className="h-3 w-3" strokeWidth={3} />
                                )}
                              </button>
                            </td>
                            <td className="px-2 py-3.5 font-semibold text-[#0d1c3d] whitespace-nowrap xl:px-3">
                              {auction.productTitle}
                            </td>
                            <td className="px-1.5 py-3.5 whitespace-nowrap xl:px-2.5">
                              <span
                                className={
                                  consignorInfo.isConsignment
                                    ? 'font-medium text-[#1e293b]'
                                    : 'text-[#64748b]'
                                }
                              >
                                {consignorInfo.label}
                              </span>
                            </td>
                            <td className="px-1.5 py-3.5 text-[#1e293b] tabular-nums whitespace-nowrap xl:px-2.5">
                              {auction.startAt}
                            </td>
                            <td className="px-1.5 py-3.5 text-[#1e293b] tabular-nums whitespace-nowrap xl:px-2.5">
                              {auction.endAt}
                            </td>
                            <td className="px-1.5 py-3.5 text-right font-medium text-[#1e293b] tabular-nums whitespace-nowrap xl:px-2.5">
                              {formatKRW(auction.startPrice)}
                            </td>
                            <td className="px-1.5 py-3.5 text-right font-semibold text-[#0d1c3d] tabular-nums whitespace-nowrap xl:px-2.5">
                              {formatKRW(auction.currentPrice)}
                            </td>
                            <td className="px-1.5 py-3.5 text-center font-medium text-[#1e293b] tabular-nums whitespace-nowrap xl:px-2.5">
                              {auction.bidCount}회
                            </td>
                            <td className="px-2 py-3.5 text-center whitespace-nowrap xl:px-3">
                              <StatusBadge label={auction.status} />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Centered Pagination Bar matching Screenshot */}
            <div className="mt-5 flex items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage(1)}
                disabled={safePage <= 1}
                aria-label="첫 페이지"
                className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-md border border-[#d6dee8] bg-white text-[#475569] transition-colors hover:bg-[#f1f5f9] disabled:opacity-45"
              >
                <ChevronsLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                aria-label="이전 페이지"
                className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-md border border-[#d6dee8] bg-white text-[#475569] transition-colors hover:bg-[#f1f5f9] disabled:opacity-45"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                (page) => {
                  const active = page === safePage;
                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`inline-flex h-[32px] min-w-[32px] items-center justify-center rounded-md px-2 text-[13.5px] font-semibold tabular-nums transition-colors ${
                        active
                          ? 'bg-[#1e7a68] text-white'
                          : 'border border-[#d6dee8] bg-white text-[#334155] hover:bg-[#f1f5f9]'
                      }`}
                    >
                      {page}
                    </button>
                  );
                },
              )}

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={safePage >= totalPages}
                aria-label="다음 페이지"
                className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-md border border-[#d6dee8] bg-white text-[#475569] transition-colors hover:bg-[#f1f5f9] disabled:opacity-45"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage(totalPages)}
                disabled={safePage >= totalPages}
                aria-label="마지막 페이지"
                className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-md border border-[#d6dee8] bg-white text-[#475569] transition-colors hover:bg-[#f1f5f9] disabled:opacity-45"
              >
                <ChevronsRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        }
        right={
          <div>
            <h2 className="mb-3 text-[18px] font-bold text-[#0d1c3d]">
              경매 상세
            </h2>

            {selectedAuction ? (
              <div className="space-y-3.5">
                {/* Compact Above-the-Fold Summary Card */}
                <div className="rounded-xl border border-[#e3e9f0] bg-white px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedAuction.image}
                      alt={selectedAuction.productTitle}
                      className="h-14 w-14 shrink-0 rounded-lg border border-[#e2e8f0] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-medium text-[#64748b] tabular-nums">
                          {selectedAuction.productId}
                        </span>
                        <StatusBadge label={selectedAuction.status} />
                      </div>
                      <div className="mt-0.5 truncate text-[17px] font-bold tracking-[-0.02em] text-[#0d1c3d]">
                        {selectedAuction.productTitle}
                      </div>
                    </div>
                  </div>

                  <div className="my-2.5 border-t border-[#f1f5f9]" />

                  <DetailInfoRow
                    label="현재가"
                    value={
                      <span className="text-[15.5px] font-bold text-[#1e7a68] tabular-nums">
                        {formatKRW(selectedAuction.currentPrice)}
                      </span>
                    }
                  />
                  <DetailInfoRow
                    label="시작가"
                    value={
                      <span className="tabular-nums">
                        {formatKRW(selectedAuction.startPrice)}
                      </span>
                    }
                  />
                  <DetailInfoRow
                    label="위탁자"
                    value={
                      getConsignorInfo(selectedAuction.productId)
                        .isConsignment ? (
                        <span className="font-semibold text-[#0d1c3d]">
                          {getConsignorInfo(selectedAuction.productId).label}
                        </span>
                      ) : (
                        <span className="text-[#64748b]">자체 보유</span>
                      )
                    }
                  />
                  <DetailInfoRow
                    label="최고 입찰자"
                    value={selectedAuction.topBidder ?? '없음'}
                  />
                  <DetailInfoRow
                    label="시작 일시"
                    value={
                      <span className="text-[12.5px] tabular-nums">
                        {selectedAuction.startAt}
                      </span>
                    }
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={openDetailModal}
                    className="h-[42px] w-full rounded-lg bg-[#1e7a68] text-[14.5px] font-semibold text-white transition-colors hover:bg-[#176455]"
                  >
                    경매 상세
                  </button>

                  {selectedAuction.status === '시작 예정' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateAuction(selectedAuction.id, {
                          status: '진행 중',
                          remainingText: '02:00:00',
                        })
                      }
                      className="h-[38px] w-full rounded-lg border border-[#1e7a68] bg-[#eefaf4] text-[13.5px] font-semibold text-[#166e5e] transition-colors hover:bg-[#dcf5e6]"
                    >
                      경매 바로 시작
                    </button>
                  )}

                  {selectedAuction.status === '진행 중' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateAuction(selectedAuction.id, {
                          status: '낙찰',
                          remainingText: '종료',
                        })
                      }
                      className="h-[38px] w-full rounded-lg border border-[#d6dee8] bg-white text-[13.5px] font-semibold text-[#334155] transition-colors hover:bg-[#f1f5f9]"
                    >
                      경매 낙찰 마감
                    </button>
                  )}
                </div>

                {/* Quick Links */}
                <div className="divide-y divide-[#e5ebf2] overflow-hidden rounded-xl border border-[#e3e9f0] bg-white">
                  <DetailLinkCard
                    label="입찰 기록"
                    count={selectedAuction.bids.length}
                    onClick={() => setBidsOpen(true)}
                  />
                  {/* 응원 메시지 기능은 추후 활성화 예정
                  <DetailLinkCard
                    label="응원 메시지"
                    count={selectedAuction.cheers.length}
                    onClick={() => setCheersOpen(true)}
                  />
                  */}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#e3e9f0] p-6 text-center text-[13.5px] text-[#64748b]">
                경매를 선택해주세요.
              </div>
            )}
          </div>
        }
      />

      {/* Shared Create Auction Modal */}
      <AuctionCreateModal
        open={createOpen}
        initialProductId={createPreset.productId}
        initialStartPrice={createPreset.startPrice}
        initialBidIncrement={createPreset.bidIncrement}
        initialType={createPreset.type}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          setSelectedId(created.id);
          setCheckedIds([created.id]);
        }}
      />

      {/* Auction Detail Modal (status-specific popup) */}
      <AuctionDetailModal
        open={detailModalOpen}
        auction={selectedAuction ?? null}
        onClose={() => setDetailModalOpen(false)}
        onReAuction={openReAuctionModal}
      />

      {/* Bid Log Modal */}
      <Modal
        open={bidsOpen}
        title={
          selectedAuction
            ? `${selectedAuction.productId} · ${selectedAuction.productTitle} 입찰 기록`
            : '입찰 기록'
        }
        onClose={() => setBidsOpen(false)}
        widthClass="max-w-[540px]"
      >
        {selectedAuction && selectedAuction.bids.length > 0 ? (
          <div className="overflow-x-auto rounded-lg border border-[#e3e9f0]">
            <table className="w-full border-collapse text-left text-[13px] sm:text-[13.5px]">
              <thead>
                <tr className="border-b border-[#e5ebf2] bg-[#f3f6fa] text-[#334155]">
                  <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                    순위
                  </th>
                  <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                    입찰자
                  </th>
                  <th className="px-3.5 py-2.5 text-right font-semibold whitespace-nowrap">
                    입찰가
                  </th>
                  <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                    입찰시각
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {selectedAuction.bids.map((b, idx) => (
                  <tr key={b.id} className={idx === 0 ? 'bg-[#e6f7ef]/60' : ''}>
                    <td className="px-3.5 py-2.5 font-semibold text-[#475569] whitespace-nowrap">
                      {idx === 0 ? '최고가' : `${idx + 1}위`}
                    </td>
                    <td className="px-3.5 py-2.5 font-semibold text-[#0d1c3d] whitespace-nowrap">
                      {b.bidderNickname}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-bold text-[#1e7a68] tabular-nums whitespace-nowrap">
                      {formatKRW(b.amount)}
                    </td>
                    <td className="px-3.5 py-2.5 text-[#64748b] tabular-nums whitespace-nowrap">
                      {b.bidAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-10 text-center text-[13.5px] text-[#64748b]">
            아직 등록된 입찰 기록이 없습니다.
          </div>
        )}
      </Modal>

      {/* Cheer Messages Moderation Modal */}
      <Modal
        open={cheersOpen}
        title={
          selectedAuction
            ? `${selectedAuction.productId} · ${selectedAuction.productTitle} 응원 메시지 관리`
            : '응원 메시지 관리'
        }
        subtitle="앱 경매 상세 화면에 표시되는 응원 채팅을 숨김 처리할 수 있습니다."
        onClose={() => setCheersOpen(false)}
        widthClass="max-w-[540px]"
      >
        {selectedAuction && selectedAuction.cheers.length > 0 ? (
          <div className="divide-y divide-[#eef2f6] rounded-lg border border-[#e3e9f0]">
            {selectedAuction.cheers.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-4 px-4 py-3 text-[13.5px]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#0d1c3d]">
                      {c.author}
                    </span>
                    <span className="text-[12px] text-[#94a3b8]">
                      {c.createdAt}
                    </span>
                    {c.hidden && <StatusBadge label="숨김" variant="slate" />}
                  </div>
                  <p
                    className={`mt-0.5 ${
                      c.hidden
                        ? 'text-[#94a3b8] line-through'
                        : 'text-[#334155]'
                    }`}
                  >
                    {c.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCheerHidden(selectedAuction.id, c.id)}
                  className="shrink-0 rounded-md border border-[#d6dee8] bg-white px-3 py-1.5 text-[12px] font-medium text-[#334155] hover:bg-[#f1f5f9]"
                >
                  {c.hidden ? '복원' : '숨김'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center text-[13.5px] text-[#64748b]">
            등록된 응원 메시지가 없습니다.
          </div>
        )}
      </Modal>
    </div>
  );
}
