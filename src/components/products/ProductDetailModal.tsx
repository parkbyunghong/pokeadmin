import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Crown,
  Gavel,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import type { Product, ProductOwnershipType } from '@/types/admin';
import { StatusBadge } from '@/components/ui/Badge';

interface ProductDetailModalProps {
  open: boolean;
  product: Product | null;
  onClose: () => void;
  onOpenAuctionCreate: (product: Product) => void;
  onDelete?: (product: Product) => void;
}

const OWNERSHIP_OPTIONS: { value: ProductOwnershipType; label: string }[] = [
  { value: '위탁 판매', label: '위탁' },
  { value: '자체 보유', label: '자체 보유' },
];

export function ProductDetailModal({
  open,
  product,
  onClose,
  onOpenAuctionCreate,
  onDelete,
}: ProductDetailModalProps) {
  const { members, updateProduct, deleteProducts } = useAdmin();

  const [title, setTitle] = useState('');
  const [ownershipType, setOwnershipType] =
    useState<ProductOwnershipType>('위탁 판매');
  const [consignor, setConsignor] = useState('');
  const [desiredPriceInput, setDesiredPriceInput] = useState('');
  const [description, setDescription] = useState('');
  const [internalMemo, setInternalMemo] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [editingPhotos, setEditingPhotos] = useState(false);

  const [ownershipDropdownOpen, setOwnershipDropdownOpen] = useState(false);
  const [consignorPickerOpen, setConsignorPickerOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const ownershipRef = useRef<HTMLDivElement>(null);
  const consignorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || !product) return;
    setTitle(product.title);
    setOwnershipType(product.ownershipType);
    setConsignor(product.consignor ?? '');
    setDesiredPriceInput(
      product.startPrice ? product.startPrice.toLocaleString('ko-KR') : '',
    );
    setDescription(product.description);
    setInternalMemo(product.internalMemo ?? '');
    const initialPhotos =
      product.images && product.images.length > 0
        ? product.images
        : [product.image];
    setPhotos(initialPhotos);
    setActivePhotoIndex(0);
    setEditingPhotos(false);
    setOwnershipDropdownOpen(false);
    setConsignorPickerOpen(false);
    setDeleteConfirmOpen(false);
  }, [open, product]);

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

  useEffect(() => {
    if (!ownershipDropdownOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (
        ownershipRef.current &&
        !ownershipRef.current.contains(e.target as Node)
      ) {
        setOwnershipDropdownOpen(false);
      }
    };
    window.addEventListener('mousedown', onClickOutside);
    return () => window.removeEventListener('mousedown', onClickOutside);
  }, [ownershipDropdownOpen]);

  useEffect(() => {
    if (!consignorPickerOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (
        consignorRef.current &&
        !consignorRef.current.contains(e.target as Node)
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

  if (!open || !product) return null;

  const isConsignment = ownershipType === '위탁 판매';
  const ownershipLabel =
    OWNERSHIP_OPTIONS.find((o) => o.value === ownershipType)?.label ??
    ownershipType;

  const isOngoingProduct = product.status === '진행 중';
  const isWonProduct = product.status === '낙찰';
  const isLockedProduct = isOngoingProduct || isWonProduct;
  const safeActiveIndex = Math.min(activePhotoIndex, Math.max(0, photos.length - 1));
  const mainPhoto = photos[safeActiveIndex] ?? product.image;

  const handleAddPhotos = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added = Array.from(files).map((f) => URL.createObjectURL(f));
    setPhotos((prev) => [...prev, ...added]);
  };

  const handleSetRepresentative = (idx: number) => {
    if (idx === 0) return;
    setPhotos((prev) => {
      const target = prev[idx];
      if (!target) return prev;
      return [target, ...prev.filter((_, i) => i !== idx)];
    });
    setActivePhotoIndex(0);
  };

  const handleRemovePhoto = (idx: number) => {
    if (photos.length <= 1) return;
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
    setActivePhotoIndex(0);
  };

  const handleDesiredPriceChange = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, '');
    if (!digits) {
      setDesiredPriceInput('');
      return;
    }
    setDesiredPriceInput(Number(digits).toLocaleString('ko-KR'));
  };

  const buildPatch = () => {
    const parsedPrice = Number(desiredPriceInput.replace(/[^\d]/g, '')) || 0;
    return {
      title: title.trim() || product.title,
      ownershipType,
      consignor: isConsignment ? consignor.trim() || undefined : undefined,
      startPrice: parsedPrice > 0 ? parsedPrice : product.startPrice,
      description: description.trim(),
      internalMemo: internalMemo.trim() || undefined,
      image: photos[0] ?? product.image,
      images: photos.length > 0 ? photos : [product.image],
    };
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedProduct || !title.trim()) return;
    updateProduct(product.id, buildPatch());
    onClose();
  };

  const handleRegisterAuction = () => {
    const patch = buildPatch();
    updateProduct(product.id, patch);
    onClose();
    onOpenAuctionCreate({ ...product, ...patch });
  };

  const handleConfirmDelete = () => {
    setDeleteConfirmOpen(false);
    if (onDelete) {
      onDelete(product);
    } else {
      deleteProducts([product.id]);
    }
    onClose();
  };

  return (
    <>
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0d1c3d]/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-modal-title"
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[900px] flex-col overflow-hidden rounded-t-2xl border border-[#dce3ec] bg-white shadow-2xl sm:rounded-xl"
      >
        {/* Modal Header */}
        <div className="border-b border-[#e5ebf2] px-6 pt-5 pb-4 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="product-detail-modal-title"
                className="text-[20px] font-bold tracking-[-0.025em] text-[#0d1c3d] sm:text-[23px]"
              >
                상품 상세
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-[17px] font-bold tracking-[-0.02em] text-[#0d1c3d] sm:text-[19px]">
                  {product.title}
                </span>
                <StatusBadge label={product.status} />
              </div>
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
        </div>

        {/* Scrollable Two-Column Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-7 sm:py-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-[336px_1fr] md:gap-7">
            {/* Left Column: Main Image + Thumbnails */}
            <div>
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#dce3ec] bg-[#1e242b]">
                <img
                  src={mainPhoto}
                  alt={product.title}
                  className="h-full w-full object-cover"
                />
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleAddPhotos(e.target.files);
                  e.target.value = '';
                }}
              />

              {/* Photo strip header */}
              <div className="mt-4 flex items-center justify-between gap-2">
                <div className="text-[14px] text-[#0d1c3d]">
                  <span className="font-bold">상품 사진</span>{' '}
                  <span className="text-[#475569]">(총 {photos.length}장)</span>
                </div>
                {!isLockedProduct && (
                  <button
                    type="button"
                    onClick={() => setEditingPhotos((prev) => !prev)}
                    className={`inline-flex h-[32px] items-center gap-1.5 rounded-lg border px-3 text-[12.5px] font-semibold transition-colors ${
                      editingPhotos
                        ? 'border-[#1e7a68] bg-[#eefaf4] text-[#166e5e]'
                        : 'border-[#cfd8e3] bg-white text-[#1e293b] hover:bg-[#f8fafc]'
                    }`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>{editingPhotos ? '편집 완료' : '사진 편집'}</span>
                  </button>
                )}
              </div>

              {/* Thumbnail Grid */}
              <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                {photos.map((url, idx) => {
                  const isRep = idx === 0;
                  const isViewing = idx === safeActiveIndex;
                  return (
                    <div
                      key={`${url}-${idx}`}
                      onClick={() => setActivePhotoIndex(idx)}
                      className={`group relative aspect-[4/3] cursor-pointer overflow-hidden rounded-lg border-2 bg-[#1e242b] transition-all ${
                        isViewing
                          ? 'border-[#1e7a68] ring-2 ring-[#1e7a68]/20'
                          : 'border-[#dce3ec] hover:border-[#94a3b8]'
                      }`}
                    >
                      <img
                        src={url}
                        alt={`${product.title} 사진 ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />

                      {/* Top-right action icon (hidden when locked) */}
                      {!isLockedProduct &&
                        (editingPhotos && photos.length > 1 ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemovePhoto(idx);
                            }}
                            title="사진 삭제"
                            className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#ef4444] text-white shadow-sm hover:bg-[#dc2626]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isRep) handleSetRepresentative(idx);
                              else fileInputRef.current?.click();
                            }}
                            title={isRep ? '사진 추가' : '대표 사진으로 지정'}
                            className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-[#334155] shadow-sm transition-colors hover:text-[#1e7a68]"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        ))}

                      {/* Representative Badge Bar */}
                      {isRep && (
                        <div className="absolute right-0 bottom-0 left-0 flex items-center justify-center gap-1 bg-[#1e293b]/80 py-1 text-[11px] font-semibold text-white">
                          <Crown className="h-3 w-3 text-[#fde047]" />
                          <span>대표 사진</span>
                        </div>
                      )}
                    </div>
                  );
                })}

                {editingPhotos && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-lg border-[1.5px] border-dashed border-[#1e7a68] bg-[#f6fbf9] text-[#1e7a68] transition-colors hover:bg-[#eefaf4]"
                  >
                    <Plus className="h-4 w-4" />
                    <span className="text-[11.5px] font-semibold">사진 추가</span>
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Stacked Form Fields */}
            <div className="space-y-4">
              {/* 상품명 */}
              <div>
                <label
                  htmlFor="detail-product-title"
                  className="mb-1.5 block text-[14px] font-bold text-[#0d1c3d]"
                >
                  상품명 <span className="text-[#ef4444]">*</span>
                </label>
                <input
                  id="detail-product-title"
                  type="text"
                  value={title}
                  disabled={isLockedProduct}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="h-[42px] w-full rounded-lg border border-[#cfd8e3] bg-white px-3.5 text-[14.5px] font-medium text-[#0d1c3d] outline-none transition-colors focus:border-[#1e7a68] disabled:bg-[#f8fafc] disabled:text-[#475569]"
                />
              </div>

              {/* 상품 구분 & 위탁자 2-Column Row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* 상품 구분 */}
                <div>
                  <span className="mb-1.5 block text-[14px] font-bold text-[#0d1c3d]">
                    상품 구분 <span className="text-[#ef4444]">*</span>
                  </span>
                  <div className="relative" ref={ownershipRef}>
                    <button
                      type="button"
                      disabled={isLockedProduct}
                      onClick={() => setOwnershipDropdownOpen((prev) => !prev)}
                      aria-haspopup="listbox"
                      aria-expanded={ownershipDropdownOpen}
                      className="flex h-[42px] w-full items-center justify-between rounded-lg border border-[#cfd8e3] bg-white px-3.5 text-[14.5px] font-medium text-[#0d1c3d] outline-none transition-colors hover:border-[#b8c4d4] focus:border-[#1e7a68] disabled:cursor-not-allowed disabled:bg-[#f8fafc] disabled:text-[#475569]"
                    >
                      <span>{ownershipLabel}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#475569] transition-transform ${
                          ownershipDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {!isLockedProduct && ownershipDropdownOpen && (
                      <div
                        role="listbox"
                        className="absolute left-0 z-30 mt-1 w-full overflow-hidden rounded-lg border border-[#d3dce6] bg-white py-1 shadow-lg"
                      >
                        {OWNERSHIP_OPTIONS.map((opt) => {
                          const active = opt.value === ownershipType;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              role="option"
                              aria-selected={active}
                              onClick={() => {
                                setOwnershipType(opt.value);
                                setOwnershipDropdownOpen(false);
                              }}
                              className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[14px] transition-colors ${
                                active
                                  ? 'bg-[#e6f7ef] font-semibold text-[#166e5e]'
                                  : 'text-[#1e293b] hover:bg-[#f8fafc]'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {active && (
                                <Check className="h-4 w-4 text-[#1e7a68]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* 위탁자 */}
                <div>
                  <label
                    htmlFor="detail-product-consignor"
                    className="mb-1.5 block text-[14px] font-bold text-[#0d1c3d]"
                  >
                    위탁자{' '}
                    {isConsignment && (
                      <span className="text-[#ef4444]">*</span>
                    )}
                  </label>
                  <div className="relative" ref={consignorRef}>
                    <input
                      id="detail-product-consignor"
                      type="text"
                      value={isConsignment ? consignor : '본트리업 (자체 보유)'}
                      disabled={!isConsignment || isLockedProduct}
                      onFocus={() =>
                        isConsignment &&
                        !isLockedProduct &&
                        setConsignorPickerOpen(true)
                      }
                      onChange={(e) => {
                        setConsignor(e.target.value);
                        setConsignorPickerOpen(true);
                      }}
                      placeholder="위탁자 선택"
                      required={isConsignment}
                      className="h-[42px] w-full rounded-lg border border-[#cfd8e3] bg-white pr-10 pl-3.5 text-[14.5px] font-medium text-[#0d1c3d] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68] disabled:bg-[#f8fafc] disabled:text-[#64748b]"
                    />
                    <button
                      type="button"
                      disabled={!isConsignment || isLockedProduct}
                      onClick={() => setConsignorPickerOpen((prev) => !prev)}
                      aria-label="위탁자 검색"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#475569] transition-colors hover:text-[#1e7a68] disabled:opacity-40"
                    >
                      <Search className="h-4 w-4" />
                    </button>

                    {isConsignment && !isLockedProduct && consignorPickerOpen && (
                      <div className="absolute right-0 left-0 z-30 mt-1 max-h-44 overflow-y-auto rounded-lg border border-[#d3dce6] bg-white py-1 shadow-lg">
                        {filteredConsignors.length === 0 ? (
                          <div className="px-3.5 py-2.5 text-center text-[13px] text-[#64748b]">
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
                              className="flex w-full items-center justify-between px-3.5 py-2 text-left text-[13.5px] hover:bg-[#eefaf4]"
                            >
                              <span className="font-semibold text-[#0d1c3d]">
                                {m.nickname}
                              </span>
                              <span className="text-[12px] text-[#64748b] tabular-nums">
                                {m.depositorName}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 희망가 */}
              <div>
                <label
                  htmlFor="detail-product-desired-price"
                  className="mb-1.5 block text-[14px] font-bold text-[#0d1c3d]"
                >
                  희망가
                </label>
                <div className="relative">
                  <input
                    id="detail-product-desired-price"
                    type="text"
                    inputMode="numeric"
                    value={desiredPriceInput}
                    disabled={isLockedProduct}
                    onChange={(e) => handleDesiredPriceChange(e.target.value)}
                    placeholder="희망가를 입력하세요"
                    className="h-[42px] w-full rounded-lg border border-[#cfd8e3] bg-white pr-10 pl-3.5 text-[14.5px] font-semibold text-[#0d1c3d] tabular-nums placeholder:font-normal placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68] disabled:bg-[#f8fafc] disabled:text-[#475569]"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[13.5px] font-semibold text-[#64748b]">
                    원
                  </span>
                </div>
              </div>

              {/* 상품 설명 */}
              <div>
                <label
                  htmlFor="detail-product-desc"
                  className="mb-1.5 block text-[14px] font-bold text-[#0d1c3d]"
                >
                  상품 설명
                </label>
                <textarea
                  id="detail-product-desc"
                  rows={4}
                  value={description}
                  disabled={isLockedProduct}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="개체 특징과 상태를 입력하세요"
                  className="w-full resize-y rounded-lg border border-[#cfd8e3] bg-white px-3.5 py-2.5 text-[14px] leading-relaxed text-[#0d1c3d] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68] disabled:bg-[#f8fafc] disabled:text-[#475569]"
                />
              </div>

              {/* 내부 메모 */}
              <div>
                <label
                  htmlFor="detail-product-memo"
                  className="mb-1.5 block text-[14px] font-bold text-[#0d1c3d]"
                >
                  내부 메모
                </label>
                <textarea
                  id="detail-product-memo"
                  rows={4}
                  value={internalMemo}
                  disabled={isLockedProduct}
                  onChange={(e) => setInternalMemo(e.target.value)}
                  placeholder="운영자만 볼 수 있어요"
                  className="w-full resize-y rounded-lg border border-[#cfd8e3] bg-white px-3.5 py-2.5 text-[14px] leading-relaxed text-[#0d1c3d] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68] disabled:bg-[#f8fafc] disabled:text-[#475569]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer: [목록으로] [상품 삭제] | (hidden when locked: [저장] [이 상품으로 경매 등록]) */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e5ebf2] bg-white px-6 py-4 sm:px-7">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-[42px] items-center justify-center rounded-lg border border-[#cfd8e3] bg-white px-5 text-[14px] font-semibold text-[#1e293b] transition-colors hover:bg-[#f1f5f9]"
            >
              목록으로
            </button>

            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(true)}
              className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#fca5a5] bg-[#fef2f2] px-4 text-[14px] font-semibold text-[#b91c1c] transition-colors hover:bg-[#fee2e2]"
            >
              <Trash2 className="h-4 w-4" />
              <span>상품 삭제</span>
            </button>
          </div>

          {isLockedProduct ? (
            <span className="text-[12.5px] font-medium text-[#64748b]">
              {isWonProduct
                ? '낙찰 완료된 상품은 수정하거나 재출품할 수 없습니다.'
                : '경매 진행 중인 상품은 수정하거나 재출품할 수 없습니다.'}
            </span>
          ) : (
            <div className="flex flex-1 items-center justify-end gap-2.5 sm:flex-none">
              <button
                type="submit"
                disabled={!title.trim()}
                className="inline-flex h-[42px] items-center justify-center gap-2 rounded-lg bg-[#1e7a68] px-6 text-[14px] font-semibold text-white shadow-xs transition-colors hover:bg-[#176455] disabled:opacity-45"
              >
                <Save className="h-4 w-4" />
                <span>저장</span>
              </button>

              <button
                type="button"
                onClick={handleRegisterAuction}
                className="inline-flex h-[42px] items-center justify-center gap-2 rounded-lg bg-[#156d5c] px-5 text-[14px] font-semibold whitespace-nowrap text-white shadow-xs transition-colors hover:bg-[#115a4c]"
              >
                <Gavel className="h-4 w-4" />
                <span>이 상품으로 경매 등록</span>
              </button>
            </div>
          )}
        </div>
      </form>
    </div>

    {/* Nested Confirm Delete Dialog */}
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
                상품 삭제
              </h3>
              <p className="mt-0.5 text-[12.5px] text-[#64748b]">
                해당 상품을 목록에서 삭제합니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(false)}
              className="rounded-lg p-1.5 text-[#64748b] transition-colors hover:bg-[#f1f5f9] hover:text-[#0f1d3d]"
              aria-label="닫기"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-5 py-4 sm:px-6 sm:py-5">
            <p className="text-[14px] leading-relaxed text-[#334155]">
              <span className="font-bold text-[#0d1c3d]">
                {product.title} ({product.id})
              </span>{' '}
              상품을 삭제하시겠습니까?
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
