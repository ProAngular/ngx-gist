import * as io from 'io-ts';

function isString(value: unknown): value is string {
  return typeof value === 'string' || value instanceof String;
}

/** Checks for a string with something else than whitespace in it. */
export function isNonEmptyString(value: unknown): value is string {
  return isString(value) && value.trim().length > 0;
}

/** Checks for an array with only strings. An empty array counts too. */
export function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item: unknown): boolean => typeof item === 'string')
  );
}

/** Checks for anything but `null` and `undefined`, so `0` and `''` pass. */
export function isNonEmptyValue<T>(value: T): value is NonNullable<T> {
  return value !== null && value !== undefined;
}

/**
 * Plain io-ts codec for `Date` instances. It replaces the `date` codec that
 * used to come from `io-ts-types`.
 */
export const dateCodec = new io.Type<Date, Date, unknown>(
  'Date',
  (value: unknown): value is Date => value instanceof Date,
  (value: unknown, context: io.Context): io.Validation<Date> =>
    value instanceof Date ? io.success(value) : io.failure(value, context),
  io.identity,
);

/** Decodes a JSON string to the value in it, and encodes it back. */
export const parsedJsonFromStringCodec = new io.Type<unknown, string, string>(
  'ParsedJSONFromString',
  (_value: unknown): _value is unknown => true,
  (stringValue: string, context: io.Context): io.Validation<unknown> => {
    try {
      const parsed: unknown = JSON.parse(stringValue);

      return io.success(parsed);
    } catch {
      return io.failure(stringValue, context);
    }
  },
  (unknownValue: unknown): string => JSON.stringify(unknownValue),
);

/**
 * Builds a decoder that returns `null` for a value the codec rejects.
 *
 * @template A - What the codec decodes to
 * @template I - What the decoder takes
 * @template O - What the codec encodes to
 */
export function decodeValueElseNull<A, I, O = unknown>(
  codec: io.Type<A, O, I>,
): (value: I) => A | null {
  return (value: I): A | null => {
    const result: io.Validation<A> = codec.decode(value);

    return result._tag === 'Right' ? result.right : null;
  };
}
