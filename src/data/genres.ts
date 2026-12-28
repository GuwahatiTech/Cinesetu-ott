import type { GenreInfo, GenreName } from '../types';

export const GENRES: GenreInfo[] = [
  {
    id: 'Action',
    label: 'Action',
    description: 'High-stakes chases, tactical thrillers, and visceral set pieces.',
    accentColor: '#dc2626',
  },
  {
    id: 'Adventure',
    label: 'Adventure',
    description: 'Journeys across rivers, mountain passes, and uncharted terrain.',
    accentColor: '#d97706',
  },
  {
    id: 'Comedy',
    label: 'Comedy',
    description: 'Sharp wit, warm family humour, and slice-of-life stories.',
    accentColor: '#eab308',
  },
  {
    id: 'Drama',
    label: 'Drama',
    description: 'Intimate character studies and emotional regional storytelling.',
    accentColor: '#a3a3a3',
  },
  {
    id: 'Romance',
    label: 'Romance',
    description: 'Tender love stories shaped by music, seasons, and memory.',
    accentColor: '#e11d48',
  },
  {
    id: 'Thriller',
    label: 'Thriller',
    description: 'Suspenseful mysteries and relentless psychological tension.',
    accentColor: '#ef4444',
  },
  {
    id: 'Horror',
    label: 'Horror',
    description: 'Atmospheric folklore terror and late-night supernatural chills.',
    accentColor: '#991b1b',
  },
  {
    id: 'Mystery',
    label: 'Mystery',
    description: 'Whodunits, hidden archives, and quiet investigative puzzles.',
    accentColor: '#6366f1',
  },
  {
    id: 'Documentary',
    label: 'Documentary',
    description: 'Real landscapes, cultural traditions, and human portraits.',
    accentColor: '#0ea5e9',
  },
  {
    id: 'Animation',
    label: 'Animation',
    description: 'Hand-crafted visual worlds for curious viewers of all ages.',
    accentColor: '#14b8a6',
  },
  {
    id: 'Family',
    label: 'Family',
    description: 'Heartwarming cinema designed for shared evening viewing.',
    accentColor: '#22c55e',
  },
  {
    id: 'Historical',
    label: 'Historical',
    description: 'Period epics rooted in memory, architecture, and heritage.',
    accentColor: '#b45309',
  },
];

export const GENRE_NAMES: GenreName[] = GENRES.map((g) => g.id);
