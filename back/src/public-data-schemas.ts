import { RIO_MUNICIPALITY_ID } from './constants.js';
const nullableString = { anyOf: [{ type: 'string' }, { type: 'null' }] };
const nullableNumber = { anyOf: [{ type: 'number' }, { type: 'null' }] };
const sourceProperties = {
  publicationId: nullableString,
  sourceId: { type: 'string' },
  name: { type: 'string' },
  provider: { type: 'string' },
  officialUrl: { type: 'string' },
  attribution: nullableString,
  usage: { type: 'string', enum: ['individual', 'aggregate', 'unknown'] },
  usageEvidenceUrl: nullableString,
  state: {
    type: 'string',
    enum: ['available', 'stale', 'unavailable', 'restricted'],
  },
  coverage: { type: 'string', enum: ['complete', 'partial', 'unknown'] },
  referenceDate: nullableString,
  publishedAt: nullableString,
  sourceUpdatedAt: nullableString,
  unresolvedCount: nullableNumber,
};
export const sourceSchema = {
  type: 'object',
  additionalProperties: false,
  required: Object.keys(sourceProperties),
  properties: sourceProperties,
};
const position = { type: 'array', items: { type: 'number' }, minItems: 2 };
const polygon = {
  type: 'array',
  items: { type: 'array', items: position, minItems: 4 },
  minItems: 1,
};
export const geometrySchema = {
  anyOf: [
    {
      type: 'object',
      required: ['type', 'coordinates'],
      properties: { type: { const: 'Point' }, coordinates: position },
    },
    {
      type: 'object',
      required: ['type', 'coordinates'],
      properties: { type: { const: 'Polygon' }, coordinates: polygon },
    },
    {
      type: 'object',
      required: ['type', 'coordinates'],
      properties: {
        type: { const: 'MultiPolygon' },
        coordinates: { type: 'array', items: polygon, minItems: 1 },
      },
    },
  ],
};
export const boundarySummarySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'name', 'municipalityId'],
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    municipalityId: { const: RIO_MUNICIPALITY_ID },
  },
};
export const boundaryDetailSchema = {
  ...boundarySummarySchema,
  required: [...boundarySummarySchema.required, 'geometry', 'provenance'],
  properties: {
    ...boundarySummarySchema.properties,
    geometry: geometrySchema,
    provenance: sourceSchema,
  },
};
export const neighborhoodOverviewSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['neighborhood', 'sources', 'calls'],
  properties: {
    neighborhood: boundarySummarySchema,
    sources: { type: 'array', items: sourceSchema },
    calls: {
      type: 'object',
      required: [
        'total',
        'topServices',
        'requestedStart',
        'requestedEnd',
        'availableStart',
        'availableEnd',
        'coverage',
      ],
      properties: {
        total: nullableNumber,
        topServices: {
          type: 'array',
          items: {
            type: 'object',
            required: ['type', 'count'],
            properties: {
              type: { type: 'string' },
              count: { type: 'integer' },
            },
          },
        },
        requestedStart: { type: 'string' },
        requestedEnd: { type: 'string' },
        availableStart: nullableString,
        availableEnd: nullableString,
        coverage: { type: 'string', enum: ['complete', 'partial', 'unknown'] },
      },
    },
  },
};
export const boundaryIdParams = {
  type: 'object',
  required: ['id'],
  properties: {
    id: { type: 'string', pattern: '^rio-neighborhood:[0-9]{3}$' },
  },
};
export const envelope = (data: object) => ({
  type: 'object',
  required: ['success', 'data'],
  properties: { success: { const: true }, data },
});
