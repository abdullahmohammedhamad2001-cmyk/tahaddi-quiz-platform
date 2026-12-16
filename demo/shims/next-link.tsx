import type { AnchorHTMLAttributes, ReactNode } from "react";
import { hashFor, navigate } from "../router";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string; children?: ReactNode; prefetch?: boolean };

export default function Link({ href, children, onClick, prefetch: _p, ...rest }: Props) {
  void _p;
  return (
    <a
      {...rest}
      href={hashFor(href)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </a>
  );
}
