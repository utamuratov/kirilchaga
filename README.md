# Kirilchaga — Telegram inline bot

Istalgan chatda `@bot_username` dan keyin o'zbek lotin matnini yozasiz → popupda kirillcha variant chiqadi → bossangiz, kirillcha matn xabar bo'lib ketadi. Kirillcha yozilsa, aksincha lotinchaga o'giradi.

Transliteratsiya `kiril-lotin-chrome-extension` loyihasidagi koddan olingan (`src/transliterate.js`).

## 1. Botni yaratish (@BotFather)

1. Telegram'da [@BotFather](https://t.me/BotFather) → `/newbot` → nom va username bering. U **token** beradi.
2. `/setinline` → botingizni tanlang → placeholder yozing, masalan: `Lotincha yozing...`
   (Bu qadamsiz `@bot` popup ishlamaydi.)

## 2. Ishga tushirish

Node.js 22.9+ kerak. Tashqi kutubxona yo'q, `npm install` shart emas.

```powershell
Copy-Item .env.example .env
```

`.env` ichiga tokenni yozing, so'ng:

```powershell
npm start
```

Testlar:

```powershell
npm test
```

## Ishlatish

- Istalgan chatda: `@bot_username Assalomu alaykum` → popupdagi «Кириллча»ni bosing.
- Botning o'ziga shaxsiy xabar yuborsangiz, o'girib qaytaradi (uzun matnlar uchun qulay).

## Cheklovlar

- Telegram inline so'rov matnini **256 belgigacha** cheklaydi. Uzunroq matnni botga shaxsiy xabar sifatida yuboring.
- Bot long polling bilan ishlaydi — kompyuter/server o'chsa, bot ham javob bermaydi. Doimiy ishlashi uchun uni serverga (VPS, Railway, Render va h.k.) joylash kerak.

## Serverga deploy (Ubuntu + systemd)

nginx kerak emas: bot long polling bilan ishlaydi, tashqaridan port ochilmaydi.

Node.js 22.9+ kerak (`node -v`). Agar `which node` `/usr/bin/node` dan boshqa yo'l bersa
(masalan nvm), `deploy/kirilchaga.service` dagi `ExecStart` ni shu yo'lga o'zgartiring.

Repo private, shuning uchun server GitHub'ga deploy key orqali kiradi (faqat o'qish huquqi).

1) Serverda kalit yaratish:

```bash
ssh-keygen -t ed25519 -C "kirilchaga-server" -f ~/.ssh/kirilchaga_deploy -N ""
cat >> ~/.ssh/config <<'EOF'

Host github-kirilchaga
  HostName github.com
  User git
  IdentityFile ~/.ssh/kirilchaga_deploy
  IdentitiesOnly yes
EOF
cat ~/.ssh/kirilchaga_deploy.pub
```

2) Chiqqan `ssh-ed25519 ...` qatorini GitHub → repo → Settings → Deploy keys → Add deploy key ga qo'ying
(«Allow write access» belgilanmasin).

3) Serverda (bir marta):

```bash
sudo mkdir -p /var/www/kirilchaga && sudo chown $USER: /var/www/kirilchaga
git clone git@github-kirilchaga:utamuratov/kirilchaga.git /var/www/kirilchaga
cd /var/www/kirilchaga

# Token: ochilgan oynaga BOT_TOKEN=... ni yozing, Ctrl+O, Enter, Ctrl+X
sudo nano .env
sudo chown root:root .env && sudo chmod 600 .env

sudo cp deploy/kirilchaga.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now kirilchaga
```

Tekshirish va loglar:

```bash
systemctl status kirilchaga
journalctl -u kirilchaga -f
```

Yangilash:

```bash
cd /var/www/kirilchaga && git pull && sudo systemctl restart kirilchaga
```

## Tuzilma

```
src/transliterate.js  — lotin ↔ kirill qoidalari
src/convert.js        — yo'nalishni aniqlash + inline javob qurish
src/bot.js            — Telegram Bot API, long polling
test/                 — testlar
```
