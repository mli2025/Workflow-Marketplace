import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function hashPwd(password: string): Promise<string> {
  const ITERATIONS = 100_000;
  const SALT_LEN = 16;
  const KEY_LEN = 32;

  const salt = crypto.getRandomValues(new Uint8Array(SALT_LEN));
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: KEY_LEN * 8 },
    true,
    ["encrypt"]
  );
  const hashBuf = await crypto.subtle.exportKey("raw", key);
  const hashArr = new Uint8Array(hashBuf);
  const combined = new Uint8Array(SALT_LEN + KEY_LEN);
  combined.set(salt, 0);
  combined.set(hashArr, SALT_LEN);
  return Buffer.from(combined).toString("base64");
}

async function main() {
  console.log("Seeding database...");

  const adminPwd = await hashPwd("admin123");
  const userPwd = await hashPwd("user123");

  const admin = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      passwordHash: adminPwd,
      nickname: "Admin",
      role: "ADMIN",
    },
  });

  const user1 = await prisma.user.upsert({
    where: { username: "demo" },
    update: {},
    create: {
      username: "demo",
      passwordHash: userPwd,
      nickname: "Demo User",
      role: "USER",
    },
  });

  const svc1 = await prisma.service.upsert({
    where: { id: "svc-quickchart" },
    update: {},
    create: {
      id: "svc-quickchart",
      name: "QuickChart Local Service",
      description:
        "QuickChart 本地图表生成服务，支持多种图表类型（折线图、柱状图、饼图等），通过 HTTP API 调用。",
      price: 0,
      configDoc:
        "端口: 3400\n环境变量: CHART_QUALITY=high\n内存: 512MB\n卷挂载: /data/charts",
      authorType: "OFFICIAL",
      status: "APPROVED",
      userId: admin.id,
    },
  });

  const svc2 = await prisma.service.upsert({
    where: { id: "svc-pdf-converter" },
    update: {},
    create: {
      id: "svc-pdf-converter",
      name: "PDF Converter Service",
      description:
        "高性能 PDF 转换服务，支持 HTML/Office 文档转 PDF，内置中文字体。",
      price: 29.9,
      configDoc:
        "端口: 3500\n环境变量: MAX_PAGES=100, FONT_DIR=/usr/share/fonts\n内存: 1024MB\n卷挂载: /tmp/pdf-output",
      authorType: "OFFICIAL",
      status: "APPROVED",
      userId: admin.id,
    },
  });

  const svc3 = await prisma.service.upsert({
    where: { id: "svc-ocr-engine" },
    update: {},
    create: {
      id: "svc-ocr-engine",
      name: "OCR Engine Service",
      description:
        "基于 Tesseract 的本地 OCR 识别服务，支持中英文识别，提供 REST API。",
      price: 49.9,
      configDoc:
        "端口: 3600\n环境变量: LANG=chi_sim+eng, THREAD_POOL=4\n内存: 2048MB\n卷挂载: /data/ocr-cache",
      authorType: "USER",
      status: "APPROVED",
      userId: user1.id,
    },
  });

  await prisma.workflow.upsert({
    where: { id: "wf-report-gen" },
    update: {},
    create: {
      id: "wf-report-gen",
      title: "自动生成周报",
      description:
        "每周自动从数据库拉取关键指标，通过 QuickChart 生成图表，组装成 HTML 邮件并发送。适合运营和管理团队。",
      jsonPayload: JSON.stringify({
        nodes: [
          { type: "Schedule", name: "Weekly Trigger" },
          { type: "MySQL", name: "Fetch Data" },
          { type: "HTTP Request", name: "QuickChart API" },
          { type: "Send Email", name: "Email Report" },
        ],
      }),
      screenshotUrls: [],
      authorType: "OFFICIAL",
      status: "APPROVED",
      viewCount: 128,
      userId: admin.id,
      services: { create: [{ serviceId: svc1.id }] },
    },
  });

  await prisma.workflow.upsert({
    where: { id: "wf-invoice-ocr" },
    update: {},
    create: {
      id: "wf-invoice-ocr",
      title: "发票自动识别入库",
      description:
        "监控邮箱附件，自动提取 PDF 发票，通过 OCR 识别关键字段（金额、日期、供应商），写入数据库。",
      jsonPayload: JSON.stringify({
        nodes: [
          { type: "IMAP", name: "Watch Inbox" },
          { type: "HTTP Request", name: "OCR Engine" },
          { type: "Function", name: "Parse Fields" },
          { type: "Postgres", name: "Insert Record" },
        ],
      }),
      screenshotUrls: [],
      authorType: "USER",
      status: "APPROVED",
      viewCount: 76,
      userId: user1.id,
      services: {
        create: [{ serviceId: svc3.id }, { serviceId: svc2.id }],
      },
    },
  });

  await prisma.workflow.upsert({
    where: { id: "wf-data-dashboard" },
    update: {},
    create: {
      id: "wf-data-dashboard",
      title: "实时数据看板",
      description:
        "定时从多个 API 拉取数据，通过 QuickChart 生成可视化图表，推送到飞书/钉钉群。",
      jsonPayload: JSON.stringify({
        nodes: [
          { type: "Cron", name: "Every Hour" },
          { type: "HTTP Request", name: "Fetch APIs" },
          { type: "HTTP Request", name: "QuickChart" },
          { type: "HTTP Request", name: "Push to IM" },
        ],
      }),
      screenshotUrls: [],
      authorType: "OFFICIAL",
      status: "APPROVED",
      viewCount: 210,
      userId: admin.id,
      services: { create: [{ serviceId: svc1.id }] },
    },
  });

  await prisma.forumTopic.upsert({
    where: { id: "topic-welcome" },
    update: {},
    create: {
      id: "topic-welcome",
      title: "欢迎来到 Workflow Marketplace 社区",
      content:
        "这里是 Arbore 工作流插件市场的社区讨论区。你可以在这里分享使用经验、提问交流、提交建议。",
      userId: admin.id,
    },
  });

  console.log("Seed completed.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
