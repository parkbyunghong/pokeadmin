type BadgeVariant = 'green' | 'amber' | 'blue' | 'slate' | 'red' | 'teal' | 'purple';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  green: 'bg-[#dcf5e6] text-[#177245]',
  amber: 'bg-[#fef1d0] text-[#b4690e]',
  blue: 'bg-[#dceeff] text-[#1d5bbf]',
  teal: 'bg-[#d9f3ef] text-[#166e5e]',
  purple: 'bg-[#efe4ff] text-[#6d28d9]',
  slate: 'bg-[#edf1f7] text-[#526075]',
  red: 'bg-[#fee2e2] text-[#b91c1c]',
};

export function StatusBadge({
  label,
  variant,
}: {
  label: string;
  variant?: BadgeVariant;
}) {
  const resolvedVariant: BadgeVariant = variant ?? inferVariant(label);
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-[12px] font-semibold leading-none whitespace-nowrap ${VARIANT_CLASSES[resolvedVariant]}`}
    >
      {label}
    </span>
  );
}

function inferVariant(label: string): BadgeVariant {
  switch (label) {
    case '일반':
    case '이용중':
    case '진행 중':
    case '구매확정':
    case '지급 완료':
    case '최고가':
    case '노출중':
    case '풍란자랑':
      return 'green';
    case '개인사업자':
    case '시작 예정':
    case '배송중':
    case '배송완료':
    case '자유질문':
      return 'blue';
    case '법인':
    case '낙찰':
    case '이벤트':
      return 'purple';
    case '유찰':
    case '미낙찰':
    case '입금대기':
    case '숨김':
      return 'slate';
    case '대기중':
    case '입금 확인 중':
    case '정산 대기':
      return 'amber';
    case '개인':
    case '상품 준비중':
    case '정산 확정':
      return 'teal';
    case '이용 정지':
    case '상위입찰 밀림':
    case '신고됨':
      return 'red';
    default:
      return 'slate';
  }
}
