const API_URL = 'http://localhost:5000/api';

const runTest = async () => {
    try {
        console.log('Logging in as student...');
        // Need a student account. I'll use the one from seed if available, or just create/login
        // Assuming there is a student with phone '9876543210' and password 'student' (based on seed data usually)
        // If not, I might need to Create one. Let's try login first.
        let res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: '9876543210', password: 'student_pass' })
        });

        let data = await res.json();
        if (!res.ok) {
            console.log('Login failed, trying to register new student...');
            res = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: 'Test Student',
                    phone: '9988776655',
                    password: 'password123',
                    email: 'test@example.com'
                })
            });
            data = await res.json();
            if (!res.ok && data.message !== 'User already exists') throw new Error(JSON.stringify(data));

            // Login with new user
            res = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: '9988776655', password: 'password123' })
            });
            data = await res.json();
            if (!res.ok) throw new Error(JSON.stringify(data));
        }

        const token = data.token;
        console.log('Logged in successfully.');

        console.log('0. Testing Connectivity...');
        res = await fetch(`${API_URL}/attendance/test`);
        if (!res.ok) {
            const text = await res.text();
            console.log('Connectivity Test Failed:', text.substring(0, 100)); // Log first 100 chars
        } else {
            data = await res.json();
            console.log('Connectivity Test Passed:', data);
        }

        console.log('1. Testing Punch In...');
        res = await fetch(`${API_URL}/attendance/punch-in`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
        });
        data = await res.json();
        if (!res.ok && data.message !== 'Already punched in') throw new Error(JSON.stringify(data));
        console.log('Punch In Response:', data);

        console.log('2. Testing Analysis (Active Session)...');
        res = await fetch(`${API_URL}/attendance/analysis`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        data = await res.json();
        console.log('Analysis Data (Active):', data.isPunchedIn);

        console.log('Waiting 2 seconds...');
        await new Promise(r => setTimeout(r, 2000));

        console.log('3. Testing Punch Out...');
        res = await fetch(`${API_URL}/attendance/punch-out`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!res.ok) {
            const text = await res.text();
            throw new Error(`Status: ${res.status}, Body: ${text}`);
        }
        data = await res.json();
        console.log('Punch Out Response (Duration):', data.durationMinutes);

        console.log('4. Testing Analysis (After Logout)...');
        res = await fetch(`${API_URL}/attendance/analysis`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        data = await res.json();
        console.log('Analysis Data (History):', JSON.stringify(data.analysis.slice(-1), null, 2));

        console.log('TEST PASSED: Attendance flow working.');

    } catch (error) {
        console.error('Test Failed:', error.message);
    }
};

runTest();
