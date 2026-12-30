# IT Prep BD - Component & Module Architecture Guide

এই প্রজেক্টটি সম্পূর্ণ **মডিউলার ও কম্পোনেন্ট-ভিত্তিক (Component-Based)** আর্কিটেকচারে সাজানো, যাতে কোনো সমস্যা হলে আপনি খুব সহজেই নির্দিষ্ট ফাইলে গিয়ে এরর সমাধান করতে পারেন।

---

## 📁 ডিরেক্টরি পরিচিতি:

```text
itprepbd/
├── index.html              # প্রধান HTML এন্ট্রি পয়েন্ট
├── vite.config.ts          # Vite বিল্ড ও পাথ কনফিগারেশন
├── package.json            # প্রজেক্ট ডিপেনডেন্সি ও স্ক্রিপ্ট
├── server.ts               # ব্যাকএন্ড Express REST API ও লাইভ সার্ভার
│
├── src/                    # সম্পূর্ণ ফ্রন্টএন্ড কোডবেস
│   ├── components/         # রিইউজেবল UI কম্পোনেন্টস (Buttons, Modals, Cards)
│   ├── views/              # পেজ ভিউস (Dashboard, Practice, Exam, Admin)
│   ├── context/            # গ্লোবাল স্টেট (AuthContext, ThemeContext)
│   ├── utils/              # API হ্যান্ডলার (Axios Client ও এন্ডপয়েন্ট ফাংশন)
│   ├── data/               # ডেমো প্রশ্ন, সাবজেক্ট ও টপিক লিস্ট
│   ├── db/                 # লোকাল পারসিস্টেন্ট ডেটাবেস ইঞ্জিন
│   ├── types/              # TypeScript টাইপ ও ইন্টারফেস
│   ├── App.tsx             # প্রধান অ্যাপ লেআউট ও ভিউ সুইচার
│   ├── main.tsx            # রিঅ্যাক্ট রুট মাউন্ট
│   └── index.css           # Tailwind CSS v4 স্টাইলিং
│
├── server/                 # ব্যাকএন্ড সার্ভিসেস ও মিডলওয়্যার
│   ├── middleware/         # Security Headers, Rate Limiting
│   └── services/           # In-Memory Cache, Exam Integrity Checking
│
└── data/                   # পারসিস্টেন্ট JSON ডেটাবেস ফাইল (itprepbd.json)
```

---

## 🛠️ কোথায় এরর হলে কোন ফাইলে হাত দেবেন?

| বিষয়ের নাম | কাজ | ফাইলের অবস্থান |
| :--- | :--- | :--- |
| **লগইন / রেজিস্ট্রেশন ফর্ম** | ফর্ম ফিল্ড, ভ্যালিডেশন, এরর মেসেজ | `src/components/AuthModal.tsx` |
| **API কল / নেটওয়ার্ক এরর** | Axios কনফিগ, টোকেন ইন্টারসেপ্টর | `src/utils/api.ts` |
| **প্রশ্ন কার্ড ও অপশন** | MCQ প্রশ্ন দেখানো, অপশন ক্লিক, এক্সপ্লেনেশন | `src/components/QuestionCard.tsx` |
| **পরীক্ষার টাইমার** | পরীক্ষার কাউন্টডাউন টাইমার | `src/components/Timer.tsx` |
| **লাইভ পরীক্ষা স্ক্রিন** | পরীক্ষা চলাকালীন ফুল স্ক্রিন, সাবমিট | `src/views/ExamScreenView.tsx` |
| **প্র্যাকটিস মোড** | চ্যাপ্টার ভিত্তিক পড়াশোনা ও কুইজ | `src/views/PracticeView.tsx` |
| **কাস্টম এক্সাম মেকার** | নিজের মতো প্রশ্ন ও সময় দিয়ে এক্সাম তৈরি | `src/views/CreateExamView.tsx` |
| **ফলাফল ও অ্যানালাইসিস** | পরীক্ষার রেজাল্ট কার্ড ও স্কোর | `src/views/ResultView.tsx` |
| **লিডারবোর্ড** | র‍্যাঙ্কিং ও ক্যান্ডিডেট তালিকা | `src/views/LeaderboardView.tsx` |
| **ক্যান্ডিডেট প্রোফাইল** | নাম ও টার্গেট এক্সাম আপডেট (React Hook Form) | `src/views/ProfileView.tsx` |
| **অ্যাডমিন প্যানেল** | প্রশ্ন যোগ/এডিট, ইউজার ম্যানেজমেন্ট | `src/views/AdminDashboardView.tsx` |
| **অথেনটিকেশন স্টেট** | লগইন সেশন, রিফ্রেশ, টোকেন রিটেনশন | `src/context/AuthContext.tsx` |
| **ব্যাকএন্ড API এন্ডপয়েন্ট** | Express রুটস, MongoDB কোয়েরি, পাসওয়ার্ড হ্যাশ | `server.ts` |
| **সিকিউরিটি ও স্প্যাম রোধ** | রেট লিমিটার ও সিকিউরিটি হেডার্স | `server/middleware/` |

---

## 🚀 লোকাল কম্পিউটারে রান করার নিয়ম:

```bash
# ১. ডিপেনডেন্সি ইন্সটল করুন (যদি আগে না করা থাকে)
npm install

# ২. সার্ভার রান করুন (এক কমান্ডেই ফ্রন্টএন্ড ও ব্যাকএন্ড চালু হবে)
npm run dev
```
ব্রাউজারে সরাসরি **http://localhost:3000** ওপেন করুন।
