#!/bin/bash
# scripts/start-all.sh

echo ""
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║                                                           ║"
echo "║     🌐  A G R E S T   N E T   v1.0.0                     ║"
echo "║                                                           ║"
echo "║     Independent • Secure • Free Internet                  ║"
echo "║     Created by Amirhossein Agrest                         ║"
echo "║                                                           ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}📁 Creating directories...${NC}"
mkdir -p ../database
mkdir -p ../sites
mkdir -p ../agrest-registry/uploads
sleep 1

echo ""
echo -e "${YELLOW}📡 Starting DNS Server...${NC}"
cd ../agrest-dns
go run main.go &
DNS_PID=$!
sleep 2

echo ""
echo -e "${YELLOW}🚀 Starting Gateway Server...${NC}"
cd ../agrest-gateway
go run main.go &
GATEWAY_PID=$!
sleep 2

echo ""
echo -e "${YELLOW}📝 Starting Registry Server...${NC}"
cd ../agrest-registry
npm start &
REGISTRY_PID=$!
sleep 2

echo ""
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║           ${GREEN}✅ All Services Running${NC}                        ║"
echo "╠═══════════════════════════════════════════════════════════╣"
echo "║                                                           ║"
echo "║  📡 DNS Server:      http://127.0.0.1:5380               ║"
echo "║  🚀 Gateway Server:  http://127.0.0.1:5381               ║"
echo "║  📝 Registry Server: http://127.0.0.1:5382               ║"
echo "║                                                           ║"
echo "╠═══════════════════════════════════════════════════════════╣"
echo "║                                                           ║"
echo "║  To start the browser:                                    ║"
echo "║  ${CYAN}cd agrest-browser && npm start${NC}                        ║"
echo "║                                                           ║"
echo "╠═══════════════════════════════════════════════════════════╣"
echo "║  Press Ctrl+C to stop all services                        ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

cleanup() {
    echo ""
    echo -e "${YELLOW}Stopping services...${NC}"
    kill $DNS_PID 2>/dev/null
    kill $GATEWAY_PID 2>/dev/null
    kill $REGISTRY_PID 2>/dev/null
    echo -e "${GREEN}All services stopped.${NC}"
    exit 0
}

trap cleanup INT TERM
wait