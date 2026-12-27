/**
 * FINDLY Firebase Admin SDK Integration
 * Compatible with Vercel and local development.
 */

require('dotenv').config();

const fs = require('fs');
const path = require('path');

const admin = require('firebase-admin');

const {
    initializeApp,
    getApps,
    cert
} = require('firebase-admin/app');

const { getFirestore } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');
const { getAuth } = require('firebase-admin/auth');

class FirebaseService {
    constructor() {
        this.initialized = false;
        this.projectId = null;
        this.app = null;
        this.db = null;
        this.bucket = null;
        this.auth = null;

        this.init();
    }

    init() {
        try {
            let serviceAccount;

            // Environment variables — Vercel deployment
            if (
                process.env.FIREBASE_PROJECT_ID &&
                process.env.FIREBASE_CLIENT_EMAIL &&
                process.env.FIREBASE_PRIVATE_KEY
            ) {
                serviceAccount = {
                    projectId: process.env.FIREBASE_PROJECT_ID,
                    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                    privateKey: process.env.FIREBASE_PRIVATE_KEY
                        .replace(/\\n/g, '\n')
                };
            }

            // JSON credentials — local development
            else {
                const serviceAccountPath =
                    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
                    path.join(__dirname, '..', 'serviceAccountKey.json');

                if (!fs.existsSync(serviceAccountPath)) {
                    throw new Error('Firebase credentials not found');
                }

                serviceAccount = JSON.parse(
                    fs.readFileSync(serviceAccountPath, 'utf8')
                );
            }

            this.projectId =
                serviceAccount.projectId ||
                serviceAccount.project_id;

            const config = {
                credential: cert(serviceAccount),
                projectId: this.projectId
            };

            if (process.env.FIREBASE_STORAGE_BUCKET) {
                config.storageBucket =
                    process.env.FIREBASE_STORAGE_BUCKET;
            }

            // Prevent duplicate Firebase initialization
            this.app = getApps().find(
                app => app.name === '[DEFAULT]'
            ) || initializeApp(config);

            this.db = getFirestore(this.app);
            this.auth = getAuth(this.app);

            // Storage is optional
            if (this.app.options.storageBucket) {
                this.bucket = getStorage(this.app).bucket();
            }

            this.initialized = true;

            console.log(
                `Firebase initialized: ${this.projectId}`
            );

        } catch (err) {
            this.initialized = false;

            console.error(
                'Firebase initialization failed:',
                err.message
            );

            throw err;
        }
    }

    isConfigured() {
        return this.initialized && Boolean(this.db);
    }

    getDb() {
        return this.db;
    }

    getBucket() {
        return this.bucket;
    }

    getAuth() {
        return this.auth;
    }

    getAdmin() {
        return admin;
    }

    getApp() {
        return this.app;
    }
}

module.exports = new FirebaseService();