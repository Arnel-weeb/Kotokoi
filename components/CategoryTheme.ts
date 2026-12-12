import React from "react";
import { LifeArea } from "../lib/types";

export interface CategoryCardTheme {
  /** Outer wrapper classes for both Summary Card and Slide Header Card */
  cardClass: string;
  /** Optional subtle inline CSS texture (ruled lines, dot-grid, ledger tint) */
  cardStyle?: React.CSSProperties;
  /** Header hover tint on clickable summary card */
  headerHoverClass: string;
  /** Primary heading text color */
  titleClass: string;
  /** Secondary counter / duration color */
  subtextClass: string;
  /** Progress bar track background */
  trackClass: string;
  /** Progress bar fill color */
  barClass: string;
  /** Right chevron / arrow button colors */
  chevronClass: string;
  /** Divider between header and task rows inside Summary */
  dividerClass: string;
  /** Compact task row surface inside Summary */
  rowClass: string;
  /** Task row check ring */
  checkRingClass: string;
  /** Task row title color */
  rowTitleClass: string;
  /** Task row metadata color */
  rowMetaClass: string;
  /** Task row time highlight color */
  rowTimeClass: string;
  /** Whether the card itself uses an inverted dark surface (Proyectos sketchpad) */
  isDarkCard: boolean;
}

/**
 * Distinct tactile stationery / material identity per category on the wooden desk:
 * - casa:      Warm cozy linen card with terracotta vertical ribbon
 * - trabajo:   Structured executive ledger with dark espresso top bar & crisp corners
 * - estudios:  Ruled academic notebook page with subtle horizontal lines & slate-ochre accent
 * - personal:  Extra-rounded sage botanical wellness card
 * - proyectos: Inverted dark charcoal studio dot-grid sketchpad with terracotta spark
 */
export const CATEGORY_THEME: Record<LifeArea, CategoryCardTheme> = {
  casa: {
    cardClass:
      "rounded-[26px] bg-[#FFF9F2] dark:bg-[#31251E] border border-[#F0DCC9] dark:border-[#523B2D] border-l-[6px] border-l-[#D16D3A] shadow-[0_12px_28px_-6px_rgba(22,10,2,0.36),0_3px_8px_-2px_rgba(22,10,2,0.2)]",
    headerHoverClass: "hover:bg-[#FDEFE2]/75 dark:hover:bg-[#3C2D24]/75",
    titleClass: "text-[#2A1B12] dark:text-[#FFF5EC]",
    subtextClass: "text-[#8C5B3E] dark:text-[#DEB396]",
    trackClass: "bg-[#F3DFCE] dark:bg-[#1F1712]",
    barClass: "bg-[#D16D3A]",
    chevronClass:
      "bg-[#F8E4D3] dark:bg-[#473327] text-[#A84D22] dark:text-[#F0B68F]",
    dividerClass: "border-[#F3DFCE] dark:border-[#473327]",
    rowClass:
      "bg-[#FDF1E6]/85 dark:bg-[#261C16]/90 border-[#F0D9C5] dark:border-[#443126] hover:bg-[#FAE7D6] dark:hover:bg-[#2F231C]",
    checkRingClass:
      "border-[#C88862] dark:border-[#9E6B4D] hover:border-[#D16D3A] bg-[#FFFDF9] dark:bg-transparent",
    rowTitleClass: "text-[#231710] dark:text-[#FFF8F2]",
    rowMetaClass: "text-[#8A6148] dark:text-[#CFA990]",
    rowTimeClass: "text-[#C05522] dark:text-[#F09D6E]",
    isDarkCard: false,
  },

  trabajo: {
    cardClass:
      "rounded-[18px] bg-[#FCFBF8] dark:bg-[#2A2622] border border-[#DFD5C8] dark:border-[#463F38] border-t-[4px] border-t-[#26201B] dark:border-t-[#C9A679] shadow-[0_12px_28px_-6px_rgba(22,10,2,0.38),0_3px_8px_-2px_rgba(22,10,2,0.22)]",
    headerHoverClass: "hover:bg-[#F3ECE2]/80 dark:hover:bg-[#342E29]/80",
    titleClass: "text-[#1A1613] dark:text-[#FBF7F1]",
    subtextClass: "text-[#6D5B4B] dark:text-[#C5B5A3]",
    trackClass: "bg-[#E7DDD0] dark:bg-[#1B1815]",
    barClass: "bg-[#88583B] dark:bg-[#C99B6B]",
    chevronClass:
      "bg-[#ECE3D8] dark:bg-[#3B342E] text-[#2A221C] dark:text-[#E8D8C6]",
    dividerClass: "border-[#EAE1D6] dark:border-[#3D362F]",
    rowClass:
      "bg-[#F5EFE7]/85 dark:bg-[#211D1A]/90 border-[#E5DACD] dark:border-[#3B342E] hover:bg-[#EFE6DA] dark:hover:bg-[#292420]",
    checkRingClass:
      "border-[#8D7B6A] dark:border-[#8C7D6D] hover:border-[#88583B] bg-[#FFFDF9] dark:bg-transparent",
    rowTitleClass: "text-[#191512] dark:text-[#FBF7F1]",
    rowMetaClass: "text-[#6D5F51] dark:text-[#B5A695]",
    rowTimeClass: "text-[#7D4B2B] dark:text-[#DFAC7C]",
    isDarkCard: false,
  },

  estudios: {
    cardClass:
      "rounded-[20px] bg-[#FFFDF3] dark:bg-[#292821] border border-[#E5D8B8] dark:border-[#474435] border-l-[4px] border-l-[#3A546C] dark:border-l-[#7CA3C2] shadow-[0_12px_28px_-6px_rgba(22,10,2,0.36),0_3px_8px_-2px_rgba(22,10,2,0.2)]",
    cardStyle: {
      backgroundImage:
        "repeating-linear-gradient(to bottom, transparent, transparent 27px, rgba(160, 142, 98, 0.11) 28px)",
    },
    headerHoverClass: "hover:bg-[#F7F0DB]/75 dark:hover:bg-[#333128]/75",
    titleClass: "text-[#222D38] dark:text-[#FBF7E9]",
    subtextClass: "text-[#6B644C] dark:text-[#C5BE9F]",
    trackClass: "bg-[#ECE2C8] dark:bg-[#1D1C17]",
    barClass: "bg-[#3A546C] dark:bg-[#7CA3C2]",
    chevronClass:
      "bg-[#EFE6CE] dark:bg-[#3A382D] text-[#3A546C] dark:text-[#A9C6DE]",
    dividerClass: "border-[#EDE3C9] dark:border-[#3D3B2F]",
    rowClass:
      "bg-[#FAF3DF]/85 dark:bg-[#21201A]/90 border-[#EAE0C2] dark:border-[#3A382C] hover:bg-[#F4EACF] dark:hover:bg-[#2A2820]",
    checkRingClass:
      "border-[#7D8F9E] dark:border-[#7B8B99] hover:border-[#3A546C] bg-[#FFFDF7] dark:bg-transparent",
    rowTitleClass: "text-[#1E2730] dark:text-[#FBF7E9]",
    rowMetaClass: "text-[#6E6852] dark:text-[#B8B197]",
    rowTimeClass: "text-[#3A546C] dark:text-[#93B8D6]",
    isDarkCard: false,
  },

  personal: {
    cardClass:
      "rounded-[30px] bg-[#F5FAF1] dark:bg-[#212922] border border-[#D4E3C9] dark:border-[#374838] shadow-[0_12px_28px_-6px_rgba(22,10,2,0.35),0_3px_8px_-2px_rgba(22,10,2,0.18)]",
    headerHoverClass: "hover:bg-[#E8F3E0]/80 dark:hover:bg-[#2A352B]/80",
    titleClass: "text-[#1E2B1E] dark:text-[#F1F7EC]",
    subtextClass: "text-[#536B4B] dark:text-[#A9C29F]",
    trackClass: "bg-[#DCEAD3] dark:bg-[#171E18]",
    barClass: "bg-[#5E7A52] dark:bg-[#82A874]",
    chevronClass:
      "bg-[#E2EFE0] dark:bg-[#303E31] text-[#3E5835] dark:text-[#B5D0AA]",
    dividerClass: "border-[#DFEBD7] dark:border-[#324133]",
    rowClass:
      "bg-[#EBF4E5]/85 dark:bg-[#1B221C]/90 border-[#D5E4CA] dark:border-[#303F31] hover:bg-[#E1EED9] dark:hover:bg-[#232D24]",
    checkRingClass:
      "border-[#7E9B72] dark:border-[#708B66] hover:border-[#5E7A52] bg-[#FAFDF8] dark:bg-transparent",
    rowTitleClass: "text-[#1B271B] dark:text-[#F1F7EC]",
    rowMetaClass: "text-[#546B4C] dark:text-[#A4BC9B]",
    rowTimeClass: "text-[#46633B] dark:text-[#9BC28C]",
    isDarkCard: false,
  },

  proyectos: {
    cardClass:
      "rounded-[22px] bg-[#221E1C] dark:bg-[#1A1715] border border-[#453C35] dark:border-[#3E3630] shadow-[0_14px_32px_-6px_rgba(12,5,1,0.52),0_4px_10px_-2px_rgba(12,5,1,0.3)]",
    cardStyle: {
      backgroundImage:
        "radial-gradient(rgba(252, 243, 227, 0.11) 1px, transparent 1px)",
      backgroundSize: "14px 14px",
    },
    headerHoverClass: "hover:bg-[#2D2825]/85",
    titleClass: "text-[#FCF3E3]",
    subtextClass: "text-[#BBA993]",
    trackClass: "bg-[#38312B]",
    barClass: "bg-[#D16D3A]",
    chevronClass: "bg-[#332C27] text-[#F2C894]",
    dividerClass: "border-[#38312B]",
    rowClass:
      "bg-[#2C2723]/92 border-[#3E3630] hover:bg-[#352F2A]",
    checkRingClass:
      "border-[#8C7B6B] hover:border-[#D16D3A] bg-transparent",
    rowTitleClass: "text-[#FCF3E3]",
    rowMetaClass: "text-[#B5A592]",
    rowTimeClass: "text-[#F0A073]",
    isDarkCard: true,
  },
};
