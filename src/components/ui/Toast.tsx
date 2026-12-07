import { CheckCircle2 } from 'lucide-react';
import { useAdmin } from '@/context/AdminContext';

export function Toast() {
  const { toast } = useAdmin();
  if (!toast) return null;

  return (
    <div className="pointer-events-none fixed right-4 bottom-20 left-4 z-50 flex items-center justify-center gap-2.5 rounded-lg bg-[#0f1d3d] px-4 py-3 text-[13px] font-medium text-white shadow-xl sm:right-6 sm:left-auto lg:bottom-6">
      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4ade80]" />
      <span>{toast}</span>
    </div>
  );
}
