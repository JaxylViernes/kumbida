/**
 * The live guest board: who has replied (coming / can't make it) and the
 * wishes guests chose to share. Read through the `get_board` database
 * function, which answers only for invitations that switched it on
 * and only with the invitation's secret key in the link (?k=…), so only the
 * family sees it. A page shows the board when its config says which
 * invitation to read from: `board: { from: '<slug>' }`.
 */
import { useEffect, useMemo, useState } from 'react';
import { invitation } from '../../invitation/kit';
import { rpc } from '../../lib/rest';

export interface BoardReply {
  name: string;
  attending: boolean;
  guests: number;
  /** the note a guest wrote with their reply (family page only) */
  message?: string | null;
  at?: string;
}
export interface BoardWish {
  name: string;
  message: string;
  at: string;
  /** the guest agreed to have it read aloud or shown */
  shareable?: boolean;
}
export interface Board {
  rsvps: BoardReply[];
  wishes: BoardWish[];
}

const REFRESH_MS = 60_000;

/** The family's secret key, from the link they were given: ...?k=<key> */
export const boardKey = () => {
  try {
    return (new URLSearchParams(window.location.search).get('k') || '').trim();
  } catch {
    return '';
  }
};

type BoardCfg = { board?: { from?: string; open?: boolean } };
export const boardSlug = () => ((invitation as unknown as BoardCfg).board?.from || '').trim();
/** An open board needs no key in the link (the database decides which ones are open). */
export const boardOpen = () => !!(invitation as unknown as BoardCfg).board?.open;

const HONORIFICS = /\b(mr|mrs|ms|miss|dr|dra|engr|atty|hon|tito|tita|ninong|ninang|lolo|lola|kuya|ate)\.?\s+/g;
/** Same name, however it was typed: "Ma. Cristina  Abalos" = "ma cristina abalos". */
export const nameKey = (n: string) =>
  n
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(HONORIFICS, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

type State = { board: Board | null; failed: boolean; updated: number };
let state: State = { board: null, failed: false, updated: 0 };
const subs = new Set<(s: State) => void>();
let timer: number | undefined;

export async function refreshBoard() {
  const slug = boardSlug();
  const key = boardKey();
  if (!slug) return;
  if (!key && !boardOpen()) {
    state = { board: null, failed: true, updated: 0 };
    subs.forEach((f) => f(state));
    return;
  }
  try {
    const b = await rpc<Board | null>('get_board', { p_slug: slug, p_key: key });
    state = { board: b ? { rsvps: b.rsvps ?? [], wishes: b.wishes ?? [] } : null, failed: !b, updated: b ? Date.now() : 0 };
  } catch (e) {
    console.error('[board]', e);
    // keep showing the last good list if a refresh fails
    state = { board: state.board, failed: !state.board, updated: state.updated };
  }
  subs.forEach((f) => f(state));
}

/** Shared by every component on the page: one request, refreshed every minute. */
export function useBoard(): State {
  const [s, set] = useState(state);
  useEffect(() => {
    if (!boardSlug()) return;
    subs.add(set);
    if (subs.size === 1) {
      refreshBoard();
      timer = window.setInterval(refreshBoard, REFRESH_MS);
    }
    return () => {
      subs.delete(set);
      if (subs.size === 0) window.clearInterval(timer);
    };
  }, []);
  return s;
}

/** name → true (coming) / false (can't make it); missing = hasn't replied. */
export function useAttendance(): Map<string, boolean> | null {
  const { board } = useBoard();
  return useMemo(() => {
    if (!boardSlug() || !board) return null;
    const m = new Map<string, boolean>();
    board.rsvps.forEach((r) => m.set(nameKey(r.name), r.attending));
    return m;
  }, [board]);
}
