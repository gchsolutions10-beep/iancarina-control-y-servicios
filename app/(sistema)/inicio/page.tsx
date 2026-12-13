import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ChevronRight, FileText, HandCoins, LayoutDashboard, Plus, Wallet } from "lucide-react";
import { PrimerosPasos } from "@/components/ayuda/primeros-pasos";
import { Encabezado } from "@/components/fichas/piezas";
import { Indicador } from "@/components/polizas/piezas";
import { PorMoneda } from "@/components/reportes/por-moneda";
import { RecordarDesplazamiento } from "@/components/sistema/recordar-desplazamiento";
import { claseBoton } from "@/components/ui/boton";
import { requerirSesion } from "@/lib/auth/dal";
import { areasVisibles } from "@/lib/auth/areas-visibles";
import { avisosDe } from "@/lib/avisos/fuentes";
import { ID_PRIMEROS_PASOS, primerosPasos } from "@/lib/ayuda/primeros-pasos";
import { db } from "@/lib/db";
import { empresasDe } from "@/lib/fichas/acceso";
import { formatearEntero, formatearFechaLarga } from "@/lib/formato";
import { datosTablero } from "@/lib/reportes/tablero";
import { ahoraPlanta, hoyPlanta } from "@/lib/tiempo";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Inicio" };

const ICONO = { poliza: FileText, prima: Wallet, cobro: HandCoins, siniestro: AlertTriangle } as const;
const plural = (n: number, uno: string, varios: string) => `${formatearEntero(n)} ${n === 1 ? uno : varios}`;

/** Inicio: lo que necesita atención hoy (alerta, cifras clave, lo que vence) y los primeros pasos. */
export default async function Inicio() {
  const usuario = await requerirSesion();
  const empresas = empresasDe(usuario, "seguros.ver");
  const hora = ahoraPlanta().getUTCHours();
  const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
  const primerNombre = usuario.nombre.split(" ")[0];
  const registra = empresasDe(usuario, "seguros.registrar").length > 0;

  const oculto = await db.app_recorridos_vistos.findUnique({ where: { id_usuario_recorrido: { id_usuario: usuario.id, recorrido: ID_PRIMEROS_PASOS } } });
  const [pasos, avisos, d] = await Promise.all([
    oculto ? null : primerosPasos(usuario),
    empresas.length ? avisosDe(usuario) : Promise.resolve([]),
    empresas.length ? datosTablero(empresas, empresasDe(usuario, "personas.datos_sensibles"), hoyPlanta(), "") : Promise.resolve(null),
  ]);
  const mostrarPasos = pasos && pasos.some((p) => p.hecho === false);
  const vencidos = (tipo: string) => avisos.filter((a) => a.tipo === tipo && a.gravedad === "vencido").length;
  const alerta = [
    vencidos("prima") && plural(vencidos("prima"), "prima vencida", "primas vencidas"),
    vencidos("poliza") && plural(vencidos("poliza"), "póliza vencida sin renovar", "pólizas vencidas sin renovar"),
    vencidos("cobro") && plural(vencidos("cobro"), "cobro vencido", "cobros vencidos"),
    vencidos("siniestro") && plural(vencidos("siniestro"), "siniestro sin movimiento", "siniestros sin movimiento"),
  ].filter(Boolean) as string[];
  const accesos = areasVisibles(usuario).flatMap((a) => a.secciones.flatMap((s) => s.modulos)).filter((m) => m.ruta);

  return (
    <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <RecordarDesplazamiento clave="inicio" />
      <Encabezado
        antetitulo={<span className="first-letter:uppercase">{formatearFechaLarga(new Date())}</span>}
        titulo={`${saludo}, ${primerNombre}`}
        subtitulo={empresas.length ? "Esto es lo que necesita atención hoy." : undefined}
        acciones={
          empresas.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Link href="/reportes/tablero" className={claseBoton("secundario", "lg")}>
                <LayoutDashboard className="size-4" aria-hidden /> Ver tablero
              </Link>
              {registra && (
                <Link href="/polizas/nueva" className={claseBoton("primario", "lg")}>
                  <Plus className="size-4" aria-hidden /> Nueva póliza
                </Link>
              )}
            </div>
          )
        }
      />

      {alerta.length > 0 && (
        <div role="status" className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-marca-200 bg-marca-50 px-4 py-3 text-sm text-marca-900 dark:border-marca-900 dark:bg-marca-950/40 dark:text-marca-200">
          <AlertTriangle className="size-4 shrink-0 text-marca-600 dark:text-marca-400" aria-hidden />
          <span className="min-w-0 flex-1">
            <b>Atención:</b> {alerta.join(", ")}.
          </span>
          <Link href="/finanzas/primas?estado=vencida" className={claseBoton("secundario", "md")}>
            Ver primas vencidas
          </Link>
        </div>
      )}

      {d && (
        <div data-recorrido="indicadores" className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <Indicador destacado etiqueta="Prima de las vigencias en curso" valor={<PorMoneda valores={d.prima} sinDecimales />} detalle={`${plural(d.polizasVigentes, "póliza", "pólizas")} · ${plural(d.asegurados, "asegurado", "asegurados")}`} />
          <Indicador etiqueta="Suma asegurada" valor={<PorMoneda valores={d.suma} sinDecimales />} detalle="Lo que está cubierto hoy" />
          <Indicador tono={Object.keys(d.porPagarVencido).length ? "error" : "ok"} etiqueta="Primas vencidas" valor={<PorMoneda valores={d.porPagarVencido} sinDecimales />} detalle="Por pagar a las aseguradoras" />
          <Indicador tono="ok" etiqueta="Por cobrar" valor={<PorMoneda valores={d.porCobrar} sinDecimales />} detalle="Reembolsos y devoluciones" />
          <Indicador tono={d.sinMovimiento ? "aviso" : "info"} etiqueta="Siniestros abiertos" valor={formatearEntero(d.siniestrosAbiertos)} detalle={`${formatearEntero(d.sinMovimiento)} sin movimiento`} />
        </div>
      )}

      <div className={cn("grid items-start gap-4", (mostrarPasos || empresas.length > 0) && "xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]")}>
        {empresas.length > 0 && (
          <section data-recorrido="vence-pronto" className="rounded-xl border border-borde bg-superficie p-5 shadow-xs" aria-labelledby="vence">
            <h2 id="vence" className="font-semibold text-tinta">Vence pronto</h2>
            <p className="mt-0.5 text-sm text-tinta-suave">Primas, pólizas, cobros y siniestros que piden atención</p>
            {avisos.length === 0 ? (
              <p className="mt-4 rounded-lg bg-superficie-2 px-4 py-6 text-center text-sm text-tinta-suave">Todo al día.</p>
            ) : (
              <ul className="mt-3 divide-y divide-borde">
                {avisos.slice(0, 7).map((a) => {
                  const Icono = ICONO[a.tipo];
                  return (
                    <li key={a.id}>
                      <Link href={a.enlace} className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-superficie-2">
                        <Icono className={cn("size-4 shrink-0", a.gravedad === "vencido" ? "text-error" : "text-aviso")} aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-tinta">{a.titulo}</span>
                          <span className="block truncate text-xs text-tinta-tenue">{a.detalle}</span>
                        </span>
                        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", a.gravedad === "vencido" ? "bg-error/10 text-error" : "bg-aviso/15 text-tinta")}>
                          {a.gravedad === "vencido" ? "Vencido" : "Próximo"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
        {mostrarPasos ? (
          <PrimerosPasos pasos={pasos} />
        ) : (
          accesos.length > 0 && (
            <section data-recorrido="modulos" className="rounded-xl border border-borde bg-superficie p-5 shadow-xs" aria-labelledby="accesos">
              <h2 id="accesos" className="font-semibold text-tinta">Accesos rápidos</h2>
              <ul className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-2">
                {accesos.map((m) => (
                  <li key={m.id}>
                    <Link href={m.ruta!} className="group flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm text-tinta-suave hover:bg-superficie-2 hover:text-tinta">
                      <m.icono className="size-4 shrink-0 text-marca-600 dark:text-marca-400" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{m.nombre}</span>
                      <ChevronRight className="size-3.5 text-tinta-tenue opacity-0 group-hover:opacity-100" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )
        )}
        {!empresas.length && !mostrarPasos && (
          <div className="rounded-xl border border-dashed border-borde-fuerte bg-superficie px-6 py-14 text-center">
            <p className="font-medium text-tinta">Todavía no tienes módulos asignados</p>
            <p className="mt-1 text-sm text-tinta-suave">Pide al administrador que te asigne un rol.</p>
          </div>
        )}
      </div>
    </main>
  );
}
