"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Pestana = { id: string; titulo: string; cuenta?: number; contenido: ReactNode };

/** Evento con el que el recorrido guiado pide mostrar la pestaña que contiene su elemento. */
export const EVENTO_MOSTRAR_PESTANA = "pestana:mostrar";

/**
 * Pestañas de una ficha. Todos los paneles quedan en la página (ocultos los que no se ven), así el
 * recorrido guiado y la búsqueda del navegador los encuentran. La pestaña elegida va en el ancla de
 * la dirección (#asegurados) para que un recargo o un enlace vuelvan a la misma.
 */
const suscribirAncla = (aviso: () => void) => {
  window.addEventListener("hashchange", aviso);
  return () => window.removeEventListener("hashchange", aviso);
};
const leerAncla = () => decodeURIComponent(window.location.hash.slice(1));

export function Pestanas({ pestanas }: { pestanas: Pestana[] }) {
  const base = useId();
  const [elegida, setActiva] = useState<string | null>(null);
  const ancla = useSyncExternalStore(suscribirAncla, leerAncla, () => "");
  const existe = (id: string | null) => id !== null && pestanas.some((p) => p.id === id);
  const activa = existe(elegida) ? elegida : existe(ancla) ? ancla : pestanas[0]?.id;
  const botones = useRef<(HTMLButtonElement | null)[]>([]);
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mostrar = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (!pestanas.some((p) => p.id === id)) return;
      // El recorrido mide en el mismo instante: el panel se muestra ya en el DOM y React lo alcanza después.
      contenedor.current?.querySelectorAll<HTMLElement>(":scope > [data-pestana]").forEach((panel) => (panel.hidden = panel.dataset.pestana !== id));
      setActiva(id);
    };
    window.addEventListener(EVENTO_MOSTRAR_PESTANA, mostrar);
    return () => window.removeEventListener(EVENTO_MOSTRAR_PESTANA, mostrar);
    // Solo cambian los ids si cambian las pestañas disponibles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pestanas.map((p) => p.id).join()]);

  const elegir = (id: string) => {
    setActiva(id);
    history.replaceState(history.state, "", `#${id}`);
  };

  const teclado = (e: KeyboardEvent, i: number) => {
    const destino = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? pestanas.length - 1 : null;
    if (destino === null) return;
    e.preventDefault();
    const j = (destino + pestanas.length) % pestanas.length;
    elegir(pestanas[j].id);
    botones.current[j]?.focus();
  };

  return (
    <div ref={contenedor} data-recorrido="pestanas">
      <div role="tablist" aria-label="Partes de la ficha" className="mb-4 flex gap-1 overflow-x-auto border-b border-borde [scrollbar-width:none]">
        {pestanas.map((p, i) => {
          const sel = p.id === activa;
          return (
            <button
              key={p.id}
              ref={(el) => {
                botones.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-t-${p.id}`}
              aria-selected={sel}
              aria-controls={`${base}-p-${p.id}`}
              tabIndex={sel ? 0 : -1}
              data-recorrido={`pestana-${p.id}`}
              onClick={() => elegir(p.id)}
              onKeyDown={(e) => teclado(e, i)}
              className={cn(
                "-mb-px flex flex-none items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors",
                sel ? "border-marca-600 text-marca-700 dark:border-marca-400 dark:text-marca-300" : "border-transparent text-tinta-suave hover:text-tinta",
              )}
            >
              {p.titulo}
              {p.cuenta !== undefined && (
                <span className={cn("rounded-full px-1.5 py-px text-[11px] tabular-nums", sel ? "bg-marca-50 text-marca-700 dark:bg-marca-950/50 dark:text-marca-300" : "bg-superficie-2 text-tinta-suave")}>{p.cuenta}</span>
              )}
            </button>
          );
        })}
      </div>
      {pestanas.map((p) => (
        <div key={p.id} role="tabpanel" id={`${base}-p-${p.id}`} aria-labelledby={`${base}-t-${p.id}`} data-pestana={p.id} hidden={p.id !== activa} className="flex flex-col gap-6">
          {p.contenido}
        </div>
      ))}
    </div>
  );
}
