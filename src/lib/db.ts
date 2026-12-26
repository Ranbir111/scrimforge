import mongoose from "mongoose";

declare global {
  // eslint-disable-next-line no-var
  var _mongooseCache: {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
  };
}

const cached =
  global._mongooseCache ||
  (global._mongooseCache = { conn: null, promise: null });

export class DatabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const uri = process.env.MONGODB_URI?.trim();
  if (!uri || uri.includes("<username>") || uri.includes("<password>")) {
    throw new DatabaseConfigError(
      "Database is not configured. Set a valid MONGODB_URI in .env.local and restart the dev server."
    );
  }

  if (!cached.promise) {
    mongoose.set("strictQuery", true);
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}

/**
 * Runs an operation inside a MongoDB transaction when supported (replica set / Atlas).
 * Falls back gracefully only if the connected MongoDB instance is a standalone server
 * that explicitly rejects transaction numbers.
 */
export async function withTransaction<T>(
  work: (session: mongoose.ClientSession | null) => Promise<T>
): Promise<T> {
  await connectDB();
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const isStandaloneUnsupported =
      msg.includes("Transaction numbers are only allowed on a replica set") ||
      msg.includes("does not support retryable writes") ||
      msg.includes("Standalone servers do not support transactions");
    if (isStandaloneUnsupported) {
      return await work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

