import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Encabezado } from "@/components/fichas/piezas";
import { requerirSesion } from "@/lib/auth/dal";
import { buscar } from "@/lib/buscar";
import { empresasDe } from "@/lib/fichas/acceso";

export const metadata: Metadata = { title: "Buscar" };

/** Resultados del buscador de la barra superior, agrupados por tipo de ficha. */
export default async function Buscar({ searchParams }: PageProps<"/buscar">) {
  const usuario = await requerirSesion();
  const empresas = empresasDe(usuario, "seguros.ver");
  if (empresas.length === 0) redirect("/sin-acceso");
  const q = typeof (await searchParams).q === "string" ? String((await searchParams).q) : "";
  const grupos = await buscar(q, empresas, empresasDe(usuario, "personas.datos_sensibles"));
  const total = grupos.reduce((s, g) => s + g.resultados.length, 0);

  return (
    <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <Encabezado titulo={q ? `Resultados para «${q}»` : "Buscar"} subtitulo={q.trim().length < 2 ? "Escriba al menos 2 letras en el buscador de arriba: placa, número de póliza, nombre, cédula o expediente." : `${total} resultados`} />
      {q.trim().length >= 2 && total === 0 && (
        <p className="rounded-xl border border-dashed border-borde-fuerte bg-superficie px-4 py-8 text-center text-sm text-tinta-suave">
          No se encontró nada. Pruebe con parte de la placa, del número de póliza o del nombre.
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {grupos.map((g) => (
          <section key={g.id} className="rounded-xl border border-borde bg-superficie p-4 shadow-xs" aria-labelledby={`g-${g.id}`}>
            <h2 id={`g-${g.id}`} className="mb-2 text-sm font-semibold text-tinta">
              {g.titulo} <span className="font-normal text-tinta-tenue">({g.resultados.length})</span>
            </h2>
            <ul className="divide-y divide-borde">
              {g.resultados.map((r) => (
                <li key={r.enlace}>
                  <Link href={r.enlace} className="group flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-superficie-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-tinta">{r.titulo}</span>
                      {r.detalle && <span className="block truncate text-xs text-tinta-tenue">{r.detalle}</span>}
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-tinta-tenue group-hover:text-tinta" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
