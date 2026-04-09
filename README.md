# PhotoTrip — Photo Tour Booking Platform

ระบบจองช่างภาพสำหรับทริปถ่ายรูป พร้อม Next.js 16, TypeScript, และ Tailwind CSS v4

## Features

✨ **Homepage** — เรียงแสดงช่างภาพ 6 คน พร้อมระบบการจัดอันดับ (rating) และแท็กสปเชียลลิตี้ (Landscape, Portrait, Travel, etc.)

📷 **Photographer Profile Pages** — ดูประวัติ อุปกรณ์ ผลงาน และระบบการตัดสินใจ สำหรับแต่ละช่างภาพ

📝 **Booking Form** — เลือกช่างภาพ วัน สถานที่ จำนวนคน และส่งรายละเอียดเพิ่มเติม

🎨 **Design Tokens** — Airbnb-inspired palette based from DESIGN.md (Rausch Red #ff385c, Near-black #222222, etc.)

📱 **Responsive Design** — ทำงานบนโทรศัพท์ แท็บเล็ต และเดสก์ทอป

## ติดตั้งและเรียกใช้

### Prerequisites
- Node.js 18.17+ 
- npm หรือ yarn

### Install dependencies
```bash
cd photo-trip-booking
npm install
```

### Development server
```bash
npm run dev
```
เปิด http://localhost:3000 ในเบราวเซอร์

### Production build & start
```bash
npm run build
npm run start
```

## Project Structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout (Navbar, main wrapper)
│   ├── page.tsx            # Homepage (photographer grid)
│   ├── globals.css         # Design tokens & global styles
│   ├── photographers/
│   │   └── [id]/
│   │       └── page.tsx    # Photographer detail page
│   └── book/
│       └── page.tsx        # Booking form page
├── components/
│   ├── Navbar.tsx          # Sticky header with navigation
│   └── PhotographerCard.tsx # Reusable photographer card
└── lib/
    ├── types.ts            # TypeScript types
    └── photographers.ts    # Mock data (6 photographers)
```

## ขั้นตอนการใช้งาน

1. **Browse** — ไปที่ `/` ค้นหาช่างภาพที่ต้องการ
2. **Explore** — คลิก "View" เพื่อดูผลประวัติ อุปกรณ์ และผลงาน
3. **Book** — คลิก "Book" หรือไปที่ `/book` เพื่อกรอกฟอร์มจอง
   - เลือกช่างภาพ วันที่เริ่มทริป วันที่จบทริป สถานที่ จำนวนคน
   - ป้อนข้อมูลติดต่อ และรายละเอียดพิเศษ
   - ส่งคำขอจอง

## Design System (Airbnb-inspired)

**Color Palette**
- Primary: Rausch Red `#ff385c`
- Text: Near-black `#222222`
- Secondary text: `#6a6a6a`
- Surface: White `#ffffff` / Light `#f2f2f2`
- Border: `#c1c1c1`

**Typography**
- Font: Geist (system font with Geist Sans fallback)
- Weights: 500, 600, 700
- Negative letter-spacing on headings: -0.3px to -0.44px
- Heading sizes: 28px (h1), 22px (h2), 20px (feature), 16px (body)

**Spacing & Radius**
- Card radius: 20px
- Button radius: 8px
- Badge radius: 14px
- Large: 32px
- Circle: 50%

**Shadows**
- Card: Three-layer gradient (0.02 / 0.04 / 0.1 opacity)
- Hover: Elevated lift shadow

## Next Steps (Expansion Ideas)

- [ ] Add form submission handler (API route or email integration)
- [ ] Add search/filter to homepage (by specialty, location, price)
- [ ] Add photographer reviews & testimonials cards
- [ ] Implement date range unavailability calendar
- [ ] Authentication system (photographer & client login)
- [ ] Payment integration (Stripe, PayPal)
- [ ] Real-time chat between photographer & client
- [ ] Photo gallery upload & management
- [ ] Email confirmation & notifications
- [ ] Dashboard for photographers to manage bookings

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Images**: Next.js Image with Unsplash
- **Typography**: Geist font via next/font/google
- **Package Manager**: npm

## Data Structure

Each photographer has:
- Profile (name, avatar, location, bio, languages)
- Specialties (Portrait, Landscape, Street, Travel, etc.)
- Rating & reviews count
- Equipment list
- Portfolio (3+ images with captions)
- Pricing & max group size

Mock photographers include:
1. Narin (Bangkok) — Portrait & Travel
2. Maya (Bali) — Fashion & Portrait
3. Daniel (Seoul) — Landscape & Architecture
4. Sofia (Florence) — Wedding & Travel
5. Aiko (Tokyo) — Street & Culture
6. Liam (Queenstown) — Wildlife & Adventure

## License

MIT

---

📸 PhotoTrip Booking Platform · Built with Next.js 16 & Tailwind CSS v4
