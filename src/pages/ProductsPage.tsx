import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronRight, Trash2 } from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import type { Product } from '@/types/admin';
import { formatKRW } from '@/utils/format';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { ProductCreateModal } from '@/components/products/ProductCreateModal';
import { ProductDetailModal } from '@/components/products/ProductDetailModal';
import { AuctionCreateModal } from '@/components/auctions/AuctionCreateModal';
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

export function ProductsPage() {
  const {
    products,
    auctions,
    deleteProducts,
    navigateWithFocus,
    crossLink,
    clearCrossLink,
  } = useAdmin();

  const [startDate, setStartDate] = useState('2025-01-01');
  const [endDate, setEndDate] = useState('2025-01-31');
  const [categoryFilter, setCategoryFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [selectedId, setSelectedId] = useState<string>(products[0]?.id ?? '');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [auctionModalOpen, setAuctionModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [auctionTargetProduct, setAuctionTargetProduct] =
    useState<Product | null>(null);

  useEffect(() => {
    if (crossLink && crossLink.section === 'products') {
      if (crossLink.query) {
        setSearchInput(crossLink.query);
        setAppliedSearch(crossLink.query);
      } else {
        setSearchInput('');
        setAppliedSearch('');
      }
      setCategoryFilter('전체');
      setStatusFilter('전체');
      if (crossLink.selectedId) {
        setSelectedId(crossLink.selectedId);
      }
      if (crossLink.openDetail) {
        setDetailModalOpen(true);
      }
      clearCrossLink();
    }
  }, [crossLink, clearCrossLink]);

  const filteredProducts = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (startDate && p.registeredAt < startDate) return false;
      if (endDate && p.registeredAt > endDate) return false;
      if (categoryFilter !== '전체' && p.category !== categoryFilter) return false;
      if (statusFilter !== '전체' && p.status !== statusFilter) return false;
      if (q) {
        const matchTitle = p.title.toLowerCase().includes(q);
        const matchId = p.id.toLowerCase().includes(q);
        if (!matchTitle && !matchId) return false;
      }
      return true;
    });
  }, [products, startDate, endDate, categoryFilter, statusFilter, appliedSearch]);

  const selectedProduct: Product | undefined = useMemo(
    () =>
      filteredProducts.find((p) => p.id === selectedId) ?? filteredProducts[0],
    [filteredProducts, selectedId],
  );

  const linkedAuctions = useMemo(() => {
    if (!selectedProduct) return [];
    return auctions.filter((a) => a.productId === selectedProduct.id);
  }, [auctions, selectedProduct]);

  const activeFilterCount =
    (categoryFilter !== '전체' ? 1 : 0) +
    (statusFilter !== '전체' ? 1 : 0) +
    (startDate !== '2025-01-01' || endDate !== '2025-01-31' ? 1 : 0);

  const visibleIds = useMemo(
    () => new Set(filteredProducts.map((p) => p.id)),
    [filteredProducts],
  );
  const checkedVisibleIds = useMemo(
    () => checkedIds.filter((id) => visibleIds.has(id)),
    [checkedIds, visibleIds],
  );
  const allVisibleChecked =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => checkedIds.includes(p.id));

  const toggleAllVisible = () => {
    if (allVisibleChecked) {
      setCheckedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const merged = new Set([
        ...checkedIds,
        ...filteredProducts.map((p) => p.id),
      ]);
      setCheckedIds(Array.from(merged));
    }
  };

  const toggleRowCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleConfirmDelete = () => {
    if (checkedVisibleIds.length === 0) return;
    deleteProducts(checkedVisibleIds);
    const removed = new Set(checkedVisibleIds);
    setCheckedIds((prev) => prev.filter((id) => !removed.has(id)));
    setDeleteConfirmOpen(false);
  };

  const handleSelectRow = (id: string, openMobileSheet = false) => {
    setSelectedId(id);
    if (openMobileSheet) setMobileDetailOpen(true);
  };

  const handleReset = () => {
    setStartDate('2025-01-01');
    setEndDate('2025-01-31');
    setCategoryFilter('전체');
    setStatusFilter('전체');
    setSearchInput('');
    setAppliedSearch('');
  };

  const openCreate = () => {
    setCreateOpen(true);
  };

  const openDetailModal = () => {
    if (!selectedProduct) return;
    setMobileDetailOpen(false);
    setDetailModalOpen(true);
  };

  const openAuctionCreateModal = (target?: Product) => {
    const prod = target ?? selectedProduct ?? null;
    if (!prod) return;
    setMobileDetailOpen(false);
    setAuctionTargetProduct(prod);
    setAuctionModalOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="상품 관리"
        actionLabel="상품 등록"
        onAction={openCreate}
      />

      <FilterCard
        activeFilterCount={activeFilterCount}
        filters={
          <>
            <DateRangeInput
              label="등록 기간"
              startDate={startDate}
              endDate={endDate}
              onStartChange={setStartDate}
              onEndChange={setEndDate}
            />
            <FilterDivider />
            <div className="grid grid-cols-2 gap-3 md:contents">
              <FilterSelect
                label="품종 분류"
                value={categoryFilter}
                options={['전체', '복륜', '명명품', '호반', '두엽']}
                onChange={setCategoryFilter}
              />
              <FilterDivider />
              <FilterSelect
                label="상품 상태"
                value={statusFilter}
                options={['전체', '대기중', '시작 예정', '진행 중', '낙찰']}
                onChange={setStatusFilter}
              />
            </div>
          </>
        }
        searchRow={
          <FilterSearchRow
            label="상품명·코드 검색"
            placeholder="상품명 또는 상품코드(PRD-) 입력"
            value={searchInput}
            onChange={setSearchInput}
            onSearch={() => setAppliedSearch(searchInput)}
            onReset={handleReset}
          />
        }
      />

      <MasterDetailLayout
        mobileDetailTitle="상품 상세"
        mobileDetailOpen={mobileDetailOpen && Boolean(selectedProduct)}
        onCloseMobileDetail={() => setMobileDetailOpen(false)}
        left={
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-bold text-[#0f1d3d]">
                  전체 {filteredProducts.length}건
                </span>
                {checkedVisibleIds.length > 0 && (
                  <span className="rounded-full bg-[#e6f7ef] px-2.5 py-0.5 text-[12px] font-semibold text-[#166e5e]">
                    {checkedVisibleIds.length}건 선택
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAllVisible}
                  disabled={filteredProducts.length === 0}
                  className="inline-flex h-[32px] items-center rounded-lg border border-[#d6dee8] bg-white px-2.5 text-[12px] font-semibold text-[#334155] transition-colors hover:bg-[#f8fafc] disabled:opacity-45 md:hidden"
                >
                  {allVisibleChecked ? '전체 해제' : '전체 선택'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmOpen(true)}
                  disabled={checkedVisibleIds.length === 0}
                  className={`inline-flex h-[34px] items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold transition-colors ${
                    checkedVisibleIds.length > 0
                      ? 'border-[#fca5a5] bg-[#fef2f2] text-[#b91c1c] hover:bg-[#fee2e2]'
                      : 'cursor-not-allowed border-[#e2e8f0] bg-[#f8fafc] text-[#94a3b8]'
                  }`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>
                    삭제
                    {checkedVisibleIds.length > 0
                      ? ` (${checkedVisibleIds.length})`
                      : ''}
                  </span>
                </button>
              </div>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="space-y-2.5 md:hidden">
              {filteredProducts.length === 0 ? (
                <div className="rounded-xl border border-[#e3e9f0] bg-white px-4 py-10 text-center text-[13.5px] text-[#64748b]">
                  검색 조건에 해당하는 상품이 없습니다.
                </div>
              ) : (
                filteredProducts.map((product) => {
                  const isSelected = selectedProduct?.id === product.id;
                  const isChecked = checkedIds.includes(product.id);
                  return (
                    <div
                      key={product.id}
                      onClick={() => handleSelectRow(product.id, true)}
                      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                        isSelected
                          ? 'border-[#1e7a68]/40 bg-[#e6f7ef]/70'
                          : isChecked
                            ? 'border-[#1e7a68]/30 bg-[#f1fbf6]'
                            : 'border-[#e3e9f0] bg-white active:bg-[#f8fafc]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRowCheck(product.id);
                        }}
                        aria-label={`${product.title} 선택`}
                        className={`inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                          isChecked
                            ? 'border-[#1e7a68] bg-[#1e7a68] text-white'
                            : 'border-[#cbd5e1] bg-white'
                        }`}
                      >
                        {isChecked && (
                          <Check className="h-3 w-3" strokeWidth={3} />
                        )}
                      </button>

                      <img
                        src={product.image}
                        alt={product.title}
                        className="h-14 w-14 shrink-0 rounded-lg border border-[#e2e8f0] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[15px] font-bold text-[#0d1c3d]">
                            {product.title}
                          </span>
                          <StatusBadge label={product.status} />
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[13px]">
                          <span className="font-bold text-[#1e7a68] tabular-nums">
                            {formatKRW(product.startPrice)}
                          </span>
                          <span className="text-[12px] text-[#64748b] tabular-nums">
                            {product.id} ·{' '}
                            {product.ownershipType === '위탁 판매' &&
                            product.consignor
                              ? product.consignor
                              : '자체 보유'}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#94a3b8]" />
                    </div>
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
                      <th className="w-[42px] py-3 pl-3.5 text-center">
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
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        상품코드
                      </th>
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        등록일
                      </th>
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        상품명
                      </th>
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        위탁자
                      </th>
                      <th className="px-3.5 py-3 text-right font-semibold whitespace-nowrap">
                        희망가
                      </th>
                      <th className="px-3.5 py-3 text-center font-semibold whitespace-nowrap">
                        상태
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2f6]">
                    {filteredProducts.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-12 text-center text-[#64748b]"
                        >
                          검색 조건에 해당하는 상품이 없습니다.
                        </td>
                      </tr>
                    ) : (
                      filteredProducts.map((product) => {
                        const isSelected = selectedProduct?.id === product.id;
                        const isChecked = checkedIds.includes(product.id);
                        return (
                          <tr
                            key={product.id}
                            onClick={() => handleSelectRow(product.id, true)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#e6f7ef]'
                                : isChecked
                                  ? 'bg-[#f1fbf6]'
                                  : 'hover:bg-[#f8fafc]'
                            }`}
                          >
                            <td
                              className="py-3 pl-3.5 text-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => toggleRowCheck(product.id)}
                                aria-label={`${product.title} 선택`}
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
                            <td className="px-3.5 py-3 font-medium text-[#475569] tabular-nums whitespace-nowrap">
                              {product.id}
                            </td>
                            <td className="px-3.5 py-3 text-[#334155] tabular-nums whitespace-nowrap">
                              {product.registeredAt}
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                <img
                                  src={product.image}
                                  alt={product.title}
                                  className="h-9 w-9 shrink-0 rounded-md border border-[#e2e8f0] object-cover"
                                />
                                <span className="font-semibold text-[#0d1c3d]">
                                  {product.title}
                                </span>
                              </div>
                            </td>
                            <td className="px-3.5 py-3 whitespace-nowrap">
                              {product.ownershipType === '위탁 판매' &&
                              product.consignor ? (
                                <span className="font-medium text-[#1e293b]">
                                  {product.consignor}
                                </span>
                              ) : (
                                <span className="text-[#64748b]">자체 보유</span>
                              )}
                            </td>
                            <td className="px-3.5 py-3 text-right font-semibold text-[#0f1d3d] tabular-nums whitespace-nowrap">
                              {formatKRW(product.startPrice)}
                            </td>
                            <td className="px-3.5 py-3 text-center whitespace-nowrap">
                              <StatusBadge label={product.status} />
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
              상품 상세
            </h2>

            {selectedProduct ? (
              <div className="space-y-3.5">
                <div className="rounded-xl border border-[#e3e9f0] bg-white px-4 py-3.5">
                  {/* Compact Thumbnail + Title Header */}
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedProduct.image}
                      alt={selectedProduct.title}
                      className="h-14 w-14 shrink-0 rounded-lg border border-[#e2e8f0] object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-medium text-[#64748b] tabular-nums">
                          {selectedProduct.id}
                        </span>
                        <StatusBadge label={selectedProduct.status} />
                      </div>
                      <div className="mt-0.5 truncate text-[17px] font-bold tracking-[-0.02em] text-[#0d1c3d]">
                        {selectedProduct.title}
                      </div>
                    </div>
                  </div>

                  <div className="my-2.5 border-t border-[#f1f5f9]" />

                  <DetailInfoRow
                    label="상품 구분"
                    value={
                      selectedProduct.ownershipType === '위탁 판매' &&
                      selectedProduct.consignor
                        ? `위탁 (${selectedProduct.consignor})`
                        : selectedProduct.ownershipType
                    }
                  />
                  <DetailInfoRow
                    label="희망가"
                    value={
                      <span className="font-bold text-[#1e7a68] tabular-nums">
                        {formatKRW(selectedProduct.startPrice)}
                      </span>
                    }
                  />
                  <DetailInfoRow
                    label="등록일"
                    value={
                      <span className="tabular-nums">
                        {selectedProduct.registeredAt}
                      </span>
                    }
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={openDetailModal}
                    className="h-[42px] w-full rounded-lg bg-[#1e7a68] text-[14.5px] font-semibold text-white transition-colors hover:bg-[#176455]"
                  >
                    상품 상세
                  </button>
                  {(selectedProduct.status === '대기중' ||
                    selectedProduct.status === '시작 예정') && (
                    <button
                      type="button"
                      onClick={() => openAuctionCreateModal(selectedProduct)}
                      className="h-[38px] w-full rounded-lg border border-[#1e7a68] bg-[#eefaf4] text-[13.5px] font-semibold text-[#166e5e] transition-colors hover:bg-[#dcf5e6]"
                    >
                      경매 출품하기
                    </button>
                  )}
                </div>

                <div className="divide-y divide-[#e5ebf2] overflow-hidden rounded-xl border border-[#e3e9f0] bg-white">
                  <DetailLinkCard
                    label="연결된 경매"
                    count={linkedAuctions.length}
                    onClick={() => {
                      setMobileDetailOpen(false);
                      navigateWithFocus('auctions', {
                        query: selectedProduct.title,
                      });
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#e3e9f0] p-6 text-center text-[13.5px] text-[#64748b]">
                상품을 선택해주세요.
              </div>
            )}
          </div>
        }
      />

      {/* Bulk Delete Confirm Modal */}
      <Modal
        open={deleteConfirmOpen}
        title="상품 선택 삭제"
        subtitle="선택한 상품을 목록에서 삭제합니다."
        onClose={() => setDeleteConfirmOpen(false)}
        widthClass="max-w-[420px]"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(false)}
              className="h-[36px] rounded-md border border-[#d6dee8] bg-white px-4 text-[13.5px] font-medium text-[#334155] hover:bg-[#f1f5f9]"
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="h-[36px] rounded-md bg-[#dc2626] px-5 text-[13.5px] font-semibold text-white hover:bg-[#b91c1c]"
            >
              삭제하기
            </button>
          </>
        }
      >
        <p className="text-[14px] leading-relaxed text-[#334155]">
          선택한 상품{' '}
          <span className="font-bold text-[#0d1c3d]">
            {checkedVisibleIds.length}건
          </span>
          을 삭제하시겠습니까?
        </p>
      </Modal>

      <ProductCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => setSelectedId(created.id)}
      />

      <ProductDetailModal
        open={detailModalOpen}
        product={selectedProduct ?? null}
        onClose={() => setDetailModalOpen(false)}
        onOpenAuctionCreate={(prod) => openAuctionCreateModal(prod)}
        onDelete={(prod) => {
          deleteProducts([prod.id]);
          setCheckedIds((prev) => prev.filter((id) => id !== prod.id));
        }}
      />

      <AuctionCreateModal
        open={auctionModalOpen}
        initialProductId={auctionTargetProduct?.id ?? selectedProduct?.id}
        initialStartPrice={
          auctionTargetProduct?.startPrice ?? selectedProduct?.startPrice
        }
        initialBidIncrement={
          auctionTargetProduct?.bidIncrement ?? selectedProduct?.bidIncrement
        }
        onClose={() => setAuctionModalOpen(false)}
        onCreated={(created) =>
          navigateWithFocus('auctions', { selectedId: created.id })
        }
      />
    </div>
  );
}
