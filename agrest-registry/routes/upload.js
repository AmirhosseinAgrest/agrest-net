// agrest-registry/routes/upload.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const config = require('../config/config');
const { rateLimiter, securityHeaders } = require('../middleware/security');
const { validateFileExtension, sanitizeHtmlContent } = require('../utils/validator');
const { activateDomain } = require('../controllers/domainController');

router.use(securityHeaders);
router.use(rateLimiter);

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const domain = req.body.domain || req.query.domain;
        if (!domain) {
            return cb(new Error('Domain is not specified'));
        }

        const sitePath = path.join(config.SITES_PATH, domain);

        if (!fs.existsSync(sitePath)) {
            fs.mkdirSync(sitePath, { recursive: true });
        }

        cb(null, sitePath);
    },
    filename: (req, file, cb) => {
        const allowedNames = ['index.html', 'styles.css', 'style.css', 'script.js', 'main.js', 'app.js'];

        if (allowedNames.includes(file.originalname.toLowerCase())) {
            cb(null, file.originalname.toLowerCase());
        } else {
            const ext = path.extname(file.originalname);
            const name = path.basename(file.originalname, ext);
            cb(null, `${name}-${Date.now()}${ext}`);
        }
    }
});

const fileFilter = (req, file, cb) => {
    if (validateFileExtension(file.originalname)) {
        cb(null, true);
    } else {
        cb(new Error(`File type ${path.extname(file.originalname)} is not allowed`), false);
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: config.MAX_FILE_SIZE,
        files: config.MAX_FILES
    }
});

router.post('/', upload.array('files', config.MAX_FILES), async (req, res) => {
    try {
        const domain = req.body.domain || req.query.domain;

        if (!domain) {
            return res.status(400).json({
                success: false,
                error: 'Domain is not specified'
            });
        }

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No files have been uploaded'
            });
        }

        const hasIndex = req.files.some(f => f.filename === 'index.html');
        if (!hasIndex) {
            return res.status(400).json({
                success: false,
                error: 'index.html file is required'
            });
        }

        for (const file of req.files) {
            if (file.filename.endsWith('.html')) {
                const filePath = path.join(config.SITES_PATH, domain, file.filename);
                let content = fs.readFileSync(filePath, 'utf8');
                content = sanitizeHtmlContent(content);
                fs.writeFileSync(filePath, content);
            }
        }

        const activated = activateDomain(domain);

        res.json({
            success: true,
            message: 'Files uploaded successfully',
            domain,
            activated,
            files: req.files.map(f => ({
                name: f.filename,
                size: f.size
            }))
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

router.post('/inline', async (req, res) => {
    try {
        const { domain, files } = req.body;

        if (!domain) {
            return res.status(400).json({
                success: false,
                error: 'Domain is not specified'
            });
        }

        if (!files || typeof files !== 'object') {
            return res.status(400).json({
                success: false,
                error: 'Files are not specified'
            });
        }

        if (!files.html || !files.html.content) {
            return res.status(400).json({
                success: false,
                error: 'HTML file is required'
            });
        }

        const sitePath = path.join(config.SITES_PATH, domain);
        if (!fs.existsSync(sitePath)) {
            fs.mkdirSync(sitePath, { recursive: true });
        }

        const savedFiles = [];

        if (files.html && files.html.content) {
            const htmlContent = sanitizeHtmlContent(files.html.content);
            fs.writeFileSync(path.join(sitePath, 'index.html'), htmlContent);
            savedFiles.push('index.html');
        }

        if (files.css && files.css.content) {
            fs.writeFileSync(path.join(sitePath, 'styles.css'), files.css.content);
            savedFiles.push('styles.css');
        }

        if (files.js && files.js.content) {
            fs.writeFileSync(path.join(sitePath, 'script.js'), files.js.content);
            savedFiles.push('script.js');
        }

        const activated = activateDomain(domain);

        res.json({
            success: true,
            message: 'Files saved successfully',
            domain,
            activated,
            files: savedFiles
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                error: `File size exceeds the allowed limit (${config.MAX_FILE_SIZE / 1024 / 1024}MB)`
            });
        }
        if (error.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({
                success: false,
                error: `Number of files exceeds the allowed limit (${config.MAX_FILES})`
            });
        }
    }

    res.status(400).json({
        success: false,
        error: error.message
    });
});

module.exports = router;