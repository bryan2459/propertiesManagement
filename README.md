# Property Transactions App

A full-stack application for managing properties, years, months, and transactions with attachment upload support.

## Project structure

- `server/` - Express backend with SQLite database and file upload support
- `client/` - React frontend created with Vite
- `data/` - SQLite database file is created here at runtime
- `uploads/` - Uploaded files are stored here

## Install dependencies

From the project root:

```bash
npm install
npm install --prefix client
```

## Run the backend only

From the project root:

```bash
npm run server
```

The backend will start on `http://localhost:4000`.

## Run the frontend only

From the project root:

```bash
npm run client
```

The frontend will start on `http://localhost:5173`.

## Run both backend and frontend together

From the project root:

```bash
npm run dev
```

This uses `concurrently` to start the Express server and Vite client at the same time.

## API endpoints

- `GET /api/properties`
- `POST /api/properties`
- `PUT /api/properties/:id`
- `DELETE /api/properties/:id`
- `GET /api/years?propertyId=...`
- `POST /api/years`
- `PUT /api/years/:id`
- `DELETE /api/years/:id`
- `GET /api/months?yearId=...`
- `POST /api/months`
- `PUT /api/months/:id`
- `DELETE /api/months/:id`
- `GET /api/transactions?monthId=...`
- `POST /api/transactions`
- `PUT /api/transactions/:id`
- `DELETE /api/transactions/:id`

## Notes

- The backend stores attachments in the `uploads/` folder.
- The SQLite database file is created automatically in `data/property-transactions.db`.
- If you change the ports, update the frontend `apiBase` URL in `client/src/App.jsx` accordingly.
