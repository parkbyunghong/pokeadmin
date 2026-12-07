import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Heart,
  MessageCircle,
  Pin,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import type { CommunityPost } from '@/types/admin';
import { StatusBadge } from '@/components/ui/Badge';

interface CommunityDetailModalProps {
  open: boolean;
  post: CommunityPost | null;
  onClose: () => void;
  onDeleted?: (postId: string) => void;
}

export function CommunityDetailModal({
  open,
  post,
  onClose,
  onDeleted,
}: CommunityDetailModalProps) {
  const {
    updateCommunityPost,
    deleteCommunityPosts,
    addCommunityOperatorComment,
    toggleCommunityCommentHidden,
    deleteCommunityComment,
  } = useAdmin();

  const [replyInput, setReplyInput] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReplyInput('');
    setDeleteConfirmOpen(false);
  }, [open, post?.id]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (deleteConfirmOpen) {
          setDeleteConfirmOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, deleteConfirmOpen]);

  if (!open || !post) return null;

  const isHidden = post.status === '숨김';
  const isReported = post.status === '신고됨';

  const handleTogglePin = () => {
    updateCommunityPost(
      post.id,
      { isPinned: !post.isPinned },
      post.isPinned
        ? '게시글 상단 고정이 해제되었습니다.'
        : '게시글이 상단에 고정되었습니다.',
    );
  };

  const handleToggleVisibility = () => {
    if (isHidden) {
      updateCommunityPost(
        post.id,
        { status: '노출중', reportReason: undefined },
        '게시글이 다시 노출 상태로 복원되었습니다.',
      );
    } else {
      updateCommunityPost(
        post.id,
        { status: '숨김' },
        '게시글이 숨김 처리되었습니다.',
      );
    }
  };

  const handleClearReport = () => {
    updateCommunityPost(
      post.id,
      { status: '노출중', reportReason: undefined },
      '신고가 해제되어 정상 노출 상태로 변경되었습니다.',
    );
  };

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyInput.trim()) return;
    addCommunityOperatorComment(post.id, replyInput);
    setReplyInput('');
  };

  const handleConfirmDelete = () => {
    setDeleteConfirmOpen(false);
    deleteCommunityPosts([post.id]);
    onDeleted?.(post.id);
    onClose();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d1c3d]/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="community-detail-modal-title"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[92vh] w-full max-w-[820px] flex-col overflow-hidden rounded-t-2xl border border-[#dce3ec] bg-[#f8fafc] shadow-2xl sm:rounded-xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#e5ebf2] bg-white px-6 py-4 sm:px-7">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="community-detail-modal-title"
                className="text-[20px] font-bold tracking-[-0.025em] text-[#0d1c3d] sm:text-[22px]"
              >
                게시글 상세
              </h2>
              <StatusBadge label={post.category} />
              <StatusBadge label={post.status} />
              {post.isPinned && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f7ef] px-2.5 py-1 text-[11.5px] font-bold text-[#166e5e]">
                  <Pin className="h-3 w-3" />
                  <span>상단 고정</span>
                </span>
              )}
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
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-7">
            {/* Report Banner if Flagged */}
            {isReported && (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3.5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#dc2626]" />
                  <div>
                    <div className="text-[14px] font-bold text-[#991b1b]">
                      신고 접수된 게시글입니다.
                    </div>
                    <div className="mt-0.5 text-[13px] font-medium text-[#7f1d1d]">
                      {post.reportReason ?? '사용자 신고가 접수되어 검토가 필요합니다.'}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClearReport}
                    className="h-[34px] rounded-lg border border-[#cfd8e3] bg-white px-3 text-[12.5px] font-semibold text-[#1e293b] hover:bg-[#f8fafc]"
                  >
                    신고 해제
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleVisibility}
                    className="h-[34px] rounded-lg bg-[#dc2626] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#b91c1c]"
                  >
                    숨김 처리
                  </button>
                </div>
              </div>
            )}

            {/* Post Body Card */}
            <article className="rounded-xl border border-[#dce3ec] bg-white p-5">
              <div className="text-[12.5px] font-medium text-[#64748b] tabular-nums">
                {post.id} · 작성일 {post.createdAtLabel}
              </div>

              <h3 className="mt-1 text-[19px] font-bold leading-snug text-[#0d1c3d] sm:text-[21px]">
                {post.title}
              </h3>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#eef2f6] pb-3.5 text-[13.5px]">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#0d1c3d]">
                    {post.author}
                  </span>
                  {post.isOperator && (
                    <span className="rounded bg-[#0d1c3d] px-1.5 py-0.5 text-[10.5px] font-bold text-white">
                      운영자
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3.5 text-[13px] font-semibold text-[#475569] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3.5 w-3.5 text-[#ef4444]" />
                    좋아요 {post.likes}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="h-3.5 w-3.5 text-[#1e7a68]" />
                    댓글 {post.comments.length}
                  </span>
                </div>
              </div>

              {post.thumbnail && (
                <div className="mt-4 overflow-hidden rounded-xl border border-[#e2e8f0] bg-[#0f172a]">
                  <img
                    src={post.thumbnail}
                    alt={post.title}
                    className="max-h-[300px] w-full object-cover"
                  />
                </div>
              )}

              <p className="mt-4 whitespace-pre-line text-[14.5px] leading-relaxed text-[#1e293b]">
                {post.content}
              </p>
            </article>

            {/* Comments Management Card */}
            <section className="overflow-hidden rounded-xl border border-[#dce3ec] bg-white">
              <div className="flex items-center justify-between border-b border-[#edf2f7] bg-[#f8fafc] px-5 py-3">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-[18px] w-[18px] text-[#1e7a68]" />
                  <h4 className="text-[15px] font-bold text-[#0d1c3d]">
                    댓글 관리 ({post.comments.length})
                  </h4>
                </div>
                <span className="text-[12px] text-[#64748b]">
                  부적절한 댓글을 숨기거나 삭제할 수 있습니다.
                </span>
              </div>

              <div className="divide-y divide-[#eef2f6]">
                {post.comments.length === 0 ? (
                  <div className="px-5 py-8 text-center text-[13.5px] text-[#64748b]">
                    등록된 댓글이 없습니다.
                  </div>
                ) : (
                  post.comments.map((cm) => (
                    <div
                      key={cm.id}
                      className="flex flex-col justify-between gap-2.5 px-5 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13.5px] font-bold text-[#0d1c3d]">
                            {cm.author}
                          </span>
                          {cm.isOperator && (
                            <span className="rounded bg-[#0d1c3d] px-1.5 py-0.5 text-[10px] font-bold text-white">
                              운영자
                            </span>
                          )}
                          <span className="text-[12px] text-[#94a3b8] tabular-nums">
                            {cm.createdAt}
                          </span>
                          {cm.hidden && <StatusBadge label="숨김" />}
                        </div>
                        <p
                          className={`mt-1 text-[13.5px] leading-relaxed ${
                            cm.hidden
                              ? 'text-[#94a3b8] line-through'
                              : 'text-[#334155]'
                          }`}
                        >
                          {cm.content}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            toggleCommunityCommentHidden(post.id, cm.id)
                          }
                          className="inline-flex h-[30px] items-center gap-1 rounded-md border border-[#d6dee8] bg-white px-2.5 text-[12px] font-semibold text-[#334155] hover:bg-[#f1f5f9]"
                        >
                          {cm.hidden ? (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              <span>복원</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>숨김</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            deleteCommunityComment(post.id, cm.id)
                          }
                          className="inline-flex h-[30px] items-center gap-1 rounded-md border border-[#fecaca] bg-[#fef2f2] px-2.5 text-[12px] font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>삭제</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Operator Reply Form */}
              <form
                onSubmit={handleReplySubmit}
                className="flex items-center gap-2 border-t border-[#e5ebf2] bg-[#f8fafc] px-5 py-3.5"
              >
                <input
                  type="text"
                  value={replyInput}
                  onChange={(e) => setReplyInput(e.target.value)}
                  placeholder="운영자 답변 댓글을 입력하세요"
                  className="h-[38px] flex-1 rounded-lg border border-[#cfd8e3] bg-white px-3.5 text-[13.5px] text-[#0d1c3d] placeholder:text-[#94a3b8] outline-none focus:border-[#1e7a68]"
                />
                <button
                  type="submit"
                  disabled={!replyInput.trim()}
                  className="inline-flex h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-[#1e7a68] px-4 text-[13.5px] font-semibold text-white hover:bg-[#176455] disabled:opacity-45"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>답변 등록</span>
                </button>
              </form>
            </section>
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e5ebf2] bg-white px-5 py-3.5 sm:px-7">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-[40px] items-center justify-center rounded-lg border border-[#cfd8e3] bg-white px-4 text-[14px] font-semibold text-[#1e293b] hover:bg-[#f1f5f9]"
              >
                목록으로
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(true)}
                className="inline-flex h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#fca5a5] bg-[#fef2f2] px-4 text-[14px] font-semibold text-[#b91c1c] hover:bg-[#fee2e2]"
              >
                <Trash2 className="h-4 w-4" />
                <span>게시글 삭제</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePin}
                className={`inline-flex h-[40px] items-center gap-1.5 rounded-lg border px-4 text-[13.5px] font-semibold transition-colors ${
                  post.isPinned
                    ? 'border-[#1e7a68] bg-[#eefaf4] text-[#166e5e] hover:bg-[#dcf5e6]'
                    : 'border-[#cfd8e3] bg-white text-[#1e293b] hover:bg-[#f1f5f9]'
                }`}
              >
                <Pin className="h-4 w-4" />
                <span>{post.isPinned ? '고정 해제' : '상단 고정'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleVisibility}
                className={`inline-flex h-[40px] items-center gap-1.5 rounded-lg px-5 text-[14px] font-semibold text-white transition-colors ${
                  isHidden
                    ? 'bg-[#1e7a68] hover:bg-[#176455]'
                    : 'bg-[#475569] hover:bg-[#334155]'
                }`}
              >
                {isHidden ? (
                  <>
                    <Eye className="h-4 w-4" />
                    <span>노출 복원</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-4 w-4" />
                    <span>숨김 처리</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Nested Delete Confirm Dialog */}
      {deleteConfirmOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0f1d3d]/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
          onClick={() => setDeleteConfirmOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] overflow-hidden rounded-t-2xl border border-[#dce3ec] bg-white shadow-2xl sm:rounded-xl"
          >
            <div className="flex items-start justify-between border-b border-[#e6ebf2] px-5 py-4 sm:px-6">
              <div>
                <h3 className="text-[16px] font-bold text-[#0f1d3d] sm:text-[17px]">
                  게시글 삭제
                </h3>
                <p className="mt-0.5 text-[12.5px] text-[#64748b]">
                  삭제된 게시글과 댓글은 복구할 수 없습니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="rounded-lg p-1.5 text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f1d3d]"
                aria-label="닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-5 py-4 sm:px-6 sm:py-5">
              <p className="text-[14px] leading-relaxed text-[#334155]">
                <span className="font-bold text-[#0d1c3d]">{post.title}</span>{' '}
                게시글을 삭제하시겠습니까?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-[#e6ebf2] bg-[#f8fafc] px-5 py-3.5 sm:px-6">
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
            </div>
          </div>
        </div>
      )}
    </>
  );
}
