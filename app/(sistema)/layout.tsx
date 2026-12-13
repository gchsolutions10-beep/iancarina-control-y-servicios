import { cookies } from "next/headers";
import { Suspense } from "react";
import { CreditoGch } from "@/components/marca/credito-gch";
import { COOKIE_MENU, Estructura } from "@/components/sistema/estructura";
import { Recorridos } from "@/components/sistema/recorridos";
import { areasVisibles } from "@/lib/auth/areas-visibles";
import { requerirSesion, tienePermiso } from "@/lib/auth/dal";
import { opcionesConfiguracion } from "@/lib/configuracion";
import { db } from "@/lib/db";
import { empresasDe } from "@/lib/fichas/acceso";
import { COOKIE_TEMA, leerTema } from "@/lib/tema";

/**
 * Estructura de todas las pantallas del sistema: menú lateral (módulos que el usuario puede ver,
 * Configuración, Programador y Manual), barra superior y contenido a todo el ancho.
 */
export default async function LayoutSistema({ children }: LayoutProps<"/">) {
  const usuario = await requerirSesion();
  const galletas = await cookies();
  const tema = leerTema(galletas.get(COOKIE_TEMA)?.value);
  const vistos = (await db.app_recorridos_vistos.findMany({ where: { id_usuario: usuario.id }, select: { recorrido: true } })).map((r) => r.recorrido);
  const modulos = areasVisibles(usuario).flatMap((a) => a.secciones.flatMap((s) => s.modulos.map((m) => m.id)));

  return (
    <Suspense fallback={null}>
      <Estructura
        usuario={{ nombre: usuario.nombre, rol: usuario.rolVisible ?? usuario.cargo ?? usuario.usuario, desarrollador: tienePermiso(usuario, "sistema.desarrollador") }}
        modulos={modulos}
        configuracion={opcionesConfiguracion(usuario).map(({ id, nombre, ruta }) => ({ id, nombre, ruta }))}
        programador={tienePermiso(usuario, "admin.sistema")}
        campana={{ ver: empresasDe(usuario, "seguros.ver").length > 0, abrirSola: usuario.notificaciones.alertas }}
        tema={tema}
        compacto={galletas.get(COOKIE_MENU)?.value === "compacto"}
      >
        {children}
        <footer className="px-4 py-6 sm:px-6 lg:px-8 print:hidden">
          <CreditoGch />
        </footer>
      </Estructura>
      <Recorridos vistos={vistos} />
    </Suspense>
  );
}
