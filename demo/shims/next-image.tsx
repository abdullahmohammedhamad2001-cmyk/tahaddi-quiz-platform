/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";

type Props = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  priority?: boolean;
  className?: string;
  style?: CSSProperties;
  sizes?: string;
};

export default function Image({ src, alt, width, height, fill, priority, className, style }: Props) {
  const url = src.startsWith("/") ? "." + src : src;
  const fillStyle: CSSProperties = fill ? { position: "absolute", inset: 0, width: "100%", height: "100%" } : {};
  return (
    <img
      src={url}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={priority ? "eager" : "lazy"}
      className={className}
      style={{ ...fillStyle, ...style }}
    />
  );
}
