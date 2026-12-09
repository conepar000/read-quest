import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function GuestSignIn({ feature }: { feature: string }) {
  return <div className="py-12 text-center space-y-4">
    <h2 className="text-xl font-semibold text-foreground">{feature}</h2>
    <p className="text-sm text-muted-foreground">Available with a Book Quest account.</p>
    <Button asChild><Link to="/auth">Sign in or create an account</Link></Button>
  </div>;
}