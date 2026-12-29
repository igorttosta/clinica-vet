"use client";

import NextLink from "next/link";
import Link from "@mui/material/Link";
import { ClinicBrand } from "./ClinicBrand";

// Cabeçalho das telas de entrar, cadastrar e criar senha: leva à página inicial.
export function AuthBrand() {
  return (
    <Link component={NextLink} href="/" underline="none" sx={{ alignSelf: "flex-start" }}>
      <ClinicBrand />
    </Link>
  );
}
