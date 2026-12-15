import type {} from "@mui/material/themeCssVarsAugmentation";
import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "data" },
  colorSchemes: {
    light: {
      palette: {
        background: { default: "#f7f6f0", paper: "#eeeee5" },
        primary: { main: "#2d493e", dark: "#203a30", contrastText: "#ffffff" },
        text: { primary: "#1e2d27", secondary: "#515f55" },
        divider: "#d5d9cc",
      },
    },
    dark: {
      palette: {
        background: { default: "#101d19", paper: "#1b2c25" },
        primary: { main: "#b0d5b9", dark: "#92bca0", contrastText: "#12241b" },
        text: { primary: "#f1efe4", secondary: "#b6c6bb" },
        divider: "#394e43",
      },
    },
  },
  typography: {
    fontFamily:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 4,
          minHeight: 48,
          padding: "0.65rem 1.05rem",
          fontWeight: 650,
          lineHeight: 1.45,
          textTransform: "none",
        },
      },
    },
  },
});
