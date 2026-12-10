export interface ResolvedVideoSource {
  kind: 'html5' | 'iframe' | 'none';
  src: string;
}

export function resolveVideoSource(rawUrl: string | undefined): ResolvedVideoSource {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('[')) {
    return { kind: 'none', src: '' };
  }

  // YouTube (watch, shorts, youtu.be, embed)
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
  );
  if (ytMatch?.[1]) {
    return {
      kind: 'iframe',
      src: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?rel=0`,
    };
  }

  // Vimeo
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d{5,})/i);
  if (vimeoMatch?.[1]) {
    return {
      kind: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/') ||
    /^https?:\/\//i.test(trimmed) ||
    /^data:video\/(mp4|webm|ogg|quicktime);base64,/i.test(trimmed)
  ) {
    return { kind: 'html5', src: trimmed };
  }

  return { kind: 'none', src: '' };
}

export function cleanBracketValue(val: string | undefined, fallback = ''): string {
  const trimmed = (val ?? '').trim();
  if (!trimmed) return fallback;
  if (/^\[.+\]$/.test(trimmed)) return fallback;
  return trimmed;
}

export function formatProjectBadge(
  placeholderTag: string | undefined,
  title: string,
  index: number
): string {
  const tag = (placeholderTag ?? '').trim();
  const num = index + 1 < 10 ? `0${index + 1}` : `${index + 1}`;
  // Strip legacy "[PROJETS_PERSO · 03]" placeholders and derive from the real project title
  if (!tag || /^\[PROJETS_PERSO/i.test(tag) || /^\[.+\]$/.test(tag)) {
    const cleanTitle = title.replace(/^\[[^\]]+\]\s*[-—:]?\s*/i, '').trim();
    const shortName = cleanTitle.split(/\s*[—–|:]\s*/)[0].trim();
    if (shortName) {
      const clipped = shortName.length > 26 ? `${shortName.slice(0, 24)}…` : shortName;
      return `${num} · ${clipped}`;
    }
    return `Projet · ${num}`;
  }
  return tag;
}

export function formatProjectTitle(title: string): string {
  return title.replace(/^\[[^\]]+\]\s*[-—:]?\s*/i, '').trim() || title;
}
