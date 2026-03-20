// Server-side proxy — keeps WORKER_API_KEY secret
import { NextRequest, NextResponse } from 'next/server';

const WORKER_URL = process.env.WORKER_URL ?? 'http://localhost:3001';
const API_KEY = process.env.WORKER_API_KEY ?? '';

export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') ?? '/';
  const res = await fetch(`${WORKER_URL}${path}`, {
    headers: { 'x-api-key': API_KEY },
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function POST(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') ?? '/';
  const body = await req.text();
  const res = await fetch(`${WORKER_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY },
    body,
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function PATCH(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') ?? '/';
  const body = await req.text();
  const res = await fetch(`${WORKER_URL}${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY },
    body,
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function PUT(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') ?? '/';
  const body = await req.text();
  const res = await fetch(`${WORKER_URL}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY },
    body,
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function DELETE(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') ?? '/';
  const res = await fetch(`${WORKER_URL}${path}`, {
    method: 'DELETE',
    headers: { 'x-api-key': API_KEY },
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
