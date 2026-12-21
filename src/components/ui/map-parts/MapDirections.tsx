import type * as React from 'react';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ArrowRight, MapPin, Navigation } from 'lucide-react';
import { cn } from '../../../lib/utils';

/** A provider-agnostic route choice rendered above a map. */
type MapDirectionOption = {
  /** Stable application-owned identifier used for selection. */
  id: string;
  /** Primary, human-readable route label. */
  label: ReactNode;
  /** Optional supporting route detail, such as a duration or distance. */
  description?: ReactNode;
  /** Optional secondary metadata, such as an air-quality rating. */
  meta?: ReactNode;
  /** Optional concise recommendation or status label. */
  badge?: ReactNode;
  /** Route accent color. Supply a CSS color without coupling to a map provider. */
  accentColor?: string;
  /** Exclude this option from selection and keyboard navigation. */
  disabled?: boolean;
};

type MapDirectionsPresentation = 'top-overlay' | 'bottom-sheet' | 'card';

type MapDirectionsProps = {
  /** Provider-neutral route choices to expose as an accessible radio group. */
  options: readonly MapDirectionOption[];
  /** Controlled selected option id. Pass `null` to render without a selection. */
  selectedId?: string | null;
  /** Initial selection when the component is uncontrolled. */
  defaultSelectedId?: string;
  /** Called when a user selects an enabled route option. */
  onSelect?: (id: string) => void;
  /** Optional title for the directions panel. */
  title?: ReactNode;
  /** Optional concise detail below the title. */
  description?: ReactNode;
  /** Optional provider-neutral controls or details below the route choices. */
  footer?: ReactNode;
  /** Optional origin label, displayed as a trip summary when paired with destination. */
  origin?: ReactNode;
  /** Optional destination label, displayed as a trip summary when paired with origin. */
  destination?: ReactNode;
  /** Visual placement within the containing `<Map>`. Defaults to `top-overlay`. */
  presentation?: MapDirectionsPresentation;
  /** Accessible name used when no title is supplied. */
  ariaLabel?: string;
  /** Additional classes for the outer panel. */
  className?: string;
  /** Optional styling slot for every route option, independent of route data providers. */
  optionClassName?:
    | string
    | ((option: MapDirectionOption, selected: boolean) => string | undefined);
};

const directionsPresentationClasses: Record<MapDirectionsPresentation, string> =
  {
    'top-overlay': 'top-3 left-3 right-3 sm:right-auto sm:max-w-md',
    'bottom-sheet': 'right-3 bottom-3 left-3 sm:left-auto sm:max-w-md',
    card: 'top-3 right-3 left-3 sm:left-auto sm:max-w-sm',
  };

function firstEnabledDirectionId(
  options: readonly MapDirectionOption[],
): string | null {
  return options.find((option) => !option.disabled)?.id ?? null;
}

/**
 * A composable, provider-neutral directions panel for use inside `<Map>`.
 *
 * MapDirections intentionally owns only presentation and selection semantics:
 * callers adapt their routing data into `MapDirectionOption`, while route
 * geometry and map-provider concerns stay outside this component.
 */
function MapDirections({
  options,
  selectedId,
  defaultSelectedId,
  onSelect,
  title,
  description,
  footer,
  origin,
  destination,
  presentation = 'top-overlay',
  ariaLabel = 'Route directions',
  className,
  optionClassName,
}: MapDirectionsProps) {
  const isControlled = selectedId !== undefined;
  const [uncontrolledSelectedId, setUncontrolledSelectedId] = useState<
    string | null
  >(() => {
    const defaultOption = options.find(
      (option) => option.id === defaultSelectedId && !option.disabled,
    );
    return defaultOption?.id ?? firstEnabledDirectionId(options);
  });
  const activeId = isControlled ? selectedId : uncontrolledSelectedId;
  const focusableId =
    options.find((option) => option.id === activeId && !option.disabled)?.id ??
    firstEnabledDirectionId(options);
  const headingId = useId();
  const optionRefs = useRef(new globalThis.Map<string, HTMLButtonElement>());

  useEffect(() => {
    if (isControlled) return;
    const activeOption = options.find(
      (option) => option.id === uncontrolledSelectedId,
    );
    if (!activeOption || activeOption.disabled) {
      setUncontrolledSelectedId(firstEnabledDirectionId(options));
    }
  }, [isControlled, options, uncontrolledSelectedId]);

  const selectOption = useCallback(
    (id: string) => {
      const option = options.find((candidate) => candidate.id === id);
      if (!option || option.disabled || id === activeId) return;
      if (!isControlled) setUncontrolledSelectedId(id);
      onSelect?.(id);
    },
    [activeId, isControlled, onSelect, options],
  );

  const handleOptionKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, optionId: string) => {
      const enabledOptions = options.filter((option) => !option.disabled);
      if (!enabledOptions.length) return;
      const currentIndex = enabledOptions.findIndex(
        (option) => option.id === optionId,
      );
      if (currentIndex < 0) return;

      let nextIndex: number | null = null;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        nextIndex = (currentIndex + 1) % enabledOptions.length;
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        nextIndex =
          (currentIndex - 1 + enabledOptions.length) % enabledOptions.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = enabledOptions.length - 1;
      }

      if (nextIndex === null) return;
      event.preventDefault();
      const nextId = enabledOptions[nextIndex].id;
      selectOption(nextId);
      optionRefs.current.get(nextId)?.focus();
    },
    [options, selectOption],
  );

  const hasTripSummary = origin !== undefined || destination !== undefined;

  return (
    <section
      aria-label={title ? undefined : ariaLabel}
      aria-labelledby={title ? headingId : undefined}
      className={cn(
        'pointer-events-auto absolute z-20 max-h-[42dvh] w-auto overflow-hidden rounded-2xl border border-white/70 bg-[#fffdf8]/95 p-3 text-[#183c2d] shadow-[0_12px_32px_rgba(24,60,45,0.22)] backdrop-blur-md',
        directionsPresentationClasses[presentation],
        presentation === 'bottom-sheet' && 'rounded-[1.4rem]',
        className,
      )}
    >
      {(title || description || hasTripSummary) && (
        <header className="mb-3">
          {title && (
            <div className="flex items-center gap-2">
              <span
                className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#315444] text-[#fffdf8]"
                aria-hidden="true"
              >
                <Navigation className="size-3.5" />
              </span>
              <h2
                id={headingId}
                className="text-sm font-extrabold tracking-tight"
              >
                {title}
              </h2>
            </div>
          )}
          {description && (
            <p
              className={cn(
                'text-xs leading-5 text-[#557064]',
                title && 'mt-1.5',
              )}
            >
              {description}
            </p>
          )}
          {hasTripSummary && (
            <div
              className={cn(
                'mt-2 hidden min-w-0 items-center gap-2 rounded-xl bg-[#edf0e8] px-2.5 py-2 text-xs font-semibold sm:flex',
                !title && !description && 'mt-0',
              )}
            >
              <MapPin
                className="size-3.5 shrink-0 text-[#168b5b]"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate">
                {origin ?? 'Origin'}
              </span>
              <ArrowRight
                className="size-3.5 shrink-0 text-[#66736d]"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate">
                {destination ?? 'Destination'}
              </span>
            </div>
          )}
        </header>
      )}

      {options.length ? (
        <div
          role="radiogroup"
          aria-label={title ? undefined : ariaLabel}
          aria-labelledby={title ? headingId : undefined}
          className="grid auto-cols-[minmax(11rem,1fr)] grid-flow-col gap-1.5 overflow-x-auto overscroll-x-contain pb-1 sm:grid-flow-row sm:overflow-visible sm:pb-0"
        >
          {options.map((option) => {
            const selected = option.id === activeId;
            const accentColor = option.accentColor ?? '#315444';
            const optionClasses =
              typeof optionClassName === 'function'
                ? optionClassName(option, selected)
                : optionClassName;
            return (
              <button
                key={option.id}
                ref={(node) => {
                  if (node) optionRefs.current.set(option.id, node);
                  else optionRefs.current.delete(option.id);
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={
                  typeof option.label === 'string' ? option.label : undefined
                }
                disabled={option.disabled}
                tabIndex={option.id === focusableId ? 0 : -1}
                onClick={() => selectOption(option.id)}
                onKeyDown={(event) => handleOptionKeyDown(event, option.id)}
                className={cn(
                  'group flex min-w-0 w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315444] focus-visible:ring-offset-2',
                  'disabled:cursor-not-allowed disabled:opacity-50',
                  selected
                    ? 'border-[color:var(--map-direction-accent)] bg-white shadow-sm'
                    : 'border-transparent bg-[#f3f3eb] hover:bg-white',
                  optionClasses,
                )}
                style={
                  {
                    '--map-direction-accent': accentColor,
                  } as React.CSSProperties
                }
              >
                <span
                  className="mt-1 size-2.5 shrink-0 rounded-full ring-2 ring-white"
                  style={{ backgroundColor: accentColor }}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="truncate text-sm font-extrabold">
                      {option.label}
                    </span>
                    {option.badge && (
                      <span
                        className="shrink-0 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-black tracking-wide shadow-sm"
                        style={{
                          color: accentColor,
                        }}
                      >
                        {option.badge}
                      </span>
                    )}
                  </span>
                  {(option.description || option.meta) && (
                    <span className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] leading-4 text-[#66736d]">
                      {option.description && <span>{option.description}</span>}
                      {option.meta && <span>{option.meta}</span>}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <p
          role="status"
          className="rounded-xl bg-[#edf0e8] px-3 py-2.5 text-xs text-[#557064]"
        >
          No route options are available yet.
        </p>
      )}
      {footer && (
        <div className="mt-2 border-t border-[#dfe5dc] pt-2">{footer}</div>
      )}
    </section>
  );
}

export { MapDirections };
export type {
  MapDirectionsProps,
  MapDirectionsPresentation,
  MapDirectionOption,
};
