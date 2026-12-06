"use client";

import Popper, { type PopperProps } from "@mui/material/Popper";

const modifiers: PopperProps["modifiers"] = [
  { name: "flip", enabled: false },
  {
    name: "matchInputWidth",
    enabled: true,
    phase: "beforeRead",
    effect: ({ state }) => {
      const { reference, popper } = state.elements;
      if (!(reference instanceof HTMLElement)) return;

      // The portal sits outside the field's font scope.
      const font = getComputedStyle(reference).getPropertyValue("--font-manrope");
      if (!font) return;
      popper.style.setProperty("--font-manrope", font);
      return () => popper.style.removeProperty("--font-manrope");
    },
    fn: ({ state }) => {
      const { popper, reference } = state.elements;
      const width = `${state.rects.reference.width}px`;
      const availableHeight = `${Math.max(80, popper.ownerDocument.documentElement.clientHeight - reference.getBoundingClientRect().bottom)}px`;
      if (popper.style.width !== width || popper.style.getPropertyValue("--input-dropdown-available-height") !== availableHeight) {
        popper.style.width = width;
        popper.style.setProperty("--input-dropdown-available-height", availableHeight);
        state.rects.popper.width = popper.offsetWidth;
        state.rects.popper.height = popper.offsetHeight;
      }
      state.styles.popper.width = width;
    },
  },
];

export function InputDropdown({ anchorEl, children }: Pick<PopperProps, "anchorEl" | "children">) {
  return (
    <Popper
      open
      anchorEl={anchorEl}
      placement="bottom-start"
      modifiers={modifiers}
      sx={{ zIndex: (theme) => theme.zIndex.modal }}
    >
      {children}
    </Popper>
  );
}
