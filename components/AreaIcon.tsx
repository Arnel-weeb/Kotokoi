"use client";

import React from "react";
import { Home, Briefcase, BookOpen, Heart, Rocket } from "lucide-react";
import { LifeArea } from "../lib/types";

export function AreaIcon({
  area,
  className = "w-4 h-4",
}: {
  area: LifeArea;
  className?: string;
}) {
  switch (area) {
    case "casa":
      return <Home className={className} />;
    case "trabajo":
      return <Briefcase className={className} />;
    case "estudios":
      return <BookOpen className={className} />;
    case "personal":
      return <Heart className={className} />;
    case "proyectos":
      return <Rocket className={className} />;
  }
}
