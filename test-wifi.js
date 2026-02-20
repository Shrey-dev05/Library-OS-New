const API_URL = 'http://localhost:5000/api';

const runTest = async () => {
    try {
        console.log('Logging in as owner...');
        let res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: '1111111111', password: 'monu' })
        });
        let data = await res.json();
        if (!res.ok) throw new Error(JSON.stringify(data));
        const token = data.token;
        console.log('Logged in successfully.');

        console.log('Updating WiFi with multiple networks...');
        const newWifiConfig = [
            { ssid: 'Library_Main', password: 'read_books_24' },
            { ssid: 'Library_Guest', password: 'guest_access' },
            { ssid: 'Library_Quiet', password: 'silence_please' }
        ];

        res = await fetch(`${API_URL}/config/wifi`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(newWifiConfig)
        });
        data = await res.json();
        if (!res.ok) throw new Error(JSON.stringify(data));
        console.log('Updated WiFi Response:', data);

        console.log('Fetching WiFi to verify persistence...');
        res = await fetch(`${API_URL}/config/wifi`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        data = await res.json();
        console.log('Final WiFi Config (Expected 3 items):', data);
        if (Array.isArray(data) && data.length === 3) {
            console.log('TEST PASSED: Multiple WiFi networks supported.');
        } else {
            console.log('TEST FAILED: Incorrect WiFi config format or length.');
        }

    } catch (error) {
        console.error('Test Failed:', error.message);
    }
};

runTest();
