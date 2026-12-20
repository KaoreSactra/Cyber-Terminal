; Itens do botao direito criados na instalacao e removidos na desinstalacao (so para o usuario).
; No Windows 11 eles aparecem em "Mostrar mais opcoes".

!macro itemMenu BASE CHAVE TITULO EXTRA
  WriteRegStr HKCU "Software\Classes\${BASE}\${CHAVE}" "" "${TITULO}"
  WriteRegStr HKCU "Software\Classes\${BASE}\${CHAVE}" "Icon" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}",0'
  WriteRegStr HKCU "Software\Classes\${BASE}\${CHAVE}\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "--pasta=%V\."${EXTRA}'
!macroend

!macro customInstall
  !insertmacro itemMenu "Directory\Background\shell" "CyberTerminal" "Abrir no Terminal" ""
  !insertmacro itemMenu "Directory\shell" "CyberTerminal" "Abrir no Terminal" ""
  !insertmacro itemMenu "Directory\Background\shell" "CyberTerminalClonar" "Clonar aqui" " --clonar"
  !insertmacro itemMenu "Directory\shell" "CyberTerminalClonar" "Clonar aqui" " --clonar"
!macroend

!macro customUnInstall
  DeleteRegKey HKCU "Software\Classes\Directory\Background\shell\CyberTerminal"
  DeleteRegKey HKCU "Software\Classes\Directory\shell\CyberTerminal"
  DeleteRegKey HKCU "Software\Classes\Directory\Background\shell\CyberTerminalClonar"
  DeleteRegKey HKCU "Software\Classes\Directory\shell\CyberTerminalClonar"
!macroend
