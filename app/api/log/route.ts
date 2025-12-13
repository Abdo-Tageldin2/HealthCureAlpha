// --- File: app/api/log/route.ts ---
import { NextResponse } from 'next/server';
import winston from 'winston';

// Configure Winston
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'security-audit.log' }),
    new winston.transports.Console(), 
  ],
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Capture full HTTP context
    const logEntry = {
      timestamp: new Date().toISOString(),
      level: 'info',
      // If it's a security event from our widgets
      action: body.action || 'HTTP_REQUEST',
      details: body.details || 'No details',
      user_id: body.user || 'anonymous',
      
      // Network details
      method: request.method,
      url: request.url,
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      
      // If it's a raw HTTP log, we might pass these in the body
      path: body.path, 
      statusCode: body.statusCode,
      responseTime: body.responseTime
    };

    // Write to file
    logger.info(logEntry);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Logging error:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}