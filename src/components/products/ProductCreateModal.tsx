import { useEffect, useMemo, useRef, useState } from 'react';
import { CloudUpload, Plus, Search, X } from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import { ORCHID_IMAGES } from '@/data/mockData';
import type { Product, ProductOwnershipType } from '@/types/admin';

interface ProductCreateModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (product: Product) => void;
}

export function ProductCreateModal({
  open,
  onClose,
  onCreated,
}: ProductCreateModalProps) {
  const { members, addProduct } = useAdmin();

  const [title, setTitle] = useState('');
  const [ownershipType, setOwnershipType] =
    useState<ProductOwnershipType>('위탁 판매');
  const [consignor, setConsignor] = useState('');
  const [consignorPickerOpen, setConsignorPickerOpen] = useState(false);
  const [desiredPriceInput, setDesiredPriceInput] = useState('');
  const [description, setDescription] = useState('');
  const [internalMemo, setInternalMemo] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const consignorBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    // Reset form on open
    setTitle('');
    setOwnershipType('위탁 판매');
    setConsignor('');
    setConsignorPickerOpen(false);
    setDesiredPriceInput('');
    setDescription('');
    setInternalMemo('');
    setPhotos([]);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!consignorPickerOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (
        consignorBoxRef.current &&
        !consignorBoxRef.current.contains(e.target as Node)
      ) {
        setConsignorPickerOpen(false);
      }
    };
    window.addEventListener('mousedown', onClickOutside);
    return () => window.removeEventListener('mousedown', onClickOutside);
  }, [consignorPickerOpen]);

  const filteredConsignors = useMemo(() => {
    const q = consignor.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.nickname.toLowerCase().includes(q) ||
        m.depositorName.toLowerCase().includes(q) ||
        m.id.includes(q),
    );
  }, [members, consignor]);

  if (!open) return null;

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const urls = Array.from(files).map((file) => URL.createObjectURL(file));
    setPhotos((prev) => [...prev, ...urls]);
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const parsedDesiredPrice = Number(desiredPriceInput.replace(/[^\d]/g, '')) || 0;

  const canSubmit =
    title.trim().length > 0 &&
    parsedDesiredPrice > 0 &&
    description.trim().length > 0 &&
    (ownershipType === '자체 보유' || consignor.trim().length > 0);

  const handleDesiredPriceChange = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, '');
    if (!digits) {
      setDesiredPriceInput('');
      return;
    }
    setDesiredPriceInput(Number(digits).toLocaleString('ko-KR'));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    const primaryImage = photos[0] ?? ORCHID_IMAGES[0].url;
    const created = addProduct({
      title,
      ownershipType,
      consignor: ownershipType === '위탁 판매' ? consignor : undefined,
      startPrice: parsedDesiredPrice,
      image: primaryImage,
      images: photos.length > 0 ? photos : [primaryImage],
      description,
      internalMemo,
      status: '대기중',
    });
    onCreated(created);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d1c3d]/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-create-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[820px] flex-col overflow-hidden rounded-t-2xl border border-[#dce3ec] bg-white shadow-2xl sm:rounded-xl"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#e5ebf2] px-6 py-4 sm:px-7 sm:py-5">
          <h2
            id="product-create-modal-title"
            className="text-[20px] font-bold tracking-[-0.025em] text-[#0d1c3d] sm:text-[24px]"
          >
            상품 등록
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748b] transition-colors hover:bg-[#f1f5f9] hover:text-[#0d1c3d]"
            aria-label="닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Two-Column Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-7 sm:py-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-[232px_1fr] md:gap-8">
            {/* Left Column: 상품 사진 */}
            <div className="flex flex-col">
              <div className="mb-2.5 text-[15px] font-bold text-[#0d1c3d]">
                상품 사진
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
              />

              {photos.length === 0 ? (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFilesSelected(e.dataTransfer.files);
                  }}
                  className="flex min-h-[210px] flex-1 flex-col items-center justify-center rounded-xl border-[1.5px] border-dashed border-[#cfd8e3] bg-[#f8fafc] px-4 py-8 text-center md:min-h-[372px]"
                >
                  <CloudUpload
                    className="h-11 w-11 text-[#64748b]"
                    strokeWidth={1.6}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-3.5 inline-flex h-[38px] items-center justify-center rounded-lg border border-[#1e7a68] bg-white px-5 text-[14px] font-semibold text-[#1e7a68] shadow-2xs transition-colors hover:bg-[#eefaf4]"
                  >
                    사진 추가
                  </button>
                  <p className="mt-3.5 text-[12.5px] text-[#64748b]">
                    첫 사진이 대표 사진으로 표시됩니다.
                  </p>
                </div>
              ) : (
                <div className="flex flex-1 flex-col gap-2.5 rounded-xl border-[1.5px] border-dashed border-[#cfd8e3] bg-[#f8fafc] p-3 md:min-h-[372px]">
                  <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-[#dce3ec] bg-white">
                    <img
                      src={photos[0]}
                      alt="대표 상품 사진"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-2 left-2 rounded-md bg-[#1e7a68] px-2 py-0.5 text-[11px] font-semibold text-white">
                      대표
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(0)}
                      className="absolute top-2 right-2 rounded-full bg-[#0d1c3d]/70 p-1 text-white hover:bg-[#0d1c3d]"
                      aria-label="대표 사진 삭제"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {photos.slice(1).map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative aspect-square overflow-hidden rounded-md border border-[#dce3ec] bg-white"
                      >
                        <img
                          src={url}
                          alt={`추가 사진 ${idx + 2}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx + 1)}
                          className="absolute top-1 right-1 rounded-full bg-[#0d1c3d]/70 p-0.5 text-white hover:bg-[#0d1c3d]"
                          aria-label="사진 삭제"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex aspect-square flex-col items-center justify-center gap-0.5 rounded-md border border-dashed border-[#1e7a68] bg-white text-[#1e7a68] hover:bg-[#eefaf4]"
                    >
                      <Plus className="h-4 w-4" />
                      <span className="text-[11px] font-semibold">추가</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Form Fields */}
            <div className="space-y-4">
              {/* 상품명 */}
              <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[96px_1fr] sm:gap-3">
                <label
                  htmlFor="create-product-title"
                  className="text-[14px] font-bold text-[#0d1c3d]"
                >
                  상품명 <span className="text-[#ef4444]">*</span>
                </label>
                <input
                  id="create-product-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="상품명을 입력하세요"
                  required
                  className="h-[42px] w-full rounded-lg border border-[#cfd8e3] bg-white px-3.5 text-[14px] text-[#0d1c3d] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68]"
                />
              </div>

              {/* 상품 구분 */}
              <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[96px_1fr] sm:gap-3">
                <span className="text-[14px] font-bold text-[#0d1c3d]">
                  상품 구분 <span className="text-[#ef4444]">*</span>
                </span>
                <div className="flex h-[36px] items-center gap-6">
                  {(['자체 보유', '위탁 판매'] as ProductOwnershipType[]).map(
                    (option) => {
                      const checked = ownershipType === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          role="radio"
                          aria-checked={checked}
                          onClick={() => setOwnershipType(option)}
                          className="flex items-center gap-2 text-[14px] font-medium text-[#0d1c3d]"
                        >
                          <span
                            className={`flex h-[20px] w-[20px] items-center justify-center rounded-full border-[1.8px] transition-colors ${
                              checked
                                ? 'border-[#1e7a68]'
                                : 'border-[#94a3b8]'
                            }`}
                          >
                            {checked && (
                              <span className="h-[10px] w-[10px] rounded-full bg-[#1e7a68]" />
                            )}
                          </span>
                          <span>{option}</span>
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              {/* 위탁자 */}
              {ownershipType === '위탁 판매' && (
                <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[96px_1fr] sm:gap-3">
                  <label
                    htmlFor="create-product-consignor"
                    className="text-[14px] font-bold text-[#0d1c3d]"
                  >
                    위탁자 <span className="text-[#ef4444]">*</span>
                  </label>
                  <div className="relative" ref={consignorBoxRef}>
                    <div className="flex">
                      <input
                        id="create-product-consignor"
                        type="text"
                        value={consignor}
                        onFocus={() => setConsignorPickerOpen(true)}
                        onChange={(e) => {
                          setConsignor(e.target.value);
                          setConsignorPickerOpen(true);
                        }}
                        placeholder="위탁자 선택"
                        required
                        className="h-[42px] w-full rounded-l-lg border border-r-0 border-[#cfd8e3] bg-white px-3.5 text-[14px] text-[#0d1c3d] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setConsignorPickerOpen((prev) => !prev)
                        }
                        aria-label="위탁자 검색"
                        className="flex h-[42px] w-[46px] shrink-0 items-center justify-center rounded-r-lg border border-[#cfd8e3] bg-white text-[#1e293b] transition-colors hover:bg-[#f8fafc] hover:text-[#1e7a68]"
                      >
                        <Search className="h-4 w-4" />
                      </button>
                    </div>

                    {consignorPickerOpen && (
                      <div className="absolute right-0 left-0 z-30 mt-1 max-h-48 overflow-y-auto rounded-lg border border-[#d3dce6] bg-white py-1 shadow-lg">
                        {filteredConsignors.length === 0 ? (
                          <div className="px-3.5 py-3 text-center text-[13px] text-[#64748b]">
                            일치하는 회원이 없습니다.
                          </div>
                        ) : (
                          filteredConsignors.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setConsignor(m.nickname);
                                setConsignorPickerOpen(false);
                              }}
                              className="flex w-full items-center justify-between px-3.5 py-2 text-left text-[13.5px] transition-colors hover:bg-[#eefaf4]"
                            >
                              <span className="font-semibold text-[#0d1c3d]">
                                {m.nickname}
                                <span className="ml-1.5 text-[12px] font-normal text-[#64748b]">
                                  ({m.depositorName})
                                </span>
                              </span>
                              <span className="text-[12px] text-[#64748b] tabular-nums">
                                {m.phone}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 희망가 */}
              <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[96px_1fr] sm:gap-3">
                <label
                  htmlFor="create-product-desired-price"
                  className="text-[14px] font-bold text-[#0d1c3d]"
                >
                  희망가 <span className="text-[#ef4444]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="create-product-desired-price"
                    type="text"
                    inputMode="numeric"
                    value={desiredPriceInput}
                    onChange={(e) => handleDesiredPriceChange(e.target.value)}
                    placeholder="희망가를 입력하세요 (예: 150,000)"
                    required
                    className="h-[42px] w-full rounded-lg border border-[#cfd8e3] bg-white pr-10 pl-3.5 text-[14px] font-medium text-[#0d1c3d] tabular-nums placeholder:font-normal placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68]"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[13.5px] font-semibold text-[#64748b]">
                    원
                  </span>
                </div>
              </div>

              {/* 상품 설명 */}
              <div className="grid grid-cols-1 items-start gap-1.5 sm:grid-cols-[96px_1fr] sm:gap-3">
                <label
                  htmlFor="create-product-desc"
                  className="text-[14px] font-bold text-[#0d1c3d] sm:pt-2.5"
                >
                  상품 설명 <span className="text-[#ef4444]">*</span>
                </label>
                <textarea
                  id="create-product-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="개체 특징과 상태를 입력하세요"
                  required
                  className="w-full resize-y rounded-lg border border-[#cfd8e3] bg-white px-3.5 py-2.5 text-[14px] text-[#0d1c3d] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68]"
                />
              </div>

              {/* 내부 메모 */}
              <div className="grid grid-cols-1 items-start gap-1.5 sm:grid-cols-[96px_1fr] sm:gap-3">
                <label
                  htmlFor="create-product-memo"
                  className="text-[14px] font-bold text-[#0d1c3d] sm:pt-2.5"
                >
                  내부 메모
                </label>
                <textarea
                  id="create-product-memo"
                  rows={3}
                  value={internalMemo}
                  onChange={(e) => setInternalMemo(e.target.value)}
                  placeholder="운영자만 볼 수 있어요"
                  className="w-full resize-y rounded-lg border border-[#cfd8e3] bg-white px-3.5 py-2.5 text-[14px] text-[#0d1c3d] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer: [취소] (Left) & [등록하기] (Right) */}
        <div className="flex items-center justify-between gap-3 border-t border-[#e5ebf2] bg-white px-6 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-[42px] min-w-[116px] items-center justify-center rounded-lg border border-[#cfd8e3] bg-white px-6 text-[14px] font-semibold text-[#1e293b] transition-colors hover:bg-[#f1f5f9] sm:min-w-[132px]"
          >
            취소
          </button>

          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex h-[42px] min-w-[132px] items-center justify-center rounded-lg bg-[#1e7a68] px-7 text-[14.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#176455] disabled:opacity-45 sm:min-w-[152px]"
          >
            등록하기
          </button>
        </div>
      </form>
    </div>
  );
}
