# 远程部署手动执行步骤

由于Windows PowerShell环境下SSH密码认证的限制，请按以下步骤手动执行部署：

## 服务器信息
- Host: coma.pw15.com
- User: work
- Password: T!T@n1130
- Remote Directory: /home/work/www/coma

## 步骤1: 创建远程目录
```bash
ssh work@coma.pw15.com
# 输入密码: T!T@n1130
mkdir -p /home/work/www/coma
exit
```

## 步骤2: 同步代码到远程服务器
### 方法A: 使用SCP (推荐)
```bash
# 复制前端代码
scp -r card-game-frontend work@coma.pw15.com:/home/work/www/coma/

# 复制后端代码
scp -r card-game-backend work@coma.pw15.com:/home/work/www/coma/

# 复制配置文件
scp ecosystem.config.js work@coma.pw15.com:/home/work/www/coma/
scp card.sql work@coma.pw15.com:/home/work/www/coma/
scp nginx.conf work@coma.pw15.com:/home/work/www/coma/
scp deploy/nginx/* work@coma.pw15.com:/home/work/www/coma/
```

### 方法B: 使用RSYNC (如果可用)
```bash
rsync -avz --exclude=node_modules --exclude=.git --exclude=.next --exclude=logs --exclude=test-results --exclude=playwright-report --exclude=*.png --exclude=*.jpg --exclude=*.jpeg ./ work@coma.pw15.com:/home/work/www/coma/
```

## 步骤3: 登录服务器安装依赖
```bash
ssh work@coma.pw15.com
# 输入密码: T!T@n1130

cd /home/work/www/coma

# 安装并构建后端
cd card-game-backend
npm install
npm run build
cd ..

# 安装并构建前端
cd card-game-frontend
npm install
npm run build
cd ..
```

## 步骤4: 配置Nginx
```bash
# 仍在服务器上执行
sudo cp nginx.conf /etc/nginx/sites-available/default
sudo nginx -t  # 测试配置
sudo systemctl restart nginx
sudo systemctl status nginx
```

## 步骤5: 启动应用服务
```bash
# 安装PM2 (如果未安装)
sudo npm install -g pm2

# 启动应用
pm2 start ecosystem.config.js
pm2 save
pm2 startup  # 设置开机自启
```

## 步骤6: 初始化数据库
```bash
# 确保MySQL运行
sudo systemctl start mysql
sudo systemctl status mysql

# 导入数据
mysql -u card -p Card < card.sql
# 输入数据库密码: ABC1234asdpoif$asdf&uasdf1234asd
```

## 步骤7: 验证部署
```bash
# 检查服务状态
pm2 status
sudo systemctl status nginx

# 检查端口
netstat -tlnp | grep -E ':(3401|3402|3403|80|443)'

# 测试访问
curl -I https://coma.pw15.com
```

## 故障排除
1. 如果Nginx启动失败，检查配置: `sudo nginx -t`
2. 如果PM2应用启动失败，查看日志: `pm2 logs`
3. 如果数据库连接失败，检查MySQL状态和用户权限
4. 如果域名解析失败，检查DNS配置

## 备注
- 生产环境端口: 前端3401, 后端3402, WebSocket3403
- 数据库用户: card
- 数据库密码: ABC1234asdpoif$asdf&uasdf1234asd
- 数据库名: Card