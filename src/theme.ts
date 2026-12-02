import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    primary: {
      main: "#0A66C2",
    },
    secondary: {
      main: "#db2777",
    },
    background: {
      default: "#f9fafb",
    },
  },
  typography: {
    fontFamily: `'Inter', 'Roboto', 'Helvetica', 'Arial', sans-serif`,
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    // CssBaseline otherwise paints the body with palette.background.default,
    // which is a fixed light colour and shows through in dark mode. The body
    // is transparent: the themed page colour is on <html> (globals.css), so
    // the BackgroundEffects canvas behind the content stays visible.
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: "transparent",
          color: "var(--foreground)",
        },
      },
    },
    // MUI's default icon colour is a fixed dark grey, which vanishes on the
    // dark theme (e.g. the modals' close buttons). Follow the site's text
    // colour instead, which flips with the theme.
    MuiIconButton: {
      styleOverrides: {
        root: {
          color: "var(--text-primary)",
          "&:hover": { backgroundColor: "var(--background-secondary)" },
        },
      },
    },
  },
});

export default theme;
