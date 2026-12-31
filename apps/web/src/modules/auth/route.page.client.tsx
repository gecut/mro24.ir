"use client";

import { Toast } from "@heroui/react";

import { FreshVisit } from "@/shared/ui";

import { AuthFlowView } from "./_flow.comp.client";
import { useAuthPage } from "./auth-page.feature.client";

function AuthPageBody() {
  const { goOn, isMember } = useAuthPage();

  return isMember ? null : <AuthFlowView mode="page" onSignedIn={goOn} />;
}

/** The sign-in page. Every visit starts with an empty form. */
export function AuthRoutePage() {
  return (
    <>
      <Toast.Provider maxVisibleToasts={3} placement="top" />
      <FreshVisit>
        <AuthPageBody />
      </FreshVisit>
    </>
  );
}
