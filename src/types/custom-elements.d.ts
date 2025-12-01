import type { DetailedHTMLProps, HTMLAttributes } from "react";

type DivElementProps = DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>;
type SpanElementProps = DetailedHTMLProps<HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>;

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      appcontentholder: DivElementProps;
      appnavigation: DivElementProps;
      combobox: DivElementProps;
      "xp-popup": DivElementProps;
      pointer: SpanElementProps;
      sidebarcontents: DivElementProps;
      fscontents: DivElementProps;
      items: DivElementProps;
      fsicon: DivElementProps;
      icon: DivElementProps;
      icontitle: DivElementProps;
      statusbar: DivElementProps;
    }
  }
}

