/** A directory storefront on a street map, drawn in Cresciva's illustration style. */
export function WorkspaceIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 178" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <g stroke="hsl(var(--mk-ink-muted))" opacity=".28">
        <path d="m9 118 84 43 184-89 M21 95l135 68 132-64 M69 69l168 85 M116 49l163 83 M27 146 176 73 M93 173l201-99" />
        <path d="m14 76 21-10 25 12-21 10zm206-30 26-13 23 11-26 13zM207 153l23-11 21 10-23 11z" />
      </g>
      <path d="m52 131 104 45 102-50-104-46z" fill="hsl(var(--mk-canvas))" opacity=".6" />
      <g stroke="hsl(var(--mk-canvas))" strokeWidth="2">
        <path d="m66 114 89 39 80-40v9l-80 40-89-39z" fill="hsl(var(--mk-ink-muted))" />
        <path d="m66 114 81-40 88 39-80 40z" fill="hsl(var(--surface-muted))" />
        <path d="m83 64 70 31v48l-70-31z" fill="#fff4e9" />
        <path d="m153 95 63-31v48l-63 31z" fill="#e3d1bc" />
        <path d="m78 59 67-33 76 33-68 34z" fill="#fff4e9" />
        <path d="m78 59 75 34v7L78 66z" fill="#f4d7b4" />
        <path d="m153 93 68-34v7l-68 34z" fill="#dfb68c" />
        <path d="m87 66 59 26-6 13-61-27z" fill="hsl(var(--primary))" />
        <path d="m98 71 9 4-7 13-10-4zm21 9 9 4-7 14-10-5z" fill="#fff4e9" stroke="none" />
        <path d="m79 78 61 27v6L79 84z" fill="hsl(var(--primary))" />
        <path d="m88 89 24 11v18l-24-11z" fill="hsl(var(--navy-light))" />
        <path d="m121 104 18 8v24l-18-8z" fill="hsl(var(--mk-raised))" />
        <path d="m163 101 16-8v15l-16 8zm23-11 16-8v15l-16 8z" fill="hsl(var(--navy-light))" />
      </g>
      <g stroke="hsl(var(--mk-ink-muted))" strokeWidth="1.5">
        <path d="m92 102 9-5m-4 9 9-5m60 6 8-4m16-7 7-4" />
        <path d="m129 121 3 1" stroke="hsl(var(--primary))" />
      </g>
      <ellipse cx="199" cy="47" rx="12" ry="4" stroke="hsl(var(--primary))" opacity=".65" />
      <path d="M199 43s-13-13-13-23a13 13 0 0 1 26 0c0 10-13 23-13 23Z" fill="hsl(var(--primary))" stroke="hsl(var(--mk-canvas))" strokeWidth="2" />
      <circle cx="199" cy="20" r="4.5" fill="hsl(var(--navy))" />
    </svg>
  );
}
