import { createTheme } from "@mui/material/styles";

export const tokens = {
  color: {
    primary: "#4f46e5",
    primaryDark: "#3730a3",
    primarySoft: "#eef0ff",
    secondary: "#7c3aed",
    background: "#f5f6fa",
    surface: "#ffffff",
    surfaceMuted: "#f8f9fc",
    border: "#e4e7ee",
    borderStrong: "#d3d8e3",
    text: "#111827",
    textSecondary: "#5b6472",
    textMuted: "#8a93a3",
    success: "#0f9d6e",
    successSoft: "#e8f7f1",
    warning: "#b45309",
    warningSoft: "#fef3e2",
    error: "#d92d20",
    errorSoft: "#fdecea",
    info: "#2563eb",
    infoSoft: "#eaf1fe",
  },
  radius: { sm: 8, md: 10, lg: 12, xl: 16 },
  shadow: {
    card: "0 1px 2px rgba(16, 24, 40, 0.04), 0 1px 3px rgba(16, 24, 40, 0.06)",
    hover: "0 8px 24px rgba(16, 24, 40, 0.08)",
    overlay: "0 20px 48px rgba(16, 24, 40, 0.18)",
  },
  font: {
    sans: '"IBM Plex Sans Variable", "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    mono: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  },
};

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: tokens.color.primary, dark: tokens.color.primaryDark, light: "#818cf8" },
    secondary: { main: tokens.color.secondary, dark: "#5b21b6", light: "#a78bfa" },
    success: { main: tokens.color.success, dark: "#0b7a56", light: tokens.color.successSoft },
    warning: { main: tokens.color.warning, dark: "#92400e", light: tokens.color.warningSoft },
    error: { main: tokens.color.error, dark: "#b42318", light: tokens.color.errorSoft },
    info: { main: tokens.color.info, dark: "#1d4ed8", light: tokens.color.infoSoft },
    background: { default: tokens.color.background, paper: tokens.color.surface },
    text: { primary: tokens.color.text, secondary: tokens.color.textSecondary, disabled: tokens.color.textMuted },
    divider: tokens.color.border,
  },
  typography: {
    fontFamily: tokens.font.sans,
    h1: { fontWeight: 700, fontSize: "2.25rem", letterSpacing: "-0.03em", lineHeight: 1.15 },
    h2: { fontWeight: 700, fontSize: "1.875rem", letterSpacing: "-0.03em", lineHeight: 1.2 },
    h3: { fontWeight: 700, fontSize: "1.5rem", letterSpacing: "-0.02em", lineHeight: 1.25 },
    h4: { fontWeight: 700, fontSize: "1.5rem", letterSpacing: "-0.02em", lineHeight: 1.25 },
    h5: { fontWeight: 650, fontSize: "1.1875rem", letterSpacing: "-0.015em", lineHeight: 1.3 },
    h6: { fontWeight: 600, fontSize: "1rem", letterSpacing: "-0.01em", lineHeight: 1.4 },
    subtitle1: { fontWeight: 600, fontSize: "0.9375rem" },
    subtitle2: { fontWeight: 600, fontSize: "0.8125rem", letterSpacing: "0.01em" },
    body1: { fontSize: "0.9375rem", lineHeight: 1.6 },
    body2: { fontSize: "0.875rem", lineHeight: 1.55 },
    caption: { fontSize: "0.8125rem", lineHeight: 1.45 },
    button: { textTransform: "none", fontWeight: 600, fontSize: "0.875rem" },
  },
  shape: { borderRadius: tokens.radius.md },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: tokens.color.background,
          color: tokens.color.text,
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
        },
        "::selection": { backgroundColor: "rgba(79, 70, 229, 0.18)" },
        "*:focus-visible": { outline: `2px solid ${tokens.color.primary}`, outlineOffset: 2 },
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": {
            animationDuration: "0.01ms !important",
            animationIterationCount: "1 !important",
            transitionDuration: "0.01ms !important",
            scrollBehavior: "auto !important",
          },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: tokens.radius.md,
          minHeight: 40,
          paddingInline: 16,
          transition:
            "background-color 160ms ease-out, border-color 160ms ease-out, color 160ms ease-out, box-shadow 160ms ease-out",
        },
        sizeSmall: { minHeight: 34, paddingInline: 12, fontSize: "0.8125rem" },
        containedPrimary: { "&:hover": { backgroundColor: tokens.color.primaryDark } },
        outlined: {
          borderColor: tokens.color.borderStrong,
          "&:hover": { borderColor: tokens.color.primary, backgroundColor: tokens.color.primarySoft },
        },
      },
    },
    MuiIconButton: { styleOverrides: { root: { borderRadius: tokens.radius.md } } },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: tokens.radius.lg,
          border: `1px solid ${tokens.color.border}`,
          boxShadow: tokens.shadow.card,
          backgroundImage: "none",
        },
      },
    },
    MuiCardHeader: {
      styleOverrides: {
        root: { padding: "20px 20px 0" },
        title: { fontSize: "1rem", fontWeight: 600 },
        subheader: { fontSize: "0.8125rem", color: tokens.color.textSecondary, marginTop: 2 },
      },
    },
    MuiCardContent: {
      styleOverrides: { root: { padding: 20, "&:last-child": { paddingBottom: 20 } } },
    },
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: "none" }, outlined: { borderColor: tokens.color.border } },
    },
    MuiTextField: {
      defaultProps: { size: "small" },
      styleOverrides: {
        root: {
          "& .MuiOutlinedInput-root": {
            borderRadius: tokens.radius.md,
            backgroundColor: tokens.color.surface,
            "& fieldset": { borderColor: tokens.color.borderStrong },
            "&:hover fieldset": { borderColor: tokens.color.textMuted },
            "&.Mui-focused fieldset": { borderColor: tokens.color.primary, borderWidth: 1.5 },
          },
          "& .MuiInputLabel-root": { fontSize: "0.875rem" },
          "& .MuiFormHelperText-root": { marginLeft: 2, fontSize: "0.75rem" },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: tokens.radius.sm, fontWeight: 600, fontSize: "0.75rem" },
        sizeSmall: { height: 24 },
        outlined: { borderColor: tokens.color.borderStrong },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          "& .MuiTableCell-head": {
            fontSize: "0.75rem",
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            color: tokens.color.textSecondary,
            backgroundColor: tokens.color.surfaceMuted,
            borderBottom: `1px solid ${tokens.color.border}`,
            whiteSpace: "nowrap",
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: `1px solid ${tokens.color.border}`, fontSize: "0.875rem" },
      },
    },
    MuiTableRow: {
      styleOverrides: { root: { "&:last-child td": { borderBottom: 0 } } },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: tokens.radius.md, fontSize: "0.875rem" } },
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: tokens.radius.xl, boxShadow: tokens.shadow.overlay } },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { fontSize: "1.0625rem", fontWeight: 650, padding: "20px 24px 8px" } },
    },
    MuiDialogContent: { styleOverrides: { root: { padding: "8px 24px 16px" } } },
    MuiDialogActions: { styleOverrides: { root: { padding: "12px 24px 20px", gap: 8 } } },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: "#1f2937", fontSize: "0.75rem", borderRadius: 6, padding: "6px 10px" },
      },
    },
    MuiLinearProgress: {
      styleOverrides: { root: { borderRadius: 999, height: 6, backgroundColor: tokens.color.border } },
    },
    MuiSkeleton: {
      styleOverrides: { root: { borderRadius: tokens.radius.sm, backgroundColor: "rgba(17, 24, 39, 0.06)" } },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: tokens.radius.md,
          minHeight: 44,
          "&.Mui-selected": {
            backgroundColor: tokens.color.primarySoft,
            color: tokens.color.primaryDark,
            "& .MuiListItemIcon-root": { color: tokens.color.primary },
            "&:hover": { backgroundColor: tokens.color.primarySoft },
          },
        },
      },
    },
    MuiListItemIcon: { styleOverrides: { root: { minWidth: 36, color: tokens.color.textSecondary } } },
  },
});

export default theme;
