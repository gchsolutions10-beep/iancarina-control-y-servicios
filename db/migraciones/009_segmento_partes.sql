-- =============================================================================
-- 009 · Segmento de personas y empresas: internos y externos
-- Internos: la gente y las empresas del grupo (socios, trabajadores, filiales): lo que más se consulta.
-- Externos: terceros (aseguradoras, corredores, talleres, transportistas…). La lista de Personas
-- muestra los internos por defecto. Es una clasificación para buscar: no cambia ningún cálculo.
-- =============================================================================
ALTER TABLE cys.partes ADD COLUMN IF NOT EXISTS segmento varchar(10) NOT NULL DEFAULT 'interno';
ALTER TABLE cys.partes DROP CONSTRAINT IF EXISTS partes_segmento;
ALTER TABLE cys.partes ADD CONSTRAINT partes_segmento CHECK (segmento IN ('interno', 'externo'));

-- Las fichas con una función de tercero (aseguradora, corredor, taller, transportista) son externas.
UPDATE cys.partes SET segmento = 'externo' WHERE cardinality(funciones) > 0 AND segmento = 'interno';

CREATE INDEX IF NOT EXISTS partes_segmento_idx ON cys.partes (empresa, segmento) WHERE estado <> 'fusionada';
