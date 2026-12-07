import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Gavel,
  ShoppingCart,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Member,
  MemberDocumentFile,
  MemberSettlementProfile,
  MemberStatus,
} from '@/types/admin';
import { MemberSummaryCard } from '@/components/members/MemberSummaryCard';
import { Modal } from '@/components/ui/Modal';

const STATUS_OPTIONS: MemberStatus[] = ['일반', '개인', '개인사업자', '법인'];

const BANK_OPTIONS = [
  '국민은행',
  '신한은행',
  '우리은행',
  '하나은행',
  'NH농협',
  '카카오뱅크',
  '토스뱅크',
  'IBK기업은행',
  'SC제일은행',
  '우체국',
  '새마을금고',
];

interface MemberDetailViewProps {
  member: Member;
  bidCount: number;
  orderCount: number;
  onSave: (patch: {
    nickname: string;
    phone: string;
    status: MemberStatus;
    settlementProfile?: MemberSettlementProfile;
  }) => void;
  onDelete: () => void;
  onBack: () => void;
  onOpenBidHistory: () => void;
  onOpenWinningOrders: () => void;
}

function DocumentUploadRow({
  id,
  label,
  file,
  onChange,
}: {
  id: string;
  label: string;
  file: MemberDocumentFile | null;
  onChange: (next: MemberDocumentFile | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    const url = picked.type.startsWith('image/')
      ? URL.createObjectURL(picked)
      : undefined;
    onChange({ name: picked.name, url });
    e.target.value = '';
  };

  return (
    <div className="grid grid-cols-1 items-start gap-1.5 sm:grid-cols-[190px_1fr] sm:items-center sm:gap-4">
      <label
        htmlFor={id}
        className="text-[13.5px] font-semibold leading-snug text-[#1e293b]"
      >
        {label}
      </label>

      <div>
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept="image/*,.pdf"
          onChange={handleFilePick}
          className="hidden"
        />

        {file ? (
          <div className="flex min-h-[42px] flex-wrap items-center justify-between gap-2 rounded-lg border border-[#b7dfd2] bg-[#f4fbf8] px-3.5 py-2">
            <div className="flex min-w-0 items-center gap-2.5">
              {file.url ? (
                <img
                  src={file.url}
                  alt={file.name}
                  className="h-7 w-7 shrink-0 rounded border border-[#cbd5e1] object-cover"
                />
              ) : (
                <FileText className="h-4 w-4 shrink-0 text-[#1e7a68]" />
              )}
              <span className="truncate text-[13.5px] font-semibold text-[#0d1c3d]">
                {file.name}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex h-[28px] items-center rounded-md border border-[#cfd8e3] bg-white px-2.5 text-[12px] font-semibold text-[#334155] transition-colors hover:bg-[#f1f5f9]"
              >
                변경
              </button>
              <button
                type="button"
                onClick={() => onChange(null)}
                aria-label={`${label} 삭제`}
                className="inline-flex h-[28px] w-[28px] items-center justify-center rounded-md border border-[#e2e8f0] bg-white text-[#64748b] transition-colors hover:border-[#fca5a5] hover:bg-[#fef2f2] hover:text-[#b91c1c]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-[42px] w-full items-center justify-between rounded-lg border border-dashed border-[#b8c6d6] bg-[#f8fafc] px-3.5 text-[13.5px] font-medium text-[#64748b] transition-colors hover:border-[#1e7a68] hover:bg-[#f4fbf8] hover:text-[#166e5e]"
          >
            <span>이미지 또는 PDF 파일을 첨부하세요.</span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#cfd8e3] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#1e293b]">
              <Upload className="h-3.5 w-3.5" />
              <span>파일 첨부</span>
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

function BankSelectDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-[42px] w-full items-center justify-between rounded-lg border border-[#d3dce6] bg-white px-3.5 text-[14px] font-medium text-[#0d1c3d] outline-none transition-colors hover:border-[#b8c4d4] focus:border-[#1e7a68]"
      >
        <span className={value ? 'text-[#0d1c3d]' : 'text-[#94a3b8]'}>
          {value || '은행 선택'}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#475569] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 z-30 mt-1.5 max-h-[220px] w-full overflow-y-auto rounded-lg border border-[#d3dce6] bg-white py-1 shadow-lg"
        >
          {BANK_OPTIONS.map((bank) => {
            const active = bank === value;
            return (
              <button
                key={bank}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(bank);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-[13.5px] transition-colors ${
                  active
                    ? 'bg-[#e6f7ef] font-semibold text-[#166e5e]'
                    : 'text-[#1e293b] hover:bg-[#f8fafc]'
                }`}
              >
                <span>{bank}</span>
                {active && <Check className="h-3.5 w-3.5 text-[#1e7a68]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MemberDetailView({
  member,
  bidCount,
  orderCount,
  onSave,
  onDelete,
  onBack,
  onOpenBidHistory,
  onOpenWinningOrders,
}: MemberDetailViewProps) {
  const [nickname, setNickname] = useState(member.nickname);
  const [phone, setPhone] = useState(member.phone);
  const [status, setStatus] = useState<MemberStatus>(member.status);
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Additional verification & settlement fields (개인 / 개인사업자 / 법인)
  const [businessName, setBusinessName] = useState(
    member.settlementProfile?.businessName ?? '',
  );
  const [businessRegNumber, setBusinessRegNumber] = useState(
    member.settlementProfile?.businessRegNumber ?? '',
  );
  const [representativeName, setRepresentativeName] = useState(
    member.settlementProfile?.representativeName ?? '',
  );
  const [bankbookCopy, setBankbookCopy] = useState<MemberDocumentFile | null>(
    member.settlementProfile?.bankbookCopy ?? null,
  );
  const [idOrBusinessCopy, setIdOrBusinessCopy] =
    useState<MemberDocumentFile | null>(
      member.settlementProfile?.idOrBusinessCopy ?? null,
    );
  const [bankName, setBankName] = useState(
    member.settlementProfile?.bankName ?? '',
  );
  const [accountNumber, setAccountNumber] = useState(
    member.settlementProfile?.accountNumber ?? '',
  );

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNickname(member.nickname);
    setPhone(member.phone);
    setStatus(member.status);
    setBusinessName(member.settlementProfile?.businessName ?? '');
    setBusinessRegNumber(member.settlementProfile?.businessRegNumber ?? '');
    setRepresentativeName(member.settlementProfile?.representativeName ?? '');
    setBankbookCopy(member.settlementProfile?.bankbookCopy ?? null);
    setIdOrBusinessCopy(member.settlementProfile?.idOrBusinessCopy ?? null);
    setBankName(member.settlementProfile?.bankName ?? '');
    setAccountNumber(member.settlementProfile?.accountNumber ?? '');
  }, [member]);

  useEffect(() => {
    if (!statusDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setStatusDropdownOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [statusDropdownOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim() || !phone.trim()) return;
    const isBusiness = status === '개인사업자' || status === '법인';
    onSave({
      nickname: nickname.trim(),
      phone: phone.trim(),
      status,
      settlementProfile:
        status === '일반'
          ? member.settlementProfile
          : {
              ...(isBusiness
                ? {
                    businessName: businessName.trim(),
                    businessRegNumber: businessRegNumber.trim(),
                    representativeName: representativeName.trim(),
                  }
                : {}),
              bankbookCopy,
              idOrBusinessCopy,
              bankName: bankName.trim(),
              accountNumber: accountNumber.trim(),
            },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Page Title */}
      <h1 className="text-[22px] font-bold tracking-[-0.025em] text-[#0d1c3d] sm:text-[26px]">
        회원 상세
      </h1>

      {/* 1. Top Member Summary Card */}
      <MemberSummaryCard member={member} />

      {/* 2. 회원 정보 수정 Card */}
      <section className="overflow-visible rounded-xl border border-[#dce3ec] bg-white">
        <div className="rounded-t-xl border-b border-[#e5ebf2] bg-[#eef2f7] px-5 py-3.5 text-[15.5px] font-bold text-[#0d1c3d]">
          회원 정보 수정
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {/* 닉네임 */}
          <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[190px_1fr] sm:gap-4">
            <label
              htmlFor="detail-nickname"
              className="text-[14px] font-semibold text-[#1e293b]"
            >
              닉네임 <span className="text-[#ef4444]">*</span>
            </label>
            <input
              id="detail-nickname"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              required
              className="h-[42px] w-full rounded-lg border border-[#d3dce6] bg-white px-3.5 text-[14.5px] font-medium text-[#0d1c3d] outline-none transition-colors focus:border-[#1e7a68]"
            />
          </div>

          {/* 연락처 */}
          <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[190px_1fr] sm:gap-4">
            <label
              htmlFor="detail-phone"
              className="text-[14px] font-semibold text-[#1e293b]"
            >
              연락처 <span className="text-[#ef4444]">*</span>
            </label>
            <input
              id="detail-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="h-[42px] w-full rounded-lg border border-[#d3dce6] bg-white px-3.5 text-[14.5px] font-medium text-[#0d1c3d] tabular-nums outline-none transition-colors focus:border-[#1e7a68]"
            />
          </div>

          {/* 회원 상태 */}
          <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[190px_1fr] sm:gap-4">
            <span className="text-[14px] font-semibold text-[#1e293b]">
              회원 상태 <span className="text-[#ef4444]">*</span>
            </span>
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setStatusDropdownOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={statusDropdownOpen}
                className="flex h-[42px] w-full items-center justify-between rounded-lg border border-[#d3dce6] bg-white px-3.5 text-[14.5px] font-medium text-[#0d1c3d] outline-none transition-colors hover:border-[#b8c4d4] focus:border-[#1e7a68]"
              >
                <span>{status}</span>
                <ChevronDown
                  className={`h-4 w-4 text-[#475569] transition-transform ${
                    statusDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {statusDropdownOpen && (
                <div
                  role="listbox"
                  className="absolute left-0 z-30 mt-1.5 w-full overflow-hidden rounded-lg border border-[#d3dce6] bg-white py-1 shadow-lg"
                >
                  {STATUS_OPTIONS.map((opt) => {
                    const active = opt === status;
                    return (
                      <button
                        key={opt}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          setStatus(opt);
                          setStatusDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[14px] transition-colors ${
                          active
                            ? 'bg-[#e6f7ef] font-semibold text-[#166e5e]'
                            : 'text-[#1e293b] hover:bg-[#f8fafc]'
                        }`}
                      >
                        <span>{opt}</span>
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

          {/* Dynamic Additional Fields for [개인 / 개인사업자 / 법인] */}
          {status !== '일반' && (
            <div className="mt-2 space-y-4 border-t border-[#e5ebf2] pt-5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-md px-2.5 py-1 text-[12px] font-bold ${
                    status === '개인'
                      ? 'bg-[#d9f3ef] text-[#166e5e]'
                      : status === '개인사업자'
                        ? 'bg-[#dceeff] text-[#1d5bbf]'
                        : 'bg-[#efe4ff] text-[#6d28d9]'
                  }`}
                >
                  {status} 추가 입력사항
                </span>
                <span className="text-[12.5px] text-[#64748b]">
                  {status === '개인'
                    ? '정산 및 본인 확인에 필요한 증빙 서류와 입금 계좌를 입력해 주세요.'
                    : '사업자 정보, 증빙 서류 및 입금 계좌 정보를 입력해 주세요.'}
                </span>
              </div>

              {(status === '개인사업자' || status === '법인') && (
                <>
                  {/* 사업자명 */}
                  <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[190px_1fr] sm:gap-4">
                    <label
                      htmlFor="member-business-name"
                      className="text-[13.5px] font-semibold text-[#1e293b]"
                    >
                      사업자명
                    </label>
                    <input
                      id="member-business-name"
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder={
                        status === '법인'
                          ? '법인명 입력 (예: (주)풍란마루)'
                          : '상호 / 사업자명 입력 (예: 난향난원)'
                      }
                      className="h-[42px] w-full rounded-lg border border-[#d3dce6] bg-white px-3.5 text-[14.5px] font-medium text-[#0d1c3d] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68]"
                    />
                  </div>

                  {/* 사업자등록번호 */}
                  <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[190px_1fr] sm:gap-4">
                    <label
                      htmlFor="member-business-reg-no"
                      className="text-[13.5px] font-semibold text-[#1e293b]"
                    >
                      사업자등록번호
                    </label>
                    <input
                      id="member-business-reg-no"
                      type="text"
                      value={businessRegNumber}
                      onChange={(e) => setBusinessRegNumber(e.target.value)}
                      placeholder="예: 123-45-67890"
                      className="h-[42px] w-full rounded-lg border border-[#d3dce6] bg-white px-3.5 text-[14.5px] font-medium text-[#0d1c3d] tabular-nums placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68]"
                    />
                  </div>

                  {/* 대표자명 */}
                  <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[190px_1fr] sm:gap-4">
                    <label
                      htmlFor="member-representative-name"
                      className="text-[13.5px] font-semibold text-[#1e293b]"
                    >
                      대표자명
                    </label>
                    <input
                      id="member-representative-name"
                      type="text"
                      value={representativeName}
                      onChange={(e) => setRepresentativeName(e.target.value)}
                      placeholder="대표자 성명 입력"
                      className="h-[42px] w-full rounded-lg border border-[#d3dce6] bg-white px-3.5 text-[14.5px] font-medium text-[#0d1c3d] placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68]"
                    />
                  </div>
                </>
              )}

              <DocumentUploadRow
                id="member-bankbook-copy"
                label="(대표자) 통장사본"
                file={bankbookCopy}
                onChange={setBankbookCopy}
              />

              <DocumentUploadRow
                id="member-id-or-business-copy"
                label="주민등록증 또는 사업자등록 사본"
                file={idOrBusinessCopy}
                onChange={setIdOrBusinessCopy}
              />

              <div className="grid grid-cols-1 items-start gap-1.5 sm:grid-cols-[190px_1fr] sm:items-center sm:gap-4">
                <label
                  htmlFor="member-account-number"
                  className="text-[13.5px] font-semibold text-[#1e293b]"
                >
                  입금받을 은행 / 계좌번호
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[180px_1fr]">
                  <BankSelectDropdown
                    value={bankName}
                    onChange={setBankName}
                  />
                  <input
                    id="member-account-number"
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="계좌번호 입력 (예: 123401-04-567890)"
                    className="h-[42px] w-full rounded-lg border border-[#d3dce6] bg-white px-3.5 text-[14.5px] font-medium text-[#0d1c3d] tabular-nums placeholder:text-[#94a3b8] outline-none transition-colors focus:border-[#1e7a68]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. 주요 기능 바로가기 Card */}
      <section className="overflow-hidden rounded-xl border border-[#dce3ec] bg-white">
        <div className="border-b border-[#e5ebf2] bg-[#eef2f7] px-5 py-3.5 text-[15.5px] font-bold text-[#0d1c3d]">
          주요 기능 바로가기
        </div>

        <div className="grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2 sm:gap-4">
          <button
            type="button"
            onClick={onOpenBidHistory}
            className="group flex items-center justify-between gap-3 rounded-xl border border-[#dce3ec] bg-white px-5 py-4 text-left transition-all hover:border-[#1e7a68]/50 hover:bg-[#f6fbf9]"
          >
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e9f7f2] text-[#1e7a68]">
                <Gavel className="h-6 w-6" strokeWidth={1.8} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[15.5px] font-bold text-[#0d1c3d]">
                    입찰 이력
                  </span>
                  <span className="rounded-full bg-[#eef2f7] px-2 py-0.5 text-[11.5px] font-semibold text-[#475569]">
                    {bidCount}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[13px] text-[#64748b]">
                  해당 회원의 입찰 이력을 확인합니다.
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#64748b] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1e7a68]" />
          </button>

          <button
            type="button"
            onClick={onOpenWinningOrders}
            className="group flex items-center justify-between gap-3 rounded-xl border border-[#dce3ec] bg-white px-5 py-4 text-left transition-all hover:border-[#1e7a68]/50 hover:bg-[#f6fbf9]"
          >
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e9f7f2] text-[#1e7a68]">
                <ShoppingCart className="h-6 w-6" strokeWidth={1.8} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[15.5px] font-bold text-[#0d1c3d]">
                    낙찰 주문
                  </span>
                  <span className="rounded-full bg-[#eef2f7] px-2 py-0.5 text-[11.5px] font-semibold text-[#475569]">
                    {orderCount}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[13px] text-[#64748b]">
                  해당 회원의 낙찰 주문 내역을 확인합니다.
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#64748b] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1e7a68]" />
          </button>
        </div>
      </section>

      {/* 4. Bottom Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-[42px] min-w-[116px] items-center justify-center rounded-lg border border-[#cfd8e3] bg-white px-5 text-[14px] font-semibold text-[#1e293b] transition-colors hover:bg-[#f1f5f9] sm:min-w-[140px]"
        >
          목록으로
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(true)}
            className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#fca5a5] bg-[#fef2f2] px-4 text-[14px] font-semibold text-[#b91c1c] transition-colors hover:bg-[#fee2e2] sm:px-5"
          >
            <Trash2 className="h-4 w-4" />
            <span>회원 삭제</span>
          </button>

          <button
            type="submit"
            disabled={!nickname.trim() || !phone.trim()}
            className="inline-flex h-[42px] min-w-[140px] items-center justify-center rounded-lg bg-[#1e7a68] px-6 text-[14.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#176455] disabled:opacity-45 sm:min-w-[176px]"
          >
            변경사항 저장
          </button>
        </div>
      </div>

      {/* Delete Member Confirm Modal */}
      <Modal
        open={deleteConfirmOpen}
        title="회원 삭제"
        subtitle="해당 회원을 목록에서 삭제합니다."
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
              onClick={() => {
                setDeleteConfirmOpen(false);
                onDelete();
              }}
              className="h-[36px] rounded-md bg-[#dc2626] px-5 text-[13.5px] font-semibold text-white hover:bg-[#b91c1c]"
            >
              삭제하기
            </button>
          </>
        }
      >
        <p className="text-[14px] leading-relaxed text-[#334155]">
          <span className="font-bold text-[#0d1c3d]">
            {member.nickname} ({member.id})
          </span>{' '}
          회원을 삭제하시겠습니까?
        </p>
      </Modal>
    </form>
  );
}
