import { useEffect, useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import type { CourierName, Order } from '@/types/admin';
import { formatKRW } from '@/utils/format';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { OrderDetailModal } from '@/components/orders/OrderDetailModal';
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

export function OrdersPage() {
  const {
    orders,
    products,
    shipOrder,
    crossLink,
    clearCrossLink,
  } = useAdmin();

  const productByTitle = useMemo(
    () => new Map(products.map((p) => [p.title, p])),
    [products],
  );

  const getOrderConsignor = (order: Order) => {
    if (order.consignor) {
      return { label: order.consignor, isConsignment: true };
    }
    const prod = productByTitle.get(order.productTitle);
    if (prod && prod.ownershipType === '위탁 판매' && prod.consignor) {
      return { label: prod.consignor, isConsignment: true };
    }
    return { label: '자체 보유', isConsignment: false };
  };

  const [startDate, setStartDate] = useState('2025-01-01');
  const [endDate, setEndDate] = useState('2025-01-31');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [courierFilter, setCourierFilter] = useState('전체');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [selectedId, setSelectedId] = useState<string>(orders[0]?.id ?? '');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // Modals
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [shipModalOpen, setShipModalOpen] = useState(false);
  const [bankModalOpen, setBankModalOpen] = useState(false);

  // Shipping form
  const [courier, setCourier] = useState<CourierName>('CJ대한통운');
  const [trackingNumber, setTrackingNumber] = useState('');

  useEffect(() => {
    if (crossLink && crossLink.section === 'orders') {
      if (crossLink.query) {
        setSearchInput(crossLink.query);
        setAppliedSearch(crossLink.query);
      }
      if (crossLink.selectedId) {
        setSelectedId(crossLink.selectedId);
      }
      clearCrossLink();
    }
  }, [crossLink, clearCrossLink]);

  const filteredOrders = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (startDate && o.orderedAt < startDate) return false;
      if (endDate && o.orderedAt > endDate) return false;
      if (statusFilter !== '전체' && o.status !== statusFilter) return false;
      if (courierFilter !== '전체') {
        if (courierFilter === '미등록' && o.courier) return false;
        if (courierFilter !== '미등록' && o.courier !== courierFilter)
          return false;
      }
      if (q) {
        const matchId = o.id.toLowerCase().includes(q);
        const matchProduct = o.productTitle.toLowerCase().includes(q);
        const matchLot = o.lotNumber.toLowerCase().includes(q);
        const matchBuyer =
          o.buyerNickname.toLowerCase().includes(q) ||
          o.depositorName.toLowerCase().includes(q);
        if (!matchId && !matchProduct && !matchLot && !matchBuyer) return false;
      }
      return true;
    });
  }, [orders, startDate, endDate, statusFilter, courierFilter, appliedSearch]);

  const selectedOrder: Order | undefined = useMemo(
    () =>
      filteredOrders.find((o) => o.id === selectedId) ?? filteredOrders[0],
    [filteredOrders, selectedId],
  );

  const activeFilterCount =
    (statusFilter !== '전체' ? 1 : 0) +
    (courierFilter !== '전체' ? 1 : 0) +
    (startDate !== '2025-01-01' || endDate !== '2025-01-31' ? 1 : 0);

  const handleSelectRow = (id: string, openMobileSheet = false) => {
    setSelectedId(id);
    if (openMobileSheet) setMobileDetailOpen(true);
  };

  const handleReset = () => {
    setStartDate('2025-01-01');
    setEndDate('2025-01-31');
    setStatusFilter('전체');
    setCourierFilter('전체');
    setSearchInput('');
    setAppliedSearch('');
  };

  const openDetailModal = () => {
    if (!selectedOrder) return;
    setMobileDetailOpen(false);
    setDetailModalOpen(true);
  };

  const openShipModal = () => {
    if (!selectedOrder) return;
    setCourier(selectedOrder.courier ?? 'CJ대한통운');
    setTrackingNumber(selectedOrder.trackingNumber ?? '');
    setShipModalOpen(true);
  };

  const handleConfirmShip = () => {
    if (!selectedOrder || !trackingNumber.trim()) return;
    shipOrder(selectedOrder.id, courier, trackingNumber);
    setShipModalOpen(false);
  };

  return (
    <div>
      <PageHeader title="주문 관리" />

      <FilterCard
        activeFilterCount={activeFilterCount}
        filters={
          <>
            <DateRangeInput
              label="주문 기간"
              startDate={startDate}
              endDate={endDate}
              onStartChange={setStartDate}
              onEndChange={setEndDate}
            />
            <FilterDivider />
            <div className="grid grid-cols-2 gap-3 md:contents">
              <FilterSelect
                label="주문 상태"
                value={statusFilter}
                options={[
                  '전체',
                  '입금대기',
                  '입금 확인 중',
                  '상품 준비중',
                  '배송중',
                  '배송완료',
                  '구매확정',
                ]}
                onChange={setStatusFilter}
              />
              <FilterDivider />
              <FilterSelect
                label="택배사"
                value={courierFilter}
                options={['전체', 'CJ대한통운', '우체국택배', '한진택배', '미등록']}
                onChange={setCourierFilter}
              />
            </div>
          </>
        }
        searchRow={
          <FilterSearchRow
            label="주문·낙찰자 검색"
            placeholder="주문번호, 상품명, 닉네임 또는 입금자명 입력"
            value={searchInput}
            onChange={setSearchInput}
            onSearch={() => setAppliedSearch(searchInput)}
            onReset={handleReset}
          />
        }
      />

      <MasterDetailLayout
        mobileDetailTitle="주문 상세"
        mobileDetailOpen={mobileDetailOpen && Boolean(selectedOrder)}
        onCloseMobileDetail={() => setMobileDetailOpen(false)}
        left={
          <div>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[14px] font-bold text-[#0f1d3d]">
                전체 {filteredOrders.length}건
              </span>
              <span className="text-[12px] text-[#64748b] lg:hidden">
                항목을 눌러 상세 보기
              </span>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="space-y-2.5 md:hidden">
              {filteredOrders.length === 0 ? (
                <div className="rounded-xl border border-[#e3e9f0] bg-white px-4 py-10 text-center text-[13.5px] text-[#64748b]">
                  검색 조건에 해당하는 주문이 없습니다.
                </div>
              ) : (
                filteredOrders.map((order) => {
                  const isSelected = selectedOrder?.id === order.id;
                  return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => handleSelectRow(order.id, true)}
                      className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                        isSelected
                          ? 'border-[#1e7a68]/40 bg-[#e6f7ef]/70'
                          : 'border-[#e3e9f0] bg-white active:bg-[#f8fafc]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11.5px] text-[#64748b] tabular-nums">
                            {order.id} · {order.lotNumber}
                          </div>
                          <div className="truncate text-[15px] font-bold text-[#0d1c3d]">
                            {order.productTitle}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <StatusBadge label={order.status} />
                          <ChevronRight className="h-4 w-4 text-[#94a3b8]" />
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 text-[13px]">
                        <span className="font-bold text-[#1e7a68] tabular-nums">
                          {formatKRW(order.winningPrice)}
                        </span>
                        <span className="text-[12px] text-[#475569]">
                          {getOrderConsignor(order).label} ·{' '}
                          {order.buyerNickname} ({order.depositorName}) ·{' '}
                          <span className="tabular-nums">{order.orderedAt}</span>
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
                <table className="w-full border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-[#e5ebf2] bg-[#f3f6fa] text-[#1e293b]">
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        주문번호
                      </th>
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        주문일
                      </th>
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        상품명
                      </th>
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        위탁자
                      </th>
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        낙찰자(입금자)
                      </th>
                      <th className="px-3.5 py-3 text-right font-semibold whitespace-nowrap">
                        낙찰가
                      </th>
                      <th className="px-3.5 py-3 text-center font-semibold whitespace-nowrap">
                        상태
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2f6]">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-12 text-center text-[#64748b]"
                        >
                          검색 조건에 해당하는 주문이 없습니다.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((order) => {
                        const isSelected = selectedOrder?.id === order.id;
                        const consignorInfo = getOrderConsignor(order);
                        return (
                          <tr
                            key={order.id}
                            onClick={() => handleSelectRow(order.id, true)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#e6f7ef]'
                                : 'hover:bg-[#f8fafc]'
                            }`}
                          >
                            <td className="px-3.5 py-3.5 font-medium text-[#475569] tabular-nums whitespace-nowrap">
                              {order.id}
                            </td>
                            <td className="px-3.5 py-3.5 text-[#334155] tabular-nums whitespace-nowrap">
                              {order.orderedAt}
                            </td>
                            <td className="px-3.5 py-3.5 whitespace-nowrap">
                              <div className="font-semibold text-[#0d1c3d]">
                                {order.productTitle}
                              </div>
                              <div className="text-[12px] text-[#64748b]">
                                {order.lotNumber}
                              </div>
                            </td>
                            <td className="px-3.5 py-3.5 whitespace-nowrap">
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
                            <td className="px-3.5 py-3.5 text-[#334155] whitespace-nowrap">
                              <span className="font-medium text-[#0f1d3d]">
                                {order.buyerNickname}
                              </span>
                              <span className="ml-1 text-[12.5px] text-[#64748b]">
                                ({order.depositorName})
                              </span>
                            </td>
                            <td className="px-3.5 py-3.5 text-right font-semibold text-[#0f1d3d] tabular-nums whitespace-nowrap">
                              {formatKRW(order.winningPrice)}
                            </td>
                            <td className="px-3.5 py-3.5 text-center whitespace-nowrap">
                              <StatusBadge label={order.status} />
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
              주문 상세
            </h2>

            {selectedOrder ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#e3e9f0] bg-white px-4 py-3.5">
                  <DetailInfoRow
                    label="상품명"
                    value={selectedOrder.productTitle}
                    emphasize
                  />
                  <div className="my-1 border-t border-[#f1f5f9]" />
                  <DetailInfoRow
                    label="주문번호"
                    value={
                      <span className="tabular-nums">{selectedOrder.id}</span>
                    }
                  />
                  <DetailInfoRow
                    label="낙찰가"
                    value={
                      <span className="font-bold text-[#1e7a68] tabular-nums">
                        {formatKRW(selectedOrder.winningPrice)}
                      </span>
                    }
                  />
                  <DetailInfoRow
                    label="위탁자"
                    value={
                      getOrderConsignor(selectedOrder).isConsignment ? (
                        <span className="font-semibold text-[#0d1c3d]">
                          {getOrderConsignor(selectedOrder).label}
                        </span>
                      ) : (
                        <span className="text-[#64748b]">자체 보유</span>
                      )
                    }
                  />
                  <DetailInfoRow
                    label="낙찰자"
                    value={`${selectedOrder.buyerNickname} (${selectedOrder.depositorName})`}
                  />
                  <DetailInfoRow
                    label="연락처"
                    value={
                      <span className="tabular-nums">{selectedOrder.phone}</span>
                    }
                  />
                  <DetailInfoRow
                    label="송장정보"
                    value={
                      selectedOrder.courier && selectedOrder.trackingNumber
                        ? `${selectedOrder.courier} ${selectedOrder.trackingNumber}`
                        : '미등록'
                    }
                  />
                  <DetailInfoRow
                    label="상태"
                    value={<StatusBadge label={selectedOrder.status} />}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={openDetailModal}
                    className="h-[42px] w-full rounded-lg bg-[#1e7a68] text-[14.5px] font-semibold text-white transition-colors hover:bg-[#176455]"
                  >
                    주문 상세
                  </button>
                </div>

                <div className="divide-y divide-[#e5ebf2] overflow-hidden rounded-xl border border-[#e3e9f0] bg-white">
                  <DetailLinkCard
                    label="입금 계좌 · 입금자 확인"
                    onClick={() => setBankModalOpen(true)}
                  />
                  <DetailLinkCard
                    label="배송지 · 송장 관리"
                    onClick={openShipModal}
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#e3e9f0] p-6 text-center text-[13.5px] text-[#64748b]">
                주문을 선택해주세요.
              </div>
            )}
          </div>
        }
      />

      {/* Shipping / Tracking Modal */}
      <Modal
        open={shipModalOpen}
        title="배송지 · 송장 관리"
        subtitle={
          selectedOrder
            ? `${selectedOrder.id} · ${selectedOrder.productTitle}`
            : undefined
        }
        onClose={() => setShipModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setShipModalOpen(false)}
              className="h-[36px] rounded-md border border-[#d6dee8] bg-white px-4 text-[13.5px] font-medium text-[#334155] hover:bg-[#f1f5f9]"
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleConfirmShip}
              disabled={!trackingNumber.trim()}
              className="h-[36px] rounded-md bg-[#1e7a68] px-5 text-[13.5px] font-semibold text-white hover:bg-[#176455] disabled:opacity-45"
            >
              송장 저장 · 발송처리
            </button>
          </>
        }
      >
        {selectedOrder && (
          <div className="space-y-4 text-[13.5px]">
            <div className="rounded-lg border border-[#e3e9f0] bg-[#f8fafc] p-3.5">
              <div className="text-[12px] font-semibold text-[#64748b]">
                수령인 배송지
              </div>
              <div className="mt-1 font-semibold text-[#0d1c3d]">
                {selectedOrder.buyerNickname} ({selectedOrder.depositorName}) ·{' '}
                {selectedOrder.phone}
              </div>
              <div className="mt-0.5 text-[#334155]">
                {selectedOrder.shippingAddress}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-semibold text-[#1e293b]">
                  택배사
                </label>
                <select
                  value={courier}
                  onChange={(e) => setCourier(e.target.value as CourierName)}
                  className="h-[38px] w-full rounded-md border border-[#d6dee8] bg-white px-3 outline-none focus:border-[#1e7a68]"
                >
                  <option value="CJ대한통운">CJ대한통운</option>
                  <option value="우체국택배">우체국택배</option>
                  <option value="한진택배">한진택배</option>
                  <option value="로젠택배">로젠택배</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block font-semibold text-[#1e293b]">
                  운송장 번호 *
                </label>
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="예: 1234-5678-9012"
                  className="h-[38px] w-full rounded-md border border-[#d6dee8] px-3 outline-none focus:border-[#1e7a68]"
                />
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Order Detail Modal (status-specific popup) */}
      <OrderDetailModal
        open={detailModalOpen}
        order={selectedOrder ?? null}
        onClose={() => setDetailModalOpen(false)}
      />

      {/* Bank / Depositor Check Modal */}
      <Modal
        open={bankModalOpen}
        title="무통장 입금 정보 확인"
        subtitle={
          selectedOrder
            ? `${selectedOrder.id} · ${selectedOrder.lotNumber}`
            : undefined
        }
        onClose={() => setBankModalOpen(false)}
        widthClass="max-w-[440px]"
      >
        {selectedOrder && (
          <div className="space-y-2 rounded-lg border border-[#e3e9f0] bg-[#f8fafc] p-4 text-[13.5px]">
            <DetailInfoRow label="입금 계좌" value={selectedOrder.bankInfo} />
            <DetailInfoRow
              label="입금자명"
              value={
                <span className="font-bold text-[#0d1c3d]">
                  {selectedOrder.depositorName}
                </span>
              }
            />
            <DetailInfoRow
              label="입금 예정액"
              value={
                <span className="font-bold text-[#1e7a68] tabular-nums">
                  {formatKRW(selectedOrder.winningPrice)}
                </span>
              }
            />
            <DetailInfoRow
              label="현재 상태"
              value={<StatusBadge label={selectedOrder.status} />}
            />
            {selectedOrder.memo && (
              <DetailInfoRow label="메모" value={selectedOrder.memo} />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
