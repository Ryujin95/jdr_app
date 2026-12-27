// src/components/Layout.jsx
import Header from "./Header";
import Footer from "./Footer";
import { useLocation } from "react-router-dom";

function Layout({ children }) {
  const { pathname, state } = useLocation();
  const isCampaignRoute = /^\/campaigns\/[^/]+(?:\/|$)/.test(pathname)
    || (/^\/characters\/[^/]+\/edit\/?$/.test(pathname) && Boolean(state?.campaign && state?.campaignId));

  return (
    <div className={`app${isCampaignRoute ? " app--campaign" : ""}`}>
      <Header />
      {children}
      <Footer />
    </div>
  );
}

export default Layout;
