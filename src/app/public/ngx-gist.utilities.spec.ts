import * as io from 'io-ts';

import {
  dateCodec,
  decodeValueElseNull,
  isNonEmptyString,
  isNonEmptyValue,
  isStringArray,
  parsedJsonFromStringCodec,
} from './ngx-gist.utilities';

describe('isNonEmptyString', (): void => {
  it('accepts only strings with text', (): void => {
    expect(isNonEmptyString('a')).toBe(true);
    expect(isNonEmptyString('')).toBe(false);
    expect(isNonEmptyString('   ')).toBe(false);
    expect(isNonEmptyString(1)).toBe(false);
    expect(isNonEmptyString(null)).toBe(false);
  });
});

describe('isStringArray', (): void => {
  it('accepts only arrays of strings', (): void => {
    expect(isStringArray(['a', 'b'])).toBe(true);
    expect(isStringArray([])).toBe(true);
    expect(isStringArray(['a', 1])).toBe(false);
    expect(isStringArray('a')).toBe(false);
  });
});

describe('isNonEmptyValue', (): void => {
  it('rejects only null and undefined', (): void => {
    expect(isNonEmptyValue(0)).toBe(true);
    expect(isNonEmptyValue('')).toBe(true);
    expect(isNonEmptyValue(null)).toBe(false);
    expect(isNonEmptyValue(undefined)).toBe(false);
  });
});

describe('dateCodec', (): void => {
  it('accepts only Date instances', (): void => {
    const date: Date = new Date('2024-01-01T00:00:00.000Z');

    expect(dateCodec.is(date)).toBe(true);
    expect(dateCodec.is('2024-01-01')).toBe(false);
    expect(dateCodec.decode(date)._tag).toBe('Right');
    expect(dateCodec.decode('2024-01-01')._tag).toBe('Left');
    expect(dateCodec.decode(null)._tag).toBe('Left');
    expect(dateCodec.encode(date)).toBe(date);
  });
});

describe('parsedJsonFromStringCodec', (): void => {
  it('parses JSON', (): void => {
    expect(decodeValueElseNull(parsedJsonFromStringCodec)('{"a":1}')).toEqual({
      a: 1,
    });
  });

  it('rejects anything else', (): void => {
    expect(parsedJsonFromStringCodec.decode('{oops')._tag).toBe('Left');
  });

  it('writes JSON', (): void => {
    expect(parsedJsonFromStringCodec.encode({ a: 1 })).toBe('{"a":1}');
  });

  it('allows any value, because JSON can hold anything', (): void => {
    expect(parsedJsonFromStringCodec.is(null)).toBe(true);
  });
});

describe('decodeValueElseNull', (): void => {
  it('returns the value, or null when the codec rejects it', (): void => {
    const decode: (value: unknown) => null | number = decodeValueElseNull(
      io.number,
    );

    expect(decode(5)).toBe(5);
    expect(decode('5')).toBeNull();
  });
});
