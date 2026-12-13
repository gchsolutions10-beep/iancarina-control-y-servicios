-- Reversión de 009_segmento_partes.sql (solo quita la clasificación; no toca datos de negocio).
DROP INDEX IF EXISTS cys.partes_segmento_idx;
ALTER TABLE cys.partes DROP CONSTRAINT IF EXISTS partes_segmento;
ALTER TABLE cys.partes DROP COLUMN IF EXISTS segmento;
DELETE FROM cys.app_migraciones WHERE nombre = '009_segmento_partes.sql';
