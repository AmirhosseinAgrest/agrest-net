// sites/register.agrest/script.js

const state = {
    currentStep: 1,
    domain: '',
    domainAvailable: false,
    title: '',
    description: '',
    files: { html: null, css: null, js: null }
};

const $ = id => document.getElementById(id);
const steps = document.querySelectorAll('.step');

document.addEventListener('DOMContentLoaded', init);

function init() {
    $('checkBtn').addEventListener('click', checkDomain);
    $('domainName').addEventListener('keypress', e => {
        if (e.key === 'Enter') checkDomain();
    });
    $('domainName').addEventListener('input', () => {
        state.domainAvailable = false;
        $('domainStatus').className = 'domain-status';
        $('nextStep1').disabled = true;
    });

    $('nextStep1').addEventListener('click', () => goToStep(2));
    $('prevStep2').addEventListener('click', () => goToStep(1));
    $('nextStep2').addEventListener('click', () => goToStep(3));
    $('prevStep3').addEventListener('click', () => goToStep(2));

    setupUpload('htmlUpload', 'htmlFile', 'htmlFileName', 'html');
    setupUpload('cssUpload', 'cssFile', 'cssFileName', 'css');
    setupUpload('jsUpload', 'jsFile', 'jsFileName', 'js');


    $('siteTitle').addEventListener('input', validateStep2);
    $('siteDescription').addEventListener('input', validateStep2);

    $('acceptTerms').addEventListener('change', function() {
        $('submitBtn').disabled = !this.checked;
    });
    $('submitBtn').addEventListener('click', submitRegistration);
}

async function checkDomain() {
    const name = $('domainName').value.toLowerCase().trim();
    const status = $('domainStatus');
    
    if (!/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(name) && !/^[a-z0-9]{3}$/.test(name)) {
        status.className = 'domain-status error';
        status.textContent = '❌ Invalid domain name format';
        return;
    }

    status.className = 'domain-status';
    status.style.display = 'block';
    status.textContent = '⏳ Checking...';
    status.style.background = 'var(--bg3)';
    status.style.border = '1px solid var(--border)';
    status.style.color = 'var(--text2)';

    try {
        const domain = name + '.agrest';
        
        if (window.agrest && window.agrest.checkDomain) {
            const result = await window.agrest.checkDomain(domain);
            handleDomainCheck(result.data, name);
        } else {
            await new Promise(r => setTimeout(r, 800));
            const reserved = ['home', 'search', 'register', 'news', 'docs', 'admin', 'api'];
            const available = !reserved.includes(name);
            handleDomainCheck({ available, domain }, name);
        }
    } catch (error) {
        status.className = 'domain-status error';
        status.textContent = '❌ Error checking domain';
    }
}

function handleDomainCheck(result, name) {
    const status = $('domainStatus');
    
    if (result.available) {
    status.className = 'domain-status available';
    status.textContent = `✅ The domain ${name}.agrest is available!`;
    state.domain = name + '.agrest';
    state.domainAvailable = true;
    $('nextStep1').disabled = false;
} else {
    status.className = 'domain-status taken';
    status.textContent = `❌ The domain ${name}.agrest is already registered`;
    state.domainAvailable = false;
    $('nextStep1').disabled = true;
}
}

function setupUpload(boxId, inputId, nameId, type) {
    const box = $(boxId);
    const input = $(inputId);
    const nameEl = $(nameId);

    box.addEventListener('click', () => input.click());
    
    box.addEventListener('dragover', e => {
        e.preventDefault();
        box.style.borderColor = 'var(--accent)';
    });
    
    box.addEventListener('dragleave', () => {
        box.style.borderColor = '';
    });
    
    box.addEventListener('drop', e => {
        e.preventDefault();
        box.style.borderColor = '';
        const file = e.dataTransfer.files[0];
        if (file) handleFile(file, type, box, nameEl);
    });

    input.addEventListener('change', () => {
        if (input.files[0]) {
            handleFile(input.files[0], type, box, nameEl);
        }
    });
}

function handleFile(file, type, box, nameEl) {
    const validTypes = {
        html: ['text/html'],
        css: ['text/css'],
        js: ['text/javascript', 'application/javascript']
    };

    const reader = new FileReader();
    reader.onload = () => {
        state.files[type] = {
            name: file.name,
            content: reader.result
        };
        nameEl.textContent = `✓ ${file.name}`;
        box.classList.add('has-file');
        validateStep2();
    };
    reader.readAsText(file);
}

function validateStep2() {
    const hasHtml = state.files.html !== null;
    const hasTitle = $('siteTitle').value.trim().length > 0;
    const hasDesc = $('siteDescription').value.trim().length > 0;
    
    state.title = $('siteTitle').value.trim();
    state.description = $('siteDescription').value.trim();
    
    $('nextStep2').disabled = !(hasHtml && hasTitle && hasDesc);
}

function goToStep(step) {
    document.querySelectorAll('.form-section').forEach(s => s.classList.add('hidden'));
    
    $('step' + step).classList.remove('hidden');
    
    steps.forEach((s, i) => {
        s.classList.remove('active', 'done');
        if (i + 1 < step) s.classList.add('done');
        if (i + 1 === step) s.classList.add('active');
    });
    
    state.currentStep = step;

    if (step === 2) {
        $('selectedDomain').textContent = state.domain;
    }
    
    if (step === 3) {
        $('summaryDomain').textContent = state.domain;
        $('summaryTitle').textContent = state.title;
        $('summaryDesc').textContent = state.description;
        
        const fileNames = [];
        if (state.files.html) fileNames.push('index.html');
        if (state.files.css) fileNames.push('styles.css');
        if (state.files.js) fileNames.push('script.js');
        $('summaryFiles').textContent = fileNames.join('، ');
    }
}

async function submitRegistration() {
    const btn = $('submitBtn');
    btn.disabled = true;
    btn.textContent = '⏳ Registering...';

    try {
        const data = {
            domain: state.domain,
            title: state.title,
            description: state.description,
            owner_id: 'user-' + Date.now(),
            files: state.files
        };

        if (window.agrest && window.agrest.register) {
            const result = await window.agrest.register(data);
            if (result.success) {
                showSuccess();
            } else {
                throw new Error(result.error);
            }
        } else {
            await new Promise(r => setTimeout(r, 1500));
            showSuccess();
        }
    } catch (error) {
        alert('Error registering domain: ' + error.message);
btn.disabled = false;
btn.textContent = '🚀 Register Domain';
    }
}

function showSuccess() {
    document.querySelectorAll('.form-section').forEach(s => s.classList.add('hidden'));
    $('successSection').classList.remove('hidden');
    $('finalDomain').textContent = state.domain;
    
    $('visitSite').href = 'agrest://' + state.domain;
    $('visitSite').addEventListener('click', (e) => {
        e.preventDefault();
        if (window.parent !== window) {
            window.parent.postMessage({ type: 'navigate', url: state.domain }, '*');
        }
    });
    
    steps.forEach(s => s.classList.add('done'));
}

console.log('%c📝 Agrest Domain Registration', 'color: #00d4ff; font-size: 16px;');