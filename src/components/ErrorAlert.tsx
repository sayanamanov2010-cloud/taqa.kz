import type { ErrorInfo } from '@/lib/errors';

export function ErrorAlert({ error, className = '' }: { error: ErrorInfo; className?: string }) {
  return (
    <div
      role="alert"
      className={`rounded-xl bg-red-50 px-4 py-3 text-left text-sm text-red-600 dark:bg-red-950/40 dark:text-red-400 ${className}`}
    >
      <p className="break-words font-medium">{error.message}</p>
      {error.details.length > 0 && (
        <ul className="mt-1.5 space-y-0.5 break-all font-mono text-xs opacity-80">
          {error.details.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
