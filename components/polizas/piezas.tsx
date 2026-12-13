import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Filtros por estado arriba de un listado (vencidas, por vencer, vigentes…), como píldoras con su
 * cantidad. Cada una filtra el listado y se vuelve a pulsar para quitar el filtro. Cuentan con los
 * demás filtros aplicados; las que piden atención muestran el número en rojo o ámbar.
 */
export function TarjetasControl({ tarjetas, activo, enlace }: {
  tarjetas: { valor: string; etiqueta: string; n: number; tono?: "baja" | "aviso" | "ok" | "neutro" }[];
  activo: string;
  enlace: (estado: string) => string;
}) {
  const total = tarjetas.reduce((s, t) => s + t.n, 0);
  return (
    <nav data-recorrido="tarjetas" aria-label="Filtrar por estado" className="mb-4 flex max-w-full flex-wrap gap-1 rounded-2xl border border-borde bg-superficie p-1 shadow-xs sm:w-max sm:rounded-full">
      <Link
        href={enlace("")}
        aria-current={activo === "" ? "true" : undefined}
        className={cn("rounded-full px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors", activo === "" ? "bg-tinta font-medium text-fondo" : "text-tinta-suave hover:text-tinta")}
      >
        Todos <span className="ml-1 font-semibold tabular-nums">{total}</span>
      </Link>
      {tarjetas.map((t) => {
        const seleccionada = activo === t.valor;
        return (
          <Link
            key={t.valor}
            href={enlace(seleccionada ? "" : t.valor)}
            aria-current={seleccionada ? "true" : undefined}
            className={cn("rounded-full px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors", seleccionada ? "bg-tinta font-medium text-fondo" : "text-tinta-suave hover:text-tinta")}
          >
            {t.etiqueta}
            <span
              className={cn(
                "ml-1.5 font-semibold tabular-nums",
                !seleccionada && t.n > 0 && t.tono === "baja" && "text-error",
                !seleccionada && t.n > 0 && t.tono === "aviso" && "text-aviso",
              )}
            >
              {t.n}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

const BORDE: Record<string, string> = { info: "border-l-viz-a", ok: "border-l-exito", aviso: "border-l-aviso", error: "border-l-error", neutro: "border-l-borde-fuerte" };

/**
 * Indicador (cifra clave): etiqueta, valor grande y detalle. Lleva un borde de color según lo que
 * indica (`tono`); el principal de la pantalla va `destacado`, en rojo de la marca.
 */
export function Indicador({ etiqueta, valor, detalle, tono = "info", destacado }: {
  etiqueta: string;
  valor: ReactNode;
  detalle?: ReactNode;
  tono?: "info" | "ok" | "aviso" | "error" | "neutro";
  destacado?: boolean;
}) {
  return (
    <div
      className={cn(
        "min-w-0 px-4 py-3 shadow-xs",
        destacado ? "rounded-xl bg-marca-600 text-white" : cn("rounded-r-xl border border-l-4 border-borde bg-superficie", BORDE[tono]),
      )}
    >
      <p className={cn("text-xs", destacado ? "text-white/85" : "text-tinta-suave")}>{etiqueta}</p>
      <div className={cn("mt-1 text-lg font-semibold tracking-tight break-words tabular-nums sm:text-[22px]", destacado ? "text-white" : "text-tinta")}>{valor}</div>
      {detalle && <p className={cn("mt-0.5 text-xs", destacado ? "text-white/85" : "text-tinta-tenue")}>{detalle}</p>}
    </div>
  );
}

/** Marca «Propuesta»: regla de mercado autorizada por GCH, aún no confirmada con el contrato. */
export function MarcaPropuesta() {
  return <span className="rounded bg-aviso/15 px-1.5 py-0.5 text-[11px] font-medium text-tinta">Propuesta</span>;
}
