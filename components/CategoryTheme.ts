import React from "react";
import { LifeArea } from "../lib/types";

export interface CategoryCardTheme {
  cardClass: string;
  cardStyle?: React.CSSProperties;
  headerHoverClass: string;
  titleClass: string;
  subtextClass: string;
  trackClass: string;
  barClass: string;
  chevronClass: string;
  dividerClass: string;
  rowClass: string;
  checkRingClass: string;
  rowTitleClass: string;
  rowMetaClass: string;
  rowTimeClass: string;
  isDarkCard: boolean;
}

const BASE_KOTOKOI_THEME: CategoryCardTheme = {
  cardClass:
    "rounded-2xl bg-[#FFFFFF] dark:bg-[#1B1B1B] border border-[#F0F0F0] dark:border-[#262626] shadow-[0_6px_22px_-4px_rgba(0,0,0,0.08),0_2px_6px_-1px_rgba(0,0,0,0.04)] dark:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5)]",
  headerHoverClass: "hover:bg-[#FAFAFA] dark:hover:bg-[#222222]",
  titleClass: "text-[#111111] dark:text-[#FFFFFF]",
  subtextClass: "text-[#7A7A7A] dark:text-[#9A9A9A]",
  trackClass: "bg-[#D4D4D4] dark:bg-[#3A3A3A]",
  barClass: "bg-[#F97316]",
  chevronClass:
    "bg-[#F5F5F5] dark:bg-[#262626] text-[#111111] dark:text-[#FFFFFF]",
  dividerClass: "border-[#F0F0F0] dark:border-[#262626]",
  rowClass:
    "bg-[#FAFAFA] dark:bg-[#161616] border-[#F0F0F0] dark:border-[#262626] hover:bg-[#F5F5F5] dark:hover:bg-[#222222]",
  checkRingClass:
    "border-[#F97316] hover:bg-[#F97316]/10 bg-transparent",
  rowTitleClass: "text-[#111111] dark:text-[#FFFFFF]",
  rowMetaClass: "text-[#7A7A7A] dark:text-[#8E8E93]",
  rowTimeClass: "text-[#F97316]",
  isDarkCard: false,
};

export const CATEGORY_THEME: Record<LifeArea, CategoryCardTheme> = {
  casa: { ...BASE_KOTOKOI_THEME },
  trabajo: { ...BASE_KOTOKOI_THEME },
  estudios: { ...BASE_KOTOKOI_THEME },
  personal: { ...BASE_KOTOKOI_THEME },
  proyectos: { ...BASE_KOTOKOI_THEME },
};
