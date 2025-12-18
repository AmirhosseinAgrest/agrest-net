// agrest-registry/routes/domains.js
const express = require('express');
const router = express.Router();
const { rateLimiter, sanitizeBody, securityHeaders } = require('../middleware/security');
const domainController = require('../controllers/domainController');

router.use(securityHeaders);
router.use(rateLimiter);

router.get('/', domainController.listDomains);

router.get('/search', domainController.searchDomains);

router.get('/check/:domain', domainController.checkAvailability);

router.get('/info/:domain', domainController.getDomainInfo);

router.post('/register', sanitizeBody, domainController.registerDomain);

module.exports = router;