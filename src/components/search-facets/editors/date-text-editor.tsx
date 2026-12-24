import { useEffect, useMemo } from 'react';
import type { EditorProps, FacetDef, StringFacet, Value } from '../grammar/types';
import { parseFacetValue } from '../grammar/parse';
import { valueToString } from '../grammar/stringify';
import { StringEditor } from './string-editor';

const warned = new Set<string>();

/** A plain date is always allowed; operators and ranges only when `ops` lists them. */
function isAllowed(facet: FacetDef, value: Value): boolean {
  if (facet.type !== 'date' || !facet.ops || value.kind === 'literal') return true;
  return facet.ops.includes(value.kind === 'range' ? 'range' : value.op);
}

/**
 * Fallback for a `date` facet without a `renderEditor`. It edits the value in
 * the query's own grammar (`2026-01-31`, `>=2026-01-31`, `2026-01-01..2026-01-31`),
 * so operators and ranges survive an edit without pulling in a calendar.
 */
export function DateTextEditor(props: EditorProps) {
  const { facet, value, onCommit } = props;

  useEffect(() => {
    if (warned.has(facet.name)) return;
    warned.add(facet.name);
    console.warn(
      `search-facets: date facet "${facet.name}" has no renderEditor; using a text input. Pass DateEditor from editors/date-editor for a calendar.`
    );
  }, [facet.name]);

  // StringEditor resyncs its draft when the value's identity changes, so the
  // text form has to be stable between renders.
  const text = useMemo<Value | null>(
    () => (value ? { kind: 'literal', raw: valueToString(value) } : null),
    [value]
  );
  const stringFacet: StringFacet = {
    name: facet.name,
    label: facet.label,
    negatable: facet.negatable,
    type: 'string',
  };

  return (
    <StringEditor
      {...props}
      facet={stringFacet}
      value={text}
      onCommit={(next) => {
        const parsed =
          next.value.kind === 'literal' ? parseFacetValue(next.value.raw.trim()) : null;
        if (parsed && isAllowed(facet, parsed)) onCommit({ value: parsed, negated: next.negated });
      }}
    />
  );
}
