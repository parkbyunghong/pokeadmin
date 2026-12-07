import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronRight, Trash2 } from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import type { Member } from '@/types/admin';
import { formatKRW, normalizeDigits } from '@/utils/format';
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

import { MemberDetailView } from '@/pages/MemberDetailView';
import { MemberBidsView } from '@/pages/MemberBidsView';

export function MembersPage() {
  const {
    members,
    orders,
    updateMember,
    deleteMembers,
    memberSubView,
    setMemberSubView,
    navigateWithFocus,
    crossLink,
    clearCrossLink,
  } = useAdmin();

  const [startDate, setStartDate] = useState('2025-01-01');
  const [endDate, setEndDate] = useState('2025-01-31');
  const [channelFilter, setChannelFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [selectedId, setSelectedId] = useState<string>(members[0]?.id ?? '');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // Modals
  const [ordersModalOpen, setOrdersModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  useEffect(() => {
    if (crossLink && crossLink.section === 'members') {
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

  const filteredMembers = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase();
    const qDigits = normalizeDigits(appliedSearch);

    return members.filter((m) => {
      if (startDate && m.joinedAt < startDate) return false;
      if (endDate && m.joinedAt > endDate) return false;
      if (channelFilter !== '전체' && m.channel !== channelFilter) return false;
      if (statusFilter !== '전체' && m.status !== statusFilter) return false;
      if (q) {
        const matchNick = m.nickname.toLowerCase().includes(q);
        const matchId = m.id.includes(q);
        const matchPhone =
          m.phone.toLowerCase().includes(q) ||
          (qDigits.length > 0 && normalizeDigits(m.phone).includes(qDigits));
        if (!matchNick && !matchPhone && !matchId) return false;
      }
      return true;
    });
  }, [members, startDate, endDate, channelFilter, statusFilter, appliedSearch]);

  const selectedMember: Member | undefined = useMemo(
    () =>
      filteredMembers.find((m) => m.id === selectedId) ?? filteredMembers[0],
    [filteredMembers, selectedId],
  );

  const subViewMember: Member | undefined = useMemo(
    () =>
      memberSubView
        ? members.find((m) => m.id === memberSubView.memberId)
        : undefined,
    [members, memberSubView],
  );

  const activeMemberForModals = subViewMember ?? selectedMember;

  const memberOrders = useMemo(() => {
    if (!activeMemberForModals) return [];
    return orders.filter(
      (o) =>
        o.memberId === activeMemberForModals.id ||
        o.buyerNickname === activeMemberForModals.nickname,
    );
  }, [orders, activeMemberForModals]);

  const activeFilterCount =
    (channelFilter !== '전체' ? 1 : 0) +
    (statusFilter !== '전체' ? 1 : 0) +
    (startDate !== '2025-01-01' || endDate !== '2025-01-31' ? 1 : 0);

  const visibleIds = useMemo(
    () => new Set(filteredMembers.map((m) => m.id)),
    [filteredMembers],
  );
  const checkedVisibleIds = useMemo(
    () => checkedIds.filter((id) => visibleIds.has(id)),
    [checkedIds, visibleIds],
  );
  const allVisibleChecked =
    filteredMembers.length > 0 &&
    filteredMembers.every((m) => checkedIds.includes(m.id));

  const toggleAllVisible = () => {
    if (allVisibleChecked) {
      setCheckedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const merged = new Set([
        ...checkedIds,
        ...filteredMembers.map((m) => m.id),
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
    deleteMembers(checkedVisibleIds);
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
    setChannelFilter('전체');
    setStatusFilter('전체');
    setSearchInput('');
    setAppliedSearch('');
  };

  const openMemberDetailPage = () => {
    if (!selectedMember) return;
    setMobileDetailOpen(false);
    setMemberSubView({ mode: 'detail', memberId: selectedMember.id });
  };

  const openMemberBidsPage = (memberId: string) => {
    setMobileDetailOpen(false);
    setMemberSubView({ mode: 'bids', memberId });
  };

  return (
    <div>
      {memberSubView && subViewMember ? (
        memberSubView.mode === 'detail' ? (
          <MemberDetailView
            member={subViewMember}
            bidCount={subViewMember.bidHistory.length}
            orderCount={memberOrders.length}
            onSave={(patch) => updateMember(subViewMember.id, patch)}
            onDelete={() => {
              deleteMembers([subViewMember.id]);
              setCheckedIds((prev) =>
                prev.filter((id) => id !== subViewMember.id),
              );
              setMemberSubView(null);
            }}
            onBack={() => setMemberSubView(null)}
            onOpenBidHistory={() => openMemberBidsPage(subViewMember.id)}
            onOpenWinningOrders={() => setOrdersModalOpen(true)}
          />
        ) : (
          <MemberBidsView
            member={subViewMember}
            onBackToDetail={() =>
              setMemberSubView({ mode: 'detail', memberId: subViewMember.id })
            }
            onOpenAuction={(bid) =>
              navigateWithFocus('auctions', {
                selectedId: bid.auctionId,
                query: bid.productTitle,
              })
            }
          />
        )
      ) : (
        <>
          <PageHeader title="회원 관리" />

      <FilterCard
        activeFilterCount={activeFilterCount}
        filters={
          <>
            <DateRangeInput
              label="가입 기간"
              startDate={startDate}
              endDate={endDate}
              onStartChange={setStartDate}
              onEndChange={setEndDate}
            />
            <FilterDivider />
            <div className="grid grid-cols-2 gap-3 md:contents">
              <FilterSelect
                label="가입 경로"
                value={channelFilter}
                options={['전체', '카카오', '수동 등록']}
                onChange={setChannelFilter}
              />
              <FilterDivider />
              <FilterSelect
                label="회원 상태"
                value={statusFilter}
                options={['전체', '일반', '개인', '개인사업자', '법인']}
                onChange={setStatusFilter}
              />
            </div>
          </>
        }
        searchRow={
          <FilterSearchRow
            label="닉네임·연락처 검색"
            placeholder="닉네임 또는 연락처(숫자) 입력"
            value={searchInput}
            onChange={setSearchInput}
            onSearch={() => setAppliedSearch(searchInput)}
            onReset={handleReset}
          />
        }
      />

      <MasterDetailLayout
        mobileDetailTitle="회원 상세"
        mobileDetailOpen={mobileDetailOpen && Boolean(selectedMember)}
        onCloseMobileDetail={() => setMobileDetailOpen(false)}
        left={
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-bold text-[#0f1d3d]">
                  전체 {filteredMembers.length}명
                </span>
                {checkedVisibleIds.length > 0 && (
                  <span className="rounded-full bg-[#e6f7ef] px-2.5 py-0.5 text-[12px] font-semibold text-[#166e5e]">
                    {checkedVisibleIds.length}명 선택
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAllVisible}
                  disabled={filteredMembers.length === 0}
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
              {filteredMembers.length === 0 ? (
                <div className="rounded-xl border border-[#e3e9f0] bg-white px-4 py-10 text-center text-[13.5px] text-[#64748b]">
                  검색 조건에 해당하는 회원이 없습니다.
                </div>
              ) : (
                filteredMembers.map((member) => {
                  const isSelected = selectedMember?.id === member.id;
                  const isChecked = checkedIds.includes(member.id);
                  return (
                    <div
                      key={member.id}
                      onClick={() => handleSelectRow(member.id, true)}
                      className={`flex w-full cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 text-left transition-colors ${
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
                          toggleRowCheck(member.id);
                        }}
                        aria-label={`${member.nickname} 선택`}
                        className={`mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                          isChecked
                            ? 'border-[#1e7a68] bg-[#1e7a68] text-white'
                            : 'border-[#cbd5e1] bg-white'
                        }`}
                      >
                        {isChecked && (
                          <Check className="h-3 w-3" strokeWidth={3} />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-[15px] font-bold text-[#0d1c3d]">
                              {member.nickname}
                            </span>
                            <span className="text-[12px] text-[#64748b] tabular-nums">
                              #{member.id}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <StatusBadge label={member.status} />
                            <ChevronRight className="h-4 w-4 text-[#94a3b8]" />
                          </div>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#475569]">
                          <span className="tabular-nums">{member.phone}</span>
                          <span className="text-[#cbd5e1]">|</span>
                          <span>{member.channel}</span>
                          <span className="text-[#cbd5e1]">|</span>
                          <span className="tabular-nums">{member.joinedAt}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop & Tablet Data Table (md+) */}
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
                        회원번호
                      </th>
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        닉네임
                      </th>
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        연락처
                      </th>
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        가입 경로
                      </th>
                      <th className="px-3.5 py-3 font-semibold whitespace-nowrap">
                        가입일
                      </th>
                      <th className="px-3.5 py-3 text-center font-semibold whitespace-nowrap">
                        상태
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2f6]">
                    {filteredMembers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-12 text-center text-[14px] text-[#64748b]"
                        >
                          검색 조건에 해당하는 회원이 없습니다.
                        </td>
                      </tr>
                    ) : (
                      filteredMembers.map((member) => {
                        const isSelected = selectedMember?.id === member.id;
                        const isChecked = checkedIds.includes(member.id);
                        return (
                          <tr
                            key={member.id}
                            onClick={() => handleSelectRow(member.id, true)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#e6f7ef]'
                                : isChecked
                                  ? 'bg-[#f1fbf6]'
                                  : 'hover:bg-[#f8fafc]'
                            }`}
                          >
                            <td
                              className="py-3.5 pl-3.5 text-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => toggleRowCheck(member.id)}
                                aria-label={`${member.nickname} 선택`}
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
                            <td className="px-3.5 py-3.5 font-medium text-[#1e293b] tabular-nums whitespace-nowrap">
                              {member.id}
                            </td>
                            <td className="px-3.5 py-3.5 font-semibold text-[#0d1c3d] whitespace-nowrap">
                              {member.nickname}
                            </td>
                            <td className="px-3.5 py-3.5 text-[#334155] tabular-nums whitespace-nowrap">
                              {member.phone}
                            </td>
                            <td className="px-3.5 py-3.5 text-[#334155] whitespace-nowrap">
                              {member.channel}
                            </td>
                            <td className="px-3.5 py-3.5 text-[#334155] tabular-nums whitespace-nowrap">
                              {member.joinedAt}
                            </td>
                            <td className="px-3.5 py-3.5 text-center whitespace-nowrap">
                              <StatusBadge label={member.status} />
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
              회원 상세
            </h2>

            {selectedMember ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#e3e9f0] bg-white px-4 py-3.5">
                  <DetailInfoRow
                    label="닉네임"
                    value={selectedMember.nickname}
                    emphasize
                  />
                  <div className="my-1 border-t border-[#f1f5f9]" />
                  <DetailInfoRow
                    label="가입 경로"
                    value={selectedMember.channel}
                  />
                  <DetailInfoRow
                    label="연락처"
                    value={
                      <span className="tabular-nums">{selectedMember.phone}</span>
                    }
                  />
                  <DetailInfoRow
                    label="가입일"
                    value={
                      <span className="tabular-nums">
                        {selectedMember.joinedAt}
                      </span>
                    }
                  />
                  <DetailInfoRow
                    label="입금자명"
                    value={selectedMember.depositorName}
                  />
                  <DetailInfoRow
                    label="상태"
                    value={<StatusBadge label={selectedMember.status} />}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={openMemberDetailPage}
                    className="h-[42px] w-full rounded-lg bg-[#1e7a68] text-[14.5px] font-semibold text-white transition-colors hover:bg-[#176455]"
                  >
                    회원 상세
                  </button>
                </div>

                <div className="divide-y divide-[#e5ebf2] overflow-hidden rounded-xl border border-[#e3e9f0] bg-white">
                  <DetailLinkCard
                    label="입찰 이력"
                    count={selectedMember.bidHistory.length}
                    onClick={() => openMemberBidsPage(selectedMember.id)}
                  />
                  <DetailLinkCard
                    label="낙찰 주문"
                    count={memberOrders.length}
                    onClick={() => setOrdersModalOpen(true)}
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#e3e9f0] p-6 text-center text-[13.5px] text-[#64748b]">
                회원을 선택해주세요.
              </div>
            )}
          </div>
        }
      />
        </>
      )}

      {/* Bulk Delete Confirm Modal */}
      <Modal
        open={deleteConfirmOpen}
        title="회원 선택 삭제"
        subtitle="선택한 회원을 목록에서 삭제합니다."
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
          선택한 회원{' '}
          <span className="font-bold text-[#0d1c3d]">
            {checkedVisibleIds.length}명
          </span>
          을 삭제하시겠습니까?
        </p>
      </Modal>

      {/* Member Winning Orders Modal */}
      <Modal
        open={ordersModalOpen}
        title={
          activeMemberForModals
            ? `${activeMemberForModals.nickname} 낙찰 주문`
            : '낙찰 주문'
        }
        subtitle="해당 회원의 낙찰 및 배송 진행 주문 내역입니다."
        onClose={() => setOrdersModalOpen(false)}
        widthClass="max-w-[620px]"
        footer={
          activeMemberForModals && memberOrders.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setOrdersModalOpen(false);
                setMobileDetailOpen(false);
                navigateWithFocus('orders', {
                  query: activeMemberForModals.nickname,
                });
              }}
              className="h-[36px] rounded-md bg-[#1e7a68] px-4 text-[13.5px] font-semibold text-white hover:bg-[#176455]"
            >
              주문 관리에서 보기
            </button>
          ) : undefined
        }
      >
        {memberOrders.length > 0 ? (
          <div className="overflow-x-auto rounded-lg border border-[#e3e9f0]">
            <table className="w-full border-collapse text-left text-[13px] sm:text-[13.5px]">
              <thead>
                <tr className="border-b border-[#e5ebf2] bg-[#f3f6fa] text-[#334155]">
                  <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">주문번호</th>
                  <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">상품</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold whitespace-nowrap">낙찰가</th>
                  <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">주문일</th>
                  <th className="px-3.5 py-2.5 text-center font-semibold whitespace-nowrap">상태</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {memberOrders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="px-3.5 py-2.5 font-medium text-[#475569] tabular-nums whitespace-nowrap">
                      {ord.id}
                    </td>
                    <td className="px-3.5 py-2.5 font-semibold text-[#0d1c3d] whitespace-nowrap">
                      {ord.productTitle}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatKRW(ord.winningPrice)}
                    </td>
                    <td className="px-3.5 py-2.5 text-[#64748b] tabular-nums whitespace-nowrap">
                      {ord.orderedAt}
                    </td>
                    <td className="px-3.5 py-2.5 text-center whitespace-nowrap">
                      <StatusBadge label={ord.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-10 text-center text-[13.5px] text-[#64748b]">
            낙찰된 주문 내역이 없습니다.
          </div>
        )}
      </Modal>
    </div>
  );
}
