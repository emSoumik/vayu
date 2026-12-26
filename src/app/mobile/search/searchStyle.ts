import { COLORS } from '../theme';

/** Presses, pulses and focus of the search field and its rows. */
export const SEARCH_STYLE = `
  .place-search-field:focus-within{outline:2px solid ${COLORS.ink};outline-offset:2px;box-shadow:0 0 0 4px rgba(255,255,255,0.75)}
  .place-search-field input::placeholder{color:${COLORS.ink3};opacity:1}
  .place-search-field input::-webkit-search-cancel-button,.place-search-field input::-webkit-search-decoration{-webkit-appearance:none;appearance:none}
  .place-search-press{opacity:0;transition:opacity 120ms cubic-bezier(0.23,1,0.32,1)}
  .place-search-row:active .place-search-press{opacity:1 !important}
  .place-search-body{transition:transform 140ms cubic-bezier(0.23,1,0.32,1);transform-origin:center}
  .place-search-row:active .place-search-body{transform:scale(0.985)}
  @keyframes placeSearchPulse{0%,100%{opacity:1}50%{opacity:.55}}
  @keyframes placeSearchSpin{to{transform:rotate(360deg)}}
  @media (prefers-reduced-motion:no-preference){.place-search-pulse{animation:placeSearchPulse 1.6s ease-in-out infinite}.place-search-spin{animation:placeSearchSpin .85s linear infinite}}
  @media (prefers-reduced-motion:reduce){.place-search-row:active .place-search-body{transform:none}}
  @media (hover:hover) and (pointer:fine){.place-search-row:hover .place-search-hover{opacity:1 !important}}
`;
