"use client";

import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import MenuIcon from "@mui/icons-material/Menu";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { ClinicBrand } from "@/components/clinic/ClinicBrand";
import { SessionControls } from "@/components/common/SessionControls";
import { useSidebarStore } from "@/store/useSidebarStore";

export default function Topbar() {
  const toggleSidebar = useSidebarStore((s) => s.toggleSidebar);
  const toggleMobileDrawer = useSidebarStore((s) => s.toggleMobileDrawer);

  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));

  return (
    <AppBar position="static" color="primary" elevation={0}>
      <Toolbar sx={{ justifyContent: "space-between", gap: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
          <IconButton
            onClick={isDesktop ? toggleSidebar : toggleMobileDrawer}
            color="inherit"
          >
            <MenuIcon />
          </IconButton>
          <ClinicBrand />
        </Box>

        <SessionControls showRole />
      </Toolbar>
    </AppBar>
  );
}
