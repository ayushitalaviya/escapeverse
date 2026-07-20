"use client";

// Full-scene illustrated backdrops per room — no image-generation tool
// available and no licensable stock/CC0 asset cleanly matched every theme
// (checked both Unsplash and Kenney/OpenGameArt), so these are hand-drawn,
// layered SVG scenes instead: a sky gradient, a glowing focal light source,
// and a detailed ground silhouette with its own lit windows/props. Fixed
// star/bat/rain positions (not Math.random) so server and client render the
// same markup on first paint.

function Glow({ cx, cy, r, color }: { cx: number; cy: number; r: number; color: string }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={r * 1.9} fill={color} opacity={0.05} />
      <circle cx={cx} cy={cy} r={r * 1.35} fill={color} opacity={0.12} />
      <circle cx={cx} cy={cy} r={r} fill={color} opacity={0.9} />
    </>
  );
}

const SKY: Record<number, [string, string]> = {
  1: ["#2a1b3d", "#0a0a0a"],
  2: ["#0a2e30", "#0a0a0a"],
  3: ["#150f3d", "#0a0a0a"],
  4: ["#0f2a12", "#0a0a0a"],
  5: ["#05262b", "#0a0a0a"],
  6: ["#2a1d08", "#0a0a0a"],
  7: ["#3a1450", "#0a0a0a"],
};

const STARS = [
  [30, 40], [70, 90], [140, 30], [200, 70], [260, 20], [320, 60], [380, 100], [430, 40],
  [90, 150], [180, 130], [250, 160], [350, 140], [410, 180], [50, 190], [300, 190],
];

const GROUND_PATHS: Record<number, string[]> = {
  1: [
    "M0,300 L0,180 L60,180 L60,140 L110,140 L110,100 L150,60 L190,100 L190,140 L260,140 L260,110 L300,110 L300,140 L420,140 L420,190 L480,190 L480,300 Z",
  ],
  2: [
    "M0,300 L0,230 L40,230 L60,150 L64,150 L64,60 L70,60 L70,150 L74,150 L74,230 L180,230 L180,90 L186,90 L186,230 L260,230 L280,150 L286,150 L286,230 L440,230 L470,180 L480,180 L480,300 Z",
  ],
  3: [
    "M0,300 L0,260 L120,260 L120,230 Q240,180 360,230 L360,260 L480,260 L480,300 Z",
    "M150,230 Q240,150 330,230 L330,240 Q240,190 150,240 Z",
  ],
  4: [
    "M0,300 L0,220 Q40,170 80,220 Q120,160 160,220 Q200,150 240,220 Q280,160 320,220 Q360,170 400,220 Q440,180 480,220 L480,300 Z",
  ],
  5: [
    "M0,300 L0,200 L40,200 L40,150 L70,150 L70,190 L100,190 L100,120 L130,120 L130,190 L170,190 L170,160 L210,160 L210,220 L250,220 L250,100 L290,100 L290,220 L330,220 L330,170 L370,170 L370,210 L410,210 L410,140 L450,140 L450,220 L480,220 L480,300 Z",
  ],
  6: [
    "M0,300 L0,230 L60,230 L60,200 L120,230 L180,230 L180,190 L240,220 L300,220 L300,180 L360,210 L420,210 L420,230 L480,230 L480,300 Z",
  ],
  7: ["M0,300 L0,270 L480,270 L480,300 Z"],
};

export function SceneSilhouette({ sceneId }: { sceneId: number }) {
  const sky = SKY[sceneId];
  const groundPaths = GROUND_PATHS[sceneId];
  if (!sky || !groundPaths) return null;
  const [skyTop, skyBottom] = sky;
  const gradId = `sky-${sceneId}`;

  return (
    <svg
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-20 h-full w-full opacity-90"
      viewBox="0 0 480 600"
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBottom} />
        </linearGradient>
      </defs>
      <rect width="480" height="600" fill={`url(#${gradId})`} />

      {sceneId === 1 && (
        <>
          <Glow cx={380} cy={120} r={34} color="#d8dde8" />
          {[[100, 90], [340, 70], [420, 160]].map(([x, y], i) => (
            <path key={i} d={`M${x},${y} q10,-10 20,0 q10,-8 20,2 q-10,6 -20,4 q-10,4 -20,-6 Z`} fill="#0b0712" opacity={0.7} />
          ))}
        </>
      )}

      {sceneId === 2 && (
        <>
          <Glow cx={110} cy={90} r={26} color="#e2e8f0" />
          <ellipse cx={70} cy={110} rx={40} ry={10} fill="#ffffff" opacity={0.08} />
          <ellipse cx={150} cy={95} rx={30} ry={8} fill="#ffffff" opacity={0.06} />
        </>
      )}

      {sceneId === 3 && (
        <>
          {STARS.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={1.4} fill="#e2e8f0" opacity={0.7} />
          ))}
          <Glow cx={410} cy={110} r={38} color="#7dd3fc" />
        </>
      )}

      {sceneId === 4 && <Glow cx={240} cy={276} r={46} color="#fbbf7d" />}

      {sceneId === 5 && (
        <>
          <Glow cx={90} cy={100} r={30} color="#5eead4" />
          <rect x={250} y={70} width={10} height={22} fill="#f472b6" opacity={0.5} />
          <rect x={370} y={90} width={8} height={18} fill="#5eead4" opacity={0.5} />
        </>
      )}

      {sceneId === 6 && (
        <>
          <Glow cx={64} cy={175} r={16} color="#fcd34d" />
          {[[40, 20, 250, 340], [120, 60, 300, 380], [200, 10, 260, 330], [300, 80, 400, 360], [360, 30, 450, 300]].map(
            ([x1, y1, x2, y2], i) => (
              <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#93c5fd" strokeWidth={1} opacity={0.12} />
            ),
          )}
        </>
      )}

      {sceneId === 7 && (
        <>
          <Glow cx={240} cy={230} r={22} color="#e9d5ff" />
          <circle cx={240} cy={230} r={60} fill="none" stroke="#c084fc" strokeOpacity={0.35} strokeWidth={3} />
          <circle cx={240} cy={230} r={90} fill="none" stroke="#a855f7" strokeOpacity={0.22} strokeWidth={3} />
          <circle cx={240} cy={230} r={120} fill="none" stroke="#7c3aed" strokeOpacity={0.12} strokeWidth={3} />
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x = 240 + Math.cos(rad) * 90;
            const y = 230 + Math.sin(rad) * 90;
            return <circle key={deg} cx={x} cy={y} r={2.5} fill="#e9d5ff" opacity={0.6} />;
          })}
        </>
      )}

      <g transform="translate(0,300)">
        {groundPaths.map((d, i) => (
          <path key={i} d={d} fill={GROUND_FILL[sceneId]} />
        ))}

        {sceneId === 1 && (
          <>
            <rect x={130} y={80} width={16} height={20} fill="#f4c869" opacity={0.75} />
            <rect x={330} y={150} width={16} height={22} fill="#f4c869" opacity={0.7} />
            <rect x={150} y={20} width={14} height={18} fill="#f4c869" opacity={0.8} />
          </>
        )}

        {sceneId === 2 && (
          <>
            <path d="M70,60 L70,20 L90,35 Z" fill="#e2e8f0" opacity={0.85} />
            <path d="M0,255 Q40,248 80,255 T160,255 T240,255 T320,255 T400,255 T480,255" stroke="#0e4a4f" strokeWidth={2} fill="none" opacity={0.5} />
            <path d="M0,270 Q40,264 80,270 T160,270 T240,270 T320,270 T400,270 T480,270" stroke="#0e4a4f" strokeWidth={2} fill="none" opacity={0.35} />
          </>
        )}

        {sceneId === 3 && (
          <>
            <circle cx={190} cy={218} r={3} fill="#9ae6ff" opacity={0.8} />
            <circle cx={240} cy={205} r={3} fill="#9ae6ff" opacity={0.8} />
            <circle cx={290} cy={218} r={3} fill="#9ae6ff" opacity={0.8} />
            <rect x={100} y={225} width={30} height={6} fill="#4b5563" opacity={0.6} />
            <rect x={350} y={225} width={30} height={6} fill="#4b5563" opacity={0.6} />
          </>
        )}

        {sceneId === 4 && (
          <>
            <path d="M240,-40 L225,-10 L255,-10 Z M232,-10 L225,10 L248,10 Z" fill="#1a3a1c" opacity={0.85} />
            {[100, 200, 300, 380].map((x, i) => (
              <path key={i} d={`M${x},0 q4,20 -2,40 q4,18 2,36`} stroke="#0d1f0e" strokeWidth={2} fill="none" opacity={0.5} />
            ))}
          </>
        )}

        {sceneId === 5 && (
          <>
            {[[45, 160, 8, 10], [75, 165, 6, 8], [135, 140, 7, 9], [255, 120, 8, 10], [295, 140, 6, 8], [415, 160, 7, 9]].map(
              ([x, y, w, h], i) => (
                <rect key={i} x={x} y={y} width={w} height={h} fill="#5eead4" opacity={0.55} />
              ),
            )}
          </>
        )}

        {sceneId === 6 && (
          <>
            <rect x={62} y={140} width={4} height={35} fill="#2b2210" />
            <path d="M0,0 L480,-30" stroke="#93c5fd" strokeWidth={1} opacity={0.08} />
          </>
        )}

        {sceneId === 7 && (
          <path d="M0,10 L100,-4 L220,8 L340,-6 L480,6" stroke="#4c1d75" strokeWidth={2} fill="none" opacity={0.4} />
        )}
      </g>
    </svg>
  );
}

const GROUND_FILL: Record<number, string> = {
  1: "#1b1030",
  2: "#062a2e",
  3: "#0e1030",
  4: "#08210f",
  5: "#031012",
  6: "#1c1305",
  7: "#1a0f2e",
};
