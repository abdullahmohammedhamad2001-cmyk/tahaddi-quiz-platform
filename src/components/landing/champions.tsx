// Landing page: the leading sections across schools, in gold frames.
import { ShieldPreview } from "@/components/shield-preview";
import { StudentAvatar } from "@/components/student-avatar";
import type { PublicChampion } from "@/lib/public-board";

const MEDALS = ["🥇", "🥈", "🥉"];

export function Champions({ list }: { list: PublicChampion[] }) {
  return (
    <section id="champions" className="relative scroll-mt-20 overflow-hidden py-20">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgb(245_183_0/.14),transparent_60%)]" />
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-center font-display text-4xl gold-text md:text-5xl">لوحة الصدارة</h2>
        <p className="mt-3 text-center text-white/65">الشعب المتصدّرة في صفوفها، وأسماء أبطالها.</p>
        {list.length === 0 ? (
          <p className="glass mx-auto mt-10 max-w-xl p-8 text-center text-white/70">تظهر هنا الشعب المتصدّرة بعد أول مسابقة تنتهي.</p>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c, i) => (
              <article key={c.key} className={`champion-frame rise ${i === 0 ? "champion-first" : ""}`} style={{ animationDelay: `${i * 140}ms` }}>
                <div className="champion-inner flex h-full flex-col items-center gap-3 p-6 text-center">
                  <span className="absolute start-4 top-3 text-3xl">{MEDALS[i] ?? <span className="font-display text-xl text-white/50">{i + 1}</span>}</span>
                  {i === 0 && <span className="crown-bounce absolute end-4 top-3 text-3xl">👑</span>}
                  <div className="champion-float w-24">
                    <ShieldPreview color={c.color} letter={c.letter} gradeName={c.gradeName} />
                  </div>
                  <div>
                    <p className="font-display text-2xl gold-text">{c.gradeName} · شعبة {c.letter}</p>
                    <p className="mt-1 font-bold">{c.schoolName}</p>
                    <p className="text-xs text-white/55">{c.place}</p>
                  </div>
                  <p className="flex items-baseline gap-2">
                    <span className="font-display text-4xl tabular-nums text-gold">{c.points}</span>
                    <span className="text-sm text-white/60">نقطة · {c.wins} فوز من {c.played}</span>
                  </p>
                  {c.participants.length > 0 && (
                    <ul className="mt-auto flex flex-wrap justify-center gap-2 border-t border-white/10 pt-3">
                      {c.participants.map((p, j) => (
                        <li key={j} className="flex items-center gap-1.5 rounded-full bg-white/5 py-0.5 pe-3 ps-0.5 text-xs">
                          <StudentAvatar gender={p.gender} className="h-7 w-7" />
                          {p.name}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
