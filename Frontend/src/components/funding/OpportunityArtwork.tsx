/** Original editorial illustrations for opportunities whose publisher has no usable image. */
const subjects = [
  { theme: "land", words: /agri|farm|food|rural|climate|energy|ecolog|conservation|environment|resilience|biodiversity|nature/i },
  { theme: "book", words: /research|reporting|journalis|media|scholar|study|education|fellow|literacy|school/i },
  { theme: "arts", words: /creativ|culture|cultural|artist|cinema|film|design|music/i },
  { theme: "community", words: /health|communit|human|youth|women|girls|care|hiv|nonprofit|peace|ngo|rights/i },
];
const palettes = [
  ["#d8e8df", "#315d54", "#8ab4a3", "#f7a968"],
  ["#deeaf1", "#2a4765", "#92b2c5", "#eb9869"],
  ["#f7e7cd", "#6b4438", "#c79268", "#ed905b"],
  ["#e8e3ee", "#4a405f", "#aa9dbf", "#f0ae79"],
] as const;

export function OpportunityArtwork({ title, keywords, identity, className }: {
  title: string; keywords: string; identity: string; className: string;
}) {
  let seed = 0;
  for (const character of identity) seed = (Math.imul(seed, 31) + character.charCodeAt(0)) >>> 0;
  const [sky, ink, mid, light] = palettes[seed % palettes.length];
  const theme = (subjects.find(subject => subject.words.test(title)) ?? subjects.find(subject => subject.words.test(keywords)))?.theme;
  const sun = 18 + (seed >>> 4) % 92;
  const ridge = 22 + (seed >>> 8) % 24;
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 128 104" preserveAspectRatio="xMidYMid slice" className={className}>
      <rect width="128" height="104" fill={sky} />
      <circle cx={sun} cy={17 + (seed >>> 12) % 12} r={10 + seed % 6} fill={light} />
      <path d={`M0 67 Q32 ${ridge} 65 57 T128 49 V104 H0Z`} fill={mid} opacity=".5" />
      {theme === "land" ? <>
        <path d="M0 83Q58 44 128 58V104H0Z" fill={ink} />
        <g fill="none" stroke={sky} strokeWidth="2" opacity=".75">
          <path d="M-10 105Q30 70 104 62M12 109Q57 70 120 63M43 109Q77 79 139 65M77 110Q105 83 136 78"/>
        </g>
        <path d="M29 68V40m0 14q-13-1-14-14 13 1 14 14m0-9q0-12 13-15-1 12-13 15" stroke={ink} strokeWidth="3" fill={mid} />
      </> : theme === "book" ? <>
        <path d="m12 64 38-12 62 10 4 20-51 14-50-12Z" fill={ink} />
        <path d="M17 44q22-7 47 8v33Q39 71 17 76Z" fill="#fff7e9" />
        <path d="M64 52q19-17 45-14v32q-23-1-45 15Z" fill={mid} />
        <path d="m24 53 29 8m-29 0 23 6m26-13 23-8m-23 15 17-6" fill="none" stroke={ink} strokeWidth="2" opacity=".65" />
      </> : theme === "arts" ? <>
        <path d="M0 87 46 58 82 77l46-18v45H0Z" fill={ink} />
        <g transform="rotate(-10 66 57)">
          <path d="M31 28h61v54H31z" fill="#fff7e9" /><path d="M36 34h50v37H36z" fill={mid}/>
          <circle cx="72" cy="44" r="7" fill={light} /><path d="m36 69 17-24 14 15 8-9 11 18Z" fill={ink}/>
        </g>
      </> : theme === "community" ? <>
        <path d="M0 89q54-31 128-14v29H0Z" fill={mid}/>
        <circle cx="46" cy="42" r="10" fill={ink}/><circle cx="82" cy="49" r="8" fill={ink}/>
        <path d="M22 86q2-31 24-31 19 0 24 32Z" fill={ink}/><path d="M64 91q2-29 18-29 19 0 24 29Z" fill={light}/>
        <path d="m48 68 15 11 12-6" stroke={sky} strokeWidth="4" fill="none" strokeLinecap="round"/>
      </> : <>
        <path d="m0 85 81-23 47 15v27H0Z" fill={mid}/>
        <path d="m23 73 26-9 20 9-26 10Z" fill={light}/><path d="m23 73 20 10v12l-20-10Z" fill={ink}/>
        <path d="m43 83 26-10v12l-26 10Z" fill={sky}/>
        <path d="m53 54 28-10 23 11-28 10Z" fill={light}/><path d="m53 54 23 11v21L53 75Z" fill={ink}/><path d="m76 65 28-10v21L76 86Z" fill={sky}/>
      </>}
    </svg>
  );
}
