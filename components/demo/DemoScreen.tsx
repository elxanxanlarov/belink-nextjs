"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { postDemoStep } from "@/lib/demo";
import { showToast } from "@/lib/swal";

const blocked = () => showToast("Bu nümunədir, kənar səhifə açılmır", "info");

interface DemoScreenProps {
  step: string;
  promo: boolean;
  /** Nümunənin öz səhifələri: bu ünvanla başlayan linklər işləyir. */
  basePath: string;
  /** Nümunə mağazanın linki bu ekrana aparır; yoxdursa link açılmır. */
  shopScreen?: string;
  children: React.ReactNode;
}

/** Nümunə ekranı: addımı çərçivəyə bildirir, nümunədən kənara aparan linkləri (WhatsApp, real mağaza) saxlayır. */
export default function DemoScreen({ step, promo, basePath, shopScreen, children }: DemoScreenProps) {
  const router = useRouter();

  useEffect(() => postDemoStep(step, promo), [step, promo]);

  useEffect(() => {
    const original = window.open;
    window.open = () => {
      blocked();
      return null;
    };
    return () => {
      window.open = original;
    };
  }, []);

  const onClickCapture = (e: React.MouseEvent) => {
    const href = (e.target as HTMLElement).closest("a")?.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith(basePath) || href.startsWith("/paketler")) return;
    e.preventDefault();
    e.stopPropagation();
    if (shopScreen && href === "/ayselflowers") router.push(shopScreen);
    else blocked();
  };

  return <div onClickCapture={onClickCapture}>{children}</div>;
}
