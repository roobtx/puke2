const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
require('dotenv').config();

const database = require('./database');
const wechatService = require('./wechatService');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3001',
    credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, '../frontend')));

app.get('/api/auth/qr', async (req, res) => {
    try {
        const state = wechatService.generateState();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
        const qrSceneStr = `qr_login_${state}`;

        await database.createAuthState(state, qrSceneStr, expiresAt);

        const qrCodeDataURL = await wechatService.generateQRCode(state);

        res.json({
            success: true,
            qrCode: qrCodeDataURL,
            state: state
        });
    } catch (error) {
        console.error('Error generating QR code:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate QR code'
        });
    }
});

app.get('/api/auth/login', (req, res) => {
    try {
        const userAgent = req.headers['user-agent'] || '';
        const state = wechatService.generateState();

        let authUrl;
        if (wechatService.isValidInWeChatBrowser(userAgent)) {
            authUrl = wechatService.generateWeChatInAppAuthUrl(state);
        } else {
            authUrl = wechatService.generateAuthUrl(state);
        }

        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
        database.createAuthState(state, 'direct_login', expiresAt);

        res.redirect(authUrl);
    } catch (error) {
        console.error('Error initiating login:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to initiate login'
        });
    }
});

app.get('/api/wechat/callback', async (req, res) => {
    try {
        const { code, state } = req.query;

        if (!code || !state) {
            return res.status(400).json({
                success: false,
                message: 'Missing code or state parameter'
            });
        }

        const authState = await database.findAuthState(state);
        if (!authState) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired state'
            });
        }

        await database.markAuthStateUsed(state);

        const tokenData = await wechatService.getAccessToken(code);
        const userInfo = await wechatService.getUserInfo(tokenData.access_token, tokenData.openid);

        let user = await database.findUserByOpenId(userInfo.openid);
        if (!user) {
            const userId = await database.createUser(userInfo);
            user = { id: userId, ...userInfo };
        }

        await database.updateUserLastLogin(user.id);

        const sessionToken = wechatService.generateSessionToken();
        const sessionExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

        await database.createSession(user.id, sessionToken, sessionExpires);

        res.cookie('session_token', sessionToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3001'}/profile`);
    } catch (error) {
        console.error('Error in WeChat callback:', error);
        res.status(500).json({
            success: false,
            message: 'Authentication failed'
        });
    }
});

app.get('/api/auth/status', async (req, res) => {
    try {
        const sessionToken = req.cookies.session_token;

        if (!sessionToken) {
            return res.json({
                success: false,
                authenticated: false
            });
        }

        const sessionData = await database.findSessionByToken(sessionToken);

        if (!sessionData) {
            res.clearCookie('session_token');
            return res.json({
                success: false,
                authenticated: false
            });
        }

        res.json({
            success: true,
            authenticated: true,
            user: {
                id: sessionData.id,
                nickname: sessionData.nickname,
                avatar_url: sessionData.avatar_url,
                city: sessionData.city,
                province: sessionData.province,
                country: sessionData.country
            }
        });
    } catch (error) {
        console.error('Error checking auth status:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to check authentication status'
        });
    }
});

app.post('/api/auth/logout', async (req, res) => {
    try {
        const sessionToken = req.cookies.session_token;

        if (sessionToken) {
            await database.deleteSession(sessionToken);
        }

        res.clearCookie('session_token');
        res.json({
            success: true,
            message: 'Logged out successfully'
        });
    } catch (error) {
        console.error('Error during logout:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to logout'
        });
    }
});

app.get('/api/auth/poll/:state', async (req, res) => {
    try {
        const { state } = req.params;
        const sessionToken = req.cookies[`auth_${state}`];

        if (sessionToken) {
            const sessionData = await database.findSessionByToken(sessionToken);
            if (sessionData) {
                res.clearCookie(`auth_${state}`);
                return res.json({
                    success: true,
                    authenticated: true,
                    user: {
                        id: sessionData.id,
                        nickname: sessionData.nickname,
                        avatar_url: sessionData.avatar_url
                    }
                });
            }
        }

        res.json({
            success: true,
            authenticated: false
        });
    } catch (error) {
        console.error('Error polling authentication:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to check authentication status'
        });
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.get('/profile', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/profile.html'));
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});