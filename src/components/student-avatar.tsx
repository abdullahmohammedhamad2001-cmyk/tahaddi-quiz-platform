// A simple drawn avatar for a student: a boy, or a girl in a white school
// headscarf. No photos are used anywhere.
import type { Gender } from "@/lib/participants";

export function StudentAvatar({ gender, className = "h-12 w-12", title }: { gender: Gender; className?: string; title?: string }) {
  const skin = "#F2C79A";
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={title ?? (gender === "girl" ? "طالبة" : "طالب")}>
      <defs>
        <linearGradient id={`av-bg-${gender}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={gender === "girl" ? "#2a3570" : "#1b2552"} />
          <stop offset="1" stopColor="#0b1026" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill={`url(#av-bg-${gender})`} stroke="#F5B700" strokeWidth="2" />
      {gender === "girl" ? (
        <g>
          {/* uniform */}
          <path d="M12 60c2-11 10-16 20-16s18 5 20 16z" fill="#5b6bb5" />
          {/* headscarf */}
          <path d="M32 10c-11 0-17 8-17 18 0 7 3 13 7 17 3 2 6 3 10 3s7-1 10-3c4-4 7-10 7-17 0-10-6-18-17-18z" fill="#f4f1ea" />
          <path d="M22 44c3 4 6 6 10 6s7-2 10-6l3 6c-4 3-8 5-13 5s-9-2-13-5z" fill="#e6e1d6" />
          {/* face */}
          <ellipse cx="32" cy="30" rx="10" ry="12" fill={skin} />
          <circle cx="28" cy="29" r="1.6" fill="#2b2118" />
          <circle cx="36" cy="29" r="1.6" fill="#2b2118" />
          <path d="M28.5 35c2 2 5 2 7 0" stroke="#a5523a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <circle cx="25.5" cy="33" r="1.8" fill="#f19c8a" opacity=".55" />
          <circle cx="38.5" cy="33" r="1.8" fill="#f19c8a" opacity=".55" />
        </g>
      ) : (
        <g>
          {/* shirt */}
          <path d="M12 60c2-11 10-16 20-16s18 5 20 16z" fill="#f4f1ea" />
          <path d="M27 44l5 6 5-6" fill="#1e88e5" />
          <rect x="29" y="40" width="6" height="6" fill={skin} />
          {/* face */}
          <ellipse cx="32" cy="29" rx="11" ry="12.5" fill={skin} />
          <ellipse cx="20.5" cy="30" rx="2" ry="3" fill={skin} />
          <ellipse cx="43.5" cy="30" rx="2" ry="3" fill={skin} />
          {/* hair */}
          <path d="M20.5 27c-1-10 6-15 12-15 7 0 13 4 11.5 15-2-5-6-7-11-7-5 0-10 2-12.5 7z" fill="#2b2118" />
          <circle cx="27.5" cy="29" r="1.6" fill="#2b2118" />
          <circle cx="36.5" cy="29" r="1.6" fill="#2b2118" />
          <path d="M28.5 35c2 2 5 2 7 0" stroke="#a5523a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
