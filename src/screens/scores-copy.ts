import type { ScoresCopy, ScoresPlayerStatus } from '@/components/scores/scores-view';

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

function vsParSaid(diff: number): string {
  if (diff === 0) return 'even par';
  return `${Math.abs(diff)} ${diff < 0 ? 'under' : 'over'} par`;
}

const STATUS: Record<ScoresPlayerStatus, string> = {
  putting: 'putting on',
  toPlay: 'still to play',
  played: 'played',
};

export const SCORES_COPY: ScoresCopy = {
  place: (rank) => ORDINALS[rank - 1] ?? `${rank}th`,
  column: ({ name, vsPar, total, place, status, hole }) =>
    `${name}, ${vsParSaid(vsPar)}, ${total} ${total === 1 ? 'stroke' : 'strokes'}${status ? `, ${STATUS[status]} hole ${hole}` : ''}, ${place}`,
  cell: ({ name, state, strokes, vsPar }) => {
    if (state === 'empty') return `${name} not played`;
    if (state === 'playing') return `${name} ${strokes} so far`;
    if (vsPar !== null) return `${name} ${vsParSaid(vsPar)}`;
    return `${name} ${strokes}`;
  },
  row: (hole, current, cells) =>
    `Hole ${hole}${current ? ', being played' : ''}: ${cells.join(', ')}`,
  grid: (holes, current) =>
    current === null ? `Scorecard, ${holes} holes` : `Scorecard, hole ${current} of ${holes}`,
};
