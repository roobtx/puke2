import axios from 'axios'
import QRCode from 'qrcode'
import { v4 as uuidv4 } from 'uuid'

export class WeChatService {
  private appId: string
  private appSecret: string
  private redirectUri: string

  constructor() {
    this.appId = process.env.WECHAT_APPID || ''
    this.appSecret = process.env.WECHAT_APP_SECRET || ''
    this.redirectUri = encodeURIComponent(process.env.WECHAT_REDIRECT_URI || '')
  }

  generateState() {
    return uuidv4()
  }

  generateSessionToken() {
    return uuidv4()
  }

  isWeChatBrowser(userAgent: string) {
    return /micromessenger/i.test(userAgent)
  }

  generateAuthUrl(state: string) {
    const scope = 'snsapi_login'
    const base = process.env.WECHAT_AUTH_URL || 'https://open.weixin.qq.com/connect/qrconnect'
    return `${base}?appid=${this.appId}&redirect_uri=${this.redirectUri}&response_type=code&scope=${scope}&state=${state}#wechat_redirect`
  }

  generateWeChatInAppAuthUrl(state: string) {
    const scope = 'snsapi_userinfo'
    return `https://open.weixin.qq.com/connect/oauth2/authorize?appid=${this.appId}&redirect_uri=${this.redirectUri}&response_type=code&scope=${scope}&state=${state}#wechat_redirect`
  }

  async generateQRCode(state: string) {
    const url = this.generateAuthUrl(state)
    const dataUrl = await QRCode.toDataURL(url, {
      width: 256,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' }
    })
    return dataUrl
  }

  async getAccessToken(code: string) {
    const url = process.env.WECHAT_ACCESS_TOKEN_URL || 'https://api.weixin.qq.com/sns/oauth2/access_token'
    const res = await axios.get(url, {
      params: {
        appid: this.appId,
        secret: this.appSecret,
        code,
        grant_type: 'authorization_code'
      }
    })
    if ((res.data as any).errcode) {
      throw new Error(`WeChat API Error: ${(res.data as any).errmsg}`)
    }
    return res.data as any
  }

  async getUserInfo(accessToken: string, openId: string) {
    const url = process.env.WECHAT_USER_INFO_URL || 'https://api.weixin.qq.com/sns/userinfo'
    const res = await axios.get(url, {
      params: {
        access_token: accessToken,
        openid: openId,
        lang: 'zh_CN'
      }
    })
    if ((res.data as any).errcode) {
      throw new Error(`WeChat API Error: ${(res.data as any).errmsg}`)
    }
    return res.data as any
  }
}

const wechatService = new WeChatService()
export default wechatService

