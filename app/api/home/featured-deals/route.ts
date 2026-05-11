import { NextRequest } from 'next/server'
import { GET as getFeatured } from '@/app/api/home/featured/route'

export async function GET(request: NextRequest) {
  return getFeatured(request)
}

