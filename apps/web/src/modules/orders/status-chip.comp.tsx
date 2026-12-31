import { Chip } from "@heroui/react";
import { match } from "ts-pattern";

import {
  type OrderStatus,
  orderStatusLabel,
  orderStatusTone,
} from "./status.util";

export type OrderStatusChipProps = {
  /** The customer takes the goods at the shop. */
  isPickup?: boolean;
  status: OrderStatus;
};

export function OrderStatusChip({ isPickup = false, status }: OrderStatusChipProps) {
  const color = match(orderStatusTone(status))
    .with("success", () => "success" as const)
    .with("danger", () => "danger" as const)
    .with("warning", () => "warning" as const)
    .with("neutral", () => "default" as const)
    .exhaustive();

  return (
    <Chip color={color} size="sm" variant="soft">
      <Chip.Label>{orderStatusLabel(status, isPickup)}</Chip.Label>
    </Chip>
  );
}
