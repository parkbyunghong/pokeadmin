import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import type { Settlement } from '@/types/admin';
import { formatKRW } from '@/utils/format';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import {
  DateRangeInput,
  DetailInfoRow,
  DetailLinkCard,
  FilterCard,
  FilterDivider,
  FilterSearchRow,
  FilterSelect,
  MasterDetailLayout,
  PageHeader,
} from '@/components/ui/FilterControls';

export function SettlementsPage() {
  const {
    settlements,
    updateSettlementStatus,
    batchConfirmSettlements,
    navigateWithFocus,
    showToast,
  } = useAdmin();

  const [startDate, setStartDate] = useState('2025-01-01');
  const [endDate, setEndDate] = useState('2025-01-31');
  const [typeFilter, setTypeFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [selectedId, setSelectedId] = useState<string>(settlements[0]?.id ?? '');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [breakdownOpen, setBreakdownOpen] = useState(false);

  const filteredSettlements = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase();
    return settlements.filter((s) => {
      if (startDate && s.settledDate < startDate) return false;
      if (endDate && s.settledDate > endDate) return false;
      if (typeFilter !== '전체' && s.type !== typeFilter) return false;
      if (statusFilter !== '전체' && s.status !== statusFilter) return false;
      if (q) {
        const matchId = s.id.toLowerCase().includes(q);
        const matchOrder = s.orderId.toLowerCase().includes(q);
        const matchTitle = s.productTitle.toLowerCase().includes(q);
        const matchBuyer = s.buyerNickname.toLowerCase().includes(q);
        if (!matchId && !matchOrder && !matchTitle && !matchBuyer) return false;
      }
      return true;
    });
  }, [settlements, startDate, endDate, typeFilter, statusFilter, appliedSearch]);

  const selectedSettlement: Settlement | undefined = useMemo(
    () =>
      filteredSettlements.find((s) => s.id === selectedId) ??
      filteredSettlements[0],
    [filteredSettlements, selectedId],
  );

  const totals = useMemo(() => {
    return filteredSettlements.reduce(
      (acc, cur) => {
        acc.winning += cur.winningPrice;
        acc.fee += cur.feeAmount;
        if (cur.status === '지급 완료') acc.paid += cur.payoutAmount;
        else acc.pending += cur.payoutAmount;
        return acc;
      },
      { winning: 0, fee: 0, pending: 0, paid: 0 },
    );
  }, [filteredSettlements]);

  const activeFilterCount =
    (typeFilter !== '전체' ? 1 : 0) +
    (statusFilter !== '전체' ? 1 : 0) +
    (startDate !== '2025-01-01' || endDate !== '2025-01-31' ? 1 : 0);

  const handleSelectRow = (id: string, openMobileSheet = false) => {
    setSelectedId(id);
    if (openMobileSheet) setMobileDetailOpen(true);
  };

  const handleReset = () => {
    setStartDate('2025-01-01');
    setEndDate('2025-01-31');
    setTypeFilter('전체');
    setStatusFilter('전체');
    setSearchInput('');
    setAppliedSearch('');
  };

  return (
    <div>
      <PageHeader
        title="정산 관리"
        actionLabel="대기건 일괄 확정"
        onAction={batchConfirmSettlements}
      />

      {/* Compact Financial Summary Strip */}
      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        <div className="rounded-xl border border-[#e3e9f0] bg-white px-3.5 py-3 sm:px-4 sm:py-3.5">
          <div className="text-[11.5px] font-medium text-[#64748b] sm:text-[12.5px]">
            조회 기간 총 낙찰액
          </div>
          <div className="mt-1 text-[16px] font-bold text-[#0d1c3d] tabular-nums sm:text-[19px]">
            {formatKRW(totals.winning)}
          </div>
        </div>
        <div className="rounded-xl border border-[#e3e9f0] bg-white px-3.5 py-3 sm:px-4 sm:py-3.5">
          <div className="text-[11.5px] font-medium text-[#64748b] sm:text-[12.5px]">
            플랫폼 수수료 (5%)
          </div>
          <div className="mt-1 text-[16px] font-bold text-[#334155] tabular-nums sm:text-[19px]">
            {formatKRW(totals.fee)}
          </div>
        </div>
        <div className="rounded-xl border border-[#e3e9f0] bg-white px-3.5 py-3 sm:px-4 sm:py-3.5">
          <div className="text-[11.5px] font-medium text-[#64748b] sm:text-[12.5px]">
            정산 예정액
          </div>
          <div className="mt-1 text-[16px] font-bold text-[#b4690e] tabular-nums sm:text-[19px]">
            {formatKRW(totals.pending)}
          </div>
        </div>
        <div className="rounded-xl border border-[#e3e9f0] bg-white px-3.5 py-3 sm:px-4 sm:py-3.5">
          <div className="text-[11.5px] font-medium text-[#64748b] sm:text-[12.5px]">
            지급 완료액
          </div>
          <div className="mt-1 text-[16px] font-bold text-[#1e7a68] tabular-nums sm:text-[19px]">
            {formatKRW(totals.paid)}
          </div>
        </div>
      </div>

      <FilterCard
        activeFilterCount={activeFilterCount}
        filters={
          <>
            <DateRangeInput
              label="정산 기준일"
              startDate={startDate}
              endDate={endDate}
              onStartChange={setStartDate}
              onEndChange={setEndDate}
            />
            <FilterDivider />
            <div className="grid grid-cols-2 gap-3 md:contents">
              <FilterSelect
                label="정산 구분"
                value={typeFilter}
                options={['전체', '일반 경매', '이벤트 경매']}
                onChange={setTypeFilter}
              />
              <FilterDivider />
              <FilterSelect
                label="정산 상태"
                value={statusFilter}
                options={['전체', '정산 대기', '정산 확정', '지급 완료']}
                onChange={setStatusFilter}
              />
            </div>
          </>
        }
        searchRow={
          <FilterSearchRow
            label="정산·상품 검색"
            placeholder="정산번호, 주문번호, 상품명 또는 낙찰자 입력"
            value={searchInput}
            onChange={setSearchInput}
            onSearch={() => setAppliedSearch(searchInput)}
            onReset={handleReset}
          />
        }
      />

      <MasterDetailLayout
        mobileDetailTitle="정산 상세"
        mobileDetailOpen={mobileDetailOpen && Boolean(selectedSettlement)}
        onCloseMobileDetail={() => setMobileDetailOpen(false)}
        left={
          <div>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[14px] font-bold text-[#0f1d3d]">
                전체 {filteredSettlements.length}건
              </span>
              <span className="text-[12px] text-[#64748b] lg:hidden">
                항목을 눌러 상세 보기
              </span>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="space-y-2.5 md:hidden">
              {filteredSettlements.length === 0 ? (
                <div className="rounded-xl border border-[#e3e9f0] bg-white px-4 py-10 text-center text-[13.5px] text-[#64748b]">
                  검색 조건에 해당하는 정산 내역이 없습니다.
                </div>
              ) : (
                filteredSettlements.map((stl) => {
                  const isSelected = selectedSettlement?.id === stl.id;
                  return (
                    <button
                      key={stl.id}
                      type="button"
                      onClick={() => handleSelectRow(stl.id, true)}
                      className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                        isSelected
                          ? 'border-[#1e7a68]/40 bg-[#e6f7ef]/70'
                          : 'border-[#e3e9f0] bg-white active:bg-[#f8fafc]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11.5px] text-[#64748b] tabular-nums">
                            {stl.id} · {stl.lotNumber}
                          </div>
                          <div className="truncate text-[15px] font-bold text-[#0d1c3d]">
                            {stl.productTitle}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <StatusBadge label={stl.status} />
                          <ChevronRight className="h-4 w-4 text-[#94a3b8]" />
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 text-[13px]">
                        <span className="font-bold text-[#1e7a68] tabular-nums">
                          정산 {formatKRW(stl.payoutAmount)}
                        </span>
                        <span className="text-[12px] text-[#64748b] tabular-nums">
                          낙찰 {formatKRW(stl.winningPrice)} · {stl.settledDate}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden overflow-hidden rounded-xl border border-[#e3e9f0] bg-white md:block">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13.5px]">
                  <thead>
                    <tr className="border-b border-[#e5ebf2] bg-[#f3f6fa] text-[#1e293b]">
                      <th className="px-3 py-3 font-semibold whitespace-nowrap">
                        정산번호
                      </th>
                      <th className="px-3 py-3 font-semibold whitespace-nowrap">
                        상품명
                      </th>
                      <th className="px-2.5 py-3 text-right font-semibold whitespace-nowrap">
                        낙찰 금액
                      </th>
                      <th className="px-2.5 py-3 text-right font-semibold whitespace-nowrap">
                        수수료
                      </th>
                      <th className="px-2.5 py-3 text-right font-semibold whitespace-nowrap">
                        정산 금액
                      </th>
                      <th className="px-2.5 py-3 font-semibold whitespace-nowrap">
                        기준일
                      </th>
                      <th className="px-3 py-3 text-center font-semibold whitespace-nowrap">
                        상태
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2f6]">
                    {filteredSettlements.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-12 text-center text-[#64748b]"
                        >
                          검색 조건에 해당하는 정산 내역이 없습니다.
                        </td>
                      </tr>
                    ) : (
                      filteredSettlements.map((stl) => {
                        const isSelected = selectedSettlement?.id === stl.id;
                        return (
                          <tr
                            key={stl.id}
                            onClick={() => handleSelectRow(stl.id, true)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#e6f7ef]'
                                : 'hover:bg-[#f8fafc]'
                            }`}
                          >
                            <td className="px-3 py-3.5 font-medium text-[#475569] tabular-nums whitespace-nowrap">
                              {stl.id}
                            </td>
                            <td className="px-3 py-3.5 whitespace-nowrap">
                              <div className="font-semibold text-[#0d1c3d]">
                                {stl.productTitle}
                              </div>
                              <div className="text-[11.5px] text-[#64748b]">
                                {stl.lotNumber} · {stl.buyerNickname}
                              </div>
                            </td>
                            <td className="px-2.5 py-3.5 text-right text-[#334155] tabular-nums whitespace-nowrap">
                              {formatKRW(stl.winningPrice)}
                            </td>
                            <td className="px-2.5 py-3.5 text-right text-[#64748b] tabular-nums whitespace-nowrap">
                              -{formatKRW(stl.feeAmount)}
                            </td>
                            <td className="px-2.5 py-3.5 text-right font-semibold text-[#0f1d3d] tabular-nums whitespace-nowrap">
                              {formatKRW(stl.payoutAmount)}
                            </td>
                            <td className="px-2.5 py-3.5 text-[#334155] tabular-nums whitespace-nowrap">
                              {stl.settledDate}
                            </td>
                            <td className="px-3 py-3.5 text-center whitespace-nowrap">
                              <StatusBadge label={stl.status} />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        }
        right={
          <div>
            <h2 className="mb-3 text-[18px] font-bold text-[#0d1c3d]">
              정산 상세
            </h2>

            {selectedSettlement ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#e3e9f0] bg-white px-4 py-3.5">
                  <DetailInfoRow
                    label="정산 금액"
                    value={
                      <span className="text-[18px] font-bold text-[#1e7a68] tabular-nums">
                        {formatKRW(selectedSettlement.payoutAmount)}
                      </span>
                    }
                  />
                  <div className="my-1 border-t border-[#f1f5f9]" />
                  <DetailInfoRow
                    label="정산번호"
                    value={
                      <span className="tabular-nums">
                        {selectedSettlement.id}
                      </span>
                    }
                  />
                  <DetailInfoRow
                    label="상품명"
                    value={`${selectedSettlement.lotNumber} · ${selectedSettlement.productTitle}`}
                  />
                  <DetailInfoRow
                    label="낙찰 금액"
                    value={
                      <span className="tabular-nums">
                        {formatKRW(selectedSettlement.winningPrice)}
                      </span>
                    }
                  />
                  <DetailInfoRow
                    label="수수료(5%)"
                    value={
                      <span className="text-[#64748b] tabular-nums">
                        -{formatKRW(selectedSettlement.feeAmount)}
                      </span>
                    }
                  />
                  <DetailInfoRow
                    label="정산 계좌"
                    value={`${selectedSettlement.bankAccount} (${selectedSettlement.accountHolder})`}
                  />
                  <DetailInfoRow
                    label="상태"
                    value={<StatusBadge label={selectedSettlement.status} />}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  {selectedSettlement.status === '정산 대기' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSettlementStatus(selectedSettlement.id, '정산 확정')
                      }
                      className="h-[42px] w-full rounded-lg bg-[#1e7a68] text-[14.5px] font-semibold text-white transition-colors hover:bg-[#176455]"
                    >
                      정산 확정 처리
                    </button>
                  )}

                  {selectedSettlement.status === '정산 확정' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSettlementStatus(selectedSettlement.id, '지급 완료')
                      }
                      className="h-[42px] w-full rounded-lg bg-[#1e7a68] text-[14.5px] font-semibold text-white transition-colors hover:bg-[#176455]"
                    >
                      지급 완료 처리
                    </button>
                  )}

                  {selectedSettlement.status === '지급 완료' && (
                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          `${selectedSettlement.id} 정산 명세서 PDF가 다운로드되었습니다. (시안)`,
                        )
                      }
                      className="h-[42px] w-full rounded-lg bg-[#1e7a68] text-[14.5px] font-semibold text-white transition-colors hover:bg-[#176455]"
                    >
                      정산서 다운로드
                    </button>
                  )}
                </div>

                <div className="divide-y divide-[#e5ebf2] overflow-hidden rounded-xl border border-[#e3e9f0] bg-white">
                  <DetailLinkCard
                    label="연결 주문 상세"
                    onClick={() => {
                      setMobileDetailOpen(false);
                      navigateWithFocus('orders', {
                        selectedId: selectedSettlement.orderId,
                      });
                    }}
                  />
                  <DetailLinkCard
                    label="수수료 · 입금 명세"
                    onClick={() => setBreakdownOpen(true)}
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#e3e9f0] p-6 text-center text-[13.5px] text-[#64748b]">
                정산 건을 선택해주세요.
              </div>
            )}
          </div>
        }
      />

      <Modal
        open={breakdownOpen}
        title="정산 상세 명세"
        subtitle={
          selectedSettlement
            ? `${selectedSettlement.id} · ${selectedSettlement.orderId}`
            : undefined
        }
        onClose={() => setBreakdownOpen(false)}
        widthClass="max-w-[440px]"
      >
        {selectedSettlement && (
          <div className="space-y-2 rounded-lg border border-[#e3e9f0] bg-[#f8fafc] p-4 text-[13.5px]">
            <DetailInfoRow
              label="출품 상품"
              value={`${selectedSettlement.lotNumber} · ${selectedSettlement.productTitle}`}
            />
            <DetailInfoRow label="구분" value={selectedSettlement.type} />
            <DetailInfoRow
              label="낙찰 금액"
              value={formatKRW(selectedSettlement.winningPrice)}
            />
            <DetailInfoRow
              label="수수료율"
              value={`${Math.round(selectedSettlement.feeRate * 100)}%`}
            />
            <DetailInfoRow
              label="공제 수수료"
              value={`-${formatKRW(selectedSettlement.feeAmount)}`}
            />
            <div className="my-1 border-t border-[#dce3ec]" />
            <DetailInfoRow
              label="최종 정산액"
              value={
                <span className="text-[16px] font-bold text-[#1e7a68] tabular-nums">
                  {formatKRW(selectedSettlement.payoutAmount)}
                </span>
              }
            />
            <DetailInfoRow
              label="입금 계좌"
              value={`${selectedSettlement.bankAccount} (${selectedSettlement.accountHolder})`}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
