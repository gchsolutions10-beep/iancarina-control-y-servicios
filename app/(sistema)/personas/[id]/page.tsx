import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AyudaModulo } from "@/components/ayuda/ayuda-modulo";
import { SeccionDocumentos } from "@/components/fichas/documentos";
import { FormularioParte } from "@/components/fichas/formulario-parte";
import { Historial } from "@/components/fichas/historial";
import { Pestanas } from "@/components/fichas/pestanas";
import { SeccionPolizas } from "@/components/polizas/seccion-polizas";
import { polizasDe } from "@/lib/polizas/datos";
import { SeccionSiniestros } from "@/components/siniestros/seccion-siniestros";
import { siniestrosDe } from "@/lib/siniestros/datos";
import { hoyPlanta } from "@/lib/tiempo";
import { Datos, Encabezado, Insignia, Tabla } from "@/components/fichas/piezas";
import { claseBoton } from "@/components/ui/boton";
import { listarFusiones } from "@/lib/personas/fusion";
import { GitMerge } from "lucide-react";
import { Seccion } from "@/components/formularios/controles";
import { MensajeEstado } from "@/components/ui/campo";
import { requerirSesion, tienePermiso } from "@/lib/auth/dal";
import { guia } from "@/lib/ayuda/guias";
import { nombresEmpresas } from "@/lib/empresas";
import { documentosDe, historialDe, obtenerParte, titularidades, valoresCatalogo } from "@/lib/fichas/datos";
import { enmascarar, ROLES_TITULAR } from "@/lib/validations/fichas";

export const metadata: Metadata = { title: "Ficha" };

export default async function FichaParte({ params, searchParams }: PageProps<"/personas/[id]">) {
  const usuario = await requerirSesion();
  const id = Number((await params).id);
  const bruta = Number.isInteger(id) ? await obtenerParte(id) : null;
  // Mismo «no encontrado» si no existe o es de otra empresa.
  if (!bruta || !tienePermiso(usuario, "seguros.ver", bruta.empresa)) notFound();
  const empresa = bruta.empresa;
  const fusionada = bruta.estado === "fusionada";
  // Una ficha fusionada se consulta, pero ya no se modifica: los cambios van a la que quedó.
  const registrar = !fusionada && tienePermiso(usuario, "seguros.registrar", empresa);
  const fusionar = !fusionada && tienePermiso(usuario, "movimientos.anular", empresa);
  const sensibles = tienePermiso(usuario, "personas.datos_sensibles", empresa);
  const p = enmascarar(bruta, sensibles);
  const natural = p.tipo === "natural";

  const [bienes, documentos, historial, tiposId, funciones, tiposDoc, nombres, polizas, siniestros, fusiones] = await Promise.all([
    titularidades(empresa, { parte: id }),
    documentosDe(empresa, { tipo: "parte", id }, sensibles),
    historialDe(empresa, "partes", id),
    valoresCatalogo("tipo_identificacion"),
    valoresCatalogo("funcion_organizacion"),
    valoresCatalogo("tipo_documento"),
    nombresEmpresas(),
    polizasDe(empresa, { persona: id }),
    siniestrosDe(empresa, { persona: id }, sensibles),
    listarFusiones([empresa], id),
  ]);
  const sp = await searchParams;
  const creada = typeof sp.creada === "string";
  const hecho = typeof sp.hecho === "string" ? sp.hecho : "";
  const fusionadaEn = fusionada ? fusiones.find((f) => f.idOrigen === id && !f.revertida) : undefined;
  const absorbidas = fusiones.filter((f) => f.idDestino === id && !f.revertida);

  return (
    <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
      <Encabezado
        volver={{ href: "/personas/fichas", etiqueta: "Personas" }}
        titulo={p.nombre}
        subtitulo={`${p.tipo_identificacion}-${p.numero_identificacion} · ${natural ? "Persona natural" : "Empresa u organización"} · ${p.segmento === "externo" ? "Externo" : "Interno"} · ${nombres[empresa] ?? empresa}`}
        ayuda={<AyudaModulo guia={guia("personas")} />}
        acciones={
          <div className="flex flex-wrap items-center gap-2">
            {fusionar && (
              <Link href={`/personas/fusionar?origen=${id}`} className={claseBoton("secundario", "md")}>
                <GitMerge className="size-4" aria-hidden /> Fusionar con otra ficha
              </Link>
            )}
            <Insignia estado={p.estado} />
          </div>
        }
      />
      {fusionada && (
        <div className="mb-4 rounded-xl border border-borde-fuerte bg-superficie-2 px-4 py-3 text-sm text-tinta">
          Esta ficha era un duplicado y se fusionó en{" "}
          <Link href={`/personas/${p.fusionada_en}`} className="font-medium text-marca-700 hover:underline dark:text-marca-400">
            {fusionadaEn?.destino ?? `la ficha N° ${p.fusionada_en}`}
          </Link>
          {fusionadaEn && <> el {fusionadaEn.fecha.toISOString().slice(0, 10)} ({fusionadaEn.motivo})</>}. Sus registros están en esa ficha; aquí queda solo para consulta.
        </div>
      )}
      {hecho === "fusion" && (
        <div className="mb-4">
          <MensajeEstado tipo="exito">Fichas fusionadas: los registros de la duplicada ya están en esta ficha.</MensajeEstado>
        </div>
      )}
      {hecho === "revertida" && (
        <div className="mb-4">
          <MensajeEstado tipo="exito">Fusión revertida: esta ficha recuperó sus registros.</MensajeEstado>
        </div>
      )}
      {creada && (
        <div className="mb-4">
          <MensajeEstado tipo="exito">Ficha creada. Ahora puedes agregar sus documentos.</MensajeEstado>
        </div>
      )}
      <Pestanas
        pestanas={[
          {
            id: "datos",
            titulo: "Datos",
            contenido: (
              <Seccion titulo="Datos">
                {registrar ? (
                  <FormularioParte
                    valores={{ ...bruta, tipo: natural ? "natural" : "juridica", ...(sensibles ? {} : { fecha_nacimiento: null, telefono: null, correo: null, direccion: null }) }}
                    tiposId={tiposId}
                    funciones={funciones}
                    verSensibles={sensibles}
                  />
                ) : (
                  <Datos
                    filas={[
                      ["Identificación", `${p.tipo_identificacion}-${p.numero_identificacion}`],
                ["Segmento", p.segmento === "externo" ? "Externo" : "Interno"],
                      ...(natural ? ([["Fecha de nacimiento", p.fecha_nacimiento]] as [string, string | null][]) : p.segmento === "externo" ? ([["Funciones", p.funciones.join(", ")]] as [string, string][]) : []),
                      ["Teléfono", p.telefono],
                      ["Correo", p.correo],
                      ["Dirección", p.direccion],
                      ["Observaciones", p.observaciones],
                    ]}
                  />
                )}
              </Seccion>
            ),
          },
          {
            id: "bienes",
            titulo: "Vehículos y propiedades",
            cuenta: bienes.length,
            contenido: (
              <Seccion titulo="Vehículos y propiedades" descripcion="Activos donde figura como propietario legal o responsable administrativo.">
                <Tabla
                  columnas={["Activo", "Rol", "Desde", "Hasta"]}
                  vacio="No figura como titular de ningún activo."
                  filas={bienes.map((t) => [
                    <Link key="a" href={t.id_vehiculo ? `/activos/vehiculos/${t.id_vehiculo}` : `/activos/propiedades/${t.id_propiedad}`} className="text-marca-700 hover:underline dark:text-marca-400">
                      {t.activo}
                    </Link>,
                    ROLES_TITULAR[t.rol as keyof typeof ROLES_TITULAR] ?? t.rol,
                    t.desde,
                    t.hasta ?? "—",
                  ])}
                />
              </Seccion>
            ),
          },
          { id: "polizas", titulo: "Pólizas", cuenta: polizas.length, contenido: <SeccionPolizas filas={polizas} hoy={hoyPlanta()} /> },
          { id: "siniestros", titulo: "Siniestros", cuenta: siniestros.length, contenido: <SeccionSiniestros filas={siniestros} /> },
          {
            id: "documentos",
            titulo: "Documentos",
            cuenta: documentos.length,
            contenido: <SeccionDocumentos ficha={{ tipo: "parte", id }} documentos={documentos} puedeRegistrar={registrar} puedeConfidencial={sensibles} tipos={tiposDoc} />,
          },
          ...(absorbidas.length > 0
            ? [
                {
                  id: "fusionadas",
                  titulo: "Fusionadas",
                  cuenta: absorbidas.length,
                  contenido: (
                  <Seccion titulo="Fichas fusionadas en esta" descripcion="Duplicados que se consolidaron aquí. Se revierten desde Personas duplicadas.">
                    <Tabla
                      columnas={["Ficha", "Fecha", "Registros", "Motivo"]}
                      vacio=""
                      filas={absorbidas.map((f) => [
                        <Link key="o" href={`/personas/${f.idOrigen}`} className="text-marca-700 hover:underline dark:text-marca-400">{f.origen}</Link>,
                        f.fecha.toISOString().slice(0, 10),
                        f.movidas,
                        f.motivo,
                      ])}
                    />
                  </Seccion>
                  ),
                },
              ]
            : []),
          { id: "historial", titulo: "Historial", contenido: <Historial eventos={historial} /> },
        ]}
      />
    </main>
  );
}
