# Melody — فاز ۱ فرانت‌اند ماک

سرویس استریم موسیقی شبیه اسپاتیفای برای درس برنامه‌سازی وب (دانشگاه صنعتی شریف).

## تکنولوژی‌ها

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS
- Zustand + Local Storage
- React Hook Form + Zod
- Vitest + React Testing Library
- Recharts (داشبورد مدیر)

## اجرا

```bash
npm install
npm run dev
```

مرورگر: [http://localhost:3000](http://localhost:3000)

## اسکریپت‌ها

| دستور | توضیح |
|--------|--------|
| `npm run dev` | سرور توسعه |
| `npm run build` | بیلد تولید |
| `npm run start` | اجرای بیلد |
| `npm test` | اجرای تست‌ها |
| `npm run lint` | لینتر |

## حساب‌های دمو

رمز همه: `demo1234`

| ایمیل | نقش |
|--------|------|
| sara@demo.com | شنونده پایه |
| ali@demo.com | شنونده نقره‌ای |
| nima@demo.com | شنونده طلایی |
| ava@demo.com | هنرمند تأییدشده |
| kaveh@demo.com | هنرمند در انتظار تأیید |
| support@demo.com | پشتیبان |
| admin@demo.com | مدیر سامانه |

## ساختار

- `src/app/(auth)` — ورود / ثبت‌نام / فراموشی رمز
- `src/app/(main)` — خانه، پروفایل، پلی‌لیست، پخش، پنل هنرمند
- `src/app/(admin)` — تیکت، تأیید هنرمند، حسابرسی، قیمت اشتراک
- `src/stores` — Zustand (داده ماک + پخش‌کننده)
- `src/lib/api` — لایه نازک برای جایگزینی با Django در فاز ۲
- `src/tests` — حداقل ۱۰ تست

## نکته Local Storage

داده در کلید `melody-app-v1` ذخیره می‌شود. برای ریست، Local Storage مرورگر را پاک کنید یا از کنسول:

```js
localStorage.removeItem("melody-app-v1")
```
