"use client";

import React from "react";
import Link from "next/link";
import { Lock, Presentation, ShieldAlert } from "lucide-react";
import { usePlatform } from "@/context/PlatformContext";
import type { PortalRole } from "@/types/domain";
import { Button, Card, CardContent } from "@/components/ui/primitives";

const ROLE_HOME: Record<PortalRole, { href: string; label: string }> = {
  customer: { href: "/customer", label: "Customer Portal" },
  merchant: { href: "/merchant", label: "Merchant Portal" },
  rider: { href: "/rider", label: "Rider Portal" },
  admin: { href: "/admin", label: "Admin Dashboard" },
};

export function RoleAccessGuard({
  requiredRole,
  children,
}: {
  requiredRole: PortalRole;
  children: React.ReactNode;
}) {
  const { authMode, setAuthMode } = usePlatform();

  if (authMode === "presenter" || authMode === requiredRole) {
    return <>{children}</>;
  }

  const allowed = ROLE_HOME[authMode];

  return (
    <div className="max-w-xl mx-auto px-4 py-16">
      <Card className="border-amber-300 bg-white">
        <CardContent className="p-6 sm:p-8 text-center space-y-4">
          <div className="h-12 w-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <Lock className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-slate-900 flex items-center justify-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              Portal Access Restricted
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              You are currently signed in with the{" "}
              <strong className="capitalize text-slate-900">{authMode}</strong>{" "}
              role. For operational security,{" "}
              <span className="capitalize">{authMode}</span> accounts can only
              access the <strong>{allowed.label}</strong> and cannot view{" "}
              <strong className="capitalize">{requiredRole}</strong>{" "}
              operations.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <Link href={allowed.href} className="w-full sm:w-auto">
              <Button variant="secondary" className="w-full">
                Go to {allowed.label}
              </Button>
            </Link>
            <Button
              variant="primary"
              className="w-full sm:w-auto"
              onClick={() => setAuthMode("presenter")}
            >
              <Presentation className="h-4 w-4" />
              Enable Presenter Mode (Demo All)
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
