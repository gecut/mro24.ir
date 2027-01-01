"use client";

import type { StaffReceiver } from "@repo/contracts/cms";
import type { ReactNode } from "react";

import type { StatusTone } from "@/shared/lib/status-tones.constants";

import { formatStaffDateTime } from "@/shared/lib/staff-format.util";

import { ReceiverSummary } from "./_receiver-summary.comp.client";
import { usePanelBlocked } from "./panel-blocked.provider";

type NextStepCardProps = {
  /** What the main button needs first, such as the tracking code. */
  children?: ReactNode;
  createdAt: string;
  /** What was made at that time. */
  createdLabel?: string;
  /** What this person has to leave to an admin. */
  followUp?: string;
  mainButton?: ReactNode;
  /** Why a deed did not work, when no other place says it. */
  notice: string | null;
  quietButtons?: ReactNode;
  /** What the customer wrote for the courier; it stands with the receiver. */
  note?: null | string;
  /** Only while the parcel is packed. */
  receiver?: StaffReceiver;
  sentence: string;
  status: { label: string; tone: StatusTone };
};

/** The first card of the page of an order or a request: where it stands, what to do next, and the button for it. */
export function NextStepCard({
  children,
  createdAt,
  createdLabel = "ثبت سفارش",
  followUp,
  mainButton,
  note = null,
  notice,
  quietButtons,
  receiver,
  sentence,
  status,
}: NextStepCardProps) {
  const blocked = usePanelBlocked();

  return (
    <div className="next-step">
      <p className="next-step__status">
        <span className={`status-label status-label--${status.tone}`}>{status.label}</span>
        <span>{createdLabel}: <time dateTime={createdAt}>{formatStaffDateTime(createdAt)}</time></span>
      </p>
      <section className="panel-card">
        <h2 className="panel-card__title" tabIndex={-1}>کار بعدی</h2>
        <p className="next-step__sentence">{sentence}</p>
        {receiver && <ReceiverSummary note={note} receiver={receiver} />}
        {children}
        {(blocked || notice) && (
          <p className="panel-error" role="alert">
            {blocked && <span id={blocked.id}>{blocked.text}</span>}
            {blocked && notice && " "}
            {notice}
          </p>
        )}
        {(mainButton || quietButtons) && (
          <div className="panel-actions">
            {mainButton}
            {quietButtons}
          </div>
        )}
        {followUp && <p className="panel-note">{followUp}</p>}
      </section>
    </div>
  );
}
