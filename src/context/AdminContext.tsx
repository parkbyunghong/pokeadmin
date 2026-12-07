import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import {
  INITIAL_AUCTIONS,
  INITIAL_COMMUNITY_POSTS,
  INITIAL_MEMBERS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTLEMENTS,
  BANK_INFO_DEFAULT,
} from '@/data/mockData';
import type {
  Auction,
  AuctionStatus,
  CommunityCategory,
  CommunityPost,
  CommunityPostStatus,
  CourierName,
  Member,
  MemberChannel,
  MemberStatus,
  NavSection,
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  ProductOwnershipType,
  ProductStatus,
  Settlement,
  SettlementStatus,
} from '@/types/admin';
import { formatKRW, formatPhoneMask } from '@/utils/format';

interface CrossLinkFilter {
  section: NavSection;
  query?: string;
  selectedId?: string;
  openDetail?: boolean;
}

export interface MemberSubView {
  mode: 'detail' | 'bids';
  memberId: string;
}

interface AdminContextValue {
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  memberSubView: MemberSubView | null;
  setMemberSubView: (view: MemberSubView | null) => void;
  crossLink: CrossLinkFilter | null;
  navigateWithFocus: (
    section: NavSection,
    options?: { query?: string; selectedId?: string; openDetail?: boolean },
  ) => void;
  clearCrossLink: () => void;

  members: Member[];
  addMember: (payload: {
    nickname: string;
    phone: string;
    channel: MemberChannel;
    status: MemberStatus;
    depositorName: string;
    address: string;
    memo: string;
  }) => Member;
  updateMember: (id: string, patch: Partial<Omit<Member, 'id'>>) => void;
  deleteMembers: (ids: string[]) => void;

  products: Product[];
  addProduct: (payload: {
    title: string;
    category?: ProductCategory;
    ownershipType: ProductOwnershipType;
    consignor?: string;
    startPrice?: number;
    bidIncrement?: number;
    status?: ProductStatus;
    image: string;
    images?: string[];
    potType?: string;
    leafCount?: string;
    description: string;
    internalMemo?: string;
  }) => Product;
  updateProduct: (id: string, patch: Partial<Omit<Product, 'id'>>) => void;
  deleteProducts: (ids: string[]) => void;

  auctions: Auction[];
  addAuction: (payload: {
    productId: string;
    lotNumber: string;
    type: '일반' | '이벤트';
    startPrice: number;
    bidIncrement: number;
    status: AuctionStatus;
    startAt?: string;
    endAt?: string;
    remainingText: string;
  }) => Auction | null;
  updateAuction: (id: string, patch: Partial<Omit<Auction, 'id'>>) => void;
  toggleCheerHidden: (auctionId: string, cheerId: string) => void;

  orders: Order[];
  updateOrder: (id: string, patch: Partial<Omit<Order, 'id'>>) => void;
  advanceOrderPayment: (id: string) => void;
  shipOrder: (id: string, courier: CourierName, trackingNumber: string) => void;
  forceConfirmOrder: (id: string) => void;

  settlements: Settlement[];
  updateSettlementStatus: (id: string, status: SettlementStatus) => void;
  batchConfirmSettlements: () => number;

  communityPosts: CommunityPost[];
  addCommunityPost: (payload: {
    category: CommunityCategory;
    title: string;
    content: string;
    thumbnail?: string;
    isPinned?: boolean;
  }) => CommunityPost;
  updateCommunityPost: (
    id: string,
    patch: Partial<Omit<CommunityPost, 'id'>>,
    toastMessage?: string,
  ) => void;
  deleteCommunityPosts: (ids: string[]) => void;
  batchUpdateCommunityStatus: (
    ids: string[],
    status: CommunityPostStatus,
  ) => void;
  addCommunityOperatorComment: (postId: string, content: string) => void;
  toggleCommunityCommentHidden: (postId: string, commentId: string) => void;
  deleteCommunityComment: (postId: string, commentId: string) => void;

  toast: string | null;
  showToast: (message: string) => void;
  resetAllData: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

const VALID_SECTIONS: NavSection[] = [
  'members',
  'products',
  'auctions',
  'orders',
  'settlements',
  'community',
];

function parseRouteFromPath(pathname: string): {
  section: NavSection;
  memberSubView: MemberSubView | null;
} {
  const parts = pathname.split('/').filter(Boolean);
  const first = parts[0] as NavSection | undefined;

  if (first === 'members' && parts[1]) {
    const memberId = decodeURIComponent(parts[1]);
    if (parts[2] === 'bids') {
      return { section: 'members', memberSubView: { mode: 'bids', memberId } };
    }
    return { section: 'members', memberSubView: { mode: 'detail', memberId } };
  }

  if (first && VALID_SECTIONS.includes(first)) {
    return { section: first, memberSubView: null };
  }

  return { section: 'members', memberSubView: null };
}

function buildPath(
  section: NavSection,
  memberSubView: MemberSubView | null,
): string {
  if (section === 'members' && memberSubView) {
    const id = encodeURIComponent(memberSubView.memberId);
    return memberSubView.mode === 'bids'
      ? `/members/${id}/bids`
      : `/members/${id}`;
  }
  return `/${section}`;
}

function pushHistoryPath(path: string) {
  if (window.location.pathname !== path) {
    window.history.pushState(null, '', path);
  }
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const initialRoute = parseRouteFromPath(window.location.pathname);

  const [activeSection, setActiveSectionState] = useState<NavSection>(
    initialRoute.section,
  );
  const [memberSubView, setMemberSubViewState] = useState<MemberSubView | null>(
    initialRoute.memberSubView,
  );
  const [crossLink, setCrossLink] = useState<CrossLinkFilter | null>(null);

  useEffect(() => {
    const canonical = buildPath(initialRoute.section, initialRoute.memberSubView);
    if (window.location.pathname !== canonical) {
      window.history.replaceState(null, '', canonical);
    }

    const handlePopState = () => {
      const next = parseRouteFromPath(window.location.pathname);
      setActiveSectionState(next.section);
      setMemberSubViewState(next.memberSubView);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setActiveSection = useCallback((section: NavSection) => {
    setActiveSectionState(section);
    setMemberSubViewState(null);
    pushHistoryPath(buildPath(section, null));
  }, []);

  const setMemberSubView = useCallback((view: MemberSubView | null) => {
    setActiveSectionState('members');
    setMemberSubViewState(view);
    pushHistoryPath(buildPath('members', view));
  }, []);

  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [auctions, setAuctions] = useState<Auction[]>(INITIAL_AUCTIONS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [settlements, setSettlements] = useState<Settlement[]>(INITIAL_SETTLEMENTS);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>(
    INITIAL_COMMUNITY_POSTS,
  );

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  const navigateWithFocus = useCallback(
    (
      section: NavSection,
      options?: { query?: string; selectedId?: string; openDetail?: boolean },
    ) => {
      setActiveSectionState(section);
      setMemberSubViewState(null);
      setCrossLink({
        section,
        query: options?.query,
        selectedId: options?.selectedId,
        openDetail: options?.openDetail,
      });
      pushHistoryPath(buildPath(section, null));
    },
    [],
  );

  const clearCrossLink = useCallback(() => {
    setCrossLink(null);
  }, []);

  const addMember = useCallback(
    (payload: {
      nickname: string;
      phone: string;
      channel: MemberChannel;
      status: MemberStatus;
      depositorName: string;
      address: string;
      memo: string;
    }) => {
      const nextNum =
        Math.max(...members.map((m) => Number(m.id) || 100280), 100285) + 1;
      const newMember: Member = {
        id: String(nextNum),
        nickname: payload.nickname.trim(),
        phone: formatPhoneMask(payload.phone.trim()),
        channel: payload.channel,
        joinedAt: '2025-01-29',
        status: payload.status,
        depositorName: payload.depositorName.trim() || payload.nickname.trim(),
        address: payload.address.trim() || '미등록',
        memo: payload.memo.trim(),
        bidHistory: [],
      };
      setMembers((prev) => [newMember, ...prev]);
      showToast(`'${newMember.nickname}' 회원이 등록되었습니다.`);
      return newMember;
    },
    [members, showToast],
  );

  const updateMember = useCallback(
    (id: string, patch: Partial<Omit<Member, 'id'>>) => {
      setMembers((prev) =>
        prev.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      );
      showToast('회원 정보가 저장되었습니다.');
    },
    [showToast],
  );

  const deleteMembers = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      setMembers((prev) => prev.filter((m) => !idSet.has(m.id)));
      showToast(`선택한 회원 ${ids.length}명이 삭제되었습니다.`);
    },
    [showToast],
  );

  const addProduct = useCallback(
    (payload: {
      title: string;
      category?: ProductCategory;
      ownershipType: ProductOwnershipType;
      consignor?: string;
      startPrice?: number;
      bidIncrement?: number;
      status?: ProductStatus;
      image: string;
      images?: string[];
      potType?: string;
      leafCount?: string;
      description: string;
      internalMemo?: string;
    }) => {
      const nextIdx = products.length + 2501;
      const newProduct: Product = {
        id: `PRD-${nextIdx}`,
        title: payload.title.trim(),
        category: payload.category ?? '복륜',
        ownershipType: payload.ownershipType,
        consignor:
          payload.ownershipType === '위탁 판매'
            ? payload.consignor?.trim() || undefined
            : undefined,
        startPrice: payload.startPrice ?? 100000,
        bidIncrement: payload.bidIncrement ?? 10000,
        registeredAt: '2025-01-29',
        status: payload.status ?? '대기중',
        image: payload.image,
        images: payload.images,
        potType: payload.potType?.trim() || '토분',
        leafCount: payload.leafCount?.trim() || '3촉',
        description: payload.description.trim(),
        internalMemo: payload.internalMemo?.trim() || undefined,
      };
      setProducts((prev) => [newProduct, ...prev]);
      showToast(`'${newProduct.title}' 상품이 등록되었습니다.`);
      return newProduct;
    },
    [products.length, showToast],
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Omit<Product, 'id'>>) => {
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      );
      showToast('상품 정보가 수정되었습니다.');
    },
    [showToast],
  );

  const deleteProducts = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      setProducts((prev) => prev.filter((p) => !idSet.has(p.id)));
      showToast(`선택한 상품 ${ids.length}건이 삭제되었습니다.`);
    },
    [showToast],
  );

  const addAuction = useCallback(
    (payload: {
      productId: string;
      lotNumber: string;
      type: '일반' | '이벤트';
      startPrice: number;
      bidIncrement: number;
      status: AuctionStatus;
      startAt?: string;
      endAt?: string;
      remainingText: string;
    }) => {
      const product = products.find((p) => p.id === payload.productId);
      if (!product) return null;
      const newAuction: Auction = {
        id: `auc-${Date.now()}`,
        lotNumber: payload.lotNumber.trim(),
        productId: product.id,
        productTitle: product.title,
        image: product.image,
        type: payload.type,
        startPrice: payload.startPrice,
        currentPrice: payload.startPrice,
        bidIncrement: payload.bidIncrement,
        bidCount: 0,
        topBidder: null,
        startedAt: '2026-12-03',
        startAt: payload.startAt?.trim() || '2026.12.03 14:00',
        endAt: payload.endAt?.trim() || '2026.12.03 16:00',
        remainingText:
          payload.status === '진행 중' ? payload.remainingText : payload.status,
        status: payload.status,
        bids: [],
        cheers: [],
      };
      setAuctions((prev) => [newAuction, ...prev]);
      if (payload.status === '진행 중' || payload.status === '시작 예정') {
        const nextProductStatus: ProductStatus = payload.status;
        setProducts((prev) =>
          prev.map((p) =>
            p.id === product.id ? { ...p, status: nextProductStatus } : p,
          ),
        );
      }
      showToast(`${newAuction.lotNumber} (${newAuction.productTitle}) 경매가 등록되었습니다.`);
      return newAuction;
    },
    [products, showToast],
  );

  const updateAuction = useCallback(
    (id: string, patch: Partial<Omit<Auction, 'id'>>) => {
      setAuctions((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      );
      showToast('경매 정보가 업데이트되었습니다.');
    },
    [showToast],
  );

  const toggleCheerHidden = useCallback(
    (auctionId: string, cheerId: string) => {
      setAuctions((prev) =>
        prev.map((a) =>
          a.id === auctionId
            ? {
                ...a,
                cheers: a.cheers.map((c) =>
                  c.id === cheerId ? { ...c, hidden: !c.hidden } : c,
                ),
              }
            : a,
        ),
      );
      showToast('응원 메시지 노출 상태가 변경되었습니다.');
    },
    [showToast],
  );

  const updateOrder = useCallback(
    (id: string, patch: Partial<Omit<Order, 'id'>>) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, ...patch } : o)),
      );
      showToast('주문 정보가 저장되었습니다.');
    },
    [showToast],
  );

  const advanceOrderPayment = useCallback(
    (id: string) => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const nowLabel = `${pad(now.getMonth() + 1)}.${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== id) return o;
          const nextHistory = [
            {
              id: `oh-${Date.now()}`,
              at: nowLabel,
              action: `입금 확인 완료 (입금자: ${o.depositorName}, 금액: ${formatKRW(o.winningPrice)})`,
              actor: '운영자',
            },
            ...(o.history ?? []),
          ];
          return {
            ...o,
            status: '상품 준비중' as OrderStatus,
            depositConfirmedAt: nowLabel,
            history: nextHistory,
          };
        }),
      );
      setSettlements((prev) =>
        prev.map((s) =>
          s.orderId === id && s.status === '정산 대기'
            ? { ...s, status: '정산 확정' }
            : s,
        ),
      );
      showToast('입금 확인이 완료되어 상품 준비중으로 변경되었습니다.');
    },
    [showToast],
  );

  const shipOrder = useCallback(
    (id: string, courier: CourierName, trackingNumber: string) => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const nowLabel = `${pad(now.getMonth() + 1)}.${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
      const trimmedTracking = trackingNumber.trim();

      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== id) return o;
          const nextHistory = [
            {
              id: `oh-${Date.now()}`,
              at: nowLabel,
              action: `상품 출고 (택배사: ${courier}, 송장번호: ${trimmedTracking})`,
              actor: '운영자',
            },
            ...(o.history ?? []),
          ];
          return {
            ...o,
            courier,
            trackingNumber: trimmedTracking,
            shippedAt: nowLabel,
            status: '배송중' as OrderStatus,
            bankInfo: o.bankInfo || BANK_INFO_DEFAULT,
            history: nextHistory,
          };
        }),
      );
      showToast(`${courier} 송장(${trimmedTracking}) 출고 등록이 완료되었습니다.`);
    },
    [showToast],
  );

  const forceConfirmOrder = useCallback(
    (id: string) => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const nowLabel = `${pad(now.getMonth() + 1)}.${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== id) return o;
          const nextHistory = [
            {
              id: `oh-${Date.now()}`,
              at: nowLabel,
              action: '구매확정 처리 (관리자 강제 확정)',
              actor: '운영자',
            },
            ...(o.history ?? []),
          ];
          return {
            ...o,
            status: '구매확정' as OrderStatus,
            confirmedAt: nowLabel,
            confirmMethod: '관리자 강제 확정',
            history: nextHistory,
          };
        }),
      );
      showToast('관리자 권한으로 강제 구매확정 처리되었습니다.');
    },
    [showToast],
  );

  const updateSettlementStatus = useCallback(
    (id: string, status: SettlementStatus) => {
      setSettlements((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status } : s)),
      );
      showToast(`정산 상태가 '${status}'(으)로 변경되었습니다.`);
    },
    [showToast],
  );

  const batchConfirmSettlements = useCallback(() => {
    let count = 0;
    setSettlements((prev) =>
      prev.map((s) => {
        if (s.status === '정산 대기') {
          count += 1;
          return { ...s, status: '정산 확정' as SettlementStatus };
        }
        return s;
      }),
    );
    if (count > 0) {
      showToast(`대기 중이던 정산 ${count}건이 일괄 확정되었습니다.`);
    } else {
      showToast('일괄 확정할 정산 대기 건이 없습니다.');
    }
    return count;
  }, [showToast]);

  const addCommunityPost = useCallback(
    (payload: {
      category: CommunityCategory;
      title: string;
      content: string;
      thumbnail?: string;
      isPinned?: boolean;
    }) => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const nextNum =
        Math.max(
          ...communityPosts.map((p) => Number(p.id.replace('POST-', '')) || 100),
          107,
        ) + 1;
      const newPost: CommunityPost = {
        id: `POST-${nextNum}`,
        category: payload.category,
        title: payload.title.trim(),
        author: '운영자',
        isOperator: true,
        createdAt: '2025-01-29',
        createdAtLabel: `2025.01.29 ${pad(now.getHours())}:${pad(now.getMinutes())}`,
        thumbnail: payload.thumbnail,
        content: payload.content.trim(),
        likes: 0,
        status: '노출중',
        isPinned: Boolean(payload.isPinned),
        comments: [],
      };
      setCommunityPosts((prev) => [newPost, ...prev]);
      showToast(`'${newPost.title}' 게시글이 등록되었습니다.`);
      return newPost;
    },
    [communityPosts, showToast],
  );

  const updateCommunityPost = useCallback(
    (
      id: string,
      patch: Partial<Omit<CommunityPost, 'id'>>,
      toastMessage?: string,
    ) => {
      setCommunityPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      );
      showToast(toastMessage ?? '게시글 상태가 업데이트되었습니다.');
    },
    [showToast],
  );

  const deleteCommunityPosts = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      setCommunityPosts((prev) => prev.filter((p) => !idSet.has(p.id)));
      showToast(`선택한 게시글 ${ids.length}건이 삭제되었습니다.`);
    },
    [showToast],
  );

  const batchUpdateCommunityStatus = useCallback(
    (ids: string[], status: CommunityPostStatus) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      setCommunityPosts((prev) =>
        prev.map((p) =>
          idSet.has(p.id)
            ? {
                ...p,
                status,
                reportReason: status === '노출중' ? undefined : p.reportReason,
              }
            : p,
        ),
      );
      showToast(
        `선택한 게시글 ${ids.length}건이 '${status}' 상태로 변경되었습니다.`,
      );
    },
    [showToast],
  );

  const addCommunityOperatorComment = useCallback(
    (postId: string, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const createdAt = `2025.01.29 ${pad(now.getHours())}:${pad(now.getMinutes())}`;
      setCommunityPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    id: `ccm-${Date.now()}`,
                    author: '운영자',
                    isOperator: true,
                    content: trimmed,
                    createdAt,
                  },
                ],
              }
            : p,
        ),
      );
      showToast('운영자 댓글이 등록되었습니다.');
    },
    [showToast],
  );

  const toggleCommunityCommentHidden = useCallback(
    (postId: string, commentId: string) => {
      setCommunityPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: p.comments.map((c) =>
                  c.id === commentId ? { ...c, hidden: !c.hidden } : c,
                ),
              }
            : p,
        ),
      );
      showToast('댓글 노출 상태가 변경되었습니다.');
    },
    [showToast],
  );

  const deleteCommunityComment = useCallback(
    (postId: string, commentId: string) => {
      setCommunityPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: p.comments.filter((c) => c.id !== commentId),
              }
            : p,
        ),
      );
      showToast('댓글이 삭제되었습니다.');
    },
    [showToast],
  );

  const resetAllData = useCallback(() => {
    setMembers(INITIAL_MEMBERS);
    setProducts(INITIAL_PRODUCTS);
    setAuctions(INITIAL_AUCTIONS);
    setOrders(INITIAL_ORDERS);
    setSettlements(INITIAL_SETTLEMENTS);
    setCommunityPosts(INITIAL_COMMUNITY_POSTS);
    showToast('시안 데이터가 초기 상태로 복원되었습니다.');
  }, [showToast]);

  return (
    <AdminContext.Provider
      value={{
        activeSection,
        setActiveSection,
        memberSubView,
        setMemberSubView,
        crossLink,
        navigateWithFocus,
        clearCrossLink,
        members,
        addMember,
        updateMember,
        deleteMembers,
        products,
        addProduct,
        updateProduct,
        deleteProducts,
        auctions,
        addAuction,
        updateAuction,
        toggleCheerHidden,
        orders,
        updateOrder,
        advanceOrderPayment,
        shipOrder,
        forceConfirmOrder,
        settlements,
        updateSettlementStatus,
        batchConfirmSettlements,
        communityPosts,
        addCommunityPost,
        updateCommunityPost,
        deleteCommunityPosts,
        batchUpdateCommunityStatus,
        addCommunityOperatorComment,
        toggleCommunityCommentHidden,
        deleteCommunityComment,
        toast,
        showToast,
        resetAllData,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
