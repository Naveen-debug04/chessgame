import mongoose from 'mongoose';
import dns from 'dns';

let isConnected = false;

// Configure public DNS servers for resolving MongoDB Atlas SRV records on Windows
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {
  // Ignore if not supported in environment
}

try {
  if (typeof dns.setDefaultResultOrder === 'function') {
    dns.setDefaultResultOrder('ipv4first');
  }
} catch {
  // Ignore if not supported in environment
}

mongoose.connection.on('connected', () => {
  isConnected = true;
  console.log('[CHESSVERSE DB] MongoDB connection established.');
});

mongoose.connection.on('disconnected', () => {
  isConnected = false;
  console.warn('[CHESSVERSE DB] MongoDB disconnected. Falling back to memory store.');
});

mongoose.connection.on('reconnected', () => {
  isConnected = true;
  console.log('[CHESSVERSE DB] MongoDB reconnected.');
});

export async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chessverse';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000
    });
    isConnected = true;
    console.log(`[CHESSVERSE DB] MongoDB Connected Successfully: ${conn.connection.host}`);
    await syncUserIndexes();
    return true;
  } catch (error) {
    isConnected = false;
    console.warn(`[CHESSVERSE DB] MongoDB connection could not be established: ${error.message}`);
    if (error.message.includes('IP that isn\'t whitelisted') || error.message.includes('whitelist') || error.name === 'MongooseServerSelectionError') {
      console.warn('👉 ACTION REQUIRED in MongoDB Atlas: Go to "Network Access" -> click "Add IP Address" -> add your current IP address (or 0.0.0.0/0).');
    }
    console.warn('[CHESSVERSE DB] Operating in high-performance resilient in-memory storage mode.');
    return false;
  }
}

export async function syncUserIndexes() {
  if (!isDbConnected()) return;
  try {
    const collection = mongoose.connection.db.collection('users');
    const indexes = await collection.indexes();

    const emailIdx = indexes.find(i => i.name === 'email_1');
    if (emailIdx && !emailIdx.sparse) {
      console.log('[CHESSVERSE DB] Migrating non-sparse email_1 index to sparse unique...');
      await collection.dropIndex('email_1');
      await collection.createIndex({ email: 1 }, { unique: true, sparse: true });
    }

    const phoneIdx = indexes.find(i => i.name === 'phone_1');
    if (phoneIdx && !phoneIdx.unique) {
      console.log('[CHESSVERSE DB] Migrating non-unique phone_1 index to sparse unique...');
      await collection.dropIndex('phone_1');
      await collection.createIndex({ phone: 1 }, { unique: true, sparse: true });
    } else if (!phoneIdx) {
      await collection.createIndex({ phone: 1 }, { unique: true, sparse: true });
    }
  } catch (err) {
    console.warn('[CHESSVERSE DB] Index sync notice:', err.message);
  }
}

export function isDbConnected() {
  return isConnected && mongoose.connection.readyState === 1;
}
