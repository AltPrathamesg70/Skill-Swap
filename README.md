# SkillSwap

A campus skill-exchange platform where students trade time and knowledge instead of money. A student can offer React, for example, in return for help with graphic design, spoken English, video editing, mathematics, or another listed skill.

## Included

- Student authentication and editable profiles with **Can Teach**, **Want to Learn**, and weekly availability
- Match recommendations ranked by mutual skill fit, level fit, overlapping free time, college, experience, and reviews
- Exchange requests, accept/decline flow, scheduling, meeting links, completion, and reviews
- Socket.io chat with live message and exchange updates
- Calendar, learning-history dashboard, ratings, earned/progress badges, and completed-session records
- Reporting and an admin console for resolving reports and suspending or flagging fake accounts

## Stack

- React + Vite
- Node.js + Express
- MongoDB + Mongoose
- Socket.io

## Run locally

1. Start MongoDB. With Docker installed:

   ```powershell
   docker compose up -d
   ```

2. Install dependencies (only required after a fresh clone):

   ```powershell
   npm install
   ```

3. Optionally copy `.env.example` to `server/.env` and change `JWT_SECRET`. The defaults work for local development.

4. Start both applications:

   ```powershell
   npm run dev
   ```

5. Open [http://localhost:5173](http://localhost:5173). The API runs on `http://localhost:4000`.

The server seeds a demo campus automatically when its database is empty. To reset that demo data deliberately, run:

```powershell
npm run seed
```

## Demo accounts

| Account | Email | Password |
| --- | --- | --- |
| Student (recommended) | `ananya@skillswap.campus` | `Student@123` |
| Administrator | `admin@skillswap.campus` | `Admin@123` |

Any seeded student account uses `Student@123`.

## Verification

```powershell
npm test
npm run build -w client
```

The matching unit test covers the recommendation scoring primitives; the build command checks that the complete React client compiles for production.
