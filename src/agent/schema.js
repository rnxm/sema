// JSON Schema (draft 2020-12) for the agent frame (src/agent/frame.js, spec §11.4).
// Pure data, so it can be handed to any validator or to a model as a response format.

const value = {
  $id: '#value',
  description: 'A word, number, literal, reference, embedded JSON, "mods head" object, or coordination',
  anyOf: [
    { type: ['string', 'number', 'boolean', 'null'] },
    { type: 'array' },
    { type: 'object', properties: { and: { type: 'array', items: { $ref: '#value' } } }, required: ['and'] },
    { type: 'object', properties: { or: { type: 'array', items: { $ref: '#value' } } }, required: ['or'] },
    { type: 'object' },
  ],
};

const nominal = {
  anyOf: [
    { $ref: '#value' },
    {
      type: 'object',
      properties: {
        is: { $ref: '#value' },
        det: { enum: ['def', 'indef', 'wh'] },
        qty: { enum: ['plural', 'all'] },
        class: { enum: ['thing', 'person', 'state', 'place'] },
        of: { $ref: '#nominal' },
        which: { $ref: '#frame' },
      },
      required: ['is'],
    },
  ],
};
const slot = { anyOf: [{ $ref: '#nominal' }, { type: 'array', items: { $ref: '#nominal' }, minItems: 2 }] };

export const AGENT_FRAME_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'SEMA agent frame (v2.0)',
  anyOf: [{ $ref: '#frame' }, { type: 'array', items: { $ref: '#frame' } }],
  $defs: {
    value,
    nominal: { $id: '#nominal', ...nominal },
    frame: {
      $id: '#frame',
      anyOf: [
        {
          type: 'object',
          properties: {
            action: { $ref: '#value' },
            neg: { const: true },
            tense: { enum: ['past', 'future'] },
            aspect: { enum: ['progressive', 'perfect'] },
            mood: { enum: ['can', 'must'] },
            subject: slot, object: slot, to: slot, from: slot, at: slot, with_tool: slot,
            manner: { anyOf: [{ $ref: '#value' }, { type: 'object', properties: { not: { $ref: '#value' } }, required: ['not'] }, { type: 'array' }] },
            that: { $ref: '#frame' },
            question: { enum: ['yes_no', 'wh'] },
          },
          required: ['action'],
          additionalProperties: false,
        },
        { type: 'object', properties: { and: { type: 'array', items: { $ref: '#frame' } } }, required: ['and'], additionalProperties: false },
        { type: 'object', properties: { or: { type: 'array', items: { $ref: '#frame' } } }, required: ['or'], additionalProperties: false },
        { type: 'object', properties: { if: { $ref: '#frame' }, then: { $ref: '#frame' } }, required: ['if', 'then'], additionalProperties: false },
      ],
    },
  },
};
