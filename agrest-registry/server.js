// agrest-registry/server.js
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const config = require('./config/config');

const domainRoutes = require('./routes/domains');
const uploadRoutes = require('./routes/upload');

const app = express();

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const ensureDirectories = () => {
    const dirs = [config.SITES_PATH, config.DATABASE_PATH, config.UPLOADS_PATH];
    dirs.forEach(dir => {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    });
};
ensureDirectories();

app.use('/api/domains', domainRoutes);
app.use('/api/upload', uploadRoutes);

app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        service: 'Agrest Registry',
        version: '1.0.0',
        uptime: process.uptime()
    });
});

app.use((err, req, res, next) => {
    console.error('Error:', err.message);
    res.status(err.status || 500).json({
        success: false,
        error: err.message || 'Internal server error'
    });
});

app.listen(config.PORT, config.HOST, () => {
    console.log('╔═══════════════════════════════════════════════════════════╗');
    console.log('║          📝 AGREST REGISTRY SERVER v1.0.0                 ║');
    console.log('╠═══════════════════════════════════════════════════════════╣');
    console.log(`║  Status:  ✅ Running                                      ║`);
    console.log(`║  Address: http://${config.HOST}:${config.PORT}                            ║`);
    console.log('╠═══════════════════════════════════════════════════════════╣');
    console.log('║  Endpoints:                                               ║');
    console.log('║    GET  /api/health           - Health check              ║');
    console.log('║    GET  /api/domains          - List domains              ║');
    console.log('║    GET  /api/domains/check/:d - Check availability        ║');
    console.log('║    POST /api/domains/register - Register domain           ║');
    console.log('║    POST /api/upload           - Upload site files         ║');
    console.log('╚═══════════════════════════════════════════════════════════╝');
});

module.exports = app;