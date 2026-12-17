/**
 * One Direction, from the band's official YouTube channel (OneDirectionVEVO) only.
 * Every id was found on YouTube and verified through
 * https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=ID&format=json
 * (HTTP 200, author OneDirectionVEVO, matching title) on 4 December 2026 – see PROGRESS.md.
 * Nothing is downloaded: the player is a YouTube embed (www.youtube.com: the nocookie one fails on some phones) that loads only after a tap.
 */
export interface Track {
  id: string;
  title: string;
  album: string;
  /** what the official upload is */
  kind: 'video' | 'audio' | 'lyric';
}

export const MUSIC_VERIFIED_ON = '4 December 2026';

export const TRACKS: readonly Track[] = [
  { id: 'QJO3ROT-A4E', title: 'What Makes You Beautiful', album: 'Up All Night', kind: 'video' },
  { id: 'Y1xs_xPb46M', title: 'One Thing', album: 'Up All Night', kind: 'video' },
  { id: 'nvfejaHz-o0', title: 'Gotta Be You', album: 'Up All Night', kind: 'video' },
  { id: 'UsZjjW0jjdY', title: 'More Than This', album: 'Up All Night', kind: 'audio' },
  { id: 'HrZi18BoomE', title: 'Moments', album: 'Up All Night', kind: 'audio' },
  { id: 'PB5_2-GXYyU', title: 'Truly Madly Deeply', album: 'Up All Night', kind: 'audio' },
  { id: 'AbPED9bisSc', title: "Live While We're Young", album: 'Take Me Home', kind: 'video' },
  { id: '6wBzR7zhA0g', title: 'Little Things', album: 'Take Me Home', kind: 'lyric' },
  { id: 'T4cdfRohhcg', title: 'Kiss You', album: 'Take Me Home', kind: 'video' },
  { id: 'unTus4ukPB0', title: "They Don't Know About Us", album: 'Take Me Home', kind: 'audio' },
  { id: 'omxPGB12svM', title: 'Last First Kiss', album: 'Take Me Home', kind: 'audio' },
  { id: '36mCEZzzQ3o', title: 'One Way or Another (Teenage Kicks)', album: 'Single', kind: 'video' },
  { id: 'o_v9MY_FMcw', title: 'Best Song Ever', album: 'Midnight Memories', kind: 'video' },
  { id: 'W-TE_Ys4iwM', title: 'Story of My Life', album: 'Midnight Memories', kind: 'video' },
  { id: 'bkx9kCdaaMg', title: 'Midnight Memories', album: 'Midnight Memories', kind: 'video' },
  { id: '_kqQDCxRCzM', title: 'You & I', album: 'Midnight Memories', kind: 'video' },
  { id: 'XsGPLdi1mpc', title: 'Diana', album: 'Midnight Memories', kind: 'audio' },
  { id: 'fTgJx-zmpM0', title: 'Happily', album: 'Midnight Memories', kind: 'audio' },
  { id: 'UpsKGvPjAgw', title: 'Steal My Girl', album: 'Four', kind: 'video' },
  { id: 'syFZfO_wfMQ', title: 'Night Changes', album: 'Four', kind: 'video' },
  { id: '_bXTbfnWPqk', title: 'Fireproof', album: 'Four', kind: 'audio' },
  { id: 'VRpzJabYlQQ', title: '18', album: 'Four', kind: 'audio' },
  { id: '7gK3QD2QSRo', title: "Fool's Gold", album: 'Four', kind: 'audio' },
  { id: '0Necz5glI4I', title: 'Where Do Broken Hearts Go', album: 'Four', kind: 'audio' },
  { id: 'Jwgf3wmiA04', title: 'Drag Me Down', album: 'Made in the A.M.', kind: 'video' },
  { id: 'Ho32Oh6b4jc', title: 'Perfect', album: 'Made in the A.M.', kind: 'video' },
  { id: 'yjmp8CoZBIo', title: 'History', album: 'Made in the A.M.', kind: 'video' },
  { id: 'JAERpGGh-wA', title: 'Infinity', album: 'Made in the A.M.', kind: 'audio' },
  { id: 'jD6C71xKWSs', title: 'Olivia', album: 'Made in the A.M.', kind: 'audio' },
  { id: 'pJZUWKzcqLw', title: 'Love You Goodbye', album: 'Made in the A.M.', kind: 'audio' },
];

export const trackById = (id: string): Track | undefined => TRACKS.find((t) => t.id === id);

/** The embed – loaded only after a tap; `autoplay` because that tap is the request to play. */
/**
 * The player inside the Lounge's screen. `enablejsapi=1` (+ the page's origin) lets the
 * player tell the Lounge when a song plays, pauses or ends – plain postMessage, no
 * extra script is loaded.
 */
export const embedUrl = (id: string, origin?: string) =>
  `https://www.youtube.com/embed/${id}?playsinline=1&rel=0&autoplay=1&enablejsapi=1${origin ? `&origin=${encodeURIComponent(origin)}` : ''}`;
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
