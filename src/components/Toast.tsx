import { CheckCircle2 } from 'lucide-react';

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-8 left-1/2 z-50 -translate-x-1/2 animate-toast-in rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white shadow-xl dark:bg-white dark:text-neutral-900">
      <span className="flex items-center gap-2">
        <CheckCircle2 size={16} className="text-brand-400 dark:text-brand-500" />
        {message}
      </span>
    </div>
  );
}
