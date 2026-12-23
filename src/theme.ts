import type {} from "@mui/material/themeCssVarsAugmentation";
import { createTheme } from "@mui/material/styles";
import { ChevronIcon } from "./icons";

type FontFamilies = { display: string; text: string; ui: string };

type Layout = {
  pageWidth: string;
  textSize: string;
  smallScreenTextSize: string;
  feedTextSize: string;
  textSizesPerLine: string;
  feedLines: string;
  indexLines: string;
  marginColumn: string;
  marginGap: string;
};

declare module "@mui/material/styles" {
  interface ThemeOptions {
    fontFamily?: FontFamilies;
    layout?: Layout;
  }
}

const fontFamily: FontFamilies = {
  display: '"Newsreader Variable", Georgia, "Times New Roman", serif',
  text: '"Literata Variable", Georgia, "Times New Roman", serif',
  ui: '"Inter Variable", system-ui, sans-serif',
};

export const layout: Layout = {
  pageWidth: "68rem",
  textSize: "1.0625rem",
  smallScreenTextSize: "1rem",
  feedTextSize: "1rem",
  textSizesPerLine: "35",
  feedLines: "24",
  indexLines: "2",
  marginColumn: "8.5rem",
  marginGap: "3rem",
};

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "data" },
  fontFamily,
  layout,
  colorSchemes: {
    light: {
      palette: {
        background: { default: "#f7f4ee", paper: "#fbf9f5" },
        primary: { main: "#9a3b2a", contrastText: "#ffffff" },
        text: { primary: "#1d1b18", secondary: "#665f56" },
        divider: "#ddd6ca",
      },
    },
    dark: {
      palette: {
        background: { default: "#151413", paper: "#1c1b19" },
        primary: { main: "#e08e74", contrastText: "#151413" },
        text: { primary: "#ece6dc", secondary: "#a39d93" },
        divider: "#38342f",
      },
    },
  },
  shape: { borderRadius: 0 },
  typography: {
    fontFamily: fontFamily.ui,
  },
  components: {
    MuiSelect: {
      defaultProps: { IconComponent: ChevronIcon },
    },
    MuiInputBase: {
      styleOverrides: {
        root: ({ theme }) => ({
          "&:has(:focus-visible)": {
            outline: `2px solid ${theme.vars.palette.primary.main}`,
            outlineOffset: 3,
          },
        }),
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: ({ theme }) => ({
          height: 2,
          backgroundColor: "transparent",
          "@media (prefers-reduced-motion: reduce)": {
            backgroundColor: theme.vars.palette.primary.main,
            "& .MuiLinearProgress-bar": { display: "none" },
          },
        }),
      },
    },
    MuiMenu: {
      defaultProps: { transitionDuration: 0 },
      styleOverrides: {
        paper: ({ theme }) => ({
          marginTop: 4,
          border: `1px solid ${theme.vars.palette.divider}`,
          boxShadow: "none",
          backgroundImage: "none",
        }),
        list: { padding: 0 },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: ({ theme }) => ({
          minHeight: 44,
          fontSize: "0.9375rem",
          "&.Mui-selected, &.Mui-selected:hover, &.Mui-selected.Mui-focusVisible":
            {
              backgroundColor: "transparent",
              color: theme.vars.palette.primary.main,
            },
          "&.Mui-focusVisible": {
            outline: `2px solid ${theme.vars.palette.primary.main}`,
            outlineOffset: -2,
          },
        }),
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          fontSize: "0.9375rem",
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: theme.vars.palette.divider,
          },
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: theme.vars.palette.text.secondary,
          },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderWidth: 1,
            borderColor: theme.vars.palette.primary.main,
          },
        }),
      },
    },
  },
});
