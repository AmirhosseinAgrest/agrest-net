#!/bin/bash
# scripts/setup.sh

echo "╔═══════════════════════════════════════════════════════════╗"
echo "║           🌐 AGREST NET - Setup Script                    ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -n "Checking Go... "
if command -v go &> /dev/null; then
    echo -e "${GREEN}✓ Found $(go version)${NC}"
else
    echo -e "${RED}✗ Not found${NC}"
    echo "Please install Go: https://golang.org/dl/"
    exit 1
fi

echo -n "Checking Node.js... "
if command -v node &> /dev/null; then
    echo -e "${GREEN}✓ Found $(node --version)${NC}"
else
    echo -e "${RED}✗ Not found${NC}"
    echo "Please install Node.js: https://nodejs.org/"
    exit 1
fi

echo -n "Checking npm... "
if command -v npm &> /dev/null; then
    echo -e "${GREEN}✓ Found $(npm --version)${NC}"
else
    echo -e "${RED}✗ Not found${NC}"
    exit 1
fi

echo ""
echo "Creating directories..."
mkdir -p ../database
mkdir -p ../sites/home.agrest
mkdir -p ../sites/search.agrest
mkdir -p ../sites/register.agrest
mkdir -p ../sites/news.agrest
mkdir -p ../sites/docs.agrest
mkdir -p ../agrest-registry/uploads
echo -e "${GREEN}✓ Directories created${NC}"

echo ""
echo "Installing DNS dependencies..."
cd ../agrest-dns
go mod download
echo -e "${GREEN}✓ DNS dependencies installed${NC}"

echo ""
echo "Installing Gateway dependencies..."
cd ../agrest-gateway
go mod download
echo -e "${GREEN}✓ Gateway dependencies installed${NC}"

echo ""
echo "Installing Registry dependencies..."
cd ../agrest-registry
npm install
echo -e "${GREEN}✓ Registry dependencies installed${NC}"

echo ""
echo "Installing Browser dependencies..."
cd ../agrest-browser
npm install
echo -e "${GREEN}✓ Browser dependencies installed${NC}"

echo ""
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║           ✅ Setup Complete!                              ║"
echo "╠═══════════════════════════════════════════════════════════╣"
echo "║  Run './start-all.sh' to start all services               ║"
echo "║  Then run 'cd ../agrest-browser && npm start'             ║"
echo "╚═══════════════════════════════════════════════════════════╝"