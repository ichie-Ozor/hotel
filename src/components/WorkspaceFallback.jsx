import { Navigate } from "react-router-dom";
import { homeRouteFor } from "../utils/homeRoute";

/**
 * Shown when an account signs in but its role cannot open the workspace it was
 * sent to. It replaces a blank screen, so the person knows what happened.
 */
export function NoWorkspaceAccess({ user }) {
  const home = homeRouteFor(user);
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
        <h1 className="text-lg font-semibold text-slate-800">
          Your account cannot open this page
        </h1>
        <p className="text-sm text-slate-500 mt-2">
          Your role does not have access to this workspace. Ask a hotel
          administrator to give you the permission you need.
        </p>
        {home && home !== "/login" ? (
          <a
            href={home}
            className="inline-flex items-center justify-center mt-5 px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700"
          >
            Go to my workspace
          </a>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Send an account that may not open `module` to its own workspace.
 *
 * The guards used to send everyone to reception. A bar, kitchen or finance
 * account then bounced between two guards, because reception redirected it back
 * to its own home, and the screen went blank. This picks the account's own
 * workspace once and never points back at the module that refused it.
 */
export default function LeaveWorkspace({ user, module }) {
  const target = homeRouteFor(user);
  if (!target || target === "/login" || target.startsWith(module)) {
    return <NoWorkspaceAccess user={user} />;
  }
  return <Navigate to={target} replace />;
}
