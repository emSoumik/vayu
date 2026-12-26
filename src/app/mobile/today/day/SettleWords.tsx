/**
 * Marked text, word by word. When it changes, words found in both lines glide to their new place, words of the old line only dissolve, and new ones settle in once their spot is clear.
 * Everything moves with the Web Animations API on transform, opacity and a light blur, so it stays smooth while the sky behind is repainting. A change that comes mid-flight carries on from where each word is.
 * Its parent must be positioned and sit in a box that stays put, since places are measured against that box.
 */
import { Component, createRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { COLORS } from '../../theme';
import { arcsOf, isJoining, keyedWords, wordsOf } from './marked';
import { bezier, clearAt, glideMs, type Box } from './glide';

/** One word as laid out in every version of a line. */
export const WORD = {
  display: 'inline-block',
  marginInline: '0.12em',
} as const;
const css = (c: readonly number[]) => `cubic-bezier(${c.join(',')})`;
const GLIDE = [0.45, 0, 0.2, 1] as const;
/** For a word already moving: no second slow start. */
const CARRY = [0.2, 0.6, 0.2, 1] as const;
const SETTLE = 'cubic-bezier(0.22, 0.7, 0.2, 1)';
const SOFT = 'cubic-bezier(0.25, 0.1, 0.25, 1)';

/** Milliseconds and px. A sweep is how much later the last word goes than the first, however long the text. */
const OUT_MS = 520;
const OUT_SWEEP = 0;
const IN_MS = 950;
const IN_AFTER = 340;
const IN_SWEEP = 140;
const RISE = 0;
const BLUR = 3;

const lost = `blur(${BLUR}px)`;

interface Props {
  text: string;
  first: boolean;
  soft: string;
  still: boolean;
}
interface Leaving extends Box {
  node: HTMLElement;
  at: number;
  opacity: string;
  filter: string;
  transform: string;
}
interface Snapshot {
  order: string[];
  boxes: Map<string, Box>;
  leaving: Leaving[];
  faces: Map<string, { node: HTMLElement; text: string }>;
  layer: Box;
}

const inner = (el: Element) => el.firstElementChild as HTMLElement;
const face = (el: Element) => inner(el).firstElementChild as HTMLElement;
const wordsAlike = (a: string, b: string) => {
  const core = (x: string) => x.replace(/[^\p{L}\p{M}\p{N}]+$/u, '');
  return core(a) === core(b);
};

class Words extends Component<Props, object, Snapshot | null> {
  private root = createRef<HTMLSpanElement>();
  private layer = createRef<HTMLSpanElement>();
  private glides = new Map<string, Animation>();

  private els() {
    return [
      ...(this.root.current?.querySelectorAll<HTMLElement>(
        ':scope > [data-word]',
      ) ?? []),
    ];
  }

  /** Reads places inside the box that stays put, undoing any press scale on it. Null when nothing can be seen or moved. */
  private ruler(): ((el: Element) => Box) | null {
    const frame = this.root.current?.parentElement?.parentElement;
    if (!frame?.offsetWidth || typeof frame.animate !== 'function') return null;
    const f = frame.getBoundingClientRect();
    const k = f.width / frame.offsetWidth || 1;
    return (el) => {
      const r = el.getBoundingClientRect();
      return {
        x: (r.left - f.left) / k,
        y: (r.top - f.top) / k,
        w: r.width / k,
        h: r.height / k,
      };
    };
  }

  componentDidMount() {
    if (this.props.first && this.ruler()) this.settle(this.els(), () => 0);
  }

  componentWillUnmount() {
    this.glides.clear();
  }

  getSnapshotBeforeUpdate(prev: Props): Snapshot | null {
    if (prev.text === this.props.text) return null;
    const ruler = this.ruler();
    const layer = this.layer.current;
    if (!ruler || !layer) return null;
    const stay = new Set(keyedWords(this.props.text).map((w) => w.key));
    const els = this.els();
    const shot: Snapshot = {
      order: [],
      boxes: new Map(),
      leaving: [],
      faces: new Map(),
      layer: ruler(layer),
    };
    els.forEach((el, i) => {
      const key = el.dataset.word ?? '';
      const box = ruler(el);
      if (stay.has(key)) {
        shot.order.push(key);
        shot.boxes.set(key, box);
        shot.faces.set(key, {
          node: face(el).cloneNode(true) as HTMLElement,
          text: face(el).textContent ?? '',
        });
        return;
      }
      const now = getComputedStyle(inner(el));
      const node = inner(el).cloneNode(true) as HTMLElement;
      node.querySelectorAll('[data-ghost]').forEach((x) => x.remove());
      shot.leaving.push({
        ...box,
        node,
        at: i / els.length,
        opacity: now.opacity,
        filter: now.filter === 'none' ? 'blur(0px)' : now.filter,
        transform: now.transform,
      });
    });
    return shot;
  }

  componentDidUpdate(_prev: Props, _state: object, shot: Snapshot | null) {
    if (!shot) return;
    const { still } = this.props;
    const running = new Set(
      [...this.glides]
        .filter(([, a]) => a.playState === 'running')
        .map(([k]) => k),
    );
    this.glides.forEach((a) => a.cancel());
    this.glides.clear();
    const ruler = this.ruler();
    const layer = this.layer.current;
    if (!ruler || !layer) return;

    const places = this.els().map((el) => ({
      el,
      key: el.dataset.word ?? '',
      to: ruler(el),
    }));
    // A joining word that lands on another line would fly across the rest, so it dissolves instead.
    for (const { key, to } of places) {
      const from = shot.boxes.get(key);
      const old = shot.faces.get(key);
      if (
        !from ||
        !old ||
        !isJoining(key) ||
        Math.abs(from.y - to.y) < to.h / 2
      )
        continue;
      shot.boxes.delete(key);
      shot.leaving.push({
        ...from,
        node: old.node,
        at: 0,
        opacity: '1',
        filter: 'blur(0px)',
        transform: 'none',
      });
    }
    this.dissolve(shot, layer, ruler(layer));

    const kept = places.filter((p) => shot.boxes.has(p.key));
    const moves = kept.map((p) => {
      const from = shot.boxes.get(p.key) ?? p.to;
      return { ...p, dx: from.x - p.to.x, dy: from.y - p.to.y };
    });
    // One length for all, so the words that move land together.
    const ms = glideMs(
      Math.max(0, ...moves.map((m) => Math.hypot(m.dx, m.dy))),
    );
    const arcs = arcsOf(
      shot.order,
      kept.map((p) => p.key),
    );
    const paths = moves.map((m) => {
      const ease = bezier(running.has(m.key) ? CARRY : GLIDE);
      const arc =
        (arcs.get(m.key) ?? 0) *
        parseFloat(getComputedStyle(m.el).fontSize) *
        0.5;
      return {
        ...m,
        arc,
        box: (t: number): Box => {
          const p = ease(t);
          return {
            ...m.to,
            x: m.to.x + m.dx * (1 - p),
            y: m.to.y + m.dy * (1 - p) + arc * Math.sin(Math.PI * p) ** 0.6,
          };
        },
      };
    });

    if (!still)
      for (const m of paths) {
        if (Math.hypot(m.dx, m.dy) < 0.5) continue;
        const at = (t: number) => {
          const b = m.box(t);
          return {
            transform: `translate(${(b.x - m.to.x).toFixed(2)}px, ${(b.y - m.to.y).toFixed(2)}px)`,
          };
        };
        this.glides.set(
          m.key,
          m.arc
            ? m.el.animate(
                Array.from({ length: 41 }, (_, i) => at(i / 40)),
                { duration: ms },
              )
            : m.el.animate([at(0), { transform: 'translate(0px, 0px)' }], {
                duration: ms,
                easing: css(running.has(m.key) ? CARRY : GLIDE),
              }),
        );
      }
    for (const m of kept) this.respell(m.el, shot.faces.get(m.key), ms);

    // A new word waits until nothing is passing over its spot.
    const busy = paths.filter((m) => Math.hypot(m.dx, m.dy) >= 0.5);
    this.settle(
      places.filter((p) => !shot.boxes.has(p.key)).map((p) => p.el),
      (el, i, n) =>
        Math.max(
          IN_AFTER + (i / n) * IN_SWEEP,
          clearAt(
            ruler(el),
            busy.map((m) => m.box),
          ) *
            ms -
            90,
        ),
    );
  }

  /** Old words fade where they stood, on a layer of their own. */
  private dissolve(shot: Snapshot, layer: HTMLElement, now: Box) {
    const { still } = this.props;
    // Words still fading from the change before stay where they are when the text is re-centred.
    for (const x of layer.children as HTMLCollectionOf<HTMLElement>) {
      x.style.left = `${parseFloat(x.style.left) + shot.layer.x - now.x}px`;
      x.style.top = `${parseFloat(x.style.top) + shot.layer.y - now.y}px`;
    }
    for (const w of shot.leaving) {
      if (Number(w.opacity) < 0.02) continue;
      Object.assign(w.node.style, {
        position: 'absolute',
        left: `${w.x - now.x}px`,
        top: `${w.y - now.y}px`,
        whiteSpace: 'nowrap',
      });
      layer.append(w.node);
      const gone = still
        ? w.node.animate([{ opacity: w.opacity }, { opacity: 0 }], {
            duration: 120,
            fill: 'forwards',
          })
        : w.node.animate(
            [
              {
                opacity: w.opacity,
                filter: w.filter,
                transform: w.transform,
              },
              { opacity: 0, filter: lost, transform: w.transform },
            ],
            {
              duration: OUT_MS,
              delay: w.at * OUT_SWEEP,
              easing: SOFT,
              fill: 'both',
            },
          );
      gone.onfinish = () => w.node.remove();
    }
  }

  private settle(
    els: HTMLElement[],
    after: (el: HTMLElement, i: number, n: number) => number,
  ) {
    const first = !this.glides.size;
    els.forEach((el, i) => {
      const x = inner(el);
      if (this.props.still) {
        x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
        return;
      }
      const wait = after(el, i, els.length);
      x.animate(
        [
          { opacity: 0, filter: lost, transform: `translateY(${RISE}px)` },
          { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0px)' },
        ],
        {
          duration: IN_MS,
          delay: wait || (first ? (i / els.length) * IN_SWEEP : 0),
          easing: SETTLE,
          fill: 'backwards',
        },
      );
    });
  }

  /** The same word with other capitals or punctuation changes while it moves: only the punctuation if that is all that differs. */
  private respell(
    el: HTMLElement,
    old: { node: HTMLElement; text: string } | undefined,
    ms: number,
  ) {
    const next = old && face(el);
    if (!next || next.textContent === old.text || this.props.still) return;
    const alike = wordsAlike(old.text, next.textContent ?? '');
    inner(el)
      .querySelectorAll('[data-ghost]')
      .forEach((x) => x.remove());
    old.node.dataset.ghost = '';
    Object.assign(old.node.style, { position: 'absolute', left: 0, top: 0 });
    if (alike)
      for (const x of old.node.children as HTMLCollectionOf<HTMLElement>)
        if (!('stop' in x.dataset)) x.style.visibility = 'hidden';
    inner(el).append(old.node);
    const how = {
      duration: ms * 0.45,
      delay: ms * 0.15,
      easing: SOFT,
      fill: 'both' as const,
    };
    const veil = alike ? 'blur(0px)' : 'blur(3px)';
    old.node.animate(
      [
        { opacity: 1, filter: 'blur(0px)' },
        { opacity: 0, filter: veil },
      ],
      how,
    ).onfinish = () => old.node.remove();
    const come = alike ? next.querySelectorAll('[data-stop]') : [next];
    come.forEach((x) =>
      x.animate(
        [
          { opacity: 0, filter: veil },
          { opacity: 1, filter: 'blur(0px)' },
        ],
        { ...how, fill: 'backwards' },
      ),
    );
  }

  render() {
    const { text, soft } = this.props;
    return (
      <span ref={this.root}>
        {keyedWords(text).map(({ key, parts }) => (
          <span key={key} data-word={key} style={WORD}>
            <span style={{ display: 'inline-block', position: 'relative' }}>
              <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
                {parts.flatMap((x, j) => {
                  const stop =
                    j === parts.length - 1
                      ? (/[^\p{L}\p{M}\p{N}]+$/u.exec(x.text)?.[0] ?? '')
                      : '';
                  const style = {
                    color: x.strong ? COLORS.ink : soft,
                    transition: 'color 700ms ease',
                  };
                  const word = x.text.slice(0, x.text.length - stop.length);
                  return [
                    word && (
                      <span key={j} style={style}>
                        {word}
                      </span>
                    ),
                    stop && (
                      <span key="stop" data-stop="" style={style}>
                        {stop}
                      </span>
                    ),
                  ];
                })}
              </span>
            </span>
          </span>
        ))}
        <span
          ref={this.layer}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            pointerEvents: 'none',
          }}
        />
      </span>
    );
  }
}

export function SettleWords({
  text,
  first = true,
  soft = COLORS.ink2,
}: {
  text: string;
  /** False: the words are simply there at first, and only move when they change. */
  first?: boolean;
  /** Colour of the words that are not marked. */
  soft?: string;
}) {
  return (
    <Words text={text} first={first} soft={soft} still={!!useReducedMotion()} />
  );
}

/** The same words standing still, taking exactly the same room. */
export function StillWords({ text }: { text: string }) {
  return wordsOf(text).map((parts, i) => (
    <span key={i} style={WORD}>
      {parts.map((x) => x.text).join('')}
    </span>
  ));
}
