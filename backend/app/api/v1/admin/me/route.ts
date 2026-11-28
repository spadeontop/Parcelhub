import { NextRequest } from "next/server";
import {
  adminAuthErrorResponse,
  authenticateAdminRequest,
  serializeAdminProfile,
} from "@/app/lib/v1/admin-auth";
import { jsonSuccess } from "@/app/lib/response";

export async function GET(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.admin) {
    return adminAuthErrorResponse(auth);
  }

  return jsonSuccess({
    admin: serializeAdminProfile(auth.admin),
  });
}
