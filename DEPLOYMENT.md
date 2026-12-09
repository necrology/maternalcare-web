# 🏥 MaternalCare — Setup & Deployment Guide

## 📦 Project Structure
```
D:\source\
├── golang\maternalcareapi    # Go Fiber REST API      (port 8080)
├── next\maternalcare         # Next.js Web Dashboard   (port 3000)
└── flutter\maternalcare_v1.0 # Flutter Mobile App      (Android/iOS)
```

Design system: Teal/Emerald primary (#0d9488), Plus Jakarta Sans font, Lucide icons — matching `android.html` + `monitoring.html` templates.

---

## 🚀 Quick Start (Local Development)

### 1. PostgreSQL Database
```bash
# Install PostgreSQL if not installed, then run:
psql -U postgres -f D:\source\golang\maternalcareapi\db\schema.sql
```

### 2. Go Fiber API
```bash
cd D:\source\golang\maternalcareapi
go mod tidy
go run .
# → http://localhost:8080
# Swagger docs: http://localhost:8080/docs/v2/index.html
# Health check: http://localhost:8080/health
```

### 3. Next.js Web
```bash
cd D:\source\next\maternalcare
npm install
npm run dev
# → http://localhost:3000
```

### 4. Flutter Mobile
```bash
cd D:\source\flutter\maternalcare_v1.0
flutter pub get
flutter run
# Or build APK: flutter build apk --release
```

---

## 🔑 Push to GitHub

Create 3 repositories on GitHub first (under your account):
1. `maternalcare-api`
2. `maternalcare-web`
3. `maternalcare-mobile`

Then run:
```powershell
cd D:\source\golang\maternalcareapi
git remote set-url origin https://github.com/YOUR_USERNAME/maternalcare-api.git
git push -u origin master

cd D:\source\next\maternalcare
git remote set-url origin https://github.com/YOUR_USERNAME/maternalcare-web.git
git push -u origin master

cd D:\source\flutter\maternalcare_v1.0
git remote set-url origin https://github.com/YOUR_USERNAME/maternalcare-mobile.git
git push -u origin master
```

Replace `YOUR_USERNAME` with your actual GitHub username.

---

## ☁️ VPS Deployment

**Server:**
| Setting | Value |
|---------|-------|
| IP | 169.58.246.126 |
| Port | 20245 |
| User | root |
| Password | *(see password file)* |

See `scripts/deploy-vps.ps1` for full automation script.

### Manual Steps:
1. **Upload artifacts** to VPS via SCP/WinSCP
2. **Run deployment script**: `./deploy-vps.sh`
3. **Install packages**: nginx, postgresql
4. **Configure DNS** subdomains in Cloudflare
5. **Start services**: systemctl enable/start maternalcare-api maternalcare-web
6. **Verify**: Check health endpoints and web accessibility

See `SCRIPTS_DEPLOYMENT.md` for detailed step-by-step instructions.

---

## 🌐 Cloudflare Subdomains

Domain: `maulana-gandawijaya.my.id`

Create these A records pointing to **169.58.246.126**:
- `api.maulana-gandawijaya.my.id`
- `maternalcare.maulana-gandawijaya.my.id` (or use your chosen subdomain)

After DNS propagates, nginx reverse proxy routes:
- Web app → port 3000
- API → port 8080

---

## ⚠️ Notes
- All three projects now share the same teal/emerald design from your android.html template
- Demo data included in schema.sql for testing
- HTTPS via Let's Encrypt (Certbot) available after DNS setup
- Database connection uses environment variables — see `.env.example`
