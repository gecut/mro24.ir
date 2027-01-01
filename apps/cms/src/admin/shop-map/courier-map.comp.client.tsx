"use client";

import { useDocumentInfo, useForm, useFormFields } from "@payloadcms/ui";
import { cityPlace, type MapPlace, mapZooms, useShopMap } from "@repo/map";
import { useEffect, useEffectEvent, useMemo } from "react";

import { useMapKey } from "@/shared/ui/map-key.provider";
import { PanelButton } from "@/shared/ui/panel-button.comp";

import { type CourierZonesOnMap, zonePaths, zonesHint, zonesOf } from "./_zones.util";

/** The zones in the form. They change only when one of their own numbers does, not with every key in another field. */
function useZones(): CourierZonesOnMap {
  const text = useFormFields(([fields]) => JSON.stringify(zonesOf(fields)));

  return useMemo(() => JSON.parse(text) as CourierZonesOnMap, [text]);
}

type ZonesMapProps = { mapKey: string };

function ZonesMap({ mapKey }: ZonesMapProps) {
  const zones = useZones();
  const { origin, rings } = zones;
  const { disabled, dispatchFields, setModified } = useForm();
  const isLocked = useDocumentInfo().hasSavePermission === false || disabled;

  const write = (path: string, value: number) => {
    dispatchFields({ path, type: "UPDATE", value });
    setModified(true);
  };
  const moveShop = ({ lat, lng }: MapPlace) => {
    write(zonePaths.lat, lat);
    write(zonePaths.lng, lng);
  };
  const { map, mapRef, status } = useShopMap({
    key: mapKey,
    // Only the first click sets the shop. Later a click is too easy to do by mistake, so the pin is dragged.
    onPick: (place) => {
      if (origin === null && !isLocked) moveShop(place);
    },
    start: { ...(origin ?? cityPlace), zoom: origin === null ? mapZooms.city : mapZooms.street },
  });

  const showAll = () => {
    if (origin !== null && rings.length > 0) map?.fit(origin, Math.max(...rings.map(({ radiusKm }) => radiusKm)));
  };
  const showAllAtFirst = useEffectEvent(showAll);
  const drop = useEffectEvent(moveShop);
  const resize = useEffectEvent(write);

  useEffect(() => {
    if (map !== null) showAllAtFirst();
  }, [map]);

  useEffect(() => {
    map?.showPin(origin, isLocked ? undefined : (place) => drop(place));
    map?.showRings(origin ?? cityPlace, origin === null ? [] : rings, isLocked ? undefined : (path, radiusKm) => resize(path, radiusKm));
  }, [isLocked, map, origin, rings]);

  if (status === "failed") return <p className="panel-note">نقشه باز نشد. جای فروشگاه و شعاع حلقه‌ها را در خانه‌های زیر بنویسید.</p>;

  return (
    <>
      <div aria-busy={status === "loading"} aria-label="محدوده‌های پیک روی نقشه" className="shop-map" dir="ltr" ref={mapRef} role="region" />
      <div className="courier-map__foot">
        {!isLocked && <p className="panel-note">{zonesHint(zones)}</p>}
        {origin !== null && rings.length > 0 && <PanelButton kind="quiet" onClick={showAll} sendsNothing>دیدن همه‌ی حلقه‌ها</PanelButton>}
      </div>
    </>
  );
}

/** The zones of the courier on a map, above the numbers that they are saved as. Without a key only the numbers show. */
export function CourierMap() {
  const mapKey = useMapKey();

  return mapKey !== null && <div className="field-type courier-map"><ZonesMap mapKey={mapKey} /></div>;
}
