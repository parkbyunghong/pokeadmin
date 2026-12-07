import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  MessageCircle,
  Pin,
  Trash2,
} from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import type { CommunityPost } from '@/types/admin';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { CommunityCreateModal } from '@/components/community/CommunityCreateModal';
import { CommunityDetailModal } from '@/components/community/CommunityDetailModal';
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

export function CommunityPage() {
  const {
    communityPosts,
    updateCommunityPost,
    deleteCommunityPosts,
    batchUpdateCommunityStatus,
  } = useAdmin();

  const [startDate, setStartDate] = useState('2025-01-01');
  const [endDate, setEndDate] = useState('2025-01-31');
  const [categoryFilter, setCategoryFilter] = useState('전체');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [selectedId, setSelectedId] = useState<string>(
    communityPosts[0]?.id ?? '',
  );
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const filteredPosts = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase();
    return communityPosts
      .filter((p) => {
        if (startDate && p.createdAt < startDate) return false;
        if (endDate && p.createdAt > endDate) return false;
        if (categoryFilter !== '전체' && p.category !== categoryFilter) {
          return false;
        }
        if (statusFilter !== '전체' && p.status !== statusFilter) return false;
        if (q) {
          const matchId = p.id.toLowerCase().includes(q);
          const matchTitle = p.title.toLowerCase().includes(q);
          const matchAuthor = p.author.toLowerCase().includes(q);
          const matchContent = p.content.toLowerCase().includes(q);
          if (!matchId && !matchTitle && !matchAuthor && !matchContent) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));
  }, [
    communityPosts,
    startDate,
    endDate,
    categoryFilter,
    statusFilter,
    appliedSearch,
  ]);

  const selectedPost: CommunityPost | undefined = useMemo(
    () =>
      filteredPosts.find((p) => p.id === selectedId) ?? filteredPosts[0],
    [filteredPosts, selectedId],
  );

  const activeFilterCount =
    (categoryFilter !== '전체' ? 1 : 0) +
    (statusFilter !== '전체' ? 1 : 0) +
    (startDate !== '2025-01-01' || endDate !== '2025-01-31' ? 1 : 0);

  const visibleIds = useMemo(
    () => new Set(filteredPosts.map((p) => p.id)),
    [filteredPosts],
  );
  const checkedVisibleIds = useMemo(
    () => checkedIds.filter((id) => visibleIds.has(id)),
    [checkedIds, visibleIds],
  );
  const allVisibleChecked =
    filteredPosts.length > 0 &&
    filteredPosts.every((p) => checkedIds.includes(p.id));

  const reportedCount = useMemo(
    () => communityPosts.filter((p) => p.status === '신고됨').length,
    [communityPosts],
  );

  const toggleAllVisible = () => {
    if (allVisibleChecked) {
      setCheckedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const merged = new Set([
        ...checkedIds,
        ...filteredPosts.map((p) => p.id),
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

  const handleReset = () => {
    setStartDate('2025-01-01');
    setEndDate('2025-01-31');
    setCategoryFilter('전체');
    setStatusFilter('전체');
    setSearchInput('');
    setAppliedSearch('');
  };

  const handleConfirmDelete = () => {
    if (checkedVisibleIds.length === 0) return;
    deleteCommunityPosts(checkedVisibleIds);
    const removed = new Set(checkedVisibleIds);
    setCheckedIds((prev) => prev.filter((id) => !removed.has(id)));
    setDeleteConfirmOpen(false);
  };

  const openDetailModal = () => {
    if (!selectedPost) return;
    setMobileDetailOpen(false);
    setDetailModalOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="커뮤니티 관리"
        actionLabel="공지 · 이벤트 작성"
        onAction={() => setCreateOpen(true)}
      />

      <FilterCard
        activeFilterCount={activeFilterCount}
        filters={
          <>
            <DateRangeInput
              label="작성 기간"
              startDate={startDate}
              endDate={endDate}
              onStartChange={setStartDate}
              onEndChange={setEndDate}
            />
            <FilterDivider />
            <div className="grid grid-cols-2 gap-3 md:contents">
              <FilterSelect
                label="카테고리"
                value={categoryFilter}
                options={['전체', '이벤트', '풍란자랑', '자유질문']}
                onChange={setCategoryFilter}
              />
              <FilterDivider />
              <FilterSelect
                label="노출 상태"
                value={statusFilter}
                options={['전체', '노출중', '숨김', '신고됨']}
                onChange={setStatusFilter}
              />
            </div>
          </>
        }
        searchRow={
          <FilterSearchRow
            label="게시글 검색"
            placeholder="제목, 내용, 작성자 닉네임 또는 글번호 입력"
            value={searchInput}
            onChange={setSearchInput}
            onSearch={() => setAppliedSearch(searchInput)}
            onReset={handleReset}
          />
        }
      />

      <MasterDetailLayout
        mobileDetailTitle="게시글 상세"
        mobileDetailOpen={mobileDetailOpen && Boolean(selectedPost)}
        onCloseMobileDetail={() => setMobileDetailOpen(false)}
        left={
          <div>
            {/* List Top Bar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[14px] font-bold text-[#0f1d3d]">
                  전체 {filteredPosts.length}건
                </span>
                {reportedCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setStatusFilter(
                        statusFilter === '신고됨' ? '전체' : '신고됨',
                      )
                    }
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold transition-colors ${
                      statusFilter === '신고됨'
                        ? 'bg-[#dc2626] text-white'
                        : 'bg-[#fee2e2] text-[#b91c1c] hover:bg-[#fecaca]'
                    }`}
                  >
                    <AlertTriangle className="h-3 w-3" />
                    <span>신고 {reportedCount}건</span>
                  </button>
                )}
                {checkedVisibleIds.length > 0 && (
                  <span className="rounded-full bg-[#e6f7ef] px-2.5 py-0.5 text-[12px] font-semibold text-[#166e5e]">
                    {checkedVisibleIds.length}건 선택
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleAllVisible}
                  disabled={filteredPosts.length === 0}
                  className="inline-flex h-[32px] items-center rounded-lg border border-[#d6dee8] bg-white px-2.5 text-[12px] font-semibold text-[#334155] hover:bg-[#f8fafc] disabled:opacity-45 md:hidden"
                >
                  {allVisibleChecked ? '전체 해제' : '전체 선택'}
                </button>

                {checkedVisibleIds.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        batchUpdateCommunityStatus(checkedVisibleIds, '노출중')
                      }
                      className="inline-flex h-[34px] items-center gap-1 rounded-lg border border-[#cfd8e3] bg-white px-2.5 text-[12.5px] font-semibold text-[#1e293b] hover:border-[#1e7a68] hover:text-[#1e7a68]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>노출</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        batchUpdateCommunityStatus(checkedVisibleIds, '숨김')
                      }
                      className="inline-flex h-[34px] items-center gap-1 rounded-lg border border-[#cfd8e3] bg-white px-2.5 text-[12.5px] font-semibold text-[#1e293b] hover:bg-[#f1f5f9]"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>숨김</span>
                    </button>
                  </>
                )}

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
              {filteredPosts.length === 0 ? (
                <div className="rounded-xl border border-[#e3e9f0] bg-white px-4 py-10 text-center text-[13.5px] text-[#64748b]">
                  검색 조건에 해당하는 게시글이 없습니다.
                </div>
              ) : (
                filteredPosts.map((post) => {
                  const isSelected = selectedPost?.id === post.id;
                  const isChecked = checkedIds.includes(post.id);
                  return (
                    <div
                      key={post.id}
                      onClick={() => handleSelectRow(post.id, true)}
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
                          toggleRowCheck(post.id);
                        }}
                        aria-label={`${post.title} 선택`}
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

                      {post.thumbnail && (
                        <img
                          src={post.thumbnail}
                          alt={post.title}
                          className="h-12 w-12 shrink-0 rounded-lg border border-[#e2e8f0] object-cover"
                        />
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <StatusBadge label={post.category} />
                            {post.isPinned && (
                              <Pin className="h-3.5 w-3.5 text-[#1e7a68]" />
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <StatusBadge label={post.status} />
                            <ChevronRight className="h-4 w-4 text-[#94a3b8]" />
                          </div>
                        </div>

                        <div className="mt-1.5 truncate text-[14.5px] font-bold text-[#0d1c3d]">
                          {post.title}
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[12px] text-[#64748b]">
                          <span>
                            {post.author} ·{' '}
                            <span className="tabular-nums">
                              {post.createdAt}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-2 tabular-nums">
                            <span className="inline-flex items-center gap-0.5">
                              <Heart className="h-3 w-3 text-[#ef4444]" />
                              {post.likes}
                            </span>
                            <span className="inline-flex items-center gap-0.5">
                              <MessageCircle className="h-3 w-3 text-[#1e7a68]" />
                              {post.comments.length}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden overflow-hidden rounded-xl border border-[#e3e9f0] bg-white md:block">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12.5px] xl:text-[13.5px]">
                  <thead>
                    <tr className="border-b border-[#e5ebf2] bg-[#f3f6fa] text-[#1e293b]">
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
                      <th className="px-2 py-3 font-semibold whitespace-nowrap xl:px-3">
                        작성일
                      </th>
                      <th className="px-1.5 py-3 text-center font-semibold whitespace-nowrap xl:px-2.5">
                        카테고리
                      </th>
                      <th className="px-2 py-3 font-semibold whitespace-nowrap xl:px-3">
                        제목
                      </th>
                      <th className="px-1.5 py-3 font-semibold whitespace-nowrap xl:px-2.5">
                        작성자
                      </th>
                      <th className="px-1.5 py-3 text-center font-semibold whitespace-nowrap xl:px-2.5">
                        반응
                      </th>
                      <th className="px-2 py-3 text-center font-semibold whitespace-nowrap xl:px-3">
                        상태
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eef2f6]">
                    {filteredPosts.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-12 text-center text-[14px] text-[#64748b]"
                        >
                          검색 조건에 해당하는 게시글이 없습니다.
                        </td>
                      </tr>
                    ) : (
                      filteredPosts.map((post) => {
                        const isSelected = selectedPost?.id === post.id;
                        const isChecked = checkedIds.includes(post.id);
                        return (
                          <tr
                            key={post.id}
                            onClick={() => handleSelectRow(post.id, true)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#e6f7ef]'
                                : isChecked
                                  ? 'bg-[#f1fbf6]'
                                  : 'hover:bg-[#f8fafc]'
                            }`}
                          >
                            <td
                              className="py-3 pl-2.5 text-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => toggleRowCheck(post.id)}
                                aria-label={`${post.title} 선택`}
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
                            <td className="px-2 py-3 text-[#475569] tabular-nums whitespace-nowrap xl:px-3">
                              {post.createdAt.slice(2).replace(/-/g, '.')}
                            </td>
                            <td className="px-1.5 py-3 text-center whitespace-nowrap xl:px-2.5">
                              <StatusBadge label={post.category} />
                            </td>
                            <td className="max-w-[180px] px-2 py-3 xl:max-w-[250px] xl:px-3">
                              <div className="flex items-center gap-1.5">
                                {post.thumbnail && (
                                  <img
                                    src={post.thumbnail}
                                    alt=""
                                    className="h-7 w-7 shrink-0 rounded border border-[#e2e8f0] object-cover"
                                  />
                                )}
                                {post.isPinned && (
                                  <Pin className="h-3.5 w-3.5 shrink-0 text-[#1e7a68]" />
                                )}
                                <span
                                  className={`truncate font-semibold ${
                                    post.status === '숨김'
                                      ? 'text-[#94a3b8] line-through'
                                      : 'text-[#0d1c3d]'
                                  }`}
                                >
                                  {post.title}
                                </span>
                              </div>
                            </td>
                            <td className="px-1.5 py-3 whitespace-nowrap xl:px-2.5">
                              <span className="font-medium text-[#1e293b]">
                                {post.author}
                              </span>
                            </td>
                            <td className="px-1.5 py-3 text-center whitespace-nowrap xl:px-2.5">
                              <div className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#475569] tabular-nums">
                                <span className="inline-flex items-center gap-0.5">
                                  <Heart className="h-3 w-3 text-[#ef4444]" />
                                  {post.likes}
                                </span>
                                <span className="inline-flex items-center gap-0.5">
                                  <MessageCircle className="h-3 w-3 text-[#1e7a68]" />
                                  {post.comments.length}
                                </span>
                              </div>
                            </td>
                            <td className="px-2 py-3 text-center whitespace-nowrap xl:px-3">
                              <StatusBadge label={post.status} />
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
              게시글 상세
            </h2>

            {selectedPost ? (
              <div className="space-y-3.5">
                <div className="rounded-xl border border-[#e3e9f0] bg-white px-4 py-3.5">
                  <div className="flex items-start gap-3">
                    {selectedPost.thumbnail && (
                      <img
                        src={selectedPost.thumbnail}
                        alt={selectedPost.title}
                        className="h-14 w-14 shrink-0 rounded-lg border border-[#e2e8f0] object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge label={selectedPost.category} />
                        <StatusBadge label={selectedPost.status} />
                      </div>
                      <div className="mt-1.5 line-clamp-2 text-[15.5px] font-bold leading-snug text-[#0d1c3d]">
                        {selectedPost.title}
                      </div>
                    </div>
                  </div>

                  <div className="my-2.5 border-t border-[#f1f5f9]" />

                  <DetailInfoRow
                    label="작성자"
                    value={
                      <span>
                        {selectedPost.author}{' '}
                        <span className="text-[12px] font-normal text-[#64748b] tabular-nums">
                          ({selectedPost.id})
                        </span>
                      </span>
                    }
                  />
                  <DetailInfoRow
                    label="작성일시"
                    value={
                      <span className="text-[12.5px] tabular-nums">
                        {selectedPost.createdAtLabel}
                      </span>
                    }
                  />
                  <DetailInfoRow
                    label="반응"
                    value={
                      <span className="tabular-nums">
                        좋아요 {selectedPost.likes} · 댓글{' '}
                        {selectedPost.comments.length}
                      </span>
                    }
                  />
                  <DetailInfoRow
                    label="상단 고정"
                    value={selectedPost.isPinned ? '고정됨' : '일반'}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={openDetailModal}
                    className="h-[42px] w-full rounded-lg bg-[#1e7a68] text-[14.5px] font-semibold text-white transition-colors hover:bg-[#176455]"
                  >
                    게시글 상세
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateCommunityPost(
                        selectedPost.id,
                        {
                          status:
                            selectedPost.status === '숨김' ? '노출중' : '숨김',
                          reportReason:
                            selectedPost.status === '숨김'
                              ? undefined
                              : selectedPost.reportReason,
                        },
                        selectedPost.status === '숨김'
                          ? '게시글이 다시 노출 상태로 복원되었습니다.'
                          : '게시글이 숨김 처리되었습니다.',
                      )
                    }
                    className="h-[38px] w-full rounded-lg border border-[#d6dee8] bg-white text-[13.5px] font-semibold text-[#334155] transition-colors hover:bg-[#f1f5f9]"
                  >
                    {selectedPost.status === '숨김'
                      ? '노출 상태로 복원'
                      : '게시글 숨김 처리'}
                  </button>
                </div>

                <div className="divide-y divide-[#e5ebf2] overflow-hidden rounded-xl border border-[#e3e9f0] bg-white">
                  <DetailLinkCard
                    label="댓글 관리"
                    count={selectedPost.comments.length}
                    onClick={openDetailModal}
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#e3e9f0] p-6 text-center text-[13.5px] text-[#64748b]">
                게시글을 선택해주세요.
              </div>
            )}
          </div>
        }
      />

      {/* Create Post / Event Notice Modal */}
      <CommunityCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => setSelectedId(created.id)}
      />

      {/* Post Detail & Comment Moderation Modal */}
      <CommunityDetailModal
        open={detailModalOpen}
        post={selectedPost ?? null}
        onClose={() => setDetailModalOpen(false)}
        onDeleted={(id) =>
          setCheckedIds((prev) => prev.filter((item) => item !== id))
        }
      />

      {/* Bulk Delete Confirm Modal */}
      <Modal
        open={deleteConfirmOpen}
        title="게시글 선택 삭제"
        subtitle="선택한 게시글과 포함된 댓글을 모두 삭제합니다."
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
          선택한 게시글{' '}
          <span className="font-bold text-[#0d1c3d]">
            {checkedVisibleIds.length}건
          </span>
          을 삭제하시겠습니까?
        </p>
      </Modal>
    </div>
  );
}
