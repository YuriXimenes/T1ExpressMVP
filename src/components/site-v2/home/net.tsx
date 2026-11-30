"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { MapPin, PackageCheck } from "lucide-react";
import type { PickupPartner } from "@/lib/types/pickup-partner";

const RioLeafletMap = dynamic(() => import("@/components/shared/rio-leaflet-map").then((m) => m.RioLeafletMap), {
  ssr: false,
  loading: () => <>Carregando mapa...</>,
});

/** "Retire no ponto mais perto de você": lista de pontos + mapa, como na Home do protótipo híbrido. */
export function HomeNetwork({ partners }: { partners: PickupPartner[] }) {
  const [selected, setSelected] = useState<string | null>(partners[0]?.id ?? null);
  // Como no protótipo: o mapa abre mostrando a cidade toda; só aproxima depois que a pessoa escolhe uma loja.
  const [picked, setPicked] = useState(false);
  const pick = (id: string) => {
    setSelected(id);
    setPicked(true);
  };
  return (
    <div className="hy-net">
      <div className="hy-net-list" id="netList" role="list">
        {partners.map((p) => {
          const on = p.id === selected;
          return (
            // eslint-disable-next-line jsx-a11y/role-supports-aria-props -- mesma marcação do protótipo (botão que marca a loja no mapa)
            <button type="button" role="listitem" className={`hy-pcard${on ? " on" : ""}`} data-id={p.id} aria-pressed={on} key={p.id} onClick={() => pick(p.id)}>
              <span className={`hy-plogo${p.onDark ? " dk" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- logo da loja, como no protótipo */}
                <img src={p.logo} alt="" draggable={false} />
              </span>
              <span className="hy-pname">{p.name}</span>
              <span className="hy-ploc">
                <MapPin aria-hidden="true" />
                {[p.neighborhood, p.city].filter(Boolean).join(", ")}
              </span>
              <span className="hy-pbadge">
                <PackageCheck aria-hidden="true" />
                Ponto de retirada
              </span>
            </button>
          );
        })}
      </div>
      <div className="hy-net-map">
        <div id="netMap" role="region" aria-label="Mapa dos pontos de retirada" style={{ position: "relative" }}>
          <RioLeafletMap partners={partners.filter((p) => p.coordinates)} selectedId={picked ? selected : null} onSelect={pick} fill />
        </div>
      </div>
    </div>
  );
}
