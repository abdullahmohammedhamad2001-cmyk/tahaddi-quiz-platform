/** The school's principal with the teachers and instructors added under them. */
export function StaffCard({ principal, names }: { principal?: string | null; names: string[] }) {
  return (
    <div className="glass p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/20 text-2xl" aria-hidden>
          👨‍💼
        </span>
        <div>
          <p className="text-xs text-white/55">مدير المدرسة</p>
          <p className="text-lg font-bold text-gold">{principal || "—"}</p>
        </div>
      </div>
      <p className="mt-4 text-sm text-white/60">المعلمون والمدرسون ({names.length})</p>
      {names.length ? (
        <ul className="mt-2 flex flex-wrap gap-2">
          {names.map((n, i) => (
            <li key={i} className="rounded-full bg-white/10 px-3 py-1 text-sm">
              <bdi>{n}</bdi>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-white/45">ما انضاف أحد بعد.</p>
      )}
    </div>
  );
}
