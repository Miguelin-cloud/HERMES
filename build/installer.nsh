; HERMES V2.1.0 Windows NSIS Installer Customization
; Author: Miguel Tejera Lesmes (COHETEROS) | Copyright (c) 2026 Miguel Tejera Lesmes
; Updated: 2026-12-02
; Referenced via package.json -> build.nsis.include

!macro customHeader
  BrandingText "HERMES · Miguel Tejera Lesmes · COHETEROS"
!macroend

!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "Bienvenido al Asistente de Instalación de HERMES V2.1.0"
  !define MUI_WELCOMEPAGE_TEXT "Este programa instalará HERMES V2.1.0 en su ordenador.$\r$\n$\r$\nPara solicitar una clave personal de acceso, contacte con info@coheteros.com.$\r$\n$\r$\nPresione Siguiente para continuar."
  !insertmacro MUI_PAGE_WELCOME
!macroend

!macro customInit
  ; Keep non-elevated per-user installation path clean under %LocalAppData%
!macroend
