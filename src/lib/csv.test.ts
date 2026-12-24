import { CSV_DIALECTS, escapeCsvField, toCsv } from './csv';

describe('escapeCsvField', () => {
  it('leaves simple values alone and empties null/undefined', () => {
    expect(escapeCsvField('Press de banca')).toBe('Press de banca');
    expect(escapeCsvField(62.5)).toBe('62.5');
    expect(escapeCsvField(true)).toBe('true');
    expect(escapeCsvField(undefined)).toBe('');
  });

  it('quotes commas, quotes and newlines', () => {
    expect(escapeCsvField('Curl, martillo')).toBe('"Curl, martillo"');
    expect(escapeCsvField('El "bueno"')).toBe('"El ""bueno"""');
    expect(escapeCsvField('a\nb')).toBe('"a\nb"');
  });
});

describe('toCsv', () => {
  it('joins rows with CRLF and starts with a BOM', () => {
    expect(toCsv(['a', 'b'], [[1, 'x,y']])).toBe('﻿a,b\r\n1,"x,y"\r\n');
  });
});

describe('Spanish Excel dialect', () => {
  const excel = CSV_DIALECTS['excel-es'];

  it('separates with ";" and writes numbers with a decimal comma', () => {
    expect(toCsv(['peso', 'ejercicio'], [[62.5, 'Curl, martillo']], excel).slice(1)).toBe(
      'peso;ejercicio\r\n62,5;Curl, martillo\r\n',
    );
  });

  it('quotes fields containing the delimiter and leaves dots in text alone', () => {
    expect(escapeCsvField('a;b', excel)).toBe('"a;b"');
    expect(escapeCsvField('v1.2', excel)).toBe('v1.2');
  });
});
