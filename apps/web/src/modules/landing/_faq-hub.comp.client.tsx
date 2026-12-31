"use client";

import { Accordion, Button, cn } from "@heroui/react";
import { ArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import { ChatRoundDots } from "@solar-icons/react-perf/category/messages/Linear";
import { QuestionCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { useRouter } from "next/navigation";

import type { ContactChannelWithIcon } from "@/modules/contact-channels";

import { channelDisplayText } from "@/modules/contact-channels";
import { CmsRichText, Ltr, SectionHeader } from "@/shared/ui";

import type { LandingData } from "./_data.types";

import { FaqCategoryFilter } from "./_faq-category-filter.comp.client";
import { useLandingFaqHub } from "./faq-hub.feature.client";

export type FaqHubProps = {
  faqs: LandingData["faqs"];
  supportChannel?: ContactChannelWithIcon | null;
};

type SupportCardProps = {
  className?: string;
  supportChannel?: ContactChannelWithIcon | null;
};

function SupportCard({ className = "", supportChannel }: SupportCardProps) {
  const router = useRouter();

  return (
    // Spacing, not a hairline, sets the support block apart (spec §1.3).
    <div className={cn("pt-6", className)}>
      <div className="flex items-start gap-3">
        <ChatRoundDots className="text-accent mt-1 size-5 shrink-0" />
        <div className="min-w-0">
          <h3 className="text-foreground type-body font-semibold">
            پاسخ سؤالتان را پیدا نکردید؟
          </h3>
          <p className="text-muted type-body mt-1">
            پشتیبانی در خرید راهنمایی‌تان می‌کند.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <Button
          className="type-label gap-2"
          onPress={() => router.push("/contact")}
          size="sm"
          variant="primary"
        >
          ارتباط با پشتیبانی
          <ArrowLeft className="size-4" />
        </Button>
        {supportChannel ? (
          <Button
            className="type-label gap-1.5"
            dir="ltr"
            onPress={() => {
              window.location.href = supportChannel.href;
            }}
            size="sm"
            variant="outline"
          >
            <span className="text-muted [&_svg]:size-3.5">{supportChannel.icon}</span>
            <Ltr>{channelDisplayText(supportChannel)}</Ltr>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function FaqHub({ faqs: allFaqs, supportChannel }: FaqHubProps) {
  const { categories, category, faqs, setCategory } = useLandingFaqHub(allFaqs);

  return (
    <div className="gap-block grid grid-cols-1 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:sticky lg:top-header-sticky lg:col-span-4 lg:self-start">
        <SectionHeader
          className="max-sm:justify-center max-sm:text-center"
          description="پاسخ پرسش‌های رایج درباره خرید، ارسال و پیگیری سفارش"
          id="faq-heading"
          title="سؤالات پرتکرار"
        />

        {categories.length > 1 ? (
          <FaqCategoryFilter
            categories={categories}
            onChange={setCategory}
            value={category}
          />
        ) : null}

        <SupportCard
          className="hidden lg:block"
          supportChannel={supportChannel}
        />
      </div>

      <div className="flex flex-col lg:col-span-8">
        <Accordion
          allowsMultipleExpanded={false}
          className="bg-surface-secondary rounded-surface flex flex-col gap-3 p-4 sm:p-6"
          hideSeparator
        >
          {faqs.map((faq) => (
              <Accordion.Item key={String(faq.id)} className="bg-surface rounded-card" id={String(faq.id)}>
                <Accordion.Heading>
                  <Accordion.Trigger className="rounded-card type-body flex w-full cursor-pointer items-center justify-between gap-4 p-4 text-start font-semibold sm:p-5">
                    <div className="flex items-center gap-3">
                      <span aria-hidden="true" className="bg-accent text-accent-foreground rounded-soft size-control-sm grid shrink-0 place-items-center">
                        <QuestionCircle className="size-5" />
                      </span>
                      <span className="text-foreground">{faq.question}</span>
                    </div>

                    <Accordion.Indicator className="text-accent duration-base ms-auto me-0 shrink-0 transition-transform" />
                  </Accordion.Trigger>
                </Accordion.Heading>
                <Accordion.Panel>
                  <Accordion.Body className="px-4 pt-0 pb-5 sm:ps-19 sm:pe-5">
                    <div className="rich-text type-body">
                      <CmsRichText data={faq.answer} />
                    </div>
                  </Accordion.Body>
                </Accordion.Panel>
              </Accordion.Item>
          ))}
        </Accordion>

        <SupportCard
          className="mt-8 block lg:hidden"
          supportChannel={supportChannel}
        />
      </div>
    </div>
  );
}
