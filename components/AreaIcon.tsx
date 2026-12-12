"use client";

import React from "react";
import {
  Home,
  Briefcase,
  GraduationCap,
  Heart,
  Rocket,
  Star,
  Dumbbell,
  Music,
  ShoppingBag,
  Code2,
  Coffee,
  Palette,
  Wallet,
  Plane,
  Leaf,
} from "lucide-react";
import { CategoryConfig, CategoryIconId, LifeArea } from "../lib/types";

export function CategoryIconById({
  icon,
  className = "w-4 h-4",
}: {
  icon: CategoryIconId;
  className?: string;
}) {
  switch (icon) {
    case "home":
      return <Home className={className} />;
    case "briefcase":
      return <Briefcase className={className} />;
    case "graduation":
      return <GraduationCap className={className} />;
    case "heart":
      return <Heart className={className} />;
    case "rocket":
      return <Rocket className={className} />;
    case "dumbbell":
      return <Dumbbell className={className} />;
    case "music":
      return <Music className={className} />;
    case "shopping":
      return <ShoppingBag className={className} />;
    case "code":
      return <Code2 className={className} />;
    case "coffee":
      return <Coffee className={className} />;
    case "palette":
      return <Palette className={className} />;
    case "wallet":
      return <Wallet className={className} />;
    case "plane":
      return <Plane className={className} />;
    case "leaf":
      return <Leaf className={className} />;
    case "star":
    default:
      return <Star className={className} />;
  }
}

export function AreaIcon({
  area,
  categories,
  className = "w-4 h-4",
}: {
  area: LifeArea;
  categories?: CategoryConfig[];
  className?: string;
}) {
  const custom = categories?.find((c) => c.id === area);
  if (custom) {
    return <CategoryIconById icon={custom.icon} className={className} />;
  }

  switch (area) {
    case "casa":
      return <Home className={className} />;
    case "trabajo":
      return <Briefcase className={className} />;
    case "estudios":
      return <GraduationCap className={className} />;
    case "personal":
      return <Heart className={className} />;
    case "proyectos":
      return <Rocket className={className} />;
    default:
      return <Star className={className} />;
  }
}
