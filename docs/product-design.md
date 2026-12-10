# EVERLETTER — Product Design Specification

**Version:** 1.0  
**Status:** Approved by the product owner  
**Tagline:** Every feeling deserves a letter.

## 1. Product vision
EVERLETTER is a mobile-first website for creating, decorating, sharing, receiving, and preserving personal digital letters. It supports romantic letters, best-friend messages, birthdays, greetings, anniversaries, monthsaries, apologies, appreciation, and just-because notes.

The experience should feel intimate, elegant, and delightful while keeping private letters genuinely private.

## 2. Brand and visual direction
- Romantic-luxury visual language.
- Palette: warm ivory, blush pink, rose, and restrained champagne gold.
- Elegant serif display headings paired with a highly readable sans-serif body font.
- Polished, responsive, mobile-first layouts.
- Signature interaction: an illustrated envelope with an animated wax-seal reveal.
- Optional hearts, petals, and cinematic transitions; respect reduced-motion preferences.

## 3. Access and accounts
- Public landing page and public template gallery.
- Free email registration/sign-in and Google sign-in.
- Recipients can open a shared letter without creating an account.
- Recipients may optionally register and claim a letter to preserve it in My Memories.
- Private dashboards and personal content require authentication.

## 4. Letter editor
- Compose and save drafts.
- Customize fonts, backgrounds, colors, layouts, photos, videos, optional music, animations, stickers, and signatures.
- Preview the recipient experience before sending.
- Provide accessible controls and a usable mobile editing experience.

## 5. Templates
Public gallery categories:
- Romantic & Love
- Best Friends
- Birthday & Greetings
- Anniversary & Monthsary
- Apology & Appreciation
- Just Because
- Friendship & Family
- Minimalist & Vintage

Users may create, privately save, and reuse their own templates.

## 6. Delivery and privacy
- Share through hard-to-guess private links, email invitations, or both.
- Recipients do not need accounts to open shared links.
- Optional password protection per letter.
- Optional anonymous sender display; the platform retains the account association for abuse prevention and management.
- Optional expiration date; letters do not expire by default.
- Replies are optional per letter.
- Sender can edit or delete letters according to their state and permissions.
- Media downloads are allowed by default; sender can disable downloads per letter.
- Read tracking and email notifications for opens/replies have separate opt-in controls.

## 7. Scheduled delivery
- Sender can schedule a letter for future delivery.
- Before its scheduled time, the letter must be completely hidden from the recipient: no preview, notification, or indication that a letter is waiting.
- Sender can edit, reschedule, or cancel before delivery.
- Scheduling must be enforced server-side and prevent duplicate delivery.
- Actual timing precision and email delivery guarantees depend on the selected free-tier infrastructure and must be documented honestly.

## 8. My Memories
Authenticated dashboard includes sent, received, claimed letters, drafts, replies, and previous conversations, with search/filter by date, recipient, and occasion. It may surface anniversaries and special moments. Access and retention rules must respect expiration and deletion settings.

## 9. Languages
- Initial languages: English and Filipino.
- Structure translations so additional languages can be added later.

## 10. Technology direction
- Next.js App Router with TypeScript.
- Supabase Auth, PostgreSQL, and Storage.
- Vercel hosting using the free Vercel subdomain; no purchased domain required.
- Email provider selected based on a usable free tier and sender-verification constraints.
- Prefer minimal dependencies and avoid paid services unless the owner explicitly approves.

## 11. Security and operational requirements
- Enable and test Row Level Security (RLS) for every private table.
- Store media in private buckets and issue access only after authorization.
- Use cryptographically random, high-entropy share tokens; never expose sequential IDs as access credentials.
- Verify letter passwords securely; never store plaintext passwords.
- Keep service-role keys and other secrets server-side only.
- Validate all user input and enforce ownership/recipient access in server-side operations.
- Scheduled delivery must be server-side, idempotent, and auditable.
- Apply reasonable free-tier limits for uploads, storage, and email.
- Do not deploy publicly until security checks pass.

## 12. Initial delivery milestones
1. Foundation: branding, landing page, responsive navigation, authentication, database schema, and RLS.
2. Letter creation: editor, templates, drafts, preview, envelope reveal, and media attachments.
3. Sharing and delivery: private links, email invitations, passwords, anonymous display, scheduling, and expiration.
4. My Memories: sent/received/claim flows, replies, read tracking, and notifications.
5. Launch readiness: Filipino localization, accessibility, mobile testing, security review, and free-tier deployment.

## 13. Product constraints and non-goals
- Core experience should remain free; do not introduce mandatory subscriptions.
- Do not require recipients to register just to read a shared letter.
- Do not reveal scheduled letters before delivery.
- Do not promise unlimited storage, guaranteed email delivery, or exact scheduled-send timing on free plans.
- Avoid implementing payment/subscription features in the initial product.
