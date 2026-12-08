import { and, inArray, not, sql } from 'drizzle-orm';
import { officialCalls } from './schema.js';
import { RESTRICTED_LOCATION_SUBTYPES } from '../../shared/zeladoria.js';

const diacritics = '[\u0300-\u036f]';
const whitespace = '[\u0009-\u000d\u0020\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+';
export const normalizedSubtype = sql`btrim(regexp_replace(
  regexp_replace(normalize(lower(${officialCalls.serviceSubtype}), NFD) COLLATE "C", ${diacritics}, '', 'g'),
  ${whitespace}, ' ', 'g'))`;
export const publicCallDetails = not(inArray(normalizedSubtype, RESTRICTED_LOCATION_SUBTYPES));

export const publicCallCoordinates = and(
  publicCallDetails,
  sql`${officialCalls.latitude} BETWEEN -90 AND 90`,
  sql`${officialCalls.longitude} BETWEEN -180 AND 180`,
)!;
