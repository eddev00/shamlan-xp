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
      wmpmainframe: DivElementProps;
      wmpcolorifier: DivElementProps;
      wmpcontent: DivElementProps;
      playbackcontrols: DivElementProps;
      fnbutton: DivElementProps;
      buttonbody: DivElementProps;
      app: DivElementProps;
      imagewrapper: DivElementProps;
      imgviewcontrols: DivElementProps;
      divide: DivElementProps;
      navflag: DivElementProps;
      path: SpanElementProps;
    }
  }
}

