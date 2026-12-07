// @featuretrace:tutor-my-day — /dashboard/tutor/my-day: old address of My Day, which is the tutor Home; kept so bookmarks still land.
// Layer: router
// Related: app/dashboard/tutor/page.tsx
import { permanentRedirect } from "next/navigation";

export default function MyDayRedirect() {
  permanentRedirect("/dashboard/tutor");
}
