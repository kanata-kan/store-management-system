/**
 * Environment Information API
 * 
 * Returns current environment information for the Environment Banner component.
 * This helps users always know which environment they're working in.
 */

import { NextResponse } from "next/server";

export async function GET() {
  const nodeEnv = process.env.NODE_ENV;
  const isDev = process.env.NODE_ENV === "development";
  const isProd = process.env.NODE_ENV === "production";
  
  // Detect if we're in npm run dev or npm start
  // npm run dev sets NODE_ENV=development
  // npm start can set NODE_ENV=production (but we're still local)
  const isLocal = process.env.VERCEL === undefined;
  const mode = isLocal && isDev ? "dev" : isLocal && isProd ? "start" : isProd ? "production" : "unknown";
  
  // Get database name
  const dbName = nodeEnv === "production" ? "prod_db" : "test_db";
  
  return NextResponse.json({
    environment: nodeEnv || "unknown",
    database: dbName,
    mode: mode,
    isLocal: isLocal,
    timestamp: new Date().toISOString(),
  });
}

