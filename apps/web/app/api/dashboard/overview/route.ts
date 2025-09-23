import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@acme/auth';
import { getUserPermissions } from '@acme/rbac/guards';
import { PERMISSIONS } from '@acme/rbac/permissions';
import { AppError } from '@acme/core/errors';
import { logger } from '@acme/core/logger';
import { DashboardRepository } from '@acme/modules/dashboard/infrastructure/repositories/dashboard-repository';

export async function GET(request: NextRequest) {
  let tenantId: string | null = null;
  let userSession: any = null;
  
  try {
    userSession = await auth.api.getSession({
      headers: request.headers,
    });

    if (!userSession?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    tenantId = searchParams.get('tenantId');

    if (!tenantId) {
      return NextResponse.json(
        { error: 'Tenant ID is required' },
        { status: 400 }
      );
    }

    // Ensure tenantId is treated as a string UUID
    const tenantUUID = tenantId as string;

    // Check permissions
    const userPermissions = await getUserPermissions(userSession.user.id, tenantUUID);
    if (!userSession.user.isSuperuser && !userPermissions.includes(PERMISSIONS.DASHBOARD_VIEW)) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    // Use repository for cleaner, consistent logic
    const dashboardRepository = new DashboardRepository();
    const overview = await dashboardRepository.getDashboardOverview(tenantUUID);

    return NextResponse.json(overview);
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    logger.error('Failed to fetch dashboard overview:', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      tenantId: tenantId || 'unknown',
      userId: userSession?.user?.id || 'unknown'
    });
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
