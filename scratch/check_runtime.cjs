const puppeteer = require('puppeteer');

(async () => {
    try {
        const browser = await puppeteer.launch();
        const page = await browser.newPage();
        
        page.on('console', msg => {
            if (msg.type() === 'error') {
                console.log('BROWSER ERROR:', msg.text());
            } else {
                console.log('BROWSER LOG:', msg.text());
            }
        });
        
        page.on('pageerror', err => {
            console.log('PAGE EXCEPTION:', err.toString());
        });

        await page.goto('http://localhost:5000', { waitUntil: 'networkidle2' });
        
        await browser.close();
    } catch (e) {
        console.error('Puppeteer error:', e);
    }
})();
