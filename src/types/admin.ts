export type NavSection =
  | 'members'
  | 'products'
  | 'auctions'
  | 'orders'
  | 'settlements'
  | 'community';

export type MemberChannel = '카카오' | '수동 등록';
export type MemberStatus = '일반' | '개인' | '개인사업자' | '법인';

export type BidAuctionStatus = '진행 중' | '낙찰' | '미낙찰';

export interface MemberBidHistory {
  id: string;
  auctionId?: string;
  lotNumber: string;
  productTitle: string;
  bidAmount: number;
  currentOrWinningPrice: number;
  bidDate: string; // YYYY-MM-DD (for date filter)
  bidAt: string; // e.g. '12.02 13:20'
  auctionStatus: BidAuctionStatus;
}

export interface MemberDocumentFile {
  name: string;
  url?: string;
}

export interface MemberSettlementProfile {
  businessName?: string;
  businessRegNumber?: string;
  representativeName?: string;
  bankbookCopy?: MemberDocumentFile | null;
  idOrBusinessCopy?: MemberDocumentFile | null;
  bankName?: string;
  accountNumber?: string;
}

export interface Member {
  id: string; // e.g. '100285'
  nickname: string;
  phone: string;
  channel: MemberChannel;
  joinedAt: string; // YYYY-MM-DD
  status: MemberStatus;
  depositorName: string;
  address: string;
  memo: string;
  settlementProfile?: MemberSettlementProfile;
  bidHistory: MemberBidHistory[];
}

export type ProductCategory = '복륜' | '명명품' | '호반' | '두엽';
export type ProductStatus =
  | '대기중'
  | '시작 예정'
  | '진행 중'
  | '낙찰';
export type ProductOwnershipType = '자체 보유' | '위탁 판매';

export interface Product {
  id: string; // e.g. 'PRD-2508'
  title: string;
  category: ProductCategory;
  ownershipType: ProductOwnershipType;
  consignor?: string;
  startPrice: number;
  bidIncrement: number;
  registeredAt: string;
  status: ProductStatus;
  image: string;
  images?: string[];
  potType: string;
  leafCount: string;
  description: string;
  internalMemo?: string;
}

export type AuctionType = '일반' | '이벤트';
export type AuctionStatus = '시작 예정' | '진행 중' | '낙찰' | '유찰';

export interface AuctionBidRecord {
  id: string;
  bidderNickname: string;
  amount: number;
  bidAt: string;
}

export interface AuctionCheerRecord {
  id: string;
  author: string;
  message: string;
  createdAt: string;
  hidden?: boolean;
}

export interface Auction {
  id: string;
  lotNumber: string; // e.g. '출품 103'
  productId: string;
  productTitle: string;
  image: string;
  type: AuctionType;
  startPrice: number;
  currentPrice: number;
  bidIncrement: number;
  bidCount: number;
  topBidder: string | null;
  startedAt: string; // YYYY-MM-DD (for date filter)
  startAt: string; // e.g. '2026.12.03 14:00'
  endAt: string; // e.g. '2026.12.03 15:00'
  durationMinutes?: number; // e.g. 60
  feeRate?: number; // e.g. 5 (%)
  remainingText: string;
  status: AuctionStatus;
  bids: AuctionBidRecord[];
  cheers: AuctionCheerRecord[];
}

export type OrderStatus =
  | '입금대기'
  | '입금 확인 중'
  | '상품 준비중'
  | '배송중'
  | '배송완료'
  | '구매확정';

export type CourierName = 'CJ대한통운' | '우체국택배' | '한진택배' | '로젠택배';

export interface OrderHistoryItem {
  id: string;
  at: string; // e.g. '01.29 10:15'
  action: string; // e.g. '낙찰 주문 생성'
  actor: string; // e.g. '시스템' | '구매자' | '운영자'
}

export interface Order {
  id: string; // e.g. 'ORD-250128-01'
  lotNumber: string;
  productTitle: string;
  image: string;
  memberId: string;
  buyerNickname: string;
  depositorName: string;
  phone: string;
  winningPrice: number;
  orderedAt: string; // YYYY-MM-DD
  status: OrderStatus;
  bankInfo: string;
  shippingAddress: string;
  courier?: CourierName;
  trackingNumber?: string;
  depositReportedAt?: string;
  depositConfirmedAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  autoConfirmAt?: string;
  confirmedAt?: string;
  confirmMethod?: string;
  consignor?: string;
  payoutDate?: string;
  memo?: string;
  history?: OrderHistoryItem[];
}

export type SettlementType = '일반 경매' | '이벤트 경매';
export type SettlementStatus = '정산 대기' | '정산 확정' | '지급 완료';

export interface Settlement {
  id: string; // e.g. 'STL-2501-06'
  orderId: string;
  lotNumber: string;
  productTitle: string;
  buyerNickname: string;
  type: SettlementType;
  winningPrice: number;
  feeRate: number; // e.g. 0.05
  feeAmount: number;
  payoutAmount: number;
  settledDate: string; // YYYY-MM-DD
  status: SettlementStatus;
  bankAccount: string;
  accountHolder: string;
}

export type CommunityCategory = '이벤트' | '풍란자랑' | '자유질문';
export type CommunityPostStatus = '노출중' | '숨김' | '신고됨';

export interface CommunityComment {
  id: string;
  author: string;
  isOperator?: boolean;
  content: string;
  createdAt: string; // e.g. '2025.01.28 14:26'
  hidden?: boolean;
}

export interface CommunityPost {
  id: string; // e.g. 'POST-107'
  category: CommunityCategory;
  title: string;
  author: string;
  isOperator?: boolean;
  createdAt: string; // YYYY-MM-DD (for date filter)
  createdAtLabel: string; // e.g. '2025.01.28 14:20'
  thumbnail?: string;
  content: string;
  likes: number;
  status: CommunityPostStatus;
  isPinned?: boolean;
  reportReason?: string;
  comments: CommunityComment[];
}
