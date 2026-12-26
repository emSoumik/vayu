import { describe, expect, it } from 'vitest';
import { clearVayuStorage, composeArea } from './newPlace';

describe('composeArea', () => {
  it('leads with the place name so the headline never says the region', () => {
    expect(composeArea('London', 'England, United Kingdom')).toBe(
      'London, England, United Kingdom',
    );
    expect(composeArea('Pune', 'Pune, Maharashtra')).toBe('Pune, Maharashtra');
    expect(composeArea('Pune')).toBe('Pune');
    expect(composeArea('Pune', '  ')).toBe('Pune');
  });
});

describe('clearVayuStorage', () => {
  it('removes only vayu keys', () => {
    window.localStorage.clear();
    window.localStorage.setItem('vayu.language', 'hindi');
    window.localStorage.setItem('vayu.prefs', '{}');
    window.localStorage.setItem('other.key', 'keep');
    expect(clearVayuStorage(window.localStorage)).toBe(2);
    expect(window.localStorage.getItem('vayu.language')).toBeNull();
    expect(window.localStorage.getItem('other.key')).toBe('keep');
  });
});
