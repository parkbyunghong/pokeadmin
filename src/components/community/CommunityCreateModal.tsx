import { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Pin, X } from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import { ORCHID_IMAGES } from '@/data/mockData';
import type { CommunityCategory, CommunityPost } from '@/types/admin';

interface CommunityCreateModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (post: CommunityPost) => void;
}

const CATEGORY_OPTIONS: CommunityCategory[] = ['이벤트', '풍란자랑', '자유질문'];

export function CommunityCreateModal({
  open,
  onClose,
  onCreated,
}: CommunityCreateModalProps) {
  const { addCommunityPost } = useAdmin();

  const [category, setCategory] = useState<CommunityCategory>('이벤트');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [thumbnail, setThumbnail] = useState<string | undefined>(undefined);
  const [isPinned, setIsPinned] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setCategory('이벤트');
    setTitle('');
    setContent('');
    setThumbnail(undefined);
    setIsPinned(true);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const canSubmit = title.trim().length > 0 && content.trim().length > 0;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setThumbnail(URL.createObjectURL(file));
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    const created = addCommunityPost({
      category,
      title,
      content,
      thumbnail,
      isPinned,
    });
    onCreated?.(created);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d1c3d]/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="community-create-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[680px] flex-col overflow-hidden rounded-t-2xl border border-[#dce3ec] bg-white shadow-2xl sm:rounded-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e5ebf2] px-6 py-4 sm:px-7">
          <div>
            <h2
              id="community-create-title"
              className="text-[20px] font-bold tracking-[-0.025em] text-[#0d1c3d] sm:text-[22px]"
            >
              공지 · 이벤트 작성
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#64748b]">
              포켓난 앱 커뮤니티 게시판에 운영자 게시글을 등록합니다.
            </p>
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

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 sm:px-7">
          {/* 카테고리 + 상단 고정 */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[13.5px] font-bold text-[#0d1c3d]">
                카테고리 <span className="text-[#ef4444]">*</span>
              </span>
              <div className="flex items-center gap-1.5">
                {CATEGORY_OPTIONS.map((opt) => {
                  const active = category === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setCategory(opt)}
                      className={`h-[34px] rounded-lg border px-3.5 text-[13px] font-semibold transition-colors ${
                        active
                          ? 'border-[#1e7a68] bg-[#e6f7ef] text-[#166e5e]'
                          : 'border-[#d6dee8] bg-white text-[#475569] hover:bg-[#f8fafc]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              role="checkbox"
              aria-checked={isPinned}
              onClick={() => setIsPinned((prev) => !prev)}
              className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#1e293b]"
            >
              <span
                className={`flex h-[18px] w-[18px] items-center justify-center rounded-[4px] border transition-colors ${
                  isPinned
                    ? 'border-[#1e7a68] bg-[#1e7a68] text-white'
                    : 'border-[#94a3b8] bg-white'
                }`}
              >
                {isPinned && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <Pin className="h-3.5 w-3.5 text-[#1e7a68]" />
              <span>상단 고정</span>
            </button>
          </div>

          {/* 제목 */}
          <div>
            <label
              htmlFor="community-create-input-title"
              className="mb-1.5 block text-[13.5px] font-bold text-[#0d1c3d]"
            >
              제목 <span className="text-[#ef4444]">*</span>
            </label>
            <input
              id="community-create-input-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="게시글 제목을 입력하세요"
              required
              className="h-[42px] w-full rounded-lg border border-[#cfd8e3] bg-white px-3.5 text-[14px] text-[#0d1c3d] placeholder:text-[#94a3b8] outline-none focus:border-[#1e7a68]"
            />
          </div>

          {/* 본문 */}
          <div>
            <label
              htmlFor="community-create-input-content"
              className="mb-1.5 block text-[13.5px] font-bold text-[#0d1c3d]"
            >
              내용 <span className="text-[#ef4444]">*</span>
            </label>
            <textarea
              id="community-create-input-content"
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="공지 또는 이벤트 안내 내용을 입력하세요."
              required
              className="w-full resize-y rounded-lg border border-[#cfd8e3] bg-white px-3.5 py-2.5 text-[14px] leading-relaxed text-[#0d1c3d] placeholder:text-[#94a3b8] outline-none focus:border-[#1e7a68]"
            />
          </div>

          {/* 대표 이미지 첨부 */}
          <div>
            <span className="mb-1.5 block text-[13.5px] font-bold text-[#0d1c3d]">
              대표 사진 (선택)
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {thumbnail ? (
              <div className="relative inline-block overflow-hidden rounded-xl border border-[#dce3ec]">
                <img
                  src={thumbnail}
                  alt="첨부 미리보기"
                  className="h-32 w-48 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setThumbnail(undefined)}
                  aria-label="사진 삭제"
                  className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#0d1c3d]/75 text-white hover:bg-[#0d1c3d]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#b8c6d6] bg-[#f8fafc] text-[13.5px] font-semibold text-[#475569] transition-colors hover:border-[#1e7a68] hover:bg-[#f4fbf8] hover:text-[#166e5e]"
                >
                  <ImagePlus className="h-4 w-4" />
                  <span>사진 파일 첨부하기</span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-medium text-[#64748b]">
                    샘플 사진 빠른 선택:
                  </span>
                  {ORCHID_IMAGES.slice(0, 4).map((img) => (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setThumbnail(img.url)}
                      className="h-10 w-10 overflow-hidden rounded-lg border border-[#d6dee8] transition-transform hover:scale-105"
                      title={img.label}
                    >
                      <img
                        src={img.url}
                        alt={img.label}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#e5ebf2] bg-white px-6 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-[40px] min-w-[100px] items-center justify-center rounded-lg border border-[#cfd8e3] bg-white px-5 text-[14px] font-semibold text-[#1e293b] hover:bg-[#f1f5f9]"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex h-[40px] min-w-[120px] items-center justify-center rounded-lg bg-[#1e7a68] px-6 text-[14px] font-semibold text-white hover:bg-[#176455] disabled:opacity-45"
          >
            등록하기
          </button>
        </div>
      </form>
    </div>
  );
}
