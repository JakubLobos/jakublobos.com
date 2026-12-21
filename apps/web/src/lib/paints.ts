import { PAINT_IDS, type PaintId } from '@portfolio/contracts';

/** UI colour names. The API keeps its paint ids; only what the visitor sees changed (owner, T03). */
export type PaintTone = 'sky' | 'lavender' | 'peach' | 'blush' | 'mint' | 'ink';

export interface PaintInfo {
  tone: PaintTone;
  /** Fill (swatches, confetti). */
  swatchVar: `--paint-${PaintTone}`;
  /** Translucent marker behind text. */
  tintVar: `--paint-${PaintTone}-tint`;
  /** Paint-coloured text; AA on the guestbook gradient in both themes. */
  textVar: `--paint-${PaintTone}-text`;
  /** Message key for the colour name; the copy lives in the guestbook message module. */
  labelKey: `guestbook.paint.${PaintId}`;
}

const TONES: Record<PaintId, PaintTone> = {
  blue: 'sky',
  violet: 'lavender',
  coral: 'peach',
  red: 'blush',
  yellow: 'mint',
  purple: 'ink',
};

export const PAINTS = Object.fromEntries(
  PAINT_IDS.map((id) => {
    const tone = TONES[id];
    const info: PaintInfo = {
      tone,
      swatchVar: `--paint-${tone}`,
      tintVar: `--paint-${tone}-tint`,
      textVar: `--paint-${tone}-text`,
      labelKey: `guestbook.paint.${id}`,
    };
    return [id, info];
  }),
) as Record<PaintId, PaintInfo>;

/** Contract order, which the old drip decorations follow until T14. */
export const PAINT_ORDER: readonly PaintId[] = PAINT_IDS;

/** The picker's order: Sky, Lavender, Peach, Blush, Mint, Ink. */
export const PICKER_ORDER: readonly PaintId[] = [
  'blue',
  'violet',
  'coral',
  'red',
  'yellow',
  'purple',
];

/** Preselected in the picker (Peach). The API's own default for a missing paint is unchanged. */
export const PICKER_DEFAULT: PaintId = 'coral';
