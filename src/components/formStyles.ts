export const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500';

export function inputClassFor(hasError: boolean): string {
  return hasError
    ? `${inputClass} border-red-300 focus:border-red-500 focus:ring-red-500`
    : inputClass;
}
