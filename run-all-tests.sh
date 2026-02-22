#!/bin/bash
# run-all-tests.sh — Corre todos los test suites y genera reporte unificado
# Ubicación: michimix-system/ (raíz del monorepo)
# Uso: bash run-all-tests.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVICES_DIR="$ROOT_DIR/services"

SERVICES=(
  "auth-service"
  "order-service"
  "stock-service"
  "factory-service"
  "inventory-service"
  "notification-service"
  "remito-service"
)

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
BOLD='\033[1m'
NC='\033[0m'

PASS_COUNT=0
FAIL_COUNT=0
SKIP_COUNT=0
declare -A RESULTS
declare -A DETAILS

echo ""
echo -e "${BOLD}╔══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║          MICHIMIX — TEST SUITE COMPLETO                      ║${NC}"
echo -e "${BOLD}╚══════════════════════════════════════════════════════════════╝${NC}"
echo ""

for SERVICE in "${SERVICES[@]}"; do
  SERVICE_DIR="$SERVICES_DIR/$SERVICE"

  echo -e "${BLUE}▶ Corriendo:${NC} $SERVICE"

  if [ ! -d "$SERVICE_DIR" ]; then
    echo -e "  ${YELLOW}⚠ Directorio no encontrado${NC}"
    RESULTS[$SERVICE]="SKIP"
    DETAILS[$SERVICE]="Directorio no encontrado"
    ((SKIP_COUNT++))
    continue
  fi

  if [ ! -f "$SERVICE_DIR/package.json" ]; then
    echo -e "  ${YELLOW}⚠ Sin package.json${NC}"
    RESULTS[$SERVICE]="SKIP"
    DETAILS[$SERVICE]="Sin package.json"
    ((SKIP_COUNT++))
    continue
  fi

  cd "$SERVICE_DIR"

  # Redirigir stderr a stdout para capturar todo, correr sin --coverage para velocidad
  OUTPUT=$(npm test 2>&1)
  EXIT_CODE=$?

  # Extraer líneas clave — buscar exactamente "Tests:" y "Test Suites:" al inicio de línea
  TESTS_LINE=$(echo "$OUTPUT" | grep -E "^Tests:" | tail -1)
  SUITES_LINE=$(echo "$OUTPUT" | grep -E "^Test Suites:" | tail -1)
  TIME_LINE=$(echo "$OUTPUT" | grep -E "^Time:" | tail -1)

  if [ $EXIT_CODE -eq 0 ]; then
    echo -e "  ${GREEN}✅ PASS${NC}  $TESTS_LINE"
    echo -e "         $SUITES_LINE"
    echo -e "         $TIME_LINE"
    RESULTS[$SERVICE]="PASS"
    DETAILS[$SERVICE]="$TESTS_LINE"
    ((PASS_COUNT++))
  else
    echo -e "  ${RED}❌ FAIL${NC}  $TESTS_LINE"
    echo -e "         $SUITES_LINE"
    # Mostrar tests fallidos (líneas que empiezan con ●)
    FAILED=$(echo "$OUTPUT" | grep -E "^\s+● " | head -5)
    if [ -n "$FAILED" ]; then
      echo "$FAILED" | while IFS= read -r line; do
        echo -e "         ${RED}$line${NC}"
      done
    fi
    # Mostrar threshold failures
    THRESHOLD=$(echo "$OUTPUT" | grep "coverage threshold" | head -3)
    if [ -n "$THRESHOLD" ]; then
      echo "$THRESHOLD" | while IFS= read -r line; do
        echo -e "         ${YELLOW}$line${NC}"
      done
    fi
    RESULTS[$SERVICE]="FAIL"
    DETAILS[$SERVICE]="${TESTS_LINE:-Error}"
    ((FAIL_COUNT++))
  fi

  echo ""
  cd "$ROOT_DIR"
done

# ─── REPORTE FINAL ─────────────────────────────────────────────────────────────
echo -e "${BOLD}╔══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BOLD}║                    REPORTE FINAL                             ║${NC}"
echo -e "${BOLD}╠══════════════════════════════════════════════════════════════╣${NC}"

for SERVICE in "${SERVICES[@]}"; do
  STATUS="${RESULTS[$SERVICE]:-SKIP}"
  DETAIL="${DETAILS[$SERVICE]}"
  if [ "$STATUS" = "PASS" ]; then
    ICON="${GREEN}✅ PASS${NC}"
  elif [ "$STATUS" = "FAIL" ]; then
    ICON="${RED}❌ FAIL${NC}"
  else
    ICON="${YELLOW}⚠  SKIP${NC}"
  fi
  # Extraer conteo de tests del detail
  COUNT=$(echo "$DETAIL" | grep -oE "[0-9]+ passed" | head -1)
  printf "║  %-24s  " "$SERVICE"
  echo -e "${ICON}  ${COUNT}"
done

echo -e "${BOLD}╠══════════════════════════════════════════════════════════════╣${NC}"
echo -e "║  Servicios: $((PASS_COUNT+FAIL_COUNT+SKIP_COUNT))  ${GREEN}✅ $PASS_COUNT pasando${NC}  ${RED}❌ $FAIL_COUNT fallando${NC}  ${YELLOW}⚠ $SKIP_COUNT omitidos${NC}"
echo -e "${BOLD}╚══════════════════════════════════════════════════════════════╝${NC}"
echo ""

if [ $FAIL_COUNT -eq 0 ] && [ $SKIP_COUNT -eq 0 ]; then
  echo -e "${GREEN}${BOLD}🎉 Todos los servicios pasan los tests.${NC}"
  exit 0
elif [ $FAIL_COUNT -eq 0 ]; then
  echo -e "${YELLOW}${BOLD}⚠ Todos los instalados pasan. $SKIP_COUNT omitidos.${NC}"
  exit 0
else
  echo -e "${RED}${BOLD}❌ $FAIL_COUNT servicio(s) fallando. Correlos individualmente para ver el detalle.${NC}"
  exit 1
fi