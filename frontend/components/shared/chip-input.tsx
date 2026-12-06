"use client";

import * as React from "react";

import Box, { type BoxProps } from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import InputBase from "@mui/material/InputBase";
import Typography from "@mui/material/Typography";

import { AppChip } from "@/components/shared/app-chip";
import { InputDropdown } from "@/components/shared/input-dropdown";
import { AppTextField } from "@/components/ui/app-text-field";
import { InputCaption } from "@/components/ui/input-caption";

export type ChipInputOption = {
  value: string;
  label: string;
};

export type ChipInputProps = Omit<BoxProps, "onChange"> & {
  value: string[];
  onChange?: (value: string[]) => void;
  placeholder?: string;
  maxVisibleHeight?: number;
  options?: ChipInputOption[];
  restrictToOptions?: boolean;
  active?: boolean;
  noOptionsText?: string;
  maxItems?: number;
  hideInputAtLimit?: boolean;
  deleteIconSrc?: string;
  clearIconSrc?: string;
  helperText?: React.ReactNode;
  onInputChange?: (value: string) => void;
};

const defaultPlaceholder = "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043d\u0430\u0432\u044b\u043a";
const defaultNoOptionsText = "\u041d\u0438\u0447\u0435\u0433\u043e \u043d\u0435 \u043d\u0430\u0439\u0434\u0435\u043d\u043e";
const skillsListLabel = "\u041d\u0430\u0432\u044b\u043a\u0438";
const deleteLabel = "\u0423\u0434\u0430\u043b\u0438\u0442\u044c";

const browserScrollbarSx = {
  scrollbarWidth: "thin",
  scrollbarColor: "#c4c2be #ffffff",
  "&::-webkit-scrollbar": { width: 18 },
  "&::-webkit-scrollbar-track": { bgcolor: "#ffffff" },
  "&::-webkit-scrollbar-thumb": {
    bgcolor: "#c4c2be",
    border: "6px solid #ffffff",
    borderRadius: "8px",
    backgroundClip: "padding-box",
  },
};

const skillResultsScrollbarSx = {
  ...browserScrollbarSx,
  "@supports selector(::-webkit-scrollbar)": {
    scrollbarWidth: "auto",
    scrollbarColor: "auto",
    "&::-webkit-scrollbar-button:vertical:single-button": {
      height: 42,
      bgcolor: "#ffffff",
      backgroundRepeat: "no-repeat",
      backgroundSize: "14px 14px",
    },
    "&::-webkit-scrollbar-button:vertical:single-button:decrement": {
      backgroundImage: "url(/onboarding/skills-scroll-up.svg)",
      backgroundPosition: "center bottom 2px",
    },
    "&::-webkit-scrollbar-button:vertical:single-button:increment": {
      backgroundImage: "url(/onboarding/skills-scroll-down.svg)",
      backgroundPosition: "center top 2px",
    },
    "&::-webkit-scrollbar-thumb": { minHeight: 60 },
  },
};

function optionLabelByValue(options: ChipInputOption[] | undefined, value: string) {
  return options?.find((option) => option.value === value)?.label ?? value;
}

function SelectedSkillChip({ label, onDelete, deleteIconSrc }: { label: string; onDelete: () => void; deleteIconSrc?: string }) {
  return (
    <Box
      data-testid="chip-input-active-chip"
      sx={{
        height: 36,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 1,
        px: 2,
        py: 0.75,
        borderRadius: "32px",
        bgcolor: "#f2f2f2",
        color: "#111111",
        flexShrink: 0,
      }}
    >
      <Typography sx={{ fontSize: 16, fontWeight: 500, lineHeight: "24px" }}>{label}</Typography>
      <ButtonBase
        disableRipple
        aria-label={`${deleteLabel} ${label}`}
        onClick={onDelete}
        sx={{
          width: 16,
          height: 16,
          minWidth: 16,
          borderRadius: "50%",
          color: "#8c8c8c",
          fontSize: 20,
          fontWeight: 400,
          lineHeight: "16px",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          "&:focus-visible": { outline: "2px solid #3d82ff", outlineOffset: 2 },
        }}
      >
        {deleteIconSrc ? <Box component="img" src={deleteIconSrc} alt="" sx={{ width: 16, height: 16 }} /> : "\u00d7"}
      </ButtonBase>
    </Box>
  );
}

function CheckboxIcon({ checked }: { checked?: boolean }) {
  return (
    <Box
      sx={{
        width: 20,
        height: 20,
        borderRadius: "4px",
        border: checked ? 0 : "1px solid #dedede",
        bgcolor: checked ? "#3d82ff" : "#ffffff",
        position: "relative",
        boxSizing: "border-box",
        "&::after": checked
          ? {
              content: '""',
              position: "absolute",
              left: "6px",
              top: "3px",
              width: "6px",
              height: "10px",
              border: "solid #ffffff",
              borderWidth: "0 2px 2px 0",
              transform: "rotate(45deg)",
            }
          : undefined,
      }}
    />
  );
}

export function ChipInput({
  value,
  onChange,
  placeholder = defaultPlaceholder,
  maxVisibleHeight = 168,
  options,
  restrictToOptions = false,
  active = false,
  noOptionsText = defaultNoOptionsText,
  maxItems = Infinity,
  hideInputAtLimit = false,
  deleteIconSrc,
  clearIconSrc,
  helperText,
  onInputChange,
  sx,
  ...props
}: ChipInputProps) {
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const [top, setTop] = React.useState<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const [draft, setDraft] = React.useState("");
  const [isOptionsOpen, setIsOptionsOpen] = React.useState(false);
  const showOptions = Boolean(options) && isOptionsOpen;
  const selectedValues = React.useMemo(() => new Set(value), [value]);
  const normalizedDraft = draft.trim().toLowerCase();
  const filteredOptions = React.useMemo(
    () => options?.filter((option) => option.label.toLowerCase().includes(normalizedDraft)) ?? [],
    [normalizedDraft, options],
  );


  React.useEffect(() => {
    if (!active || !showOptions) {
      return undefined;
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !listRef.current?.contains(target)) {
        setIsOptionsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [active, showOptions]);
  const updateValue = (nextValue: string[]) => onChange?.(nextValue);

  const addDraft = () => {
    const text = draft.trim();
    const option = options?.find((option) => option.label.toLowerCase() === text.toLowerCase());
    if (restrictToOptions && !option) return;
    const next = option?.value ?? text;

    if (!next || value.includes(next) || value.length >= maxItems) {
      setDraft("");
      return;
    }

    updateValue([...value, next]);
    setDraft("");
  };

  const handleActiveBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget) && !listRef.current?.contains(event.relatedTarget)) {
      setIsOptionsOpen(false);
    }
  };

  const handleActiveKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && showOptions) {
      event.preventDefault();
      inputRef.current?.focus();
      setIsOptionsOpen(false);
    }

    if (event.key === "ArrowDown" && event.target === inputRef.current) {
      const firstOption = listRef.current?.querySelector<HTMLElement>('[role="option"]:not([disabled])');
      if (firstOption) {
        event.preventDefault();
        firstOption.focus();
      }
    }
  };

  const toggleValue = (nextValue: string) => {
    if (selectedValues.has(nextValue)) {
      updateValue(value.filter((current) => current !== nextValue));
      return;
    }

    if (value.length < maxItems) {
      updateValue([...value, nextValue]);
      setDraft("");
    }
  };


  if (active) {
    return (
      <Box
        ref={rootRef}
        data-testid="chip-input-active"
        onBlur={handleActiveBlur}
        onKeyDown={handleActiveKeyDown}
        sx={[{ width: 800, maxWidth: "100%" }, ...(Array.isArray(sx) ? sx : [sx])]}
        {...props}
      >
        <Box
          ref={setTop}
          data-testid="chip-input-active-top"
          sx={{
            width: "100%",
            bgcolor: "#ffffff",
            borderTopLeftRadius: "24px",
            borderTopRightRadius: "24px",
            borderBottomLeftRadius: showOptions ? 0 : "24px",
            borderBottomRightRadius: showOptions ? 0 : "24px",
            p: 3,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 2,
            overflow: "hidden",
            boxSizing: "border-box",
          }}
        >
          <Box sx={{ position: "relative", width: "100%", pr: clearIconSrc && value.length ? 4 : 0 }}>
            <Box
              data-testid="chip-input-chips-viewport"
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: 1,
                alignItems: "flex-start",
                alignContent: "flex-start",
                width: "100%",
                maxHeight: Math.min(maxVisibleHeight, 124),
                overflowY: "auto",
                ...browserScrollbarSx,
              }}
            >
              {value.map((item) => (
                <SelectedSkillChip
                  key={item}
                  label={optionLabelByValue(options, item)}
                  onDelete={() => updateValue(value.filter((current) => current !== item))}
                  deleteIconSrc={deleteIconSrc}
                />
              ))}
            </Box>
            {!hideInputAtLimit || value.length < maxItems ? <InputBase
              inputRef={inputRef}
              value={draft}
              onChange={(event) => { setDraft(event.target.value); onInputChange?.(event.target.value); }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addDraft();
                }
              }}
              placeholder={placeholder}
              inputProps={{ "aria-label": placeholder, onClick: () => setIsOptionsOpen(true) }}
              sx={{
                width: "100%",
                mt: value.length ? 2 : 0,
                color: "#111111",
                fontFamily: "Manrope, var(--font-manrope), sans-serif",
                fontSize: 20,
                fontWeight: 500,
                lineHeight: "28px",
                "& .MuiInputBase-input": {
                  height: 28,
                  p: 0,
                  fontSize: 20,
                  fontWeight: 500,
                  lineHeight: "28px",
                  "&::placeholder": {
                    color: "#adadad",
                    opacity: 1,
                  },
                },
              }}
            /> : null}
            {clearIconSrc && value.length > 0 ? (
              <ButtonBase aria-label="Очистить все навыки" onClick={() => { updateValue([]); setDraft(""); }} sx={{ position: "absolute", right: 0, top: "50%", transform: "translateY(-50%)", width: 20, height: 20 }}>
                <Box component="img" src={clearIconSrc} alt="" sx={{ width: 20, height: 20 }} />
              </ButtonBase>
            ) : null}
          </Box>
        </Box>
        {helperText ? <InputCaption sx={{ mt: 1 }} error>{helperText}</InputCaption> : null}
        {showOptions ? (
          <InputDropdown anchorEl={top}>
            <Box
              ref={listRef}
              data-testid="chip-input-active-list"
              role="listbox"
              aria-label={skillsListLabel}
              sx={{
                bgcolor: "#ffffff",
                borderTop: "1px solid #dedede",
                borderBottomLeftRadius: "24px",
                borderBottomRightRadius: "24px",
                clipPath: "inset(0 round 0 0 24px 24px)",
                maxHeight: "min(301px, var(--input-dropdown-available-height, 301px))",
                overflowY: "auto",
                boxSizing: "border-box",
                ...skillResultsScrollbarSx,
              }}
            >
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option) => {
                  const checked = selectedValues.has(option.value);

                  return (
                    <ButtonBase
                      key={option.value}
                      data-testid="chip-input-active-option"
                      role="option"
                      aria-selected={checked}
                      disabled={!checked && value.length >= maxItems}
                      disableRipple
                      onClick={() => toggleValue(option.value)}
                      sx={{
                        width: "100%",
                        minHeight: 60,
                        display: "flex",
                        justifyContent: "flex-start",
                        alignItems: "center",
                        gap: 2,
                        px: 3,
                        py: 2,
                        bgcolor: "#ffffff",
                        color: "#111111",
                        textAlign: "left",
                        "&:focus-visible": { outline: "2px solid #3d82ff", outlineOffset: -2 },
                      }}
                    >
                      <Checkbox
                        checked={checked}
                        tabIndex={-1}
                        disableRipple
                        icon={<CheckboxIcon />}
                        checkedIcon={<CheckboxIcon checked />}
                        sx={{ width: 20, height: 20, p: 0, flexShrink: 0 }}
                      />
                      <Typography sx={{ fontSize: 20, fontWeight: 500, lineHeight: "28px", color: "#111111" }}>
                        {option.label}
                      </Typography>
                    </ButtonBase>
                  );
                })
              ) : (
                <Typography sx={{ px: 3, py: 2, fontSize: 20, fontWeight: 500, lineHeight: "28px", color: "#adadad" }}>
                  {noOptionsText}
                </Typography>
              )}
            </Box>
          </InputDropdown>
        ) : null}
      </Box>
    );
  }

  return (
    <Box sx={[{ bgcolor: "#ffffff", borderRadius: "24px", p: 3, width: "100%", maxWidth: 800 }, ...(Array.isArray(sx) ? sx : [sx])]} {...props}>
      <Box sx={{ position: "relative" }}>
        <Box
          data-testid="chip-input-chips-viewport"
          sx={{ display: "flex", flexWrap: "wrap", alignContent: "flex-start", gap: 1, height: Math.min(maxVisibleHeight, 124), overflowY: "auto", mb: 2, ...browserScrollbarSx }}
        >
          {value.map((item) => (
            <AppChip key={item} label={optionLabelByValue(options, item)} onDelete={() => updateValue(value.filter((current) => current !== item))} />
          ))}
        </Box>
      </Box>
      <AppTextField
        value={draft}
        onChange={(event) => { setDraft(event.target.value); onInputChange?.(event.target.value); }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            addDraft();
          }
        }}
        placeholder={placeholder}
        sx={{ "& .MuiOutlinedInput-root": { bgcolor: "transparent" }, "& .MuiOutlinedInput-notchedOutline": { border: 0 } }}
      />
    </Box>
  );
}
