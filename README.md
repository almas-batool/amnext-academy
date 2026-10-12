# AMNEXT ACADEMY — BY AMERICAN NEXUS T.

AMNEXT Academy is a learning and certification platform with a published-course
catalog, protected learning content, coding practice, narration, administration,
and Stripe Checkout integration.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Demo flow

Landing → Courses → Course Details → Login → Dashboard → Learning Player → Assessment → Certificate → Pricing → Checkout

## Stripe

Configure server-side Stripe test keys and the webhook signing secret using
`.env.local` (see `.env.example`). Checkout sessions are created server-side;
payment fulfillment is performed by the signed Stripe webhook, and the success
page verifies the Stripe session and resulting enrollment. Do not expose
`STRIPE_SECRET_KEY` or `STRIPE_WEBHOOK_SECRET` to the browser. No live payment
or production webhook test has been performed as part of this code audit.

The membership plans are fixed at $399 Basic, $599 Intermediate, $799 Advanced,
and $999 Unlimited (USD). Course discounts, including free offers, are managed
separately in the admin interface.

## Included

- Light/dark LMS theme
- Seed catalog of 40 courses
- 10 narration languages with saved language preference
- Course details and curriculum
- Learning paths
- Student dashboard
- Learning/video interface
- Assessment flow
- Certificate page
- Pricing
- Stripe Checkout, verified webhook fulfillment, and course unlocking
- Admin dashboard
- Responsive design
- Demo data

## Domain

Set your deployed domain to `amnext.academy` and configure the domain in your
DNS provider and hosting project. The deployment database must be seeded with
the course catalog before the landing-page course count reflects all 40 courses.
