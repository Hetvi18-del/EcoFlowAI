# EcoFlow AI — Municipal Solid Waste & Circular Economy Agent
## Gujarat Hackathon 2026 — Challenge 18

```
 ███████╗ ██████╗ ██████╗ ███████╗██╗      ██████╗ ██╗    ██╗     █████╗ ██╗
 ██╔════╝██╔════╝██╔═══██╗██╔════╝██║     ██╔═══██╗██║    ██║    ██╔══██╗██║
 █████╗  ██║     ██║   ██║█████╗  ██║     ██║   ██║██║ █╗ ██║    ███████║██║
 ██╔══╝  ██║     ██║   ██║██╔══╝  ██║     ██║   ██║██║███╗██║    ██╔══██║██║
 ███████╗╚██████╗╚██████╔╝██║     ███████╗╚██████╔╝╚███╔███╔╝    ██║  ██║██║
 ╚══════╝ ╚═════╝ ╚═════╝ ╚═╝     ╚══════╝ ╚═════╝  ╚══╝╚══╝     ╚═╝  ╚═╝╚═╝
```

**AI-Powered Municipal Solid Waste Management System for Gujarat's Urban Municipalities**

Powered by **IBM Granite LLM** | **IBM watsonx.ai** | **MERN Stack**

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Tailwind CSS, Framer Motion, React Leaflet |
| Backend | Node.js, Express.js, Socket.io |
| Database | MongoDB Atlas, Mongoose |
| AI Engine | IBM Granite LLM, IBM watsonx.ai Vision |
| Maps | OpenStreetMap, React Leaflet, Route Optimization (Dijkstra) |
| Auth | JWT + Refresh Tokens + OTP Email Verification |
| Real-time | Socket.io (vehicle tracking, alerts, notifications) |
| Deployment | IBM Cloud Code Engine |

---

## 👥 User Roles

| Role | Description |
|------|-------------|
| 🟢 **Citizen** | Submit complaints, track status, waste checker, rewards |
| 🔵 **Worker** | Manage assigned tasks, update status, navigate to complaints |
| 🟠 **Driver** | GPS routing, optimize collection, mark stops complete |
| 🟣 **Admin** | Full analytics, user management, AI predictions, live map |

---

## 🤖 AI Agents (IBM Granite)

1. **Route Optimization Agent** — Dijkstra + AI for fuel-efficient routes
2. **Segregation Compliance Agent** — IBM Granite Vision for waste classification
3. **Grievance Intake Agent** — Multilingual (EN/GU/HI) complaint processing
4. **Municipal Routing Agent** — Auto-assigns complaints to departments
5. **Ward Analytics Agent** — Heatmaps, predictions, overflow forecasting

---

## 📁 Project Structure

```
ecoflow-ai/
├── backend/
│   ├── src/
│   │   ├── config/         # MongoDB, environment config
│   │   ├── controllers/    # Auth, Complaint, Analytics
│   │   ├── middleware/     # JWT auth, file upload
│   │   ├── models/         # User, Complaint, Vehicle, Dustbin, etc.
│   │   ├── routes/         # All REST API routes
│   │   ├── services/
│   │   │   ├── ai/         # IBM Granite AI service
│   │   │   └── notifications/ # Email service
│   │   ├── socket/         # Socket.io real-time handler
│   │   └── utils/          # Helpers, JWT, logger, OTP
│   ├── uploads/            # Complaint images, waste photos
│   ├── .env.example        # Environment template
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── context/        # Auth, Socket, Theme contexts
    │   ├── pages/
    │   │   ├── auth/       # Login, Signup, OTP, ForgotPassword
    │   │   ├── citizen/    # Dashboard, Complaints, Waste Checker, Rewards
    │   │   ├── worker/     # Dashboard, Task Management
    │   │   ├── driver/     # Dashboard, Route, GPS
    │   │   ├── admin/      # Dashboard, Analytics, Map, Users, Vehicles
    │   │   └── shared/     # Landing, AI Chat, Profile, 404
    │   ├── components/
    │   │   └── common/     # AppShell, Sidebar, Navbar, LoadingSpinner
    │   └── services/       # Axios API service with all endpoints
    └── package.json
```

---

## ⚡ Quick Start

```bash
# 1. Backend
cd ecoflow-ai/backend
npm install
cp .env.example .env
# Fill in your .env values (MongoDB URI, IBM API Key, etc.)
npm run dev

# 2. Frontend
cd ecoflow-ai/frontend
npm install
npm run dev
```

Open http://localhost:3000

**Demo Accounts** (password: demo1234):
- citizen@demo.com | worker@demo.com | driver@demo.com | admin@demo.com

---

## 🌿 Key Features

- ✅ IBM Granite AI complaint analysis + waste classification
- ✅ Real-time GPS truck tracking with Socket.io
- ✅ OpenStreetMap with bin locations + overflow heatmap
- ✅ Multilingual AI chatbot (EN/GU/HI)
- ✅ Route optimization with Dijkstra algorithm
- ✅ Carbon footprint calculator
- ✅ Citizen reward points for eco-activities
- ✅ Dark/Light mode with Glassmorphism UI
- ✅ JWT + OTP authentication
- ✅ Role-based dashboards (4 roles)
- ✅ Admin AI summary (IBM Granite)
- ✅ Ward analytics with Chart.js
- ✅ Illegal dumping detection via AI vision

---

*EcoFlow AI — Gujarat Hackathon 2026 | IBM Granite AI | Challenge 18*
