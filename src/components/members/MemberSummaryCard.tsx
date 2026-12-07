import type { Member } from '@/types/admin';
import { StatusBadge } from '@/components/ui/Badge';

export function MemberSummaryCard({ member }: { member: Member }) {
  const formattedJoinDate = member.joinedAt.replace(/-/g, '.');

  return (
    <section className="rounded-xl border border-[#dce3ec] bg-white px-5 py-4 sm:px-6 sm:py-5">
      <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 lg:grid-cols-[0.9fr_0.95fr_1.45fr_0.9fr_1.1fr_0.95fr] lg:gap-x-0 lg:gap-y-0">
        <div className="lg:border-r lg:border-[#e5ebf2] lg:pr-4">
          <div className="text-[12.5px] font-medium text-[#64748b]">
            회원번호
          </div>
          <div className="mt-1.5 text-[16px] font-bold whitespace-nowrap text-[#0d1c3d] tabular-nums">
            {member.id}
          </div>
        </div>

        <div className="lg:border-r lg:border-[#e5ebf2] lg:px-4">
          <div className="text-[12.5px] font-medium text-[#64748b]">닉네임</div>
          <div className="mt-1.5 truncate text-[16px] font-bold text-[#0d1c3d]">
            {member.nickname}
          </div>
        </div>

        <div className="lg:border-r lg:border-[#e5ebf2] lg:px-4">
          <div className="text-[12.5px] font-medium text-[#64748b]">연락처</div>
          <div className="mt-1.5 text-[16px] font-bold whitespace-nowrap text-[#0d1c3d] tabular-nums">
            {member.phone}
          </div>
        </div>

        <div className="lg:border-r lg:border-[#e5ebf2] lg:px-4">
          <div className="text-[12.5px] font-medium text-[#64748b]">
            가입 경로
          </div>
          <div className="mt-1.5 text-[16px] font-bold whitespace-nowrap text-[#0d1c3d]">
            {member.channel}
          </div>
        </div>

        <div className="lg:border-r lg:border-[#e5ebf2] lg:px-4">
          <div className="text-[12.5px] font-medium text-[#64748b]">가입일</div>
          <div className="mt-1.5 text-[16px] font-bold whitespace-nowrap text-[#0d1c3d] tabular-nums">
            {formattedJoinDate}
          </div>
        </div>

        <div className="lg:pl-4">
          <div className="text-[12.5px] font-medium text-[#64748b]">
            회원 상태
          </div>
          <div className="mt-1.5">
            <StatusBadge label={member.status} />
          </div>
        </div>
      </div>
    </section>
  );
}
