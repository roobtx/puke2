# WeChat Login System

A complete WeChat OAuth login system with Node.js backend and HTML/JavaScript frontend.

## Features

- 🔐 WeChat OAuth 2.0 Authentication
- 📱 QR Code Login for browsers
- 🌐 Direct login for WeChat browser
- 👤 User profile display with avatar
- 🔒 Session management
- 📊 User information storage
- 🚪 Logout functionality

## Project Structure

```
wechat_login/
├── backend/
│   ├── server.js          # Express server and API routes
│   ├── database.js        # MySQL database connection and queries
│   └── wechatService.js   # WeChat API integration service
├── frontend/
│   ├── index.html         # Login page with QR code
│   └── profile.html       # User profile page
├── schema.sql             # Database schema
├── .env                   # Environment variables
├── package.json           # Project dependencies
└── README.md              # This file
```

## Prerequisites

- Node.js 14+
- MySQL 5.7+
- WeChat Open Platform account with Web Application
- Valid domain for WeChat redirect URI

## Database Setup

1. Create the database and tables:
```bash
mysql -u iedu -p edu < schema.sql
```

2. The schema includes:
   - `users` - WeChat user information
   - `user_sessions` - Session management
   - `wechat_auth_state` - OAuth state tracking

## Installation

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables in `.env`:
```env
# Database Configuration
DB_HOST=localhost
DB_USER=iedu
DB_PASSWORD=u!@#$c!@asdf2a!@#$wefdahesfdjAWDF@131
DB_NAME=edu
DB_PORT=3306

# WeChat App Configuration
WECHAT_APPID=wx8e0bb970d8c9ea39
WECHAT_APP_SECRET=c38ae72cb6b966cf3ed92b6dfc71d31f
WECHAT_REDIRECT_URI=https://coma.pw15.com/api/wechat/callback

# Server Configuration
PORT=3000
NODE_ENV=development
SESSION_SECRET=your-secret-key-here
FRONTEND_URL=http://localhost:3001
```

## Running the Application

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

The server will start on `http://localhost:3000`

## API Endpoints

### Authentication
- `GET /api/auth/qr` - Generate QR code for login
- `GET /api/auth/login` - Redirect to WeChat OAuth
- `GET /api/wechat/callback` - WeChat OAuth callback
- `GET /api/auth/status` - Check authentication status
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/poll/:state` - Poll QR code authentication status

### Static Files
- `GET /` - Login page
- `GET /profile` - User profile page

## Usage

### Browser Login (QR Code)
1. Visit the login page
2. Click "Scan QR Code to Login"
3. Scan QR code with WeChat mobile app
4. Confirm authorization in WeChat
5. Redirected to profile page

### WeChat Browser Login
1. Open the login page in WeChat browser
2. Click "Login with WeChat"
3. Authorize the application
4. Redirected to profile page

### User Profile
- Displays user avatar, nickname, and location
- Shows user ID and other WeChat profile information
- Provides logout functionality
- Option to refresh profile data

## WeChat Configuration

1. **Open Platform Setup:**
   - Register at [WeChat Open Platform](https://open.weixin.qq.com)
   - Create a Web Application
   - Configure authorized domains

2. **Required Scopes:**
   - `snsapi_login` - QR code login for web
   - `snsapi_userinfo` - Access user profile in WeChat browser

3. **Callback URL:**
   - Must match `WECHAT_REDIRECT_URI` in `.env`
   - Must be accessible from internet (not localhost)

## Deployment

### Server Deployment
1. Upload code to `/home/work/www/coma`
2. Configure Nginx in `/etc/nginx/sites-enabled/coma.conf`
3. Set environment variables for production
4. Run `npm start`

### Database Migration
```bash
# On production server
mysql -u iedu -p'u!@#$c!@asdf2a!@#$wefdahesfdjAWDF@131' edu < schema.sql
```

## Security Features

- HTTP-only session cookies
- CSRF protection with state parameter
- Session expiration (7 days)
- Secure cookie settings for production
- Input validation and sanitization

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Verify MySQL credentials in `.env`
   - Ensure database exists and is accessible

2. **WeChat API Errors**
   - Check APPID and APP_SECRET
   - Verify redirect URI configuration
   - Ensure domain is authorized in WeChat Open Platform

3. **QR Code Not Loading**
   - Check network connectivity
   - Verify WeChat API endpoints are accessible

4. **Session Issues**
   - Clear browser cookies
   - Check session expiration settings
   - Verify database connectivity

### Logs
- Server logs display in console
- Database errors logged with details
- WeChat API errors include error codes

## License

ISC License