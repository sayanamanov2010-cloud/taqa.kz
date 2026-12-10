export type ErrorInfo = { message: string; details: string[] };

/**
 * Turn any Supabase / PostgREST / Storage / network error into the exact
 * message plus every diagnostic field that is available (name, code, status,
 * details, hint). Nothing is replaced with a generic fallback text.
 */
export function describeError(err: unknown, context?: string): ErrorInfo {
  const details: string[] = [];
  if (context) details.push(`context: ${context}`);

  if (err && typeof err === 'object') {
    const e = err as Record<string, unknown>;
    const message =
      typeof e.message === 'string' && e.message
        ? e.message
        : typeof e.error_description === 'string' && e.error_description
          ? e.error_description
          : typeof e.error === 'string' && e.error
            ? e.error
            : JSON.stringify(err);
    if (typeof e.name === 'string' && e.name && e.name !== 'Error') details.push(`name: ${e.name}`);
    if (e.code !== undefined && e.code !== null && e.code !== '') details.push(`code: ${String(e.code)}`);
    const status = e.status ?? e.statusCode;
    if (status !== undefined && status !== null && status !== '') details.push(`status: ${String(status)}`);
    if (typeof e.details === 'string' && e.details) details.push(`details: ${e.details}`);
    if (typeof e.hint === 'string' && e.hint) details.push(`hint: ${e.hint}`);
    return { message, details };
  }
  return { message: String(err), details };
}

/** Wrap a plain validation message so it can share the same error UI. */
export function plainError(message: string): ErrorInfo {
  return { message, details: [] };
}
