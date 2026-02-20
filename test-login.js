const http = require('http');

const data = JSON.stringify({
    phone: '9876543210',
    password: 'password123'
});

const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

const req = http.request(options, res => {
    console.log(`Status: ${res.statusCode}`);

    let body = '';

    res.on('data', d => {
        body += d;
    });

    res.on('end', () => {
        try {
            console.log('Response:', JSON.parse(body));
        } catch (e) {
            console.log('Response (raw):', body);
        }
    });
});

req.on('error', error => {
    console.error('Error:', error);
});

req.write(data);
req.end();
