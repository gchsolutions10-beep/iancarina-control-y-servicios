/**
 * Menú lateral: qué opción se marca como activa en cada pantalla (lógica pura, probada en
 * tests/menu.test.ts). Las fichas y formularios no están en el menú: se marca la opción de su lista.
 */

export type ItemMenu = { id: string; ruta: string; activoEn?: string[] };

const segmentos = (ruta: string) => ruta.split("?")[0].split("/").filter(Boolean);
const consulta = (ruta: string) => new URLSearchParams(ruta.split("?")[1] ?? "");

/**
 * Orden de preferencia:
 * 1. Misma ruta y misma consulta (Transporte contratado es /siniestros/lista?sujeto=transporte).
 * 2. Misma ruta sin consulta propia.
 * 3. Una ruta de `activoEn` que empieza la ruta actual (cada reporte → «Reportes»).
 * 4. La opción que comparte más segmentos desde el inicio (/polizas/periodos/12 → Pólizas);
 *    a igualdad, la primera del menú.
 */
export function itemActivo(items: ItemMenu[], ruta: string, busqueda = ""): string | null {
  const actual = segmentos(ruta);
  const params = new URLSearchParams(busqueda);
  const mismaRuta = items.filter((i) => segmentos(i.ruta).join("/") === actual.join("/"));
  const conConsulta = mismaRuta.find((i) => {
    const q = consulta(i.ruta);
    return [...q.keys()].length > 0 && [...q.entries()].every(([k, v]) => params.get(k) === v);
  });
  if (conConsulta) return conConsulta.id;
  const sinConsulta = mismaRuta.find((i) => !i.ruta.includes("?"));
  if (sinConsulta) return sinConsulta.id;
  if (mismaRuta[0]) return mismaRuta[0].id;

  const porPrefijo = items.find((i) => i.activoEn?.some((p) => ruta === p || ruta.startsWith(`${p}/`)));
  if (porPrefijo) return porPrefijo.id;

  let mejor: { id: string; n: number } | null = null;
  for (const i of items) {
    const s = segmentos(i.ruta);
    let n = 0;
    while (n < s.length && n < actual.length && s[n] === actual[n]) n++;
    if (n > 0 && (!mejor || n > mejor.n)) mejor = { id: i.id, n };
  }
  return mejor?.id ?? null;
}

/** Iniciales para el avatar del usuario («ADMINISTRADOR» → «AD», «Ana Pérez» → «AP»). */
export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}
