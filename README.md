# 🔐 AuthForge

A full-stack authentication system built using the MERN stack with secure and scalable architecture.
Designed to demonstrate real-world authentication, authorization, and API security practices.

---

## 🚀 Features

* MERN-based SPA using React Router
* JWT + Secure HTTP-only Cookie Authentication
* Session-based authentication support
* Role-Based Access Control (RBAC)
* Email Verification System
* Rate Limiting for API protection
* Frontend–Backend decoupled (REST API with JSON)
* Express.js backend with custom auth middleware
* MongoDB with Mongoose ODM
* Protected routes & secure logout
* Axios-based API communication
* Minimalistic UI (focused on backend + auth learning)

---

## 🛠️ Tech Stack

### Backend

* Node.js
* Express.js
* MongoDB + Mongoose
* JWT
* Redis (optional for session storage)
* Nodemailer (for email verification)
* Rate Limiter Middleware

### Frontend

* React.js
* React Router
* Axios
* Tailwind CSS

---

## ⚙️ How to Run

### 1. Clone Repository

```bash
git clone https://github.com/yourusername/authforge.git
cd authforge
```

---

### 2. Install Dependencies

#### Backend

```bash
cd Backend
npm install
```

#### Frontend

```bash
cd Frontend
npm install
```

---

### 3. Setup Environment Variables

Create `.env` file inside `Backend/`

```env
PORT=5000
MONGO_URI=your_mongodb_uri
JWT_SECRET=your_secret
JWT_EXPIRES_IN=10m
REFRESH_TOKEN_SECRET=your_refresh_secret

EMAIL_USER=your_email
EMAIL_PASS=your_email_password

REDIS_URL=your_redis_url 
```

---

### 4. Run the App

#### Start Backend

```bash
cd Backend
npm run dev
```

#### Start Frontend

```bash
cd Frontend
npm run dev
```

---

## 🔐 Authentication Flow

1. User registers → email verification sent
2. User verifies email → account activated
3. Login generates:

   * Access Token (short-lived)
   * Refresh Token (long-lived)
4. Session stored (DB/Redis)
5. Protected routes validate token + role
6. Logout invalidates session

---

## 🔒 Security Features

* HTTP-only cookies for token storage
* CSRF protection
* Rate limiting (prevents brute force attacks)
* Password hashing (bcrypt)
* Token rotation system
* Multi-device session management
* Role-based route protection

---

## 👨‍💻 Author

Pranav Sonar


