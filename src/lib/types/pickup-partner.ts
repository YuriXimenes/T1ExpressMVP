export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export interface PickupPartner {
  id: string;
  name: string;
  neighborhood: string;
  city: string;
  state: string;
  address: string;
  logo: string;
  /** Logos com arte clara/transparente precisam de um fundo escuro para ficarem visíveis. */
  onDark?: boolean;
  /**
   * Coordenadas geocodificadas a partir do endereço exato da loja
   * (OpenStreetMap/Nominatim). Opcional: loja sem coordenadas só não aparece
   * no mapa.
   */
  coordinates?: GeoCoordinates;
  /**
   * Horário de retirada por dia da semana ("0" = domingo … "6" = sábado), como o
   * admin cadastra em Pontos. Dia sem chave = fechado. Ausente = não informado.
   */
  pickupHours?: Record<string, string>;
  /** Dias que o ponto guarda o pacote depois que ele chega (padrão do banco: 7). */
  guardDays?: number;
}

export type MappablePickupPartner = PickupPartner & { coordinates: GeoCoordinates };
