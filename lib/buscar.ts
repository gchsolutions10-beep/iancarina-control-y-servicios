import "server-only";
import { db } from "@/lib/db";
import { nombreParte, normalizarCodigo } from "@/lib/validations/fichas";

/**
 * Buscador general de la barra superior: personas y empresas, vehículos, propiedades, pólizas y
 * siniestros de las empresas que el usuario ve. Las fichas fusionadas no salen; la descripción de un
 * siniestro confidencial solo se busca y se muestra donde el usuario ve datos personales.
 */
export type Resultado = { titulo: string; detalle: string; enlace: string };
export type Grupo = { id: string; titulo: string; resultados: Resultado[] };

const POR_GRUPO = 8;

export async function buscar(texto: string, empresas: string[], sensibles: string[]): Promise<Grupo[]> {
  const q = texto.trim().slice(0, 80);
  if (q.length < 2 || empresas.length === 0) return [];
  const codigo = normalizarCodigo(q);
  const contiene = { contains: q, mode: "insensitive" as const };
  const enEmpresas = { empresa: { in: empresas } };

  const [partes, vehiculos, propiedades, polizas, siniestros] = await Promise.all([
    db.partes.findMany({
      where: {
        ...enEmpresas,
        estado: { not: "fusionada" },
        OR: [{ nombres: contiene }, { apellidos: contiene }, { razon_social: contiene }, ...(codigo ? [{ identificacion_normalizada: { contains: codigo } }] : [])],
      },
      take: POR_GRUPO,
      orderBy: [{ razon_social: "asc" }, { apellidos: "asc" }],
      select: { id: true, tipo: true, nombres: true, apellidos: true, razon_social: true, tipo_identificacion: true, numero_identificacion: true, funciones: true },
    }),
    codigo
      ? db.vehiculos.findMany({
          where: { ...enEmpresas, placa_normalizada: { contains: codigo } },
          take: POR_GRUPO,
          orderBy: { placa: "asc" },
          select: { id: true, placa: true, estado: true, modelos: { select: { nombre: true, marcas: { select: { nombre: true } } } } },
        })
      : Promise.resolve([]),
    db.propiedades.findMany({ where: { ...enEmpresas, nombre: contiene }, take: POR_GRUPO, orderBy: { nombre: "asc" }, select: { id: true, nombre: true, estado: true } }),
    db.polizas.findMany({
      where: { ...enEmpresas, OR: [{ numero: contiene }, { descripcion: contiene }] },
      take: POR_GRUPO,
      orderBy: { numero: "asc" },
      select: { id: true, numero: true, partes: { select: { razon_social: true } }, ramos: { select: { nombre: true } } },
    }),
    db.siniestros.findMany({
      where: {
        ...enEmpresas,
        OR: [
          { numero_expediente: contiene },
          { numero_aseguradora: contiene },
          { descripcion: contiene, OR: [{ confidencial: false }, { empresa: { in: sensibles } }] },
        ],
      },
      take: POR_GRUPO,
      orderBy: { fecha_evento: "desc" },
      select: { id: true, empresa: true, numero_expediente: true, descripcion: true, confidencial: true, estado: true, tipos_siniestro: { select: { nombre: true } } },
    }),
  ]);

  return [
    {
      id: "personas",
      titulo: "Personas y empresas",
      resultados: partes.map((p) => ({ titulo: nombreParte(p), detalle: [`${p.tipo_identificacion}-${p.numero_identificacion}`, ...p.funciones].join(" · "), enlace: `/personas/${p.id}` })),
    },
    {
      id: "vehiculos",
      titulo: "Vehículos",
      resultados: vehiculos.map((v) => ({ titulo: v.placa, detalle: [v.modelos ? `${v.modelos.marcas.nombre} ${v.modelos.nombre}` : null, v.estado !== "activo" ? v.estado : null].filter(Boolean).join(" · "), enlace: `/activos/vehiculos/${v.id}` })),
    },
    { id: "propiedades", titulo: "Propiedades", resultados: propiedades.map((p) => ({ titulo: p.nombre, detalle: p.estado !== "activa" ? p.estado : "", enlace: `/activos/propiedades/${p.id}` })) },
    { id: "polizas", titulo: "Pólizas", resultados: polizas.map((p) => ({ titulo: p.numero, detalle: `${p.partes.razon_social ?? ""} · ${p.ramos.nombre}`, enlace: `/polizas/${p.id}` })) },
    {
      id: "siniestros",
      titulo: "Siniestros",
      resultados: siniestros.map((s) => ({
        titulo: s.numero_expediente,
        detalle: `${s.tipos_siniestro.nombre} · ${s.confidencial && !sensibles.includes(s.empresa) ? "Confidencial" : (s.descripcion ?? "").slice(0, 90)}`,
        enlace: `/siniestros/${s.id}`,
      })),
    },
  ].filter((g) => g.resultados.length > 0);
}
