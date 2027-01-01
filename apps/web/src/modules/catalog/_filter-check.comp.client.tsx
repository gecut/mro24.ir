"use client";

import { Checkbox } from "@heroui/react";

type FilterCheckProps = {
  children: string;
  className: string;
  contentClassName: string;
  isSelected: boolean;
  onChange: (isSelected: boolean) => void;
};

export function FilterCheck({ children, className, contentClassName, isSelected, onChange }: FilterCheckProps) {
  return (
    <div className={`rounded-lg px-2.5 ${className}`}>
      <Checkbox isSelected={isSelected} onChange={onChange}>
        <Checkbox.Content className={`flex items-center gap-2 text-[11px] font-bold text-foreground ${contentClassName}`}>
          <Checkbox.Control className="rounded-md bg-default/30 data-[selected=true]:bg-primary">
            <Checkbox.Indicator />
          </Checkbox.Control>
          {children}
        </Checkbox.Content>
      </Checkbox>
    </div>
  );
}
