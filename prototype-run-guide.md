# Police App Prototype Run Guide

## Overview
This prototype includes:
- Police mobile workflows
- Citizen-side workflows
- Admin/dispatch console starter
- PostgreSQL backend
- Expo mobile frontend

---

## Requirements
- Node.js installed
- PostgreSQL installed
- pgAdmin installed
- Expo Go installed on Android phone
- VS Code recommended

---

## Project folders
- `Backend` = Node.js / Express API
- `Mobile` = Expo React Native app

---

## Backend setup

### 1. Go to backend folder

cmd
cd C:\Develop\Police\PoliceAppPhase1\Backend


### 2. Install packages
npm install

3. Run backend
npm run dev

4. Health check
Open in browser:
http://localhost:4000/health

Expected:
{"ok":true,"service":"police-app-phase1-backend"}