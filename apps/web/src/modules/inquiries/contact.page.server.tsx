import { cn } from "@heroui/styles";
import { Suspense } from "react";

import {
  channelDisplayText,
  ChannelIcon,
  ChannelLink,
  channelsFor,
  isDirectContactKind,
} from "@/modules/contact-channels";
import { getSiteChrome } from "@/modules/content/server";
import { BRAND_NAME } from "@/shared/lib";
import { Breadcrumbs, Ltr, PageHeader } from "@/shared/ui";

import { contactSubjectFromSearch } from "./_contact-subject.util";
import { ContactForm } from "./contact-form.comp.client";

type ContactPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Reads the query inside its own boundary so the rest of the page stays static. */
async function ContactFormWithSubject({ searchParams }: ContactPageProps) {
  return (
    <ContactForm
      initialSubject={contactSubjectFromSearch(await searchParams)}
    />
  );
}

export async function ContactPage({ searchParams }: ContactPageProps) {
  const { contactChannels } = await getSiteChrome();
  const channels = channelsFor(contactChannels, "contact-page");

  return (
    <div className="site-container pb-section pt-header-clear">
      <Breadcrumbs items={[{ label: "خانه", href: "/" }, { label: "تماس با ما" }]} />
      <PageHeader
        className="mt-6"
        description="پرسش درباره محصول، سفارش، پرداخت یا حساب کاربری را بنویسید تا تیم پشتیبانی پیگیری کند."
        title={`تماس با ${BRAND_NAME}`}
      />
      <div className="mt-6 grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
        {channels.length > 0 ? (
          <section
            aria-labelledby="contact-channels-heading"
            className="bg-surface-secondary rounded-surface p-5 sm:p-6 lg:sticky lg:top-header-sticky lg:col-span-5"
          >
            <h2 className="type-section-title" id="contact-channels-heading">
              راه‌های ارتباطی
            </h2>
            <ul className="mt-4 grid gap-2">
              {channels.map((channel) => (
                <li key={channel.href}>
                  <ChannelLink
                    channel={channel}
                    className="bg-surface rounded-soft-lg type-body duration-fast ease-standard min-h-control-lg flex items-center gap-3 px-4 py-2 transition-colors pointer-fine:hover:bg-surface-tertiary"
                  >
                    <ChannelIcon className="text-accent size-5 shrink-0" kind={channel.kind} />
                    <span className="font-semibold">{channel.label}</span>
                    {isDirectContactKind(channel.kind) ? (
                      <span className="text-muted ms-auto min-w-0 truncate">
                        <Ltr>{channelDisplayText(channel)}</Ltr>
                      </span>
                    ) : null}
                  </ChannelLink>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <section
          aria-labelledby="contact-form-heading"
          className={cn(
            "bg-surface-secondary rounded-surface grid gap-4 p-5 sm:p-6",
            channels.length > 0 ? "lg:col-span-7" : "lg:col-span-12",
          )}
        >
          <h2 className="type-section-title" id="contact-form-heading">
            ارسال پیام به پشتیبانی
          </h2>
          <Suspense fallback={<ContactForm initialSubject="" />}>
            <ContactFormWithSubject searchParams={searchParams} />
          </Suspense>
        </section>
      </div>
    </div>
  );
}
