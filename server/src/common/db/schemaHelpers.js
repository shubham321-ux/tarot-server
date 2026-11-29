// Tiny builders for MongoDB $jsonSchema (server-side validation).
// Mongo uses `bsonType` instead of JSON-schema `type`.

export const oid = { bsonType: 'objectId' };
export const bool = { bsonType: 'bool' };
export const date = { bsonType: 'date' };

/** Allow null as well (Mongoose can store null for cleared optional fields). */
export const nullable = (s) => ({
  ...s,
  bsonType: [].concat(s.bsonType, 'null'),
  ...(s.enum && { enum: [...s.enum, null] }),
});

export const str = (max, min = 0) => ({ bsonType: 'string', maxLength: max, ...(min > 0 && { minLength: min }) });
export const optStr = (max) => nullable(str(max));
export const enumOf = (values) => ({ bsonType: 'string', enum: [...values] });

/** Whole number (stored as int/long/double in Mongo, so we test with multipleOf). */
export const int = (min = 0, max) => ({ bsonType: 'number', multipleOf: 1, minimum: min, ...(max !== undefined && { maximum: max }) });
export const num = (min = 0, max) => ({ bsonType: 'number', minimum: min, ...(max !== undefined && { maximum: max }) });

/** Money is ALWAYS whole paise. */
export const paise = int(0, 1_000_000_000_000);

export const arrayOf = (items, opts = {}) => ({ bsonType: 'array', items, ...opts });

/** Sub-document: unknown keys are rejected. */
export const object = (properties, required = []) => ({
  bsonType: 'object',
  additionalProperties: false,
  properties,
  ...(required.length && { required }),
});

/** Top-level document: adds the fields Mongo/Mongoose always write. */
export const doc = (properties, required = []) =>
  object({ _id: oid, __v: int(0), createdAt: date, updatedAt: date, ...properties }, required);

/** { $jsonSchema, $expr? } -> the object passed to MongoDB as `validator`. */
export const buildValidator = ({ jsonSchema, expr }) => ({ $jsonSchema: jsonSchema, ...(expr && { $expr: expr }) });
