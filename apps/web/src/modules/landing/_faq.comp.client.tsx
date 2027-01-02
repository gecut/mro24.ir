"use client";

import type { ReactNode } from "react";

import { Accordion } from "@heroui/react";
import { AltArrowDown } from "@solar-icons/react-perf/category/arrows/Linear";
import { Bag4, Shop2 } from "@solar-icons/react-perf/category/shopping/Linear";
import { ClockCircle } from "@solar-icons/react-perf/category/time/Linear";
import { Snowflake } from "@solar-icons/react-perf/category/weather/Linear";

const icons = [ClockCircle, Snowflake, Shop2, Bag4];

export type FaqSectionProps = {
  /** The answers are drawn on the server, so the page needs no script to read rich text. */
  items: ReadonlyArray<{ answer: ReactNode; id: number | string; question: string }>;
};

export function FaqSection({ items }: FaqSectionProps) {
  if (items.length === 0) return null;

  return (
    <section
      aria-label="سوالات متداول"
      className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8 lg:space-y-0"
      id="faq"
    >
      <div className="space-y-2 text-center sm:text-right lg:sticky lg:top-24 lg:col-span-4">
        <h2 className="text-xl font-black text-foreground sm:text-[clamp(1.375rem,1.4vw+0.85rem,1.875rem)]">سؤالات پرتکرار</h2>
        <p className="text-[11px] leading-relaxed text-muted sm:text-sm">
          پاسخ پرسش‌های رایج درباره خرید، ارسال یخچالی و پیگیری سفارش
        </p>
      </div>

      <Accordion className="w-full space-y-3 rounded-3xl bg-default p-4 sm:p-6 lg:col-span-8" variant="surface">
        {items.map(({ answer, id, question }, index) => {
          const Icon = icons[index % icons.length] ?? ClockCircle;

          return (
            <Accordion.Item
              key={id}
              className="rounded-[20px] bg-background px-2 ring-0! shadow-none! outline-none! after:hidden hover:bg-background! data-[hovered=true]:bg-background! sm:rounded-lg"
              id={String(id)}
            >
              <Accordion.Heading>
                <Accordion.Trigger data-press="own" className="gap-3.5 rounded-[20px]! bg-transparent! px-3.5 py-5 font-bold text-foreground shadow-none! outline-none! ring-0! transition-none! hover:bg-transparent! hover:opacity-100! data-[hovered=true]:bg-transparent! data-[focus-visible=true]:shadow-none! data-[focus-visible=true]:outline-none! data-[focus-visible=true]:ring-0! sm:gap-4 sm:rounded-lg! sm:px-5 sm:py-6">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground sm:size-11">
                    <Icon size={20} />
                  </span>
                  <span className="flex-1 text-right text-xs font-black sm:text-base">{question}</span>
                  <AltArrowDown aria-hidden="true" className="shrink-0" size={20} />
                </Accordion.Trigger>
              </Accordion.Heading>
              <Accordion.Panel>
                <Accordion.Body className="ps-15 pe-4 pb-5 text-[11px] leading-loose text-muted sm:ps-19 sm:pe-5 sm:text-sm">
                  {answer}
                </Accordion.Body>
              </Accordion.Panel>
            </Accordion.Item>
          );
        })}
      </Accordion>
    </section>
  );
}
