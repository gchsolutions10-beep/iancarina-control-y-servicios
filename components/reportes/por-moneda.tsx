import { formatearImporte } from "@/lib/formato";

/** Un importe por moneda, uno debajo del otro: el sistema nunca suma ni convierte monedas. */
export function PorMoneda({ valores, sinDecimales }: { valores: Record<string, string>; sinDecimales?: boolean }) {
  const lista = Object.entries(valores).sort(([a], [b]) => a.localeCompare(b));
  if (lista.length === 0) return <>—</>;
  return (
    <span className="flex flex-col">
      {lista.map(([m, v]) => (
        <span key={m} className="whitespace-nowrap">
          {sinDecimales ? formatearImporte(v).replace(/,\d\d$/, "") : formatearImporte(v)} <span className="text-[0.6em] font-medium opacity-75">{m}</span>
        </span>
      ))}
    </span>
  );
}
