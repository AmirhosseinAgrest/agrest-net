// agrest-gateway/main.go
package main

import (
    "bytes"
    "encoding/json"
    "fmt"
    "io"
    "log"
    "mime"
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
    DNS struct {
        Host string `json:"host"`
        Port int    `json:"port"`
    } `json:"dns"`
    Gateway struct {
        Host    string `json:"host"`
        Port    int    `json:"port"`
        Timeout int    `json:"timeout"`
    } `json:"gateway"`
}

type SecurityConfig struct {
    Security struct {
        Sandbox struct {
            Enabled      bool `json:"enabled"`
            AllowScripts bool `json:"allow_scripts"`
        } `json:"sandbox"`
        ContentSecurity struct {
            MaxFileSizeMB int `json:"max_file_size_mb"`
        } `json:"content_security"`
    } `json:"security"`
    AllowedFileTypes []string `json:"allowed_file_types"`
}

type DNSResponse struct {
    Status int `json:"status"`
    Found  bool `json:"found"`
    Data   *struct {
        Path string `json:"path"`
        Meta struct {
            Title       string `json:"title"`
            Description string `json:"description"`
        } `json:"meta"`
    } `json:"data"`
}

type AGPRequest struct {
    Version   string            `json:"version"`
    Type      string            `json:"type"`
    Domain    string            `json:"domain"`
    Path      string            `json:"path"`
    Method    string            `json:"method"`
    Headers   map[string]string `json:"headers"`
    Timestamp int64             `json:"timestamp"`
}

type Asset struct {
    Type    string `json:"type"`
    Path    string `json:"path"`
    Content string `json:"content"`
}

type AGPResponse struct {
    Version     string  `json:"version"`
    Status      int     `json:"status"`
    StatusText  string  `json:"status_text"`
    Domain      string  `json:"domain"`
    ContentType string  `json:"content_type"`
    Content     string  `json:"content"`
    Assets      []Asset `json:"assets"`
    Meta        struct {
        Title       string `json:"title"`
        Description string `json:"description"`
    } `json:"meta"`
    Timestamp int64  `json:"timestamp"`
    Error     string `json:"error,omitempty"`
}


type GatewayServer struct {
    config    NetworkConfig
    security  SecurityConfig
    dnsURL    string
    sitesPath string
    cache     map[string]CacheEntry
    cacheMux  sync.RWMutex
    startTime time.Time
}

type CacheEntry struct {
    Response  AGPResponse
    ExpiresAt time.Time
}

func NewGatewayServer() *GatewayServer {
    server := &GatewayServer{
        cache:     make(map[string]CacheEntry),
        startTime: time.Now(),
        sitesPath: filepath.Join("..", "sites"),
    }
    server.loadConfig()
    server.dnsURL = fmt.Sprintf("http://%s:%d", server.config.DNS.Host, server.config.DNS.Port)
    return server
}

func (s *GatewayServer) loadConfig() {
    configPath := filepath.Join("..", "config", "network.json")
    if data, err := os.ReadFile(configPath); err == nil {
        json.Unmarshal(data, &s.config)
    } else {
        s.config.DNS.Host = "127.0.0.1"
        s.config.DNS.Port = 5380
        s.config.Gateway.Host = "127.0.0.1"
        s.config.Gateway.Port = 5381
    }
    
    secPath := filepath.Join("..", "config", "security.json")
    if data, err := os.ReadFile(secPath); err == nil {
        json.Unmarshal(data, &s.security)
    } else {
        s.security.AllowedFileTypes = []string{".html", ".css", ".js", ".png", ".jpg", ".gif", ".svg", ".ico", ".json"}
    }
}

func (s *GatewayServer) resolveDomain(domain string) (*DNSResponse, error) {
    reqBody, _ := json.Marshal(map[string]interface{}{
        "version":   "1.0",
        "type":      "RESOLVE",
        "domain":    domain,
        "timestamp": time.Now().UnixMilli(),
    })
    
    resp, err := http.Post(s.dnsURL+"/api/resolve", "application/json", bytes.NewBuffer(reqBody))
    if err != nil {
        return nil, err
    }
    defer resp.Body.Close()
    
    var dnsResp DNSResponse
    if err := json.NewDecoder(resp.Body).Decode(&dnsResp); err != nil {
        return nil, err
    }
    
    return &dnsResp, nil
}

func (s *GatewayServer) loadFile(sitePath, filePath string) ([]byte, string, error) {
    fullPath := filepath.Join(sitePath, filePath)
    

    absPath, err := filepath.Abs(fullPath)
    if err != nil {
        return nil, "", err
    }
    
    absSitePath, _ := filepath.Abs(sitePath)
    if !strings.HasPrefix(absPath, absSitePath) {
        return nil, "", fmt.Errorf("access denied: path traversal detected")
    }
    
    info, err := os.Stat(fullPath)
    if err != nil {
        return nil, "", err
    }
    
    if info.IsDir() {
        fullPath = filepath.Join(fullPath, "index.html")
    }
    
    ext := strings.ToLower(filepath.Ext(fullPath))
    allowed := false
    for _, allowedExt := range s.security.AllowedFileTypes {
        if ext == allowedExt {
            allowed = true
            break
        }
    }
    if !allowed {
        return nil, "", fmt.Errorf("file type not allowed: %s", ext)
    }
    
    content, err := os.ReadFile(fullPath)
    if err != nil {
        return nil, "", err
    }

    contentType := mime.TypeByExtension(ext)
    if contentType == "" {
        contentType = "application/octet-stream"
    }
    
    return content, contentType, nil
}

func (s *GatewayServer) loadAssets(sitePath, htmlContent string) []Asset {
    assets := []Asset{}
    
    cssFiles := []string{"styles.css", "style.css", "main.css"}
    for _, cssFile := range cssFiles {
        if content, _, err := s.loadFile(sitePath, cssFile); err == nil {
            assets = append(assets, Asset{
                Type:    "css",
                Path:    "/" + cssFile,
                Content: string(content),
            })
        }
    }
    
    jsFiles := []string{"script.js", "main.js", "app.js"}
    for _, jsFile := range jsFiles {
        if content, _, err := s.loadFile(sitePath, jsFile); err == nil {
            assets = append(assets, Asset{
                Type:    "js",
                Path:    "/" + jsFile,
                Content: string(content),
            })
        }
    }
    
    return assets
}

func (s *GatewayServer) createErrorPage(status int, message string) string {
    return fmt.Sprintf(`<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Error %d - Agrest Net</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', Tahoma, sans-serif;
            background: linear-gradient(135deg, #1a1a2e 0%%, #16213e 100%%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #fff;
        }
        .error-container {
            text-align: center;
            padding: 40px;
            background: rgba(255,255,255,0.1);
            border-radius: 20px;
            backdrop-filter: blur(10px);
        }
        .error-code {
            font-size: 120px;
            font-weight: bold;
            background: linear-gradient(45deg, #00d4ff, #7b2cbf);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .error-message {
            font-size: 24px;
            margin: 20px 0;
            color: #ccc;
        }
        .home-link {
            display: inline-block;
            margin-top: 20px;
            padding: 12px 30px;
            background: linear-gradient(45deg, #00d4ff, #7b2cbf);
            color: #fff;
            text-decoration: none;
            border-radius: 25px;
            transition: transform 0.3s;
        }
        .home-link:hover {
            transform: scale(1.05);
        }
    </style>
</head>
<body>
    <div class="error-container">
        <div class="error-code">%d</div>
        <div class="error-message">%s</div>
       <a href="agrest://home.agrest" class="home-link">Back to Home</a>
    </div>
</body>
</html>`, status, status, message)
}

func (s *GatewayServer) handlePageRequest(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "application/json")
    
    var req AGPRequest
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        json.NewEncoder(w).Encode(AGPResponse{
            Version:    "1.0",
            Status:     400,
            StatusText: "BAD_REQUEST",
            Error:      "Invalid request format",
            Timestamp:  time.Now().UnixMilli(),
        })
        return
    }
    
    dnsResp, err := s.resolveDomain(req.Domain)
    if err != nil {
        json.NewEncoder(w).Encode(AGPResponse{
            Version:    "1.0",
            Status:     503,
            StatusText: "DNS_UNAVAILABLE",
            Domain:     req.Domain,
            Error:      "DNS server unavailable",
            Timestamp:  time.Now().UnixMilli(),
        })
        return
    }
    
    if !dnsResp.Found || dnsResp.Data == nil {
        json.NewEncoder(w).Encode(AGPResponse{
            Version:     "1.0",
            Status:      404,
            StatusText:  "NOT_FOUND",
            Domain:      req.Domain,
            ContentType: "text/html",
            Content:     s.createErrorPage(404, "Domain not found"),
            Timestamp:   time.Now().UnixMilli(),
        })
        return
    }
    
    sitePath := dnsResp.Data.Path
    if !filepath.IsAbs(sitePath) {
        sitePath = filepath.Join("..", sitePath)
    }
    
    filePath := req.Path
    if filePath == "" || filePath == "/" {
        filePath = "index.html"
    }
    
    content, contentType, err := s.loadFile(sitePath, filePath)
    if err != nil {
        json.NewEncoder(w).Encode(AGPResponse{
            Version:     "1.0",
            Status:      404,
            StatusText:  "FILE_NOT_FOUND",
            Domain:      req.Domain,
            ContentType: "text/html",
            Content:     s.createErrorPage(404, "The requested page was not found");
            Timestamp:   time.Now().UnixMilli(),
        })
        return
    }
    
    var assets []Asset
    if strings.Contains(contentType, "text/html") {
        assets = s.loadAssets(sitePath, string(content))
    }
    
    response := AGPResponse{
        Version:     "1.0",
        Status:      200,
        StatusText:  "OK",
        Domain:      req.Domain,
        ContentType: contentType,
        Content:     string(content),
        Assets:      assets,
        Timestamp:   time.Now().UnixMilli(),
    }
    response.Meta.Title = dnsResp.Data.Meta.Title
    response.Meta.Description = dnsResp.Data.Meta.Description
    
    json.NewEncoder(w).Encode(response)
}

func (s *GatewayServer) handleAssetRequest(w http.ResponseWriter, r *http.Request) {
    domain := r.URL.Query().Get("domain")
    assetPath := r.URL.Query().Get("path")
    
    if domain == "" || assetPath == "" {
        w.WriteHeader(http.StatusBadRequest)
        w.Write([]byte("Missing domain or path"))
        return
    }
    
    dnsResp, err := s.resolveDomain(domain)
    if err != nil || !dnsResp.Found || dnsResp.Data == nil {
        w.WriteHeader(http.StatusNotFound)
        return
    }
    
    sitePath := dnsResp.Data.Path
    if !filepath.IsAbs(sitePath) {
        sitePath = filepath.Join("..", sitePath)
    }
    
    content, contentType, err := s.loadFile(sitePath, assetPath)
    if err != nil {
        w.WriteHeader(http.StatusNotFound)
        return
    }
    
    w.Header().Set("Content-Type", contentType)
    w.Write(content)
}

func (s *GatewayServer) handleHealth(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "application/json")
    
    dnsStatus := "connected"
    if _, err := http.Get(s.dnsURL + "/api/health"); err != nil {
        dnsStatus = "disconnected"
    }
    
    json.NewEncoder(w).Encode(map[string]interface{}{
        "status":     "healthy",
        "service":    "Agrest Gateway",
        "version":    "1.0.0",
        "uptime":     time.Since(s.startTime).String(),
        "dns_status": dnsStatus,
    })
}

func (s *GatewayServer) handleDirect(w http.ResponseWriter, r *http.Request) {
    vars := mux.Vars(r)
    domain := vars["domain"]
    path := r.URL.Query().Get("path")
    if path == "" {
        path = "/"
    }
    
    req := AGPRequest{
        Version:   "1.0",
        Type:      "PAGE_REQUEST",
        Domain:    domain,
        Path:      path,
        Method:    "GET",
        Timestamp: time.Now().UnixMilli(),
    }
    
    reqBody, _ := json.Marshal(req)
    r.Body = io.NopCloser(bytes.NewBuffer(reqBody))
    s.handlePageRequest(w, r)
}

func main() {
    server := NewGatewayServer()
    
    router := mux.NewRouter()
    
    router.HandleFunc("/api/page", server.handlePageRequest).Methods("POST", "OPTIONS")
    router.HandleFunc("/api/asset", server.handleAssetRequest).Methods("GET")
    router.HandleFunc("/api/health", server.handleHealth).Methods("GET")
    router.HandleFunc("/api/direct/{domain}", server.handleDirect).Methods("GET")
    
    c := cors.New(cors.Options{
        AllowedOrigins:   []string{"*"},
        AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
        AllowedHeaders:   []string{"*"},
        AllowCredentials: true,
    })
    
    handler := c.Handler(router)
    
    addr := fmt.Sprintf("%s:%d", server.config.Gateway.Host, server.config.Gateway.Port)
    
    fmt.Println("╔═══════════════════════════════════════════════════════════╗")
    fmt.Println("║           🚀 AGREST GATEWAY SERVER v1.0.0                 ║")
    fmt.Println("╠═══════════════════════════════════════════════════════════╣")
    fmt.Printf("║  Status:  ✅ Running                                      ║\n")
    fmt.Printf("║  Address: http://%s                            ║\n", addr)
    fmt.Printf("║  DNS:     http://%s:%d                         ║\n", server.config.DNS.Host, server.config.DNS.Port)
    fmt.Println("╠═══════════════════════════════════════════════════════════╣")
    fmt.Println("║  Endpoints:                                               ║")
    fmt.Println("║    POST /api/page        - Request page                   ║")
    fmt.Println("║    GET  /api/asset       - Request asset                  ║")
    fmt.Println("║    GET  /api/direct/:d   - Direct domain access           ║")
    fmt.Println("║    GET  /api/health      - Health check                   ║")
    fmt.Println("╚═══════════════════════════════════════════════════════════╝")
    
    log.Fatal(http.ListenAndServe(addr, handler))
}