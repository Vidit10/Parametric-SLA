---
name: Parametric SLA DApp
description: Calm, trustworthy product UI for on-chain service level agreements
colors:
  primary: "#4f46e5"
  primary-dark: "#3730a3"
  primary-soft: "#eef0ff"
  secondary: "#7c3aed"
  background: "#f5f6fa"
  surface: "#ffffff"
  surface-muted: "#f8f9fc"
  border: "#e4e7ee"
  border-strong: "#d3d8e3"
  text: "#111827"
  text-secondary: "#5b6472"
  text-muted: "#8a93a3"
  success: "#0f9d6e"
  success-soft: "#e8f7f1"
  warning: "#b45309"
  warning-soft: "#fef3e2"
  error: "#d92d20"
  error-soft: "#fdecea"
  info: "#2563eb"
  info-soft: "#eaf1fe"
typography:
  display:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  body:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.45
  mono:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "8px"
  md: "10px"
  lg: "12px"
  xl: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.primary-dark}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "40px"
  button-outlined:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
    height: "40px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "20px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "40px"
  status-chip:
    backgroundColor: "{colors.success-soft}"
    textColor: "{colors.success}"
    rounded: "999px"
    padding: "2px 10px"
---

# Design System: Parametric SLA DApp

## Overview

**Creative North Star: "The Ledger Desk"**

The interface reads like a well-kept operations ledger: quiet surfaces, precise numbers, and one
confident indigo accent that marks the next action. It is an Operate surface, so familiarity is a
feature. Every screen answers two questions in order: what state is this agreement in, and what can I
do next. Escrow, stake, breach and settlement are explained in plain language next to the numbers they
describe.

The visual world is restrained rather than decorative. A light neutral canvas carries white cards with
a single hairline border; depth appears only as a subtle resting shadow and a slightly stronger hover
shadow. The brand lives in the indigo-to-violet gradient on the sign-in panel and the compact "PS" mark,
not in gradients across the working UI. IBM Plex Sans gives the product a technical, trustworthy voice;
IBM Plex Mono is reserved for addresses, hashes and other machine data.

**Key Characteristics:**
- Light, neutral canvas with white bordered cards and 12px radii.
- One indigo accent for primary actions, current selection and active state.
- Semantic status pills with a dot and a label; color never carries meaning alone.
- IBM Plex Sans for UI, IBM Plex Mono for addresses and data.
- Persistent sidebar on desktop, temporary drawer on mobile.
- Skeletons for loading, teaching empty states, actionable errors.

## Colors

A restrained indigo accent on a cool neutral canvas, with soft semantic tints for state.

### Primary
- **Ledger Indigo** (`#4f46e5`): primary buttons, active navigation, focus rings, progress bars.
- **Deep Indigo** (`#3730a3`): primary hover and the dark end of the sign-in gradient.
- **Indigo Wash** (`#eef0ff`): selected navigation background, icon tiles, soft highlights.

### Secondary
- **Signal Violet** (`#7c3aed`): the light end of the sign-in gradient and resolved-state accents.

### Neutral
- **Canvas** (`#f5f6fa`): application background.
- **Paper** (`#ffffff`): cards, sidebar, dialogs.
- **Muted Paper** (`#f8f9fc`): table headers, inset panels, hover rows.
- **Hairline** (`#e4e7ee`): card borders, dividers, table rules.
- **Strong Hairline** (`#d3d8e3`): input borders and outlined buttons.
- **Ink** (`#111827`): primary text.
- **Secondary Ink** (`#5b6472`): labels, captions, supporting copy.
- **Muted Ink** (`#8a93a3`): placeholders and disabled text.

### Semantic
- **Success** (`#0f9d6e` on `#e8f7f1`): active, success, passing readings.
- **Warning** (`#b45309` on `#fef3e2`): disputed, pending settlement, caution.
- **Error** (`#d92d20` on `#fdecea`): breached, failed readings, destructive actions.
- **Info** (`#2563eb` on `#eaf1fe`): funded, informational callouts.

### Named Rules
**The One Accent Rule.** Indigo is reserved for primary actions, current selection and active state. It
never fills large decorative areas inside the working UI.

**The Label Plus Color Rule.** Status is always a pill with a dot and a text label. Color alone never
communicates state.

## Typography

**Display Font:** IBM Plex Sans Variable (fallback: IBM Plex Sans, system-ui, sans-serif)
**Body Font:** IBM Plex Sans Variable (same family)
**Label/Mono Font:** IBM Plex Mono (addresses, hashes, machine data)

**Character:** Technical, calm and legible. One family carries the whole interface; the mono face is
used only where data is machine-generated.

### Hierarchy
- **Display** (700, 2.25rem, 1.15): sign-in headline and page titles.
- **Headline** (700, 1.5rem, 1.25): page headings.
- **Title** (600, 1rem, 1.4): card titles and section headings.
- **Body** (400, 0.9375rem, 1.6): descriptions and supporting copy, capped near 70ch.
- **Label** (600, 0.8125rem, 1.45): field labels, captions, table headers (uppercase with 0.04em
  tracking in table heads).
- **Mono** (400, 0.8125rem): wallet addresses, contract addresses and transaction hashes.

### Named Rules
**The Mono Is For Machines Rule.** Monospace is used for addresses, hashes and numeric identifiers,
never as decoration for headings or labels.

## Layout

- Desktop: 248px persistent sidebar plus a fluid content column capped at 1200px, 24-32px page padding.
- Mobile: sticky top bar with a menu button that opens a temporary drawer; content stacks in one column.
- Grid: 12-column MUI grid with 16px gutters; stat cards are 4-up on desktop, 2-up on tablet, 1-up on
  phones.
- Spacing rhythm: 4 / 8 / 16 / 24 / 32px. Related items sit 8-12px apart; sections 24-32px apart.
- Tables scroll horizontally inside their card rather than breaking the page width.

## Elevation & Depth

Flat by default with a hairline border. Cards carry a soft two-layer resting shadow
(`0 1px 2px rgba(16,24,40,0.04), 0 1px 3px rgba(16,24,40,0.06)`). Dialogs use a deeper overlay shadow
(`0 20px 48px rgba(16,24,40,0.18)`). Hover elevation is reserved for interactive cards and stays subtle.

### Named Rules
**The Border First Rule.** A surface is defined by its 1px hairline border before any shadow. Shadows
add depth, they do not replace structure.

## Shapes

- Cards: 12px radius, 1px hairline border.
- Buttons and inputs: 10px radius, 40px minimum height (34px for small buttons).
- Dialogs: 16px radius.
- Status pills: fully rounded (999px) with a 6px dot.
- Icon tiles: 10-14px radius with a soft tinted background.

## Components

### Buttons
- **Shape:** 10px radius, 40px minimum height.
- **Primary:** indigo fill, white text, 16px horizontal padding.
- **Hover / Focus:** darker indigo on hover; 2px indigo focus-visible outline with 2px offset.
- **Secondary:** white fill, strong hairline border, indigo border and wash on hover.

### Chips
- **Style:** soft semantic tint with matching text; status pills include a 6px dot and a label.
- **State:** active, success, warning, error, neutral; outlined variant for network and metadata chips.

### Cards / Containers
- **Corner Style:** 12px radius.
- **Background:** white on the canvas; muted paper for inset panels and table headers.
- **Shadow Strategy:** resting hairline plus soft shadow; see Elevation & Depth.
- **Internal Padding:** 20px.

### Inputs / Fields
- **Style:** white fill, strong hairline border, 10px radius, 40px height.
- **Focus:** 1.5px indigo border.
- **Error / Disabled:** error helper text under the field; disabled fields use muted ink.

### Navigation
- **Style:** persistent sidebar with 44px rows, 10px radius, icon plus label. Selected rows use the indigo
  wash and deep indigo text. Mobile uses a temporary drawer opened from the top bar.
- **Account block:** network chip, wallet address and role at the bottom of the sidebar.

### Lifecycle Stepper
- Four steps (Created, Funded, Active, Settled) rendered as dots joined by 2px lines. Completed steps
  use indigo; terminal outcomes use success, error or muted ink. On phones only the current or terminal
  label is shown so the row never overflows.

### Status Chip
- Soft pill with a colored dot and a text label. Labels: Created, Funded, Active, Breached, Success,
  Disputed, Resolved, Declined.

## Do's and Don'ts

### Do:
- **Do** keep one primary action per screen and place it in the page header.
- **Do** show the SLA lifecycle on every SLA card and detail view.
- **Do** use skeletons for loading and teaching empty states with a clear next action.
- **Do** use IBM Plex Mono for addresses and hashes, and truncate long addresses in tables.
- **Do** keep touch targets at least 40px and respect `prefers-reduced-motion`.

### Don't:
- **Don't** use gradients or saturated fills inside the working UI; the gradient belongs to the sign-in
  panel and the brand mark only.
- **Don't** convey status with color alone; always pair it with a label.
- **Don't** nest cards or stack shadows on top of borders.
- **Don't** use monospace for headings, labels or buttons.
- **Don't** hide navigation on mobile without a drawer or menu alternative.

