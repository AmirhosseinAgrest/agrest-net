// agrest-dns/main.go
package main

import (
    "encoding/json"
    "fmt"
    "log"
    "net/http"
    "os"
    "path/filepath"
    "strings"
    "sync"
    "time"

    "github.com/gorilla/mux"
    "github.com/rs/cors"
)


type NetworkConfig struct {
    Network struct {
        Name    string `json:"name"`
        Version string `json:"version"`
    } `json:"network"`
    DNS struct {
        Host string `json:"host"`
        Port int    `json:"port"`
    } `json:"dns"`
    TLDs            []string `json:"tlds"`
    ReservedDomains []string `json:"reserved_domains"`
}

type DomainMeta struct {
    Title       string   `json:"title"`
    Description string   `json:"description"`
    Keywords    []string `json:"keywords"`
    Icon        string   `json:"icon"`
}

type DomainSettings struct {
    Indexable bool `json:"indexable"`
    Public    bool `json:"public"`
}

type Domain struct {
    ID        string         `json:"id"`
    Owner     string         `json:"owner"`
    OwnerID   string         `json:"owner_id"`
    Path      string         `json:"path"`
    Created   string         `json:"created"`
    Updated   string         `json:"updated"`
    Status    string         `json:"status"`
    Verified  bool           `json:"verified"`
    Meta      DomainMeta     `json:"meta"`
    Settings  DomainSettings `json:"settings"`
}

type DomainsDB struct {
    Metadata struct {
        Version      string `json:"version"`
        TotalDomains int    `json:"total_domains"`
    } `json:"metadata"`
    Domains map[string]Domain `json:"domains"`
}

type DNSRequest struct {
    Version   string `json:"version"`
    Type      string `json:"type"`
    Domain    string `json:"domain"`
    Timestamp int64  `json:"timestamp"`
}

type DNSResponse struct {
    Version    string  `json:"version"`
    Status     int     `json:"status"`
    StatusText string  `json:"status_text"`
    Domain     string  `json:"domain"`
    Found      bool    `json:"found"`
    Data       *Domain `json:"data,omitempty"`
    Error      string  `json:"error,omitempty"`
    Timestamp  int64   `json:"timestamp"`
}

type DNSServer struct {
    config    NetworkConfig
    domains   DomainsDB
    mutex     sync.RWMutex
    startTime time.Time
}

func NewDNSServer() *DNSServer {
    server := &DNSServer{
        startTime: time.Now(),
    }
    server.loadConfig()
    server.loadDomains()
    return server
}

func (s *DNSServer) loadConfig() {
    configPath := filepath.Join("..", "config", "network.json")
    data, err := os.ReadFile(configPath)
    if err != nil {
        log.Printf("Warning: Could not load config: %v", err)
        s.config.DNS.Host = "127.0.0.1"
        s.config.DNS.Port = 5380
        s.config.TLDs = []string{".agrest"}
        return
    }
    json.Unmarshal(data, &s.config)
}

func (s *DNSServer) loadDomains() {
    dbPath := filepath.Join("..", "database", "domains.json")
    data, err := os.ReadFile(dbPath)
    if err != nil {
        log.Printf("Warning: Could not load domains: %v", err)
        s.domains.Domains = make(map[string]Domain)
        return
    }
    json.Unmarshal(data, &s.domains)
}

func (s *DNSServer) saveDomains() error {
    s.mutex.Lock()
    defer s.mutex.Unlock()
    
    dbPath := filepath.Join("..", "database", "domains.json")
    data, err := json.MarshalIndent(s.domains, "", "  ")
    if err != nil {
        return err
    }
    return os.WriteFile(dbPath, data, 0644)
}

func (s *DNSServer) resolveDomain(domainName string) (*Domain, bool) {
    s.mutex.RLock()
    defer s.mutex.RUnlock()

    domainName = strings.ToLower(strings.TrimSpace(domainName))
    
    domain, exists := s.domains.Domains[domainName]
    if !exists {
        return nil, false
    }
    
    if domain.Status != "active" {
        return nil, false
    }
    
    return &domain, true
}

func (s *DNSServer) isValidDomain(domainName string) bool {
    hasValidTLD := false
    for _, tld := range s.config.TLDs {
        if strings.HasSuffix(domainName, tld) {
            hasValidTLD = true
            break
        }
    }
    if !hasValidTLD {
        return false
    }
    
    parts := strings.Split(domainName, ".")
    if len(parts) != 2 {
        return false
    }
    
    name := parts[0]
    if len(name) < 3 || len(name) > 63 {
        return false
    }
    
    for _, char := range name {
        if !((char >= 'a' && char <= 'z') || 
             (char >= '0' && char <= '9') || 
             char == '-') {
            return false
        }
    }
    
    return true
}


func (s *DNSServer) handleResolve(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "application/json")
    
    var req DNSRequest
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        json.NewEncoder(w).Encode(DNSResponse{
            Version:    "1.0",
            Status:     400,
            StatusText: "BAD_REQUEST",
            Error:      "Invalid request format",
            Timestamp:  time.Now().UnixMilli(),
        })
        return
    }
    
    if !s.isValidDomain(req.Domain) {
        json.NewEncoder(w).Encode(DNSResponse{
            Version:    "1.0",
            Status:     400,
            StatusText: "INVALID_DOMAIN",
            Domain:     req.Domain,
            Found:      false,
            Error:      "Invalid domain format",
            Timestamp:  time.Now().UnixMilli(),
        })
        return
    }
    
    domain, found := s.resolveDomain(req.Domain)
    if !found {
        json.NewEncoder(w).Encode(DNSResponse{
            Version:    "1.0",
            Status:     404,
            StatusText: "NOT_FOUND",
            Domain:     req.Domain,
            Found:      false,
            Error:      "Domain not found",
            Timestamp:  time.Now().UnixMilli(),
        })
        return
    }
    
    json.NewEncoder(w).Encode(DNSResponse{
        Version:    "1.0",
        Status:     200,
        StatusText: "OK",
        Domain:     req.Domain,
        Found:      true,
        Data:       domain,
        Timestamp:  time.Now().UnixMilli(),
    })
}

func (s *DNSServer) handleLookup(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "application/json")
    
    vars := mux.Vars(r)
    domainName := vars["domain"]
    
    domain, found := s.resolveDomain(domainName)
    if !found {
        w.WriteHeader(http.StatusNotFound)
        json.NewEncoder(w).Encode(DNSResponse{
            Version:    "1.0",
            Status:     404,
            StatusText: "NOT_FOUND",
            Domain:     domainName,
            Found:      false,
            Timestamp:  time.Now().UnixMilli(),
        })
        return
    }
    
    json.NewEncoder(w).Encode(DNSResponse{
        Version:    "1.0",
        Status:     200,
        StatusText: "OK",
        Domain:     domainName,
        Found:      true,
        Data:       domain,
        Timestamp:  time.Now().UnixMilli(),
    })
}

func (s *DNSServer) handleListDomains(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "application/json")
    
    s.mutex.RLock()
    defer s.mutex.RUnlock()
    
    domains := make([]map[string]interface{}, 0)
    for name, domain := range s.domains.Domains {
        if domain.Status == "active" && domain.Settings.Public {
            domains = append(domains, map[string]interface{}{
                "domain":      name,
                "title":       domain.Meta.Title,
                "description": domain.Meta.Description,
            })
        }
    }
    
    json.NewEncoder(w).Encode(map[string]interface{}{
        "status":  200,
        "domains": domains,
        "total":   len(domains),
    })
}

func (s *DNSServer) handleCheckAvailability(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "application/json")
    
    vars := mux.Vars(r)
    domainName := vars["domain"]
    
    if !s.isValidDomain(domainName) {
        json.NewEncoder(w).Encode(map[string]interface{}{
            "domain":    domainName,
            "available": false,
            "reason":    "Invalid domain format",
        })
        return
    }
    
    for _, reserved := range s.config.ReservedDomains {
        if domainName == reserved {
            json.NewEncoder(w).Encode(map[string]interface{}{
                "domain":    domainName,
                "available": false,
                "reason":    "Domain is reserved",
            })
            return
        }
    }
    
    _, exists := s.resolveDomain(domainName)
    json.NewEncoder(w).Encode(map[string]interface{}{
        "domain":    domainName,
        "available": !exists,
        "reason":    map[bool]string{true: "Domain already registered", false: ""}[exists],
    })
}

func (s *DNSServer) handleRegisterDomain(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "application/json")
    
    var req struct {
        Domain      string `json:"domain"`
        Title       string `json:"title"`
        Description string `json:"description"`
        OwnerID     string `json:"owner_id"`
    }
    
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        w.WriteHeader(http.StatusBadRequest)
        json.NewEncoder(w).Encode(map[string]interface{}{
            "success": false,
            "error":   "Invalid request",
        })
        return
    }
    
    if !s.isValidDomain(req.Domain) {
        json.NewEncoder(w).Encode(map[string]interface{}{
            "success": false,
            "error":   "Invalid domain format",
        })
        return
    }
    
    if _, exists := s.resolveDomain(req.Domain); exists {
        json.NewEncoder(w).Encode(map[string]interface{}{
            "success": false,
            "error":   "Domain already exists",
        })
        return
    }
    
    s.mutex.Lock()
    newDomain := Domain{
        ID:       fmt.Sprintf("ag-d%06d", len(s.domains.Domains)+1),
        Owner:    "user",
        OwnerID:  req.OwnerID,
        Path:     fmt.Sprintf("./sites/%s", req.Domain),
        Created:  time.Now().Format(time.RFC3339),
        Updated:  time.Now().Format(time.RFC3339),
        Status:   "active",
        Verified: false,
        Meta: DomainMeta{
            Title:       req.Title,
            Description: req.Description,
            Keywords:    []string{},
            Icon:        "/favicon.ico",
        },
        Settings: DomainSettings{
            Indexable: true,
            Public:    true,
        },
    }
    s.domains.Domains[req.Domain] = newDomain
    s.domains.Metadata.TotalDomains = len(s.domains.Domains)
    s.mutex.Unlock()
    
    if err := s.saveDomains(); err != nil {
        log.Printf("Error saving domains: %v", err)
    }
    
    json.NewEncoder(w).Encode(map[string]interface{}{
        "success": true,
        "domain":  newDomain,
    })
}

func (s *DNSServer) handleHealth(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "application/json")
    json.NewEncoder(w).Encode(map[string]interface{}{
        "status":       "healthy",
        "service":      "Agrest DNS",
        "version":      "1.0.0",
        "uptime":       time.Since(s.startTime).String(),
        "total_domains": len(s.domains.Domains),
    })
}

func (s *DNSServer) handleStats(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "application/json")
    
    s.mutex.RLock()
    defer s.mutex.RUnlock()
    
    activeCount := 0
    for _, d := range s.domains.Domains {
        if d.Status == "active" {
            activeCount++
        }
    }
    
    json.NewEncoder(w).Encode(map[string]interface{}{
        "total_domains":  len(s.domains.Domains),
        "active_domains": activeCount,
        "tlds":           s.config.TLDs,
        "uptime":         time.Since(s.startTime).String(),
    })
}

func main() {
    server := NewDNSServer()
    
    router := mux.NewRouter()
    
    router.HandleFunc("/api/resolve", server.handleResolve).Methods("POST")
    router.HandleFunc("/api/lookup/{domain}", server.handleLookup).Methods("GET")
    router.HandleFunc("/api/domains", server.handleListDomains).Methods("GET")
    router.HandleFunc("/api/check/{domain}", server.handleCheckAvailability).Methods("GET")
    router.HandleFunc("/api/register", server.handleRegisterDomain).Methods("POST")
    router.HandleFunc("/api/health", server.handleHealth).Methods("GET")
    router.HandleFunc("/api/stats", server.handleStats).Methods("GET")
    
    c := cors.New(cors.Options{
        AllowedOrigins:   []string{"*"},
        AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
        AllowedHeaders:   []string{"*"},
        AllowCredentials: true,
    })
    
    handler := c.Handler(router)
    
    addr := fmt.Sprintf("%s:%d", server.config.DNS.Host, server.config.DNS.Port)
    
    fmt.Println("╔═══════════════════════════════════════════════════════════╗")
    fmt.Println("║             🌐 AGREST DNS SERVER v1.0.0                   ║")
    fmt.Println("╠═══════════════════════════════════════════════════════════╣")
    fmt.Printf("║  Status:  ✅ Running                                      ║\n")
    fmt.Printf("║  Address: http://%s                            ║\n", addr)
    fmt.Printf("║  Domains: %d loaded                                       ║\n", len(server.domains.Domains))
    fmt.Println("╠═══════════════════════════════════════════════════════════╣")
    fmt.Println("║  Endpoints:                                               ║")
    fmt.Println("║    POST /api/resolve     - Resolve domain                 ║")
    fmt.Println("║    GET  /api/lookup/:d   - Lookup domain                  ║")
    fmt.Println("║    GET  /api/domains     - List all domains               ║")
    fmt.Println("║    GET  /api/check/:d    - Check availability             ║")
    fmt.Println("║    POST /api/register    - Register domain                ║")
    fmt.Println("║    GET  /api/health      - Health check                   ║")
    fmt.Println("╚═══════════════════════════════════════════════════════════╝")
    
    log.Fatal(http.ListenAndServe(addr, handler))
}