// sites/news.agrest/script.js
document.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('.newsletter-form');

    form?.addEventListener('submit', e => {
        e.preventDefault();
        const input = form.querySelector('input');
        if (input.value.includes('@')) {
            alert('✅ You have successfully subscribed to the newsletter!');
            input.value = '';
        } else {
            alert('❌ Please enter a valid email address');
        }
    });

    const btn = form?.querySelector('button');
    btn?.addEventListener('click', () => {
        const input = form.querySelector('input');
        if (input.value.includes('@')) {
            alert('✅ You have successfully subscribed to the newsletter!');
            input.value = '';
        }
    });

    console.log('%c📰 Agrest News', 'color: #00d4ff; font-size: 16px;');
});