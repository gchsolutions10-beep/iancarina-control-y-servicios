"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { BookOpen, Building2, Database, GitBranch, House, KeyRound, ListChecks, LogOut, Menu, PanelLeft, Search, Settings, SquareFunction, UserCog, X } from "lucide-react";
import { cerrarSesion } from "@/actions/auth";
import { Campana, EVENTO_AVISOS } from "@/components/sistema/campana";
import { SelectorTema } from "@/components/ui/selector-tema";
import { slugRecorrido } from "@/lib/ayuda/recorridos";
import { cn } from "@/lib/cn";
import { iniciales, itemActivo } from "@/lib/menu";
import { AREAS } from "@/lib/modulos";
import type { Tema } from "@/lib/tema";

type Opcion = { id: string; nombre: string; ruta: string; icono: LucideIcon; activoEn?: string[]; aviso?: string };
type Grupo = { titulo: string | null; opciones: Opcion[] };

const ICONOS_CONFIG: Record<string, LucideIcon> = { usuarios: UserCog, empresas: Building2, catalogos: ListChecks, reglas: SquareFunction, flujos: GitBranch, ajustes: Settings };
/** Qué tipo de aviso cuenta en cada módulo (número rojo en el menú). */
const AVISO_DE: Record<string, string> = { renovaciones: "poliza", siniestros: "siniestro", "primas-por-pagar": "prima", "cuentas-por-cobrar": "cobro" };
export const COOKIE_MENU = "menu";

type Props = {
  usuario: { nombre: string; rol: string; desarrollador: boolean };
  /** Módulos que el usuario puede ver (ids de lib/modulos.ts). */
  modulos: string[];
  configuracion: { id: string; nombre: string; ruta: string }[];
  programador: boolean;
  campana: { ver: boolean; abrirSola: boolean };
  tema: Tema;
  compacto: boolean;
  children: ReactNode;
};

/**
 * Estructura de todas las pantallas: menú lateral a la izquierda (agrupado por tareas, con los
 * pendientes de cada módulo), barra superior con ruta, buscador, avisos y tema, y el contenido a
 * todo el ancho. Computadora: menú completo o compacto (solo íconos, se recuerda). Tablet: compacto,
 * se abre encima. Celular: escondido, se abre con ☰.
 */
export function Estructura({ usuario, modulos, configuracion, programador, campana, tema, compacto: compactoInicial, children }: Props) {
  const ruta = usePathname();
  const busqueda = useSearchParams().toString();
  const [abierto, setAbierto] = useState(false);
  const [compacto, setCompacto] = useState(compactoInicial);
  const [cuentas, setCuentas] = useState<Record<string, number>>({});

  const permitidos = new Set(modulos);
  const grupos: Grupo[] = [
    { titulo: null, opciones: [{ id: "inicio", nombre: "Inicio", ruta: "/inicio", icono: House }] },
    ...AREAS.flatMap((a) =>
      a.secciones.map((s) => ({
        titulo: s.nombre,
        opciones: s.modulos.filter((m) => m.ruta && permitidos.has(m.id)).map((m) => ({ id: m.id, nombre: m.nombre, ruta: m.ruta!, icono: m.icono, activoEn: m.activoEn, aviso: AVISO_DE[m.id] })),
      })),
    ),
    {
      titulo: "Configuración",
      opciones: [
        ...configuracion.map((o) => ({ ...o, icono: ICONOS_CONFIG[o.id] ?? Settings })),
        ...(programador ? [{ id: "programador", nombre: "Programador", ruta: "/admin/base-datos", icono: Database }] : []),
      ],
    },
    { titulo: "Ayuda", opciones: [{ id: "manual", nombre: "Manual", ruta: "/manual", icono: BookOpen }] },
  ].filter((g) => g.opciones.length > 0);

  const todas = grupos.flatMap((g) => g.opciones.map((o) => ({ ...o, grupo: g.titulo })));
  const activo = itemActivo(todas, ruta, busqueda);
  const actual = todas.find((o) => o.id === activo);

  // Al cambiar de pantalla se cierra el menú del celular o la tablet.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAbierto(false);
  }, [ruta, busqueda]);

  useEffect(() => {
    const leer = (e: Event) => setCuentas((e as CustomEvent<Record<string, number>>).detail ?? {});
    window.addEventListener(EVENTO_AVISOS, leer);
    return () => window.removeEventListener(EVENTO_AVISOS, leer);
  }, []);

  useEffect(() => {
    if (!abierto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [abierto]);

  function alternarCompacto() {
    const nuevo = !compacto;
    setCompacto(nuevo);
    document.cookie = `${COOKIE_MENU}=${nuevo ? "compacto" : "completo"}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <div className="estructura" data-abierto={abierto || undefined} data-compacto={compacto || undefined}>
      <aside className="menu-lateral print:hidden" aria-label="Menú principal" data-recorrido="menu">
        <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
          <Link href="/inicio" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-marca-600/40" aria-label="Inicio">
            <Image src="/marca/logo-alimentos-mary.svg" alt="Alimentos Mary" width={120} height={82} priority className="solo-ancho h-auto w-[120px]" />
            <Image src="/marca/simbolo-mary.svg" alt="Mary" width={36} height={33} priority className="solo-rail h-auto w-9" />
          </Link>
          <button type="button" onClick={() => setAbierto(false)} className="cerrar-menu rounded-lg p-2 text-tinta-tenue hover:bg-superficie-2 hover:text-tinta" aria-label="Cerrar menú">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <p className="solo-ancho px-4 pb-1 text-xs text-tinta-tenue">Control de Seguros</p>

        <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Secciones">
          {grupos.map((g) => (
            <div key={g.titulo ?? "inicio"}>
              {g.titulo && (
                <p className="menu-titulo" data-recorrido={`menu-grupo-${slugRecorrido(g.titulo)}`}>
                  <span className="solo-ancho">{g.titulo}</span>
                </p>
              )}
              <ul className="flex flex-col gap-0.5">
                {g.opciones.map((o) => {
                  const n = o.aviso ? (cuentas[o.aviso] ?? 0) : 0;
                  return (
                    <li key={o.id}>
                      <Link
                        href={o.ruta}
                        title={o.nombre}
                        aria-current={o.id === activo ? "page" : undefined}
                        data-recorrido={`menu-${slugRecorrido(o.nombre)}`}
                        className={cn("menu-opcion", o.id === activo && "activa")}
                      >
                        <span className="relative">
                          <o.icono className="size-[18px] shrink-0" aria-hidden />
                          {n > 0 && <span className="solo-rail absolute -top-1 -right-1 size-2 rounded-full bg-error" aria-hidden />}
                        </span>
                        <span className="solo-ancho truncate">{o.nombre}</span>
                        {n > 0 && (
                          <span className="solo-ancho ml-auto rounded-full bg-error px-1.5 text-[11px] leading-[18px] font-semibold text-white tabular-nums" aria-label={`${n} pendientes`}>
                            {n > 99 ? "99+" : n}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-borde p-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-marca-600 text-xs font-semibold text-white" aria-hidden>
              {iniciales(usuario.nombre)}
            </span>
            <span className="solo-ancho min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-medium text-tinta">{usuario.nombre}</span>
              <span className="block truncate text-xs text-tinta-tenue">
                {usuario.rol}
                {usuario.desarrollador && " · Desarrollador"}
              </span>
            </span>
          </div>
          <div className="solo-ancho mt-2 flex gap-1">
            <Link href="/cuenta/clave" className="menu-accion">
              <KeyRound className="size-4" aria-hidden /> Mi clave
            </Link>
            <form action={cerrarSesion} className="flex-1">
              <button type="submit" className="menu-accion w-full">
                <LogOut className="size-4" aria-hidden /> Salir
              </button>
            </form>
          </div>
          <form action={cerrarSesion} className="solo-rail mt-2">
            <button type="submit" className="menu-accion w-full justify-center" title="Salir" aria-label="Salir">
              <LogOut className="size-4" aria-hidden />
            </button>
          </form>
        </div>
      </aside>
      <div className="menu-velo print:hidden" onClick={() => setAbierto(false)} aria-hidden />

      <div className="estructura-contenido">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-borde bg-superficie/95 px-3 backdrop-blur-md sm:px-5 print:hidden">
          <button type="button" onClick={() => setAbierto(true)} className="boton-menu rounded-lg p-2 text-tinta-suave hover:bg-superficie-2 hover:text-tinta" aria-label="Abrir menú">
            <Menu className="size-5" aria-hidden />
          </button>
          <button type="button" onClick={alternarCompacto} className="boton-compacto rounded-lg p-2 text-tinta-suave hover:bg-superficie-2 hover:text-tinta" aria-label={compacto ? "Mostrar el menú completo" : "Contraer el menú"} title={compacto ? "Mostrar el menú completo" : "Contraer el menú"}>
            <PanelLeft className="size-5" aria-hidden />
          </button>
          <p className="hidden min-w-0 truncate text-sm text-tinta-tenue md:block">
            {actual?.grupo && <>{actual.grupo} / </>}
            <span className="font-medium text-tinta">{actual?.nombre ?? ""}</span>
          </p>
          <form action="/buscar" method="get" role="search" data-recorrido="buscar" className="ml-auto flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-borde-fuerte bg-fondo px-3 py-1.5 md:max-w-sm">
            <Search className="size-4 shrink-0 text-tinta-tenue" aria-hidden />
            <input name="q" type="search" placeholder="Buscar placa, póliza, persona…" aria-label="Buscar en todo el sistema" className="w-full min-w-0 bg-transparent text-sm text-tinta outline-none placeholder:text-tinta-tenue" />
          </form>
          {campana.ver && <Campana abrirSola={campana.abrirSola} />}
          <SelectorTema inicial={tema} />
        </header>
        <div className="flex flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
