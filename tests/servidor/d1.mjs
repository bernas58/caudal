// Imita a parte da base de dados D1 que o servidor usa, com o SQLite do Node.
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
export function d1() {
  const bd = new DatabaseSync(':memory:');
  bd.exec(readFileSync('servidor/esquema.sql', 'utf8'));
  return { bd, prepare: (sql) => ({ bind: (...v) => ({
    run: async () => ({ meta: { changes: Number(bd.prepare(sql).run(...v).changes) } }),
    first: async () => bd.prepare(sql).get(...v) ?? null,
  }) }) };
}
