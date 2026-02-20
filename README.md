# Smart Study Library SaaS 📚

A comprehensive **MERN Stack** application for managing modern study libraries. This "Smart Library" system serves two main roles:
1.  **Students**: Track attendance, earn focus points, manage subscriptions, and report issues.
2.  **Owners**: Manage seats, view revenue stats, track occupancy, and handle operational issues.

---

## 🚀 Tech Stack

-   **Frontend**: React.js (Vite), Tailwind CSS, Shadcn/UI, Lucide Icons, Recharts.
-   **Backend**: Node.js, Express.js.
-   **Database**: MongoDB (via Mongoose).
-   **Auth**: JWT (JSON Web Tokens).
-   **Automation**: `node-cron` for scheduled tasks (expiry checks, auto-logout).

---

## 🛠️ Installation & Setup

### Prerequisites
-   **Node.js** installed.
-   **MongoDB** installed and running locally on port `27017`.

### 1. Backend Setup
1.  Open a terminal in the root directory: `c:\Users\shrey\OneDrive\Desktop\Library Manager`.
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Create a `.env` file in the root (if not exists) with:
    ```env
    PORT=5000
    MONGO_URI=mongodb://localhost:27017/library_manager
    JWT_SECRET=your_secret_key
    ```
4.  **Seed Database** (Optional): Run this to create test users and seats.
    ```bash
    node seed.js
    ```
5.  Start the Server:
    ```bash
    npm start
    ```
    *Server runs on `http://localhost:5000`*

### 2. Frontend Setup
1.  Open a new terminal and navigate to the client folder:
    ```bash
    cd client
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the React App:
    ```bash
    npm run dev
    ```
    *App runs on `http://localhost:5173`*

---

## 🔑 Login Credentials (Test Accounts)

If you ran `node seed.js`, use these:

| Role | Phone | Password |
| :--- | :--- | :--- |
| **Student** | `9876543210` | `password123` |
| **Owner** | `admin` | `admin123` |

---

## 📂 Project Structure & Code Guide

Understanding the codebase will help you make changes manually.

### Backend (`/`)
-   **`server.js`**: Application entry point. Connects DB, runs cron jobs, and starts the server.
-   **`/src/config/db.js`**: MongoDB connection logic.
-   **`/src/models/`**: Database Schemas.
    -   `User.js`: Stores user info, role (student/owner), focus points, and wallet balance.
    -   `Subscription.js`: Tracks plan variants (Monthly/DayPass) and expiry dates.
    -   `Attendance.js`: Logs Punch In/Out times and calculates duration.
    -   `Seat.js`: Represents physical seats (A1, A2...) and their reservation status.
    -   `IssueReport.js`: Anonymous complaints submitted by students.
-   **`/src/routes/`**: API Route definitions (e.g., `/api/auth`, `/api/attendance`).
-   **`/src/controllers/`**: Business logic for each route.
    -   *Example*: `attendanceController.js` handles the logic for calculating focus points when a user punches out.
-   **`/src/middleware/authMiddleware.js`**: Protects routes. Verifies JWT tokens to ensure only logged-in users access certain APIs.
-   **`/src/utils/cronJobs.js`**: Automation scripts.
    -   Runs daily at 10:00 AM to check for expiring subscriptions.
    -   Can be modified to send real WhatsApp/SMS alerts.

### Frontend (`/client/src`)
-   **`App.jsx`**: Main router. Defines which page shows for which URL (`/login`, `/dashboard`, `/owner`).
-   **`/context/AuthContext.jsx`**: Manages Global State. Keeps track of the logged-in user and token so you don't have to pass props everywhere.
-   **`/pages/`**: Full page components.
    -   `StudentDashboard.jsx`: The main view for students. Calls APIs to get points, days left, etc.
    -   `OwnerDashboard.jsx`: The admin view. Fetches revenue stats and seat map.
    -   `Login.jsx` & `Register.jsx`: Auth forms.
-   **`/components/ui/`**: Reusable UI blocks (Buttons, Cards, Inputs) powered by **Shadcn/UI**.
    -   *Tip*: To change the look of a button app-wide, edit `button.jsx`.

---

## 💡 Features & How it Works

### 1. Attendance & Gamification (Student)
-   **Logic**: When a student clicks "Punch In", a record is created in `Attendance` collection.
-   **Points**: On "Punch Out", the backend calculates hours studied. If > 1 hour, they get **10 Focus Points/hour**.
-   **Code Location**: `src/controllers/attendanceController.js` (`punchOut` function).

### 2. Live Seat Map (Owner)
-   **Logic**: The owner dashboard fetches all `Seat` documents.
-   **Visuals**: Frontend maps through the array. If `isReserved` is true, it shows Red; otherwise Green.
-   **Code Location**: `client/src/pages/OwnerDashboard.jsx`.

### 3. Subscription Freezing
-   **Logic**: Students can "Pause" their membership. This adds days to their `endDate` and marks `isFrozen` as true in the `User` model.
-   **Code Location**: `src/controllers/subscriptionController.js` (`pauseSubscription`).

### 4. Automated Expiry Checks
-   **Logic**: A Cron job runs every morning tasks. It looks for subscriptions expiring in 4 days and logs a "WhatsApp" alert to the console.
-   **Code Location**: `src/utils/cronJobs.js`.

---

## 🔧 How to Modify the App

### "I want to change the Focus Points reward"
1.  Go to `src/controllers/attendanceController.js`.
2.  Find line ~46: `pointsEarned = hours * 10;`.
3.  Change `10` to your desired value.
4.  Restart Backend (`npm start`).

### "I want to add a new Issue Type"
1.  **Backend**: Edit `src/models/IssueReport.js` and add the new type to the `enum` list.
2.  **Frontend**: Edit `client/src/pages/StudentDashboard.jsx` inside `handleReport` function to allow selecting the new type.

### "I want to change the UI colors"
1.  Go to `client/src/index.css`.
2.  Modify the CSS variables (e.g., `--primary`, `--background`) to change the theme colors compatible with Shadcn/UI.

---

## 📞 Support
If you encounter `EADDRINUSE` errors, it means the port is taken. Kill the terminal process or change the port in `.env`.
