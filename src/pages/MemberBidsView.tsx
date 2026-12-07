import { useMemo, useState } from 'react';
import { Calendar, ChevronDown, ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import type { Member, MemberBidHistory } from '@/types/admin';
import { formatKRW } from '@/utils/format';
import { StatusBadge } from '@/components/ui/Badge';
import { FilterDivider, FilterSelect } from '@/components/ui/FilterControls';
import { MemberSummaryCard } from '@/components/members/MemberSummaryCard';

interface MemberBidsViewProps {
  member: Member;
  onBackToDetail: () => void;
  onOpenAuction: (bid: MemberBidHistory) => void;
}

export function MemberBidsView({
  member,
  onBackToDetail,
  onOpenAuction,
}: MemberBidsViewProps) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const filteredBids = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return member.bidHistory.filter((item) => {
      if (startDate && item.bidDate < startDate) return false;
      if (endDate && item.bidDate > endDate) return false;
      if (statusFilter !== '전체' && item.auctionStatus !== statusFilter) {
        return false;
      }
      if (q) {
        const matchTitle = item.productTitle.toLowerCase().includes(q);
        const matchLot = item.lotNumber.toLowerCase().includes(q);
        if (!matchTitle && !matchLot) return false;
      }
      return true;
    });
  }, [member.bidHistory, startDate, endDate, productQuery, statusFilter]);

  const activeMobileFilterCount =
    (startDate || endDate ? 1 : 0) + (statusFilter !== '전체' ? 1 : 0);

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <h1 className="text-[22px] font-bold tracking-[-0.025em] text-[#0d1c3d] sm:text-[26px]">
        입찰 이력
      </h1>

      {/* 1. Member Summary Card */}
      <MemberSummaryCard member={member} />

      {/* 2. Single-Row Filter Bar (Desktop) / Compact Filter Bar (Mobile) */}
      <section className="rounded-xl border border-[#dce3ec] bg-white px-4 py-3.5 sm:px-5">
        {/* Desktop Row (md+) */}
        <div className="hidden flex-wrap items-center gap-x-4 gap-y-3 md:flex">
          {/* 기간 */}
          <div className="flex items-center gap-2.5">
            <span className="text-[13.5px] font-semibold whitespace-nowrap text-[#1e293b]">
              기간
            </span>
            <div className="relative">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="시작일"
                className={`admin-date-input h-[36px] w-[142px] rounded-md border border-[#d6dee8] bg-white pr-8 pl-2.5 text-[13px] outline-none transition-colors focus:border-[#1e7a68] ${
                  startDate ? 'text-[#0f1d3d]' : 'text-[#94a3b8]'
                }`}
              />
              <Calendar className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
            </div>
            <span className="text-[13px] text-[#64748b]">~</span>
            <div className="relative">
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="종료일"
                className={`admin-date-input h-[36px] w-[142px] rounded-md border border-[#d6dee8] bg-white pr-8 pl-2.5 text-[13px] outline-none transition-colors focus:border-[#1e7a68] ${
                  endDate ? 'text-[#0f1d3d]' : 'text-[#94a3b8]'
                }`}
              />
              <Calendar className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
            </div>
          </div>

          <FilterDivider />

          {/* 상품명 검색 */}
          <div className="flex min-w-[210px] flex-1 items-center gap-2.5">
            <span className="text-[13.5px] font-semibold whitespace-nowrap text-[#1e293b]">
              상품명
            </span>
            <div className="relative flex-1 max-w-[260px]">
              <input
                type="text"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="상품명 검색"
                className="h-[36px] w-full rounded-md border border-[#d6dee8] bg-white pr-9 pl-3 text-[13.5px] text-[#0f1d3d] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68]"
              />
              <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
            </div>
          </div>

          <FilterDivider />

          {/* 경매 상태 */}
          <FilterSelect
            label="경매 상태"
            value={statusFilter}
            options={['전체', '진행 중', '낙찰', '미낙찰']}
            onChange={setStatusFilter}
          />
        </div>

        {/* Mobile Compact Filter (< md) */}
        <div className="space-y-2.5 md:hidden">
          <div className="relative">
            <input
              type="text"
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
              placeholder="상품명 검색"
              className="h-[38px] w-full rounded-md border border-[#d6dee8] bg-white pr-9 pl-3 text-[13.5px] text-[#0f1d3d] placeholder:text-[#94a3b8] outline-none focus:border-[#1e7a68]"
            />
            <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
          </div>

          <button
            type="button"
            onClick={() => setMobileFilterOpen((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-lg border border-[#dce3ec] bg-[#f8fafc] px-3 py-2 text-[13px] font-medium text-[#334155]"
          >
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#1e7a68]" />
              <span>기간 · 경매 상태 필터</span>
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
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-semibold text-[#1e293b]">
                  기간
                </span>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="admin-date-input h-[36px] w-full rounded-md border border-[#d6dee8] bg-white pr-8 pl-2.5 text-[12.5px] text-[#0f1d3d] outline-none focus:border-[#1e7a68]"
                    />
                    <Calendar className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
                  </div>
                  <span className="text-[13px] text-[#64748b]">~</span>
                  <div className="relative flex-1">
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="admin-date-input h-[36px] w-full rounded-md border border-[#d6dee8] bg-white pr-8 pl-2.5 text-[12.5px] text-[#0f1d3d] outline-none focus:border-[#1e7a68]"
                    />
                    <Calendar className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#64748b]" />
                  </div>
                </div>
              </div>

              <FilterSelect
                label="경매 상태"
                value={statusFilter}
                options={['전체', '진행 중', '낙찰', '미낙찰']}
                onChange={setStatusFilter}
              />
            </div>
          )}
        </div>
      </section>

      {/* 3. Mobile Card List (< md) */}
      <div className="space-y-2.5 md:hidden">
        {filteredBids.length === 0 ? (
          <div className="rounded-xl border border-[#dce3ec] bg-white px-4 py-12 text-center text-[13.5px] text-[#64748b]">
            조건에 해당하는 입찰 이력이 없습니다.
          </div>
        ) : (
          filteredBids.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#dce3ec] bg-white p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="truncate text-[15.5px] font-bold text-[#0d1c3d]">
                    {item.productTitle}
                  </span>
                  <span className="text-[12px] text-[#64748b] tabular-nums">
                    {item.bidAt}
                  </span>
                </div>
                <StatusBadge label={item.auctionStatus} />
              </div>

              <div className="mt-3 flex items-end justify-between gap-2 border-t border-[#f1f5f9] pt-3">
                <div className="space-y-0.5 text-[13px]">
                  <div className="text-[#475569]">
                    입찰 금액{' '}
                    <span className="ml-1 font-bold text-[#0d1c3d] tabular-nums">
                      {formatKRW(item.bidAmount)}
                    </span>
                  </div>
                  <div className="text-[#64748b]">
                    현재가·낙찰가{' '}
                    <span className="ml-1 font-semibold text-[#1e7a68] tabular-nums">
                      {formatKRW(item.currentOrWinningPrice)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAuction(item)}
                  className="inline-flex h-[34px] shrink-0 items-center gap-1 rounded-lg border border-[#cfd8e3] bg-white px-3 text-[12.5px] font-semibold text-[#1e293b] transition-colors hover:border-[#1e7a68] hover:text-[#1e7a68]"
                >
                  <span>경매 보기</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 3. Desktop Data Table (md+) */}
      <div className="hidden overflow-hidden rounded-xl border border-[#dce3ec] bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[14.5px]">
            <thead>
              <tr className="border-b border-[#e5ebf2] bg-[#eef2f7] text-[#0d1c3d]">
                <th className="px-5 py-3.5 font-bold whitespace-nowrap">
                  입찰 일시
                </th>
                <th className="px-5 py-3.5 font-bold whitespace-nowrap">
                  상품명
                </th>
                <th className="px-5 py-3.5 text-right font-bold whitespace-nowrap">
                  입찰 금액
                </th>
                <th className="px-5 py-3.5 text-right font-bold whitespace-nowrap">
                  현재가·낙찰가
                </th>
                <th className="px-5 py-3.5 text-center font-bold whitespace-nowrap">
                  경매 상태
                </th>
                <th className="px-5 py-3.5 text-center font-bold whitespace-nowrap">
                  경매 보기
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef2f6]">
              {filteredBids.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-[14px] text-[#64748b]"
                  >
                    조건에 해당하는 입찰 이력이 없습니다.
                  </td>
                </tr>
              ) : (
                filteredBids.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-[#f8fafc]"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[#0d1c3d] tabular-nums whitespace-nowrap">
                      {item.bidAt}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#0d1c3d] whitespace-nowrap">
                      {item.productTitle}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-[#0d1c3d] tabular-nums whitespace-nowrap">
                      {formatKRW(item.bidAmount)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-[#0d1c3d] tabular-nums whitespace-nowrap">
                      {formatKRW(item.currentOrWinningPrice)}
                    </td>
                    <td className="px-5 py-3.5 text-center whitespace-nowrap">
                      <StatusBadge label={item.auctionStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenAuction(item)}
                        className="inline-flex h-[34px] items-center justify-center gap-1 rounded-lg border border-[#cfd8e3] bg-white px-3.5 text-[13px] font-semibold text-[#1e293b] transition-colors hover:border-[#1e7a68] hover:bg-[#f6fbf9] hover:text-[#1e7a68]"
                      >
                        <span>경매 보기</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Bottom Back Button */}
      <div className="pt-1">
        <button
          type="button"
          onClick={onBackToDetail}
          className="inline-flex h-[42px] min-w-[132px] items-center justify-center rounded-lg border border-[#cfd8e3] bg-white px-5 text-[14px] font-semibold text-[#1e293b] transition-colors hover:bg-[#f1f5f9]"
        >
          회원 상세로
        </button>
      </div>
    </div>
  );
}
