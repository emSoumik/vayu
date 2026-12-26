/** What kind of place a result is: its icon and its name. */
import {
  BedDouble,
  Bus,
  GraduationCap,
  HeartPulse,
  Landmark,
  MapPin,
  Milestone,
  Plane,
  ShoppingBag,
  TrainFront,
  TreePine,
  UtensilsCrossed,
} from 'lucide-react';
import type { PlaceCategory } from '../../lib/geo/places';
import { COLORS, INNER_FILL } from '../theme';

const CATEGORY_ICON: Record<PlaceCategory, typeof MapPin> = {
  station: TrainFront,
  busStop: Bus,
  busStation: Bus,
  airport: Plane,
  food: UtensilsCrossed,
  shop: ShoppingBag,
  health: HeartPulse,
  school: GraduationCap,
  park: TreePine,
  hotel: BedDouble,
  worship: Landmark,
  street: Milestone,
  area: MapPin,
  place: MapPin,
};
/** Copy key of each kind's name. */
export const CATEGORY_KEY: Record<
  PlaceCategory,
  | 'catStation'
  | 'catBusStop'
  | 'catBusStation'
  | 'catAirport'
  | 'catFood'
  | 'catShop'
  | 'catHealth'
  | 'catSchool'
  | 'catPark'
  | 'catHotel'
  | 'catWorship'
  | 'catStreet'
  | 'catArea'
  | 'catPlace'
> = {
  station: 'catStation',
  busStop: 'catBusStop',
  busStation: 'catBusStation',
  airport: 'catAirport',
  food: 'catFood',
  shop: 'catShop',
  health: 'catHealth',
  school: 'catSchool',
  park: 'catPark',
  hotel: 'catHotel',
  worship: 'catWorship',
  street: 'catStreet',
  area: 'catArea',
  place: 'catPlace',
};

/** Place-kind icon in a soft tile, so a list of stations, cafés and streets reads at a glance. */
export function KindTile({ category }: { category?: PlaceCategory }) {
  const Icon = CATEGORY_ICON[category ?? 'place'];
  return (
    <span
      aria-hidden="true"
      style={{
        width: 36,
        height: 36,
        borderRadius: 11,
        display: 'grid',
        placeItems: 'center',
        background: INNER_FILL,
        color: COLORS.ink2,
        flexShrink: 0,
      }}
    >
      <Icon size={18} strokeWidth={1.75} />
    </span>
  );
}
