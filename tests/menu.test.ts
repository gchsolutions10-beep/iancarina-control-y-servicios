import assert from "node:assert/strict";
import { test } from "node:test";
import { iniciales, itemActivo } from "../lib/menu";
import { AREAS } from "../lib/modulos";

const items = [
  { id: "inicio", ruta: "/inicio" },
  ...AREAS.flatMap((a) => a.secciones.flatMap((s) => s.modulos)).filter((m) => m.ruta).map((m) => ({ id: m.id, ruta: m.ruta!, activoEn: m.activoEn })),
  { id: "usuarios", ruta: "/admin/usuarios" },
  { id: "programador", ruta: "/admin/base-datos" },
];

test("la opción activa sale de la ruta, la consulta y la ficha", () => {
  assert.equal(itemActivo(items, "/inicio"), "inicio");
  assert.equal(itemActivo(items, "/polizas/lista"), "polizas");
  assert.equal(itemActivo(items, "/polizas/periodos/12"), "polizas");
  assert.equal(itemActivo(items, "/polizas/renovaciones"), "renovaciones");
  assert.equal(itemActivo(items, "/siniestros/lista", "sujeto=transporte"), "transporte");
  assert.equal(itemActivo(items, "/siniestros/lista", "estado=abierto"), "siniestros");
  assert.equal(itemActivo(items, "/siniestros/22"), "siniestros");
  assert.equal(itemActivo(items, "/finanzas/primas", "ver=cobrar"), "cuentas-por-cobrar");
  assert.equal(itemActivo(items, "/finanzas/primas"), "primas-por-pagar");
  assert.equal(itemActivo(items, "/activos/vehiculos/3"), "vehiculos");
  assert.equal(itemActivo(items, "/activos/propiedades/nueva"), "propiedades");
  assert.equal(itemActivo(items, "/reportes/tablero"), "tablero");
  assert.equal(itemActivo(items, "/reportes/obligaciones"), "reportes");
  assert.equal(itemActivo(items, "/reportes/ceco"), "detalle-ceco");
  assert.equal(itemActivo(items, "/admin/usuarios/5"), "usuarios");
  assert.equal(itemActivo(items, "/admin/base-datos/tablas"), "programador");
  assert.equal(itemActivo(items, "/cuenta/clave"), null);
});

test("iniciales del avatar", () => {
  assert.equal(iniciales("ADMINISTRADOR"), "AD");
  assert.equal(iniciales("Ana María Pérez"), "AP");
  assert.equal(iniciales(" "), "?");
});
