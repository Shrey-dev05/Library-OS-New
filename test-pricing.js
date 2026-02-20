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

        console.log('Fetching initial pricing...');
        res = await fetch(`${API_URL}/config/pricing`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        data = await res.json();
        if (!res.ok) throw new Error(JSON.stringify(data));
        console.log('Initial Pricing:', data);

        console.log('Updating pricing...');
        const newPricing = { 'Reserved': 1200, 'Unreserved': 800, '6 Hours': 500 };
        res = await fetch(`${API_URL}/config/pricing`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(newPricing)
        });
        data = await res.json();
        if (!res.ok) throw new Error(JSON.stringify(data));
        console.log('Updated Pricing Response:', data);

        console.log('Fetching pricing again to verify persistence...');
        res = await fetch(`${API_URL}/config/pricing`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        data = await res.json();
        console.log('Final Pricing:', data);

    } catch (error) {
        console.error('Test Failed:', error.message);
    }
};

runTest();
