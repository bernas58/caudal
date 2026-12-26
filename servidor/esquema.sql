-- Uma linha por cópia. O id é o resumo SHA-256 da morada e os dados chegam já cifrados.
CREATE TABLE IF NOT EXISTS copias (id TEXT PRIMARY KEY, revisao INTEGER NOT NULL, dados TEXT NOT NULL) WITHOUT ROWID;
