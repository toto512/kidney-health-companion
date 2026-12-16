// Free-to-reuse music for the mood check-in. Every file is hosted by the Internet Archive and carries a CC0 1.0 Universal
// (public domain dedication) licence on its item page. No stream from a broadcaster is used: SomaFM's terms say
// "We can't grant permission for third-party SomaFM clients or applications, even noncommercial ones."
// (https://somafm.com/contact/tos.html, checked 2026-12-16), and other stations publish no terms for apps.
//
// Licence check: item pages read on 2026-12-16 (page copies dated 2026-12-10 and 2026-11-26); the Usage line quotes
// "CC0 1.0 Universal" with https://creativecommons.org/publicdomain/zero/1.0/ .
// "Gentle" and "Livelier" are our own grouping by the form of each piece (nocturnes, aria; waltz, mazurkas, impromptu).
// It is not a tested effect on mood or health, and the app makes no such claim.

export type MusicKind = 'gentle' | 'lively';
export type MusicTrack = { id: string; item: string; file: string; title: string; by: string; seconds: number };

export const CHOPIN_ITEM = 'musopen-chopin'; // "Musopen - The Complete Chopin Collection", creator Aaron Dunn
export const GOLDBERG_ITEM = 'OpenGoldbergVariations'; // Kimiko Ishizaka, The Open Goldberg Variations

export const MUSIC_SOURCES: Record<string, { name: string; page: string; licence: string; licenceUrl: string; checked: string }> = {
  [CHOPIN_ITEM]: { name: 'Musopen, Complete Chopin Collection (Aaron Dunn)', page: 'https://archive.org/details/musopen-chopin', licence: 'CC0 1.0 Universal', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', checked: '2026-12-16' },
  [GOLDBERG_ITEM]: { name: 'The Open Goldberg Variations (Kimiko Ishizaka)', page: 'https://archive.org/details/OpenGoldbergVariations', licence: 'CC0 1.0 Universal', licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', checked: '2026-12-16' },
};

const chopin = (id: string, file: string, title: string, seconds: number): MusicTrack => ({ id, item: CHOPIN_ITEM, file, title, by: 'Chopin', seconds });

export const MUSIC: Record<MusicKind, MusicTrack[]> = {
  gentle: [
    chopin('n9-2', 'Nocturne Op. 9 no. 2 in E flat major.mp3', 'Nocturne in E flat, Op. 9 no. 2', 276),
    chopin('n15-1', 'Nocturne Op. 15 no. 1 In F major.mp3', 'Nocturne in F, Op. 15 no. 1', 305),
    chopin('n32-2', 'Nocturne Op. 32 no. 2 in A flat major.mp3', 'Nocturne in A flat, Op. 32 no. 2', 343),
    chopin('n55-2', 'Nocturne Op. 55 no. 2 in E flat major.mp3', 'Nocturne in E flat, Op. 55 no. 2', 309),
    chopin('n62-2', 'Nocturne Op. 62 no. 2 in E major.mp3', 'Nocturne in E, Op. 62 no. 2', 339),
    { id: 'goldberg-aria', item: GOLDBERG_ITEM, file: 'Kimiko Ishizaka - J.S. Bach- -Open- Goldberg Variations, BWV 988 (Piano) - 01 Aria.mp3', title: 'Aria (Goldberg Variations)', by: 'Bach', seconds: 299 },
  ],
  lively: [
    chopin('gvb', 'Grande Valse Brilliante Op.18 In E flat major.mp3', 'Grande Valse Brillante, Op. 18', 319),
    chopin('maz24-2', 'Mazurka Op. 24 no. 2 in C major.mp3', 'Mazurka in C, Op. 24 no. 2', 132),
    chopin('maz50-1', 'Mazurka Op. 50 no. 1 in G major.mp3', 'Mazurka in G, Op. 50 no. 1', 171),
    chopin('maz56-2', 'Mazurka Op. 56 no. 2 in C major.mp3', 'Mazurka in C, Op. 56 no. 2', 112),
    chopin('maz59-2', 'Mazurka Op. 59 no. 2 in A flat major.mp3', 'Mazurka in A flat, Op. 59 no. 2', 166),
    chopin('imp29', 'Impromptu no. 1 - Op. 29.mp3', 'Impromptu no. 1, Op. 29', 280),
  ],
};

/** Official pages of stations. They open in the browser; the app never plays or embeds these streams. */
export const MORE_STATIONS: { id: string; name: string; url: string }[] = [
  { id: 'soma', name: 'SomaFM', url: 'https://somafm.com/' },
  { id: 'swiss-classic', name: 'Radio Swiss Classic', url: 'https://www.radioswissclassic.ch/en' },
  { id: 'swiss-jazz', name: 'Radio Swiss Jazz', url: 'https://www.radioswissjazz.ch/en' },
  { id: 'paradise', name: 'Radio Paradise', url: 'https://radioparadise.com/' },
];

export const trackUrl = (t: MusicTrack): string => `https://archive.org/download/${t.item}/${encodeURIComponent(t.file)}`;
