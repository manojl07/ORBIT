
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import Navbar from "./Navbar";
import CreatePostModal from "../components/post/CreatePostModal";
import MobileBottomNav from "./MobileBottomNav";

const MainLayout = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { pathname } = useLocation();

  const isMessagesPage = pathname.startsWith("/messages");

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "auto",
    });
  }, [pathname]);

  return (
    <div
      className={
        isMessagesPage
          ? "flex h-dvh flex-col overflow-hidden bg-black"
          : "min-h-dvh"
      }
    >
      <Navbar onOpenModal={() => setIsOpen(true)} />

      {!isMessagesPage && (
        <MobileBottomNav onOpenModal={() => setIsOpen(true)} />
      )}

      <main
        className={
          isMessagesPage
            ? "min-h-0 flex-1 overflow-hidden"
            : ""
        }
      >
        {children}
      </main>

      <CreatePostModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </div>
  );
};

export default MainLayout;
