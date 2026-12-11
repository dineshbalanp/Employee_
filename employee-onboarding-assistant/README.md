# Employee Onboarding Assistant

A full-stack JavaScript web application with Retrieval-Augmented Generation (RAG) powered by Google Gemini API and MongoDB Atlas. Designed with a clean, beginner-friendly architecture for managing employee onboarding, checklists, progress tracking, company policy PDFs, and grounded AI Q&A with exact document titles and page numbers.

---

## Tech Stack

- **Frontend:** React 19, Vite, JSX, CSS, Axios, React Router DOM, Lucide React
- **Backend:** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `multer`, `pdf-parse`, `@google/genai`
- **Database:** MongoDB Atlas
- **Testing:** Jest, Supertest, `mongodb-memory-server`, Postman
- **CI/CD & Deployment:** GitHub Actions, Render (Backend Web Service + Frontend Static Site)

---

## Folder Structure

```text
employee-onboarding-assistant/
├── .github/workflows/ci.yml
├── backend/
│   ├── src/
│   │   ├── config/          # Environment and MongoDB connection
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── middleware/      # Auth, RBAC, Multer PDF upload, error handling
│   │   ├── models/          # Mongoose schemas (Employee, OnboardingTask, Resource, DocumentChunk, Conversation, Message)
│   │   ├── routes/          # Express REST route definitions
│   │   ├── services/        # Business logic, PDF extraction, chunking, embeddings, RAG, Gemini
│   │   ├── utils/           # ApiError, cosineSimilarity, admin seed script
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── unit/
│   │   └── api/
│   ├── uploads/
│   ├── .env.example
│   ├── jest.config.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client with JWT interceptor
│   │   ├── components/      # Reusable UI components (Sidebar, Layout, StatCard, StatusBadge, etc.)
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Dashboard, Employees, Checklists, Progress, Resources, AI Assistant, History, Profile
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── postman/
│   └── Employee_Onboarding_Assistant.postman_collection.json
├── .gitignore
├── render.yaml
└── README.md
```

---

## Local Setup & Running Instructions

### 1. Backend Setup (Terminal 1)

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and provide:
- `MONGODB_URI` (your MongoDB Atlas connection string)
- `JWT_SECRET` (a long random string)
- `GEMINI_API_KEY` (your Google Gemini API key)

Seed the initial Admin user (`admin@company.com` / `Admin@12345`):

```bash
npm run seed
```

Start the backend server:

```bash
npm run dev
```

Backend runs at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### 2. Frontend Setup (Terminal 2)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend runs at `http://localhost:5173`.

---

## Running Tests

In `backend/`:

```bash
npm test
npm run test:unit
npm run test:api
```

In `frontend/`:

```bash
npm run build
```

---

## Security & RAG Design Notes

- Passwords are hashed using `bcryptjs` and never returned in API responses (`select: false`).
- `GEMINI_API_KEY` stays strictly in backend `.env` and is never exposed to the frontend.
- Role-based access control (`ADMIN`, `MANAGER`, `EMPLOYEE`) is enforced on backend routes; employees can only view their own records, tasks, progress, and question history.
- PDF uploads check `.pdf` extension, `application/pdf` MIME type, `%PDF-` magic bytes, file size limits, and safe randomized filenames to prevent path traversal.
- RAG extracts text page-by-page, chunks text with `pageNumber`, stores embeddings in `DocumentChunk`, retrieves top chunks via cosine similarity, and instructs Gemini to answer **only** from retrieved excerpts with citations (returning an explicit "not enough information" message when no relevant context exists).
