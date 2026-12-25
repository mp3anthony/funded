import React from "react";
import { markPath, type SeriesShape } from "@/lib/payChart";

/** A member's chart mark (their line colour and point shape) beside their name. Decorative: the name is in words. */
export default function SeriesMark({ colour, shape }: { colour: string; shape: SeriesShape }) {
  return (
    <svg width={12} height={12} viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
      <path d={markPath(shape, 6, 6, 4.4)} fill={colour} />
    </svg>
  );
}
