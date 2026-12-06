import StoreStartPanel from "@/components/StartPanel/StoreStartPanel";
import "./App.css";

export default async function LandingPage({ params }: { params: Promise<{ store: string }> }) {
  const { store } = await params;
  return <StoreStartPanel store={store} />;
}
