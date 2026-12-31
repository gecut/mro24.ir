"use client";

import { Accordion } from "@heroui/react";
import {
  AltArrowDownIcon,
  Bag4Icon,
  ClockCircleIcon,
  Shop2Icon,
  SnowflakeIcon,
} from "@solar-icons/react/linear";
import type { FaqItem } from "@/data/home";

interface FaqSectionProps {
  items: FaqItem[];
}

const FAQ_ICONS = [
  <ClockCircleIcon key="clock" size={20} />,
  <SnowflakeIcon key="snowflake" size={20} />,
  <Shop2Icon key="store" size={20} />,
  <Bag4Icon key="bag" size={20} />,
];

function ChevronDownIcon() {
  return <AltArrowDownIcon size={20} />;
}

export function FaqSection({ items }: FaqSectionProps) {
  return (
    <section
      aria-label="سوالات متداول"
      className="section-animate mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8 lg:space-y-0"
    >
      <div className="space-y-2 text-center sm:text-right lg:sticky lg:top-24 lg:col-span-4">
        <h2 className="text-xl font-black text-foreground sm:text-[clamp(1.375rem,1.4vw+0.85rem,1.875rem)]">
          سؤالات پرتکرار
        </h2>
        <p className="text-[11px] leading-relaxed text-muted sm:text-sm">
          پاسخ پرسش‌های رایج درباره خرید، ارسال یخچالی و پیگیری سفارش
        </p>
      </div>

      <Accordion
        variant="surface"
        className="w-full space-y-3 rounded-3xl bg-default p-4 sm:p-6 lg:col-span-8"
      >
        {items.map((item, index) => (
          <Accordion.Item
            key={item.id}
            id={item.id}
            className="rounded-[20px] bg-background px-2 ring-0! shadow-none! outline-none! after:hidden hover:bg-background! data-[hovered=true]:bg-background! sm:rounded-lg"
          >
            <Accordion.Heading>
              <Accordion.Trigger className="gap-3.5 rounded-[20px]! bg-transparent! px-3.5 py-5 font-bold text-foreground shadow-none! outline-none! ring-0! transition-none! hover:bg-transparent! hover:opacity-100! data-[hovered=true]:bg-transparent! data-[focus-visible=true]:shadow-none! data-[focus-visible=true]:outline-none! data-[focus-visible=true]:ring-0! sm:gap-4 sm:rounded-lg! sm:px-5 sm:py-6">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground sm:size-11">
                  {FAQ_ICONS[index % FAQ_ICONS.length]}
                </span>
                <span className="flex-1 text-right text-xs font-black sm:text-base">
                  {item.question}
                </span>
                <Accordion.Indicator className="text-primary">
                  <ChevronDownIcon />
                </Accordion.Indicator>
              </Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Panel>
              <Accordion.Body className="ps-15 pe-4 pb-5 text-[11px] leading-loose text-muted sm:ps-19 sm:pe-5 sm:text-sm">
                {item.answer}
              </Accordion.Body>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>
    </section>
  );
}
