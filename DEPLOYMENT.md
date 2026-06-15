## Arbore Workflow Marketplace 部署指南（Ubuntu + PostgreSQL 容器 + PM2）

本文档记录当前在 **Ubuntu 24.04 服务器** 上的推荐部署方式，使用：

- Node.js 运行应用（非 Docker）
- PostgreSQL 运行在已有容器 `arbore-postgres-vector` 中（端口 `5433 -> 5432`）
- 使用 **PM2** 做常驻进程与开机自启

---

## 1. 准备环境

- 一台 Ubuntu 服务器（示例用户：`arbore`）
- 已有 PostgreSQL 容器（示例：`arbore-postgres-vector`，端口映射 `5433 -> 5432`）
- 已安装 Node.js（建议 20+）与 npm

项目目录假设为：

```bash
/home/arbore/workflow-marketplace
```

项目代码通过 `workflow-marketplace.tar` 或 Git 已放到该目录。

---

## 2. 解压代码（如使用 tar 包）

```bash
cd /home/arbore/workflow-marketplace
tar -xvf workflow-marketplace.tar
```

> 如果是 Git 克隆，则跳过本步骤。

---

## 3. 配置数据库与 `.env`

### 3.1 确认 PostgreSQL 容器可用

在服务器上执行：

```bash
docker exec -it arbore-postgres-vector pg_isready -U arbore
docker exec -it arbore-postgres-vector psql -U arbore -d postgres -c "SELECT 1;"
```

若返回 `accepting connections` 和一行 `1`，说明数据库正常。

### 3.2 创建专用数据库

```bash
docker exec -it arbore-postgres-vector \
  psql -U arbore -d postgres -c "CREATE DATABASE workflow_marketplace OWNER arbore;"
```

若提示已存在可忽略。

### 3.3 配置 `.env`

在项目根目录：

```bash
cd /home/arbore/workflow-marketplace
cp .env.example .env    # 如已存在可跳过
nano .env
```

参考配置示例：

```env
# Database (PostgreSQL). Use same value in app and for migrations.
DATABASE_URL="postgresql://arbore:arbore@localhost:5433/workflow_marketplace?schema=public"

# JWT secret for login tokens. Change in production.
JWT_SECRET="6e4d5ba1c6a8cdf2d85eb84a1a5a4e8391223946c3d0fc1cc08f258793dacf4b"

# Directory for uploaded files (screenshots, images, service .tar). Absolute path recommended in production.
STORAGE_DIR="/home/arbore/workflow-marketplace/storage"

# Optional: public URL of the app (for links in emails etc.)
# NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

创建上传目录：

```bash
mkdir -p /home/arbore/workflow-marketplace/storage
chmod 755 /home/arbore/workflow-marketplace/storage
```

---

## 4. 安装依赖与初始化数据库

在项目根目录执行：

```bash
cd /home/arbore/workflow-marketplace
npm ci
npx prisma generate
npx prisma migrate deploy
```

---

## 5. 构建与本地测试运行

### 5.1 构建

```bash
cd /home/arbore/workflow-marketplace
npm run build
```

### 5.2 临时启动（调试用）

```bash
npm start
```

终端显示类似：

```text
▲ Next.js 15.x
- Local:   http://localhost:3000
- Network: http://<服务器IP>:3000
```

调试完成后可按 `Ctrl + C` 停止，此时服务会退出。

---

## 6. 使用 PM2 常驻运行与开机自启

### 6.1 安装 PM2

```bash
sudo npm install -g pm2
```

### 6.2 使用 PM2 启动服务

在项目根目录：

```bash
cd /home/arbore/workflow-marketplace
pm2 start npm --name workflow-marketplace -- start
```

查看运行状态：

```bash
pm2 status
```

### 6.3 常用 PM2 命令

- **查看日志：**

  ```bash
  pm2 logs workflow-marketplace
  ```

- **停止服务：**

  ```bash
  pm2 stop workflow-marketplace
  ```

- **重启服务：**

  ```bash
  pm2 restart workflow-marketplace
  ```

### 6.4 设置开机自启（一次性配置）

```bash
pm2 startup systemd
```

执行后，PM2 会输出一条类似的命令，例如：

```bash
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u arbore --hp /home/arbore
```

按提示执行这条命令，然后保存当前进程列表：

```bash
pm2 save
```

之后服务器重启时，`workflow-marketplace` 会自动随系统启动。

---

## 7. 访问应用

- 本机（服务器上）：`http://localhost:3000`
- 局域网/外网：`http://<服务器IP>:3000`

如需域名和反向代理（例如 Nginx），只需将域名指向服务器 IP，并把 Nginx 的反向代理目标设为 `http://127.0.0.1:3000` 即可。

