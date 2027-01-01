"use client";

import type { StaffReceiver } from "@repo/contracts/cms";

import { mapZooms, useShopMap } from "@repo/map";
import { useEffect, useId, useState } from "react";

import { mapLink } from "@/shared/lib/map-link.util";
import { formatStaffMobile } from "@/shared/lib/staff-format.util";

import { useMapKey } from "./map-key.provider";
import { PanelButton } from "./panel-button.comp";
import { SummaryList } from "./summary-list.comp";

type Position = NonNullable<StaffReceiver["position"]>;
type PlaceMapProps = { mapKey: string; position: Position };

function PlaceMap({ mapKey, position }: PlaceMapProps) {
  const { map, mapRef, status } = useShopMap({ key: mapKey, start: { ...position, zoom: mapZooms.street } });
  const { lat, lng } = position;

  useEffect(() => map?.showPin({ lat, lng }), [lat, lng, map]);

  if (status === "failed") return <p className="panel-error" role="alert">نقشه باز نشد. از پیوند گوگل‌مپ استفاده کنید.</p>;

  return <div aria-busy={status === "loading"} aria-label="محل گیرنده روی نقشه" className="shop-map" dir="ltr" ref={mapRef} role="region" />;
}

type ReceiverSummaryProps = { note: null | string; receiver: StaffReceiver };

/**
 * Who gets the parcel and where. Staff copy the mobile and the postal code, so both are Latin and left to right. The map
 * opens on a click only: each open map costs tiles.
 */
export function ReceiverSummary({ note, receiver }: ReceiverSummaryProps) {
  const mapKey = useMapKey();
  const mapId = useId();
  const [isOpen, setOpen] = useState(false);
  const { address, mobile, name, position, postalCode } = receiver;

  return (
    <div className="next-step__receiver">
      <h3 className="panel-card__subtitle">{address === null ? "تحویل حضوری به" : "گیرنده"}</h3>
      <SummaryList
        rows={[
          { label: "نام", value: name },
          { label: "شماره موبایل", value: <bdi dir="ltr">{formatStaffMobile(mobile)}</bdi> },
          ...(address === null ? [] : [{ label: "نشانی", value: address }]),
          ...(postalCode === null ? [] : [{ label: "کد پستی", value: <bdi dir="ltr">{postalCode}</bdi> }]),
          ...(position === null ? [] : [{
            label: "نقشه",
            value: <a href={mapLink(position)} rel="noreferrer" target="_blank">باز کردن محل در گوگل‌مپ</a>,
          }]),
          ...(note === null ? [] : [{ label: "یادداشت مشتری", value: note }]),
        ]}
      />
      {position !== null && mapKey !== null && (
        <div className="next-step__map">
          <PanelButton controls={mapId} expanded={isOpen} kind="quiet" onClick={() => setOpen(!isOpen)} sendsNothing>
            {isOpen ? "بستن نقشه" : "دیدن محل روی نقشه"}
          </PanelButton>
          <div id={mapId}>{isOpen && <PlaceMap mapKey={mapKey} position={position} />}</div>
        </div>
      )}
    </div>
  );
}
