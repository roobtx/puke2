const axios = require('axios');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

class WeChatService {
    constructor() {
        this.appId = process.env.WECHAT_APPID;
        this.appSecret = process.env.WECHAT_APP_SECRET;
        this.redirectUri = encodeURIComponent(process.env.WECHAT_REDIRECT_URI);
    }

    generateAuthUrl(state) {
        const scope = 'snsapi_login';
        const authUrl = `${process.env.WECHAT_AUTH_URL}?appid=${this.appId}&redirect_uri=${this.redirectUri}&response_type=code&scope=${scope}&state=${state}#wechat_redirect`;
        return authUrl;
    }

    async generateQRCode(state) {
        try {
            const authUrl = this.generateAuthUrl(state);
            const qrCodeDataURL = await QRCode.toDataURL(authUrl, {
                width: 256,
                margin: 2,
                color: {
                    dark: '#000000',
                    light: '#FFFFFF'
                }
            });
            return qrCodeDataURL;
        } catch (error) {
            console.error('Error generating QR code:', error);
            throw new Error('Failed to generate QR code');
        }
    }

    async getAccessToken(code) {
        try {
            const response = await axios.get(process.env.WECHAT_ACCESS_TOKEN_URL, {
                params: {
                    appid: this.appId,
                    secret: this.appSecret,
                    code: code,
                    grant_type: 'authorization_code'
                }
            });

            if (response.data.errcode) {
                throw new Error(`WeChat API Error: ${response.data.errmsg}`);
            }

            return response.data;
        } catch (error) {
            console.error('Error getting access token:', error);
            throw error;
        }
    }

    async getUserInfo(accessToken, openId) {
        try {
            const response = await axios.get(process.env.WECHAT_USER_INFO_URL, {
                params: {
                    access_token: accessToken,
                    openid: openId,
                    lang: 'zh_CN'
                }
            });

            if (response.data.errcode) {
                throw new Error(`WeChat API Error: ${response.data.errmsg}`);
            }

            return response.data;
        } catch (error) {
            console.error('Error getting user info:', error);
            throw error;
        }
    }

    generateState() {
        return uuidv4();
    }

    generateSessionToken() {
        return uuidv4();
    }

    isValidInWeChatBrowser(userAgent) {
        return /micromessenger/i.test(userAgent);
    }

    generateWeChatInAppAuthUrl(state) {
        const scope = 'snsapi_userinfo';
        const authUrl = `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${this.appId}&redirect_uri=${this.redirectUri}&response_type=code&scope=${scope}&state=${state}#wechat_redirect`;
        return authUrl;
    }
}

module.exports = new WeChatService();