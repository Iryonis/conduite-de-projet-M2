// tests/helpers/setupTestDB.js
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod;

/**
 * Connexion à la base de données de test en mémoire
 */
export async function connectTestDB() {
  try {
    // Créer un serveur MongoDB en mémoire
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    
    // Se connecter avec Mongoose
    await mongoose.connect(uri);
    
    console.log("Test database connected");
  } catch (error) {
    console.error("Error connecting to test database:", error);
    throw error;
  }
}

/**
 * Fermeture de la connexion et arrêt du serveur
 */
export async function closeTestDB() {
  try {
    // Déconnecter Mongoose
    await mongoose.disconnect();
    
    // Arrêter le serveur MongoDB en mémoire
    if (mongod) {
      await mongod.stop();
    }
    
    console.log("Test database disconnected");
  } catch (error) {
    console.error("Error closing test database:", error);
    throw error;
  }
}

/**
 * Nettoyer toutes les collections (utile entre les tests)
 */
export async function clearTestDB() {
  try {
    const collections = mongoose.connection.collections;
    
    for (const key in collections) {
      await collections[key].deleteMany({});
    }
  } catch (error) {
    console.error("Error clearing test database:", error);
    throw error;
  }
}