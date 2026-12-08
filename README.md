# VidNotes

VidNotes is a full-stack MERN web application that turns YouTube videos into AI-generated, timestamped notes, with a community layer where users can edit notes and upvote/downvote them.

## Project Structure

```text
VidNotes/
├── client/             # React (Vite, JavaScript) + Tailwind CSS
├── server/             # Node.js + Express + Mongoose
├── docker-compose.yml  # Local MongoDB database container
├── .env.example        # Environment variable template
├── .gitignore
└── README.md
```

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+ or v20+ recommended) and `npm`
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (to run MongoDB locally)

## Setup

1. Create `.env` in the project root (already pre-populated for local MongoDB, or copy from `.env.example`):

```bash
cp .env.example .env
```

Default local database URI in `.env`:

```env
MONGODB_URI=mongodb://localhost:27017/vidnotes
```

2. Install dependencies for both the server and the client:

```bash
cd server
npm install

cd ../client
npm install
```

## Running Locally

### 1. Start Local MongoDB (Docker)

From the `VidNotes` root directory:

```bash
docker compose up -d
```

Useful database commands:

- View MongoDB logs: `docker compose logs -f mongo`
- Open the MongoDB shell (`mongosh`) inside the container: `docker compose exec mongo mongosh vidnotes`
- Stop MongoDB (data persists in the `mongo_data` Docker volume): `docker compose down`
- Or connect with [MongoDB Compass](https://www.mongodb.com/products/tools/compass) using `mongodb://localhost:27017/vidnotes`.

### 2. Start the Server (port 5000)

```bash
cd server
npm run dev
```

For production mode without `nodemon`:

```bash
cd server
npm start
```

The health check endpoint is available at `http://localhost:5000/api/health` and should return `{"status":"ok","db":"connected"}` once MongoDB is running.

### 3. Start the Client (port 5173)

In a separate terminal:

```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser and confirm it shows **Backend connected**.
