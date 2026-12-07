import { useState, type ReactNode } from 'react';
import {
  Box,
  ChevronDown,
  Coins,
  Gavel,
  Menu,
  MessageSquare,
  RotateCcw,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';
import type { NavSection } from '@/types/admin';
import { Toast } from '@/components/ui/Toast';

interface NavItem {
  id: NavSection;
  label: string;
  icon: typeof User;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'members', label: '회원', icon: User },
  { id: 'products', label: '상품', icon: Box },
  { id: 'auctions', label: '경매', icon: Gavel },
  { id: 'orders', label: '주문', icon: ShoppingCart },
  { id: 'settlements', label: '정산', icon: Coins },
  { id: 'community', label: '커뮤니티', icon: MessageSquare },
];

function OrchidBrandIcon({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <path
        d="M16 4.5C18.5 7.5 19.2 11.4 16 14.8C12.8 11.4 13.5 7.5 16 4.5Z"
        fill="#7CE853"
      />
      <path
        d="M5.2 13.2C8.8 11.6 12.8 12.6 15.2 15.8C11.4 17.6 7.4 16.8 5.2 13.2Z"
        fill="#5DD93B"
      />
      <path
        d="M26.8 13.2C23.2 11.6 19.2 12.6 16.8 15.8C20.6 17.6 24.6 16.8 26.8 13.2Z"
        fill="#5DD93B"
      />
      <path
        d="M7.8 23.6C8.8 19.7 11.6 17.2 15.4 17C14.7 20.9 11.8 23.5 7.8 23.6Z"
        fill="#44C32B"
      />
      <path
        d="M24.2 23.6C23.2 19.7 20.4 17.2 16.6 17C17.3 20.9 20.2 23.5 24.2 23.6Z"
        fill="#44C32B"
      />
      <ellipse cx="16" cy="17.2" rx="3.1" ry="3.8" fill="#B8F77A" />
      <circle cx="16" cy="16.4" r="1.4" fill="#FDE047" />
    </svg>
  );
}

export function AdminLayout({ children }: { children: ReactNode }) {
  const { activeSection, setActiveSection, resetAllData, showToast } = useAdmin();
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSelectNav = (id: NavSection) => {
    setActiveSection(id);
    setDrawerOpen(false);
  };

  return (
    <div className="flex min-h-screen w-full bg-white text-[#0f1d3d]">
      {/* Desktop Left Fixed Deep Navy Sidebar */}
      <aside className="hidden w-[196px] shrink-0 flex-col bg-[#0d1c3d] text-white select-none lg:flex">
        <div className="flex h-[58px] items-center gap-2.5 px-4">
          <OrchidBrandIcon />
          <span className="text-[17px] font-bold tracking-[-0.02em] text-white">
            포켓난 관리자
          </span>
        </div>

        <nav className="mt-4 flex flex-1 flex-col gap-1 px-2.5" aria-label="관리자 메뉴">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`flex h-[46px] w-full items-center gap-3 rounded-lg px-3.5 text-left text-[15px] transition-colors ${
                  isActive
                    ? 'bg-[#e3f8ee] font-semibold text-[#0d1c3d]'
                    : 'font-medium text-[#e2e8f0] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon
                  className={`h-[19px] w-[19px] shrink-0 ${
                    isActive ? 'text-[#0d1c3d]' : 'text-[#cbd5e1]'
                  }`}
                  strokeWidth={1.8}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-4 py-3 text-[11px] text-[#94a3b8]">
          포켓난 운영 시안 v1.0
        </div>
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="모바일 메뉴"
        >
          <div
            className="fixed inset-0 bg-[#0d1c3d]/50 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[240px] flex-col bg-[#0d1c3d] text-white shadow-2xl">
            <div className="flex h-[56px] items-center justify-between border-b border-white/10 px-4">
              <div className="flex items-center gap-2">
                <OrchidBrandIcon size={24} />
                <span className="text-[16px] font-bold text-white">
                  포켓난 관리자
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-[#cbd5e1] hover:bg-white/10 hover:text-white"
                aria-label="메뉴 닫기"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-3 flex flex-1 flex-col gap-1 px-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`flex h-[46px] w-full items-center gap-3 rounded-lg px-3.5 text-left text-[15px] transition-colors ${
                      isActive
                        ? 'bg-[#e3f8ee] font-semibold text-[#0d1c3d]'
                        : 'font-medium text-[#e2e8f0] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`h-[19px] w-[19px] shrink-0 ${
                        isActive ? 'text-[#0d1c3d]' : 'text-[#cbd5e1]'
                      }`}
                      strokeWidth={1.8}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="space-y-2 border-t border-white/10 p-4">
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setDrawerOpen(false);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2.5 text-[13px] font-medium text-[#e2e8f0] hover:bg-white/15"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>시안 데이터 초기화</span>
              </button>
              <div className="text-center text-[11px] text-[#94a3b8]">
                본트리업 운영팀 · v1.0
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        {/* Mobile Top Navy Header (< lg) */}
        <header className="sticky top-0 z-30 flex h-[54px] shrink-0 items-center justify-between bg-[#0d1c3d] px-4 text-white lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="-ml-1.5 rounded-lg p-1.5 text-[#e2e8f0] hover:bg-white/10"
              aria-label="메뉴 열기"
            >
              <Menu className="h-5 w-5" />
            </button>
            <OrchidBrandIcon size={24} />
            <span className="text-[15.5px] font-bold tracking-[-0.02em]">
              포켓난 관리자
            </span>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-[13px] font-medium text-[#e2e8f0] hover:bg-white/10"
          >
            <User className="h-4 w-4" />
            <span>운영자</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-80" />
          </button>
        </header>

        {/* Desktop Top White Utility Bar (lg+) */}
        <header className="hidden h-[56px] shrink-0 items-center justify-between border-b border-[#e5ebf2] bg-white px-7 lg:flex">
          <span className="text-[14px] font-medium text-[#334155]">운영관리</span>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[14px] font-medium text-[#1e293b] transition-colors hover:bg-[#f1f5f9]"
          >
            <User className="h-[17px] w-[17px] text-[#475569]" strokeWidth={1.8} />
            <span>운영자</span>
            <ChevronDown className="h-4 w-4 text-[#64748b]" />
          </button>
        </header>

        {/* Shared Operator Dropdown Popover */}
        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setMenuOpen(false)}
            />
            <div className="fixed top-[52px] right-4 z-40 w-48 overflow-hidden rounded-lg border border-[#e2e8f0] bg-white py-1 shadow-lg lg:top-[54px] lg:right-7">
              <div className="border-b border-[#f1f5f9] px-3.5 py-2.5">
                <div className="text-[13px] font-semibold text-[#0f1d3d]">
                  본트리업 운영팀
                </div>
                <div className="text-[11px] text-[#64748b]">
                  admin@pocketnan.kr
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-[13px] text-[#334155] hover:bg-[#f8fafc]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#64748b]" />
                <span>시안 데이터 초기화</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  showToast('시안 모드에서는 로그아웃이 비활성화되어 있습니다.');
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-[13px] text-[#64748b] hover:bg-[#f8fafc]"
              >
                <span>로그아웃</span>
              </button>
            </div>
          </>
        )}

        {/* Main Scrollable Content */}
        <main className="flex-1 overflow-y-auto px-4 pt-4 pb-24 sm:px-6 sm:pt-5 lg:px-7 lg:py-6">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (< lg) */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-30 flex h-[64px] items-center justify-around border-t border-[#e3e9f0] bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
        aria-label="하단 메뉴"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-lg py-1.5 transition-colors ${
                isActive ? 'text-[#1e7a68]' : 'text-[#64748b]'
              }`}
            >
              <div
                className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
                  isActive ? 'bg-[#e3f8ee]' : ''
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.2 : 1.8} />
              </div>
              <span
                className={`text-[10.5px] leading-none whitespace-nowrap ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <Toast />
    </div>
  );
}
