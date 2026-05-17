// Uses Node.js's built-in SQLite module (node:sqlite, available in Node 22+).
// No external dependencies required.
const { DatabaseSync } = require('node:sqlite');
const path = require('path');

// Open (or create) the SQLite database file
const db = new DatabaseSync(path.join(__dirname, 'data.db'));

// Use WAL mode for better concurrency
db.exec('PRAGMA journal_mode = WAL;');

// Initialize schema
db.exec(`
    CREATE TABLE IF NOT EXISTS contacts (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        name       TEXT    NOT NULL,
        email      TEXT    NOT NULL,
        message    TEXT    NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_contacts_created_at
        ON contacts(created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_contacts_email
        ON contacts(email);
`);

// Prepared statements (faster + safer than building SQL strings)
const insertContact = db.prepare(`
    INSERT INTO contacts (name, email, message)
    VALUES (?, ?, ?)
`);

const getAllContacts = db.prepare(`
    SELECT id, name, email, message, created_at
    FROM contacts
    ORDER BY created_at DESC
`);

const getContactById = db.prepare(`
    SELECT id, name, email, message, created_at
    FROM contacts
    WHERE id = ?
`);

const deleteContactStmt = db.prepare(`DELETE FROM contacts WHERE id = ?`);
const countContactsStmt = db.prepare(`SELECT COUNT(*) AS total FROM contacts`);

module.exports = {
    db,
    addContact({ name, email, message }) {
        const result = insertContact.run(name, email, message);
        return getContactById.get(Number(result.lastInsertRowid));
    },
    getContacts() {
        return getAllContacts.all();
    },
    getContact(id) {
        return getContactById.get(id);
    },
    deleteContact(id) {
        return deleteContactStmt.run(id);
    },
    countContacts() {
        return countContactsStmt.get().total;
    },
};
