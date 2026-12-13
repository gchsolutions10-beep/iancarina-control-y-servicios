import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { AyudaModulo } from "@/components/ayuda/ayuda-modulo";
import { Encabezado, Insignia, Tabla } from "@/components/fichas/piezas";
import { SelectFiltro, TextoFiltro } from "@/components/reportes/campo-filtro";
import { FormularioFiltros } from "@/components/reportes/formulario-filtros";
import { Paginacion } from "@/components/reportes/paginacion";
import { claseBoton } from "@/components/ui/boton";
import { requerirSesion } from "@/lib/auth/dal";
import { guia } from "@/lib/ayuda/guias";
import { listarPartes, POR_PAGINA } from "@/lib/fichas/datos";
import { enlace, leerFiltros } from "@/lib/fichas/filtros";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Personas" };

const SEGMENTOS = [
  { valor: "", etiqueta: "Internos", titulo: "Socios, trabajadores y empresas del grupo" },
  { valor: "externo", etiqueta: "Externos", titulo: "Aseguradoras, corredores, talleres, transportistas y otros terceros" },
  { valor: "todos", etiqueta: "Todos", titulo: "Internos y externos" },
] as const;

export default async function Personas({ searchParams }: PageProps<"/personas/fichas">) {
  const usuario = await requerirSesion();
  const params = await searchParams;
  const f = await leerFiltros(usuario, params);
  // Por defecto se ven los internos (lo que más se consulta); «todos» quita el filtro.
  const vista = params.segmento === "externo" || params.segmento === "todos" ? params.segmento : "";
  const segmento = vista === "todos" ? "" : vista === "externo" ? "externo" : "interno";
  if (f.opcionesEmpresa.length === 0) redirect("/sin-acceso");
  const tipo = f.tipo === "natural" || f.tipo === "juridica" ? f.tipo : "";
  const { total, porSegmento, filas } = await listarPartes({ empresas: f.empresas, q: f.q, tipo, segmento, pagina: f.pagina });
  const cuenta = { "": porSegmento.interno, externo: porSegmento.externo, todos: porSegmento.interno + porSegmento.externo };
  const base = "/personas/fichas";

  return (
    <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <Encabezado
        titulo="Personas y empresas"
        subtitulo={`${total} fichas`}
        ayuda={<AyudaModulo guia={guia("personas")} />}
        acciones={
          f.empresasRegistrar.length > 0 && (
            <Link href="/personas/nueva" className={claseBoton("primario", "lg")}>
              <Plus className="size-4" aria-hidden /> Nueva ficha
            </Link>
          )
        }
      />
      <nav data-recorrido="segmento" aria-label="Internos o externos" className="mb-4 flex max-w-full flex-wrap gap-1 rounded-2xl border border-borde bg-superficie p-1 shadow-xs sm:w-max sm:rounded-full">
        {SEGMENTOS.map((s) => {
          const sel = vista === s.valor;
          return (
            <Link
              key={s.valor}
              href={enlace(base, { q: f.q, tipo, empresa: f.empresa, segmento: s.valor })}
              title={s.titulo}
              aria-current={sel ? "true" : undefined}
              className={cn("rounded-full px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors", sel ? "bg-tinta font-medium text-fondo" : "text-tinta-suave hover:text-tinta")}
            >
              {s.etiqueta} <span className="ml-1 font-semibold tabular-nums">{cuenta[s.valor]}</span>
            </Link>
          );
        })}
      </nav>
      <FormularioFiltros accion={base} etiqueta="Filtrar personas">
        {vista && <input type="hidden" name="segmento" value={vista} />}
        <TextoFiltro nombre="q" etiqueta="Buscar" valor={f.q} placeholder="Nombre, razón social o identificación" />
        <SelectFiltro nombre="tipo" etiqueta="Tipo" valor={tipo} opciones={[{ valor: "natural", etiqueta: "Personas naturales" }, { valor: "juridica", etiqueta: "Empresas (jurídicas)" }]} />
        {f.opcionesEmpresa.length > 1 && <SelectFiltro nombre="empresa" etiqueta="Empresa" valor={f.empresa} opciones={f.opcionesEmpresa} todos="Todas" />}
      </FormularioFiltros>
      <div className="mt-5">
        <Tabla
          columnas={["Nombre", "Identificación", "Tipo", ...(vista === "todos" ? ["Segmento"] : []), ...(f.opcionesEmpresa.length > 1 ? ["Empresa"] : []), "Estado"]}
          vacio={segmento === "interno" && porSegmento.externo > 0 ? `No hay internos con estos filtros; hay ${porSegmento.externo} entre los externos.` : "No hay fichas con estos filtros."}
          filas={filas.map((p) => [
            <Link key="n" href={`/personas/${p.id}`} className="font-medium text-marca-700 hover:underline dark:text-marca-400">
              {p.nombre}
            </Link>,
            `${p.tipo_identificacion}-${p.numero_identificacion}`,
            p.tipo === "natural" ? "Natural" : `Jurídica${p.funciones.length ? ` · ${p.funciones.join(", ")}` : ""}`,
            ...(vista === "todos" ? [p.segmento === "externo" ? "Externo" : "Interno"] : []),
            ...(f.opcionesEmpresa.length > 1 ? [f.nombreEmpresa(p.empresa)] : []),
            <Insignia key="e" estado={p.estado} />,
          ])}
        />
      </div>
      <div className="mt-4">
        <Paginacion pagina={f.pagina} porPagina={POR_PAGINA} total={total} enlace={(n) => enlace(base, { q: f.q, tipo, empresa: f.empresa, segmento: vista, pagina: n })} />
      </div>
    </main>
  );
}
