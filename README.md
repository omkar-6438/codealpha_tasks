# CodeAlpha Full-Stack Web Development Internship

This repository contains all completed projects for the CodeAlpha Internship program.

---

## 📁 Repository Overview

### 🛍️ Task 1: Full-Stack E-Commerce Store (`Task-1_Ecommerce_Store`)
A modern, responsive e-commerce web platform for hardware and wearables.
* **Backend:** Node.js, Express.js, MongoDB (Mongoose), JWT Authentication, Bcrypt.js
* **Frontend:** Vanilla JavaScript, HTML5, Tailwind CSS
* **Key Features:**
  * User Registration & JWT Authentication
  * Dynamic product catalog with category filtering and instant search
  * Slide-over interactive shopping cart with live tax (GST) calculations
  * Multi-method payment simulator (UPI QR Code generation, Credit/Debit Card, NetBanking, COD)
  * Printable PDF-ready tax invoices
  * "My Orders" history ledger linked to logged-in user accounts

---

### 📋 Task 3: Project Management & Kanban Tool (`Task-3_ProjectManagementTool`)
An agile project tracking platform designed for sprint workflows.
* **Backend:** Node.js, Express.js, MongoDB (Mongoose), REST APIs, JWT Auth
* **Frontend:** Native HTML5 Drag & Drop API, Tailwind CSS (Dark Cyberpunk / Cyan UI), FontAwesome
* **Key Features:**
  * User account registration and authentication
  * Multi-board workspace management (Create, switch, and delete boards)
  * 3-column Kanban workflow (**To Do**, **In Progress**, **Done**) with native drag-and-drop
  * Live sprint velocity analytics and workload progress bar
  * Priority filtering (Low, Medium, High) and real-time task search
  * Interactive task detail modals with team comments and discussion threads

---

## 🚀 How to Run Locally

### Run Task 1:
```bash
cd Task-1_Ecommerce_Store
npm install
node server.js
# Runs on http://localhost:3000 