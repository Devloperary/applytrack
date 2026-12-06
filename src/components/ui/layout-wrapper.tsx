"use client";

import { usePathname } from "next/navigation";
import { AppHeader } from "@/components/app-header";

export default function LayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  // Routes where navbar should be hidden
  const hideNavbar = [
    "/sign-in",
    "/sign-up",
  ];

  const shouldHideNavbar = hideNavbar.some(
    (route) => pathname.startsWith(route)
  );

  return (
    <>
      {!shouldHideNavbar && <AppHeader />}
      {children}
    </>
  );
}