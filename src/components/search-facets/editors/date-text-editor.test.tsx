import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { parseQuery } from '../grammar/parse';
import { queryToString } from '../grammar/stringify';
import type { FacetSchema } from '../grammar/types';
import { SearchFacets } from '../search-facets';
import { DateEditor } from './date-editor';

afterEach(() => vi.restoreAllMocks());

function Harness({ schema, initial }: { schema: FacetSchema; initial: string }) {
  const [query, setQuery] = useState(() => parseQuery(initial, schema).ast);
  return (
    <>
      <SearchFacets schema={schema} value={query} onChange={setQuery} />
      <output data-testid="query">{queryToString(query)}</output>
    </>
  );
}

const openChip = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));

test('without renderEditor a date facet is edited as text, keeps its operator, and warns once', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  render(<Harness schema={[{ name: 'after', type: 'date' }]} initial="after:>=2026-01-31" />);

  openChip(/edit filter: after/i);
  const input = screen.getByRole('textbox', { name: 'after' });
  expect(input).toHaveValue('>=2026-01-31');
  fireEvent.change(input, { target: { value: '2026-02-01..2026-02-28' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(screen.getByTestId('query')).toHaveTextContent('after:2026-02-01..2026-02-28');

  openChip(/edit filter: after/i);
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('date facet "after"'));
});

test('text that is no value is not applied', () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  render(<Harness schema={[{ name: 'day', type: 'date' }]} initial="day:2026-01-31" />);
  openChip(/edit filter: day/i);
  fireEvent.change(screen.getByRole('textbox', { name: 'day' }), { target: { value: '>=' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(screen.getByTestId('query')).toHaveTextContent('day:2026-01-31');
});

test.each(['<=2026-02-01', '2026-02-01..2026-02-28'])(
  'an operator the facet does not list is not applied: %s',
  (text) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const schema: FacetSchema = [{ name: 'since', type: 'date', ops: ['gte'] }];
    render(<Harness schema={schema} initial="since:>=2026-01-31" />);
    openChip(/edit filter: since/i);
    const input = screen.getByRole('textbox', { name: 'since' });
    fireEvent.change(input, { target: { value: text } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByTestId('query')).toHaveTextContent('since:>=2026-01-31');

    fireEvent.change(input, { target: { value: '>=2026-03-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByTestId('query')).toHaveTextContent('since:>=2026-03-01');
  }
);

test('DateEditor passed through renderEditor shows the calendar and does not warn', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const schema: FacetSchema = [
    { name: 'on', type: 'date', renderEditor: (props) => <DateEditor {...props} /> },
  ];
  render(<Harness schema={schema} initial="on:2026-01-31" />);
  openChip(/edit filter: on/i);
  expect(screen.getByRole('grid')).toBeInTheDocument();
  expect(warn).not.toHaveBeenCalled();
});
